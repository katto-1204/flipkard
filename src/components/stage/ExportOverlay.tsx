import type { ExportOverlayState } from '../../types/studio';

interface ExportOverlayProps {
  state: ExportOverlayState;
  onCancel: () => void;
}

const CIRCUMFERENCE = 326.7;

export function ExportOverlay({ state, onCancel }: ExportOverlayProps) {
  const pct = Math.round(state.progress * 100);
  const dashOffset = CIRCUMFERENCE * (1 - state.progress);

  return (
    <div
      className={`xo${state.done ? ' done' : ''}`}
      id="xo"
      hidden={!state.visible}
    >
      <div className="xc">
        <div className="rw">
          <svg className="rg" viewBox="0 0 120 120">
            <defs>
              <linearGradient id="gx" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0" stopColor="#6e6e6e" />
                <stop offset="1" stopColor="#000" />
              </linearGradient>
            </defs>
            <circle className="rb" cx="60" cy="60" r="52" />
            <circle
              className="rf"
              id="rf"
              cx="60"
              cy="60"
              r="52"
              style={{ strokeDashoffset: dashOffset }}
            />
          </svg>
          <div className="xn">
            <b id="xp">{pct}</b>
            <small>%</small>
            <i className="xk">✓</i>
          </div>
        </div>
        <div className="xt" id="xt">
          {state.title}
        </div>
        <div className="xs" id="xs">
          {state.subtitle}
        </div>
        <button className="ch" id="xc" onClick={onCancel}>
          Cancel
        </button>
      </div>
    </div>
  );
}
