import { useRef, type PointerEvent } from 'react';
import type { CubicBezier } from '../../types/studio';

interface CurveEditorProps {
  value: CubicBezier;
  onChange: (next: CubicBezier) => void;
}

const toX = (x: number) => 30 + x * 140;
const toY = (y: number) => 150 - y * 100;

export function CurveEditor({ value, onChange }: CurveEditorProps) {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const draggingHandle = useRef<0 | 1 | null>(null);

  const [a, b, c, d] = value;

  const handlePointerDown = (index: 0 | 1) => (e: PointerEvent<SVGCircleElement>) => {
    draggingHandle.current = index;
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: PointerEvent<SVGCircleElement>) => {
    const idx = draggingHandle.current;
    if (idx === null || !svgRef.current) return;
    const rect = svgRef.current.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 200;
    const y = ((e.clientY - rect.top) / rect.height) * 200;
    const next: CubicBezier = [...value];
    next[idx * 2] = Math.max(0, Math.min(1, (x - 30) / 140));
    next[idx * 2 + 1] = Math.max(-0.5, Math.min(1.5, (150 - y) / 100));
    onChange(next);
  };

  const handlePointerUp = () => {
    draggingHandle.current = null;
  };

  return (
    <>
      <svg
        ref={svgRef}
        id="cve"
        viewBox="0 0 200 200"
        style={{
          width: '100%',
          maxWidth: '260px',
          touchAction: 'none',
          background: '#e7e7ec',
          borderRadius: '14px',
          boxShadow: 'var(--sink)',
        }}
      >
        <path
          d="M30 150H170M30 50H170"
          stroke="#c4c4cc"
          strokeDasharray="3 4"
          fill="none"
        />
        <path
          id="cvl"
          d={`M30 150L${toX(a)} ${toY(b)}M170 50L${toX(c)} ${toY(d)}`}
          stroke="#999"
          strokeWidth="1.5"
          fill="none"
        />
        <path
          id="cvp"
          d={`M30 150C${toX(a)} ${toY(b)} ${toX(c)} ${toY(d)} 170 50`}
          fill="none"
          stroke="#111"
          strokeWidth="3"
          strokeLinecap="round"
        />
        <circle
          id="h0"
          r="9"
          cx={toX(a)}
          cy={toY(b)}
          onPointerDown={handlePointerDown(0)}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
        />
        <circle
          id="h1"
          r="9"
          cx={toX(c)}
          cy={toY(d)}
          onPointerDown={handlePointerDown(1)}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
        />
      </svg>
      <p className="nt" id="cvn">
        cubic-bezier({value.map((v) => v.toFixed(2)).join(', ')})
      </p>
    </>
  );
}
