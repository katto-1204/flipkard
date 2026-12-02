import type { CSSProperties } from 'react';
import type { ExportFormat, ThemeName } from '../types/studio';

interface HeaderBarProps {
  theme: ThemeName;
  fmt: ExportFormat;
  dur: number;
  fps: number;
  size: number;
  busy: boolean;
  exportProgress: number;
  resetLabel: string;
  onCycleTheme: () => void;
  onReset: () => void;
  onExport: () => void;
}

export function HeaderBar({
  theme,
  fmt,
  dur,
  fps,
  size,
  busy,
  exportProgress,
  resetLabel,
  onCycleTheme,
  onReset,
  onExport,
}: HeaderBarProps) {
  const themeLabel = `Theme: ${theme[0].toUpperCase()}${theme.slice(1)}`;

  const summaryBase =
    fmt === 'png'
      ? `PNG, ${Math.max(1080, size)} px still`
      : fmt === 'html'
      ? 'HTML, embeddable page'
      : fmt === 'gif'
      ? `GIF, ${Math.max(
          1,
          Math.round((dur * 100) / Math.max(2, Math.round(100 / fps)))
        )} frames at ${Math.min(size, 720)} px (GIF max)`
      : `${fmt.toUpperCase()}, ${Math.round(dur * fps)} frames at ${size} px`;

  const heavySuffix =
    size > 1440 && (fmt === 'apng' || fmt === 'zip') ? ' (heavy)' : '';

  const buttonLabel = busy
    ? 'Cancel'
    : fmt === 'html'
    ? 'Download HTML'
    : 'Download';

  const progressStyle = busy
    ? ({ '--p': `${exportProgress * 100}%` } as CSSProperties)
    : undefined;

  return (
    <>
      <div className="hrow">
        <div className="hl">
          <h1 aria-label="FlipKard">
            <span className="a">flip</span>
            <span className="b">kard</span>
          </h1>
        </div>
        <div className="hbt">
          <button
            className="ch"
            id="thm"
            title={themeLabel}
            aria-label="Switch theme"
            onClick={onCycleTheme}
          >
            <svg
              viewBox="0 0 24 24"
              width="18"
              height="18"
              aria-hidden="true"
              style={{ display: 'block' }}
            >
              <circle
                cx="12"
                cy="12"
                r="9"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
              />
              <path className="f" d="M12 3a9 9 0 0 1 0 18z" />
            </svg>
          </button>
          <button
            className="ch"
            id="nrs2"
            title="Reset card and settings"
            onClick={onReset}
          >
            {resetLabel}
          </button>
          <button
            className="pri"
            id="ex"
            style={progressStyle}
            onClick={onExport}
          >
            {buttonLabel}
          </button>
          <span className="nt" id="kn">
            {summaryBase}
            {heavySuffix}
          </span>
        </div>
      </div>
      <p className="sub">Flip any image or video into a 3D card.</p>
    </>
  );
}
