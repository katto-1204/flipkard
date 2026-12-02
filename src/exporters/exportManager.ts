import { HAS_BLOB_WORKER, HAS_WEBCODECS } from '../constants/studio';
import type { CardStageEngine } from '../engine/CardStageEngine';
import type { StudioSettings } from '../types/studio';
import {
  renderBlurredBgCanvas,
  sanitizeFileName,
  seekVideo,
  sleep,
} from '../utils/media';
import { encodeApng } from './apng';
import { saveBlob } from './download';
import { buildEmbedHtml } from './embedHtml';
import { encodeGif, encodeGifFrame, quantizeGifPixels } from './gif';

export interface ExportCallbacks {
  onProgress: (progress: number, title?: string, subtitle?: string) => void;
  onToast: (message: string) => void;
  isCancelled: () => boolean;
}

export interface ExportResult {
  cancelled: boolean;
  outputName?: string;
  error?: string;
}

export async function runExport(
  engine: CardStageEngine,
  settings: StudioSettings,
  bgImg: HTMLImageElement | null,
  callbacks: ExportCallbacks
): Promise<ExportResult> {
  const { fmt, size, dur, fps, xb, xcl, vbr, bgBlur } = settings;

  if ((fmt === 'mp4' || fmt === 'mov') && !HAS_WEBCODECS) {
    callbacks.onToast(
      'MP4 and MOV need Chrome, Edge or Safari 16.4+. Use WebM or APNG here.'
    );
    return { cancelled: true };
  }

  const effectiveFmt =
    fmt === 'webm' && !(HAS_WEBCODECS && HAS_BLOB_WORKER) && !window.MediaRecorder
      ? 'zip'
      : fmt;

  const useWebCodecs =
    HAS_WEBCODECS &&
    (effectiveFmt === 'mp4' ||
      effectiveFmt === 'mov' ||
      (effectiveFmt === 'webm' && HAS_BLOB_WORKER));
  const useRealtime = effectiveFmt === 'webm' && !useWebCodecs;
  const isOpaque =
    effectiveFmt === 'mp4' ||
    effectiveFmt === 'mov' ||
    (effectiveFmt === 'gif' && xb !== 't');
  const hasBgImage = xb === 'i' && Boolean(bgImg);
  const isWeb = effectiveFmt === 'html';
  const isStill = effectiveFmt === 'png';

  const S = isStill
    ? Math.max(1080, size)
    : effectiveFmt === 'gif'
    ? Math.min(size, 720)
    : size;
  const totalFrames = isStill ? 1 : Math.round(dur * fps);
  const baseName = sanitizeFileName(settings.fileName);

  callbacks.onProgress(0, isWeb ? 'Packing media' : 'Getting ready', '');

  let bgCanvas: HTMLCanvasElement | null = null;
  if (hasBgImage && !isWeb && bgImg) {
    try {
      bgCanvas = renderBlurredBgCanvas(bgImg, S, S, (bgBlur * S) / 1000);
    } catch {
      callbacks.onToast('Background image failed. Exporting without it.');
    }
  }

  const cv = engine.getCanvas();
  const compositeCanvas = document.createElement('canvas');
  compositeCanvas.width = compositeCanvas.height = bgCanvas ? S : 1;
  const compositeCtx = compositeCanvas.getContext('2d')!;
  const getCompositeCanvas = (): HTMLCanvasElement => {
    if (!bgCanvas) return cv;
    compositeCtx.globalCompositeOperation = 'source-over';
    compositeCtx.clearRect(0, 0, S, S);
    compositeCtx.drawImage(bgCanvas, 0, 0);
    compositeCtx.drawImage(cv, 0, 0);
    return compositeCanvas;
  };

  const clearColor = xb === 'w' ? 0xffffff : xb === 'c' ? xcl : 0;
  const clearAlpha = (xb === 't' && !isOpaque) || hasBgImage ? 0 : 1;
  engine.beginExport(isWeb, S, clearColor, clearAlpha);

  const vids = engine.getVideos();
  vids.forEach((v) => {
    v.pause();
    if (useRealtime) {
      v.currentTime = 0;
      v.play().catch(() => {});
    }
  });

  const renderFrame = async (i: number) => {
    if (!isStill && !useRealtime && vids.length) {
      await Promise.all(vids.map((v) => seekVideo(v, i / fps)));
    }
    engine.renderExportFrame(isStill ? engine.getTime() : i / fps);
  };

  const toPngBlob = () =>
    new Promise<Blob>((resolve, reject) => {
      engine.renderCurrent();
      getCompositeCanvas().toBlob((b) => {
        if (b) resolve(b);
        else reject(new Error('Failed to encode PNG frame'));
      }, 'image/png');
    });

  let activeEncoder: { state?: string; cancel: () => Promise<void> } | null = null;
  let outputName = '';
  let errorMsg = '';

  try {
    if (isWeb) {
      const html = await buildEmbedHtml(engine, settings, (p) =>
        callbacks.onProgress(0.05 + 0.8 * p, 'Embedding video', `${Math.round(p * 100)}% read`)
      );
      if (!callbacks.isCancelled()) {
        callbacks.onProgress(0.94, 'Building page', '');
        outputName = `${baseName}.html`;
        await saveBlob(new Blob([html], { type: 'text/html' }), outputName);
      }
    } else if (useWebCodecs) {
      callbacks.onProgress(0.02, 'Loading encoder', '');
      const mb = await import('mediabunny');
      const codec = effectiveFmt === 'webm' ? 'vp9' : 'avc';
      const bitrate = Math.min(
        6e7,
        vbr * Math.max(1, (S * S) / 1166400) * (fps > 30 ? 1.5 : 1)
      );

      if (!(await mb.canEncodeVideo(codec, { width: S, height: S, bitrate }))) {
        throw new Error(
          `This browser cannot encode ${S} px ${
            effectiveFmt === 'webm' ? 'WebM' : 'H.264'
          }. Pick a smaller size.`
        );
      }

      const encCanvas = document.createElement('canvas');
      encCanvas.width = encCanvas.height = S;
      const encCtx = encCanvas.getContext('2d')!;
      encCtx.globalCompositeOperation = 'copy';

      const target = new mb.BufferTarget();
      const format =
        effectiveFmt === 'mov'
          ? new mb.MovOutputFormat()
          : effectiveFmt === 'webm'
          ? new mb.WebMOutputFormat()
          : new mb.Mp4OutputFormat();
      const output = new mb.Output({ format, target });
      const source = new mb.CanvasSource(
        encCanvas,
        effectiveFmt === 'webm'
          ? { codec, bitrate, alpha: 'keep' }
          : { codec, bitrate, alpha: 'discard' }
      );
      activeEncoder = output;

      const t0 = performance.now();
      output.addVideoTrack(source, { frameRate: fps });
      await output.start();

      for (let i = 0; i < totalFrames && !callbacks.isCancelled(); i++) {
        await renderFrame(i);
        encCtx.globalCompositeOperation = 'copy';
        encCtx.drawImage(bgCanvas || cv, 0, 0);
        if (bgCanvas) {
          encCtx.globalCompositeOperation = 'source-over';
          encCtx.drawImage(cv, 0, 0);
        }
        await source.add(i / fps, 1 / fps);
        const remaining =
          ((performance.now() - t0) / 1000 / (i + 1)) * (totalFrames - i - 1);
        callbacks.onProgress(
          (i / totalFrames) * 0.94,
          'Encoding',
          `Frame ${i + 1} of ${totalFrames}${
            i > 4 ? `, about ${Math.ceil(remaining)} s left` : ''
          }`
        );
      }

      if (callbacks.isCancelled()) {
        await output.cancel();
      } else {
        callbacks.onProgress(0.96, 'Finalizing', '');
        await output.finalize();
        outputName = `${baseName}.${effectiveFmt}`;
        const mime =
          effectiveFmt === 'mov'
            ? 'video/quicktime'
            : effectiveFmt === 'webm'
            ? 'video/webm'
            : 'video/mp4';
        if (target.buffer) {
          await saveBlob(new Blob([target.buffer], { type: mime }), outputName);
        }
      }
    } else if (useRealtime) {
      if (HAS_WEBCODECS) {
        callbacks.onToast(
          'Fast WebM blocked here. Recording real time. Open file in a normal browser tab for smooth export.'
        );
      }
      const stream = cv.captureStream(0);
      const track = stream.getVideoTracks()[0] as MediaStreamTrack & {
        requestFrame?: () => void;
      };
      const chunks: Blob[] = [];
      const mr = new MediaRecorder(stream, {
        mimeType: MediaRecorder.isTypeSupported('video/webm;codecs=vp9')
          ? 'video/webm;codecs=vp9'
          : 'video/webm',
        videoBitsPerSecond: vbr,
      });
      const t0 = performance.now();
      mr.ondataavailable = (e) => chunks.push(e.data);
      mr.start();

      for (let i = 0; i < totalFrames && !callbacks.isCancelled(); i++) {
        await renderFrame(i);
        track.requestFrame?.();
        callbacks.onProgress(
          (i / totalFrames) * 0.95,
          'Recording',
          `Real time, ${(i / fps).toFixed(1)} of ${dur.toFixed(1)} s`
        );
        await sleep(Math.max(0, t0 + ((i + 1) * 1000) / fps - performance.now()));
      }

      await new Promise<void>((resolve) => {
        mr.onstop = () => resolve();
        mr.stop();
      });
      if (!callbacks.isCancelled()) {
        outputName = `${baseName}.webm`;
        await saveBlob(new Blob(chunks, { type: 'video/webm' }), outputName);
      }
    } else if (isStill) {
      await renderFrame(0);
      outputName = `${baseName}.png`;
      await saveBlob(await toPngBlob(), outputName);
    } else if (effectiveFmt === 'gif') {
      const gc = document.createElement('canvas');
      gc.width = gc.height = S;
      const gx = gc.getContext('2d', { willReadFrequently: true })!;
      const gifFrames: Uint8Array[] = [];
      const delayCs = Math.max(2, Math.round(100 / fps));
      const rate = 100 / delayCs;
      const count = Math.max(1, Math.round(dur * rate));
      const transparent = xb === 't' && !bgCanvas;

      if (transparent) engine.setFloorVisible(false);
      try {
        for (let i = 0; i < count && !callbacks.isCancelled(); i++) {
          if (vids.length) {
            await Promise.all(vids.map((v) => seekVideo(v, i / rate)));
          }
          engine.renderExportFrame(i / rate);
          gx.globalCompositeOperation = 'source-over';
          gx.clearRect(0, 0, S, S);
          if (!transparent) {
            gx.fillStyle = '#fff';
            gx.fillRect(0, 0, S, S);
          }
          if (bgCanvas) gx.drawImage(bgCanvas, 0, 0);
          gx.drawImage(cv, 0, 0);

          const px = quantizeGifPixels(gx.getImageData(0, 0, S, S).data, transparent);
          gifFrames.push(encodeGifFrame(px, S, delayCs, transparent));
          callbacks.onProgress(
            (i / count) * 0.94,
            'Encoding GIF',
            `Frame ${i + 1} of ${count}`
          );
          if (i % 4 === 3) await sleep(0);
        }
      } finally {
        if (transparent) engine.setFloorVisible(true);
      }

      if (!callbacks.isCancelled()) {
        callbacks.onProgress(0.97, 'Packing file', '');
        outputName = `${baseName}.gif`;
        await saveBlob(encodeGif(gifFrames, S), outputName);
      }
    } else {
      // zip or apng
      const JSZip = effectiveFmt === 'zip' ? (await import('jszip')).default : null;
      const zip = JSZip ? new JSZip() : null;
      const pngFrames: Uint8Array[] = [];

      for (let i = 0; i < totalFrames && !callbacks.isCancelled(); i++) {
        await renderFrame(i);
        const blob = await toPngBlob();
        if (zip) {
          zip.file(`${baseName}_${String(i + 1).padStart(4, '0')}.png`, blob);
        } else {
          pngFrames.push(new Uint8Array(await blob.arrayBuffer()));
        }
        callbacks.onProgress(
          (i / totalFrames) * 0.9,
          'Rendering frames',
          `Frame ${i + 1} of ${totalFrames}`
        );
      }

      if (!callbacks.isCancelled()) {
        callbacks.onProgress(0.95, 'Packing file', '');
        if (zip) {
          outputName = `${baseName}-frames.zip`;
          const zBlob = await zip.generateAsync({
            type: 'blob',
            compression: 'STORE',
          });
          await saveBlob(zBlob, outputName);
        } else {
          outputName = `${baseName}-animated.png`;
          await saveBlob(encodeApng(pngFrames, fps), outputName);
        }
      }
    }
  } catch (err) {
    console.error(err);
    errorMsg = err instanceof Error ? err.message : 'Something went wrong';
    try {
      if (activeEncoder && activeEncoder.state === 'started') {
        await activeEncoder.cancel();
      }
    } catch {
      // Ignore cleanup errors
    }
  } finally {
    engine.endExport();
  }

  if (callbacks.isCancelled()) {
    return { cancelled: true };
  }
  if (errorMsg) {
    return { cancelled: false, error: errorMsg };
  }
  return { cancelled: false, outputName };
}
