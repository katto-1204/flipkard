import { useRef, type CSSProperties, type PointerEvent, type RefObject } from 'react';
import type { ExportOverlayState, StudioSettings } from '../../types/studio';
import { getBackgroundCss } from '../../utils/media';
import { ExportOverlay } from './ExportOverlay';

interface StageViewportProps {
  stageRef: RefObject<HTMLElement | null>;
  canvasRef: RefObject<HTMLCanvasElement | null>;
  scrubberRef: RefObject<HTMLInputElement | null>;
  settings: StudioSettings;
  bgImageUrl: string;
  bgBlurPx: number;
  playing: boolean;
  hintHidden: boolean;
  dropOverlayVisible: boolean;
  resetLabel: string;
  exportOverlay: ExportOverlayState;
  toastMessage: string;
  toastVisible: boolean;
  onMoveLight: (lx: number, ly: number) => void;
  onScrubStart: () => void;
  onScrubChange: (fraction: number) => void;
  onTogglePlay: () => void;
  onSwapSides: () => void;
  onFullscreen: () => void;
  onReset: () => void;
  onCancelExport: () => void;
}

export function StageViewport({
  stageRef,
  canvasRef,
  scrubberRef,
  settings,
  bgImageUrl,
  bgBlurPx,
  playing,
  hintHidden,
  dropOverlayVisible,
  resetLabel,
  exportOverlay,
  toastMessage,
  toastVisible,
  onMoveLight,
  onScrubStart,
  onScrubChange,
  onTogglePlay,
  onSwapSides,
  onFullscreen,
  onReset,
  onCancelExport,
}: StageViewportProps) {
  const lightDragging = useRef(false);

  const [bgCss, dotCss] = getBackgroundCss(settings.bgn, settings.bgc);
  const isTransparent = settings.bgn === 'Transparent';
  const showBgImage = settings.bgn === 'Image' && Boolean(bgImageUrl);

  const stageStyle = {
    background: isTransparent ? undefined : bgCss,
    '--dot': dotCss || 'transparent',
  } as CSSProperties;

  const updateLightFromPointer = (e: PointerEvent<HTMLDivElement>) => {
    const stage = stageRef.current;
    if (!stage) return;
    const r = stage.getBoundingClientRect();
    const clamp = (v: number) => Math.max(-1, Math.min(1, v));
    const lx = clamp(((e.clientX - r.left) / r.width) * 2 - 1);
    const ly = clamp(1 - ((e.clientY - r.top) / r.height) * 2);
    onMoveLight(lx, ly);
  };

  return (
    <section
      ref={stageRef}
      className={`R${isTransparent ? ' chk' : ''}`}
      id="pn"
      style={stageStyle}
    >
      <div
        id="bgl"
        hidden={!showBgImage}
        style={
          showBgImage
            ? {
                backgroundImage: `url("${bgImageUrl}")`,
                filter: `blur(${bgBlurPx}px)`,
              }
            : undefined
        }
      />

      <canvas
        ref={canvasRef}
        id="cv"
        title="Drag to orbit · scroll to zoom"
      />

      <div
        className="lsp"
        id="lsp"
        title="Drag to move the light"
        style={{
          left: `${(settings.lx + 1) * 50}%`,
          top: `${(1 - settings.ly) * 50}%`,
        }}
        onPointerDown={(e) => {
          lightDragging.current = true;
          e.currentTarget.setPointerCapture(e.pointerId);
          e.stopPropagation();
        }}
        onPointerMove={(e) => {
          if (lightDragging.current) updateLightFromPointer(e);
        }}
        onPointerUp={() => {
          lightDragging.current = false;
        }}
        onPointerCancel={() => {
          lightDragging.current = false;
        }}
      />

      <div className={`hint${hintHidden ? ' off' : ''}`}>
        Drag to orbit<span className="dk"> · scroll to zoom</span>
      </div>

      <div className="scw">
        <input
          ref={scrubberRef}
          type="range"
          id="scr"
          min={0}
          max={1000}
          defaultValue={0}
          aria-label="Animation time"
          onPointerDown={onScrubStart}
          onChange={(e) => onScrubChange(Number(e.target.value) / 1000)}
        />
      </div>

      <div className={`dropov${dropOverlayVisible ? ' on' : ''}`} id="dov">
        Drop image or video
      </div>

      <div className="tools">
        <button
          className="tb"
          id="npl"
          title="Play or pause (Space)"
          onClick={onTogglePlay}
        >
          {playing ? 'Pause' : 'Play'}
        </button>
        <button
          className="tb"
          id="nsw"
          title="Swap sides (S)"
          onClick={onSwapSides}
        >
          Swap sides
        </button>
        <button
          className="tb"
          id="nfs"
          title="Fullscreen (F)"
          onClick={onFullscreen}
        >
          Fullscreen
        </button>
        <button className="tb" id="nrs" onClick={onReset}>
          {resetLabel}
        </button>
      </div>

      <ExportOverlay state={exportOverlay} onCancel={onCancelExport} />

      <div className={`ts${toastVisible ? ' on' : ''}`} id="ts">
        {toastMessage}
      </div>
    </section>
  );
}
