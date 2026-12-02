import { BACKGROUNDS } from '../constants/studio';
import type { BackgroundName, MediaElement } from '../types/studio';

const VIDEO_EXT = /\.(mp4|m4v|mov|webm|mkv|avi|ogv|3gp|3g2|mpe?g|wmv|flv|ts|mts)$/i;
const IMAGE_EXT = /\.(png|jpe?g|jfif|gif|webp|avif|bmp|svg|ico|tiff?|heic|heif|apng)$/i;

export function isVideoFile(file: File): boolean {
  return (
    file.type.startsWith('video/') ||
    (!file.type.startsWith('image/') && VIDEO_EXT.test(file.name || ''))
  );
}

export function isMediaFile(file: File): boolean {
  return (
    /^(image|video)\//.test(file.type) ||
    VIDEO_EXT.test(file.name || '') ||
    IMAGE_EXT.test(file.name || '')
  );
}

export function isInIframe(): boolean {
  try {
    return window.top !== window;
  } catch {
    return true;
  }
}

export function getMediaDimensions(media: MediaElement): [number, number] {
  if (media instanceof HTMLVideoElement) {
    return [media.videoWidth || media.width, media.videoHeight || media.height];
  }
  if (media instanceof HTMLImageElement) {
    return [media.naturalWidth || media.width, media.naturalHeight || media.height];
  }
  return [media.width, media.height];
}

export function isDemoCanvas(media: MediaElement | null): boolean {
  return Boolean(media && 'dm' in media && media.dm);
}

export function sanitizeFileName(raw: string): string {
  return (raw || 'flipkard')
    .trim()
    .replace(/\s+/g, '-')
    .replace(/[\\/:*?"<>|]/g, '');
}

export function getBackgroundCss(
  bgn: BackgroundName,
  bgc: string
): [string, string] {
  if (bgn === 'Custom') {
    const h = bgc.slice(1);
    const l =
      (0.299 * parseInt(h.slice(0, 2), 16) +
        0.587 * parseInt(h.slice(2, 4), 16) +
        0.114 * parseInt(h.slice(4, 6), 16)) /
      255;
    return [
      `radial-gradient(60% 50% at 50% 45%,rgba(255,255,255,.2),transparent 70%),${bgc}`,
      l > 0.6 ? 'rgba(0,0,0,.1)' : 'rgba(255,255,255,.1)',
    ];
  }
  if (bgn === 'Image') {
    return BACKGROUNDS.Studio;
  }
  return BACKGROUNDS[bgn] || BACKGROUNDS.Studio;
}

export function renderBlurredBgCanvas(
  bgImg: HTMLImageElement,
  w: number,
  h: number,
  blurPx: number
): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const x = c.getContext('2d')!;
  const iw = bgImg.naturalWidth;
  const ih = bgImg.naturalHeight;
  const s = Math.max(w / iw, h / ih) * (blurPx > 0 ? 1.08 : 1);
  const dw = iw * s;
  const dh = ih * s;
  x.imageSmoothingQuality = 'high';
  if (blurPx > 0 && 'filter' in x) {
    x.filter = `blur(${blurPx}px)`;
  } else if (blurPx > 0) {
    const k = Math.max(1, blurPx / 1.5);
    const sw = Math.max(8, Math.round(w / k));
    const sh = Math.max(8, Math.round(h / k));
    const t = document.createElement('canvas');
    t.width = sw;
    t.height = sh;
    t.getContext('2d')!.drawImage(
      bgImg,
      (sw - dw / k) / 2,
      (sh - dh / k) / 2,
      dw / k,
      dh / k
    );
    x.drawImage(t, 0, 0, w, h);
    return c;
  }
  x.drawImage(bgImg, (w - dw) / 2, (h - dh) / 2, dw, dh);
  return c;
}

export function loadMediaFile(file: File): Promise<HTMLImageElement | HTMLVideoElement> {
  return new Promise((resolve, reject) => {
    const video = isVideoFile(file);
    const el = document.createElement(video ? 'video' : 'img');
    let triedFallback = false;
    let settled = false;

    const fail = () => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      const msg = video
        ? isInIframe()
          ? 'Preview blocks video files. Download this HTML and open it in a normal browser tab.'
          : `Cannot play ${file.name || 'video'}${
              file.size > 3e8
                ? '. File too big.'
                : '. Codec may be HEVC or ProRes.'
            } Re-encode as H.264 MP4 or WebM.`
        : `Cannot open ${file.name || 'file'}. This browser cannot decode it.`;
      reject(new Error(msg));
    };

    const ok = () => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      resolve(el);
    };

    const timer = window.setTimeout(fail, 25000);

    if (video) {
      const v = el as HTMLVideoElement;
      v.muted = true;
      v.loop = true;
      v.playsInline = true;
      v.preload = 'auto';
      v.onloadeddata = ok;
    } else {
      (el as HTMLImageElement).onload = ok;
    }

    el.onerror = () => {
      if (triedFallback || file.size > 3e8) return fail();
      triedFallback = true;
      const r = new FileReader();
      r.onload = () => {
        el.src = String(r.result);
      };
      r.onerror = fail;
      r.readAsDataURL(file);
    };

    el.src = URL.createObjectURL(file);
  });
}

export function sleep(ms: number): Promise<void> {
  return new Promise((r) => setTimeout(r, ms));
}

export function seekVideo(video: HTMLVideoElement, seconds: number): Promise<void> {
  return new Promise((resolve) => {
    const target = video.duration ? seconds % video.duration : 0;
    if (Math.abs(video.currentTime - target) < 0.001) {
      resolve();
      return;
    }
    const timer = window.setTimeout(() => {
      video.onseeked = null;
      resolve();
    }, 4000);
    video.onseeked = () => {
      clearTimeout(timer);
      video.onseeked = null;
      resolve();
    };
    video.currentTime = target;
  });
}

export function blobToBase64(
  blob: Blob,
  onProgress?: (fraction: number) => void
): Promise<string> {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(String(r.result));
    r.onerror = () => reject(r.error || new Error('Failed to read file'));
    r.onprogress = (e) => {
      if (e.lengthComputable && onProgress) {
        onProgress(e.loaded / e.total);
      }
    };
    r.readAsDataURL(blob);
  });
}

export async function copyToClipboard(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    // Fallback for restricted contexts
  }
  const area = document.createElement('textarea');
  area.value = text;
  area.style.cssText = 'position:fixed;opacity:0';
  document.body.append(area);
  area.select();
  let ok = false;
  try {
    ok = document.execCommand('copy');
  } catch {
    ok = false;
  }
  area.remove();
  return ok;
}
