import { useState, type RefObject } from 'react';
import type { SideMediaInfo } from '../../types/studio';
import { isMediaFile } from '../../utils/media';

interface DropZoneProps {
  side: 0 | 1;
  info: SideMediaInfo;
  canvasRef: RefObject<HTMLCanvasElement | null>;
  onPick: (side: 0 | 1) => void;
  onDropFile: (file: File, side: 0 | 1) => void;
  onRemove: (side: 0 | 1) => void;
  onInvalidDrop: () => void;
}

export function DropZone({
  side,
  info,
  canvasRef,
  onPick,
  onDropFile,
  onRemove,
  onInvalidDrop,
}: DropZoneProps) {
  const [dragOver, setDragOver] = useState(false);

  const label = side === 0 ? 'Front' : 'Back';
  const badge = `${label}${info.hasMedia && info.fileName ? `: ${info.fileName}` : ''}`;

  const className = [
    'dz',
    info.hasMedia ? 'has' : '',
    info.loading ? 'ld' : '',
    dragOver ? 'ov' : '',
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <div
      className={className}
      id={`d${side}`}
      title={
        side === 0
          ? 'Click, drop or paste an image or video for the front'
          : 'Click or drop an image or video for the back'
      }
      onClick={() => onPick(side)}
      onDragOver={(e) => {
        e.preventDefault();
        setDragOver(true);
      }}
      onDragLeave={() => setDragOver(false)}
      onDrop={(e) => {
        e.preventDefault();
        e.stopPropagation();
        setDragOver(false);
        const file = e.dataTransfer.files[0];
        if (file && isMediaFile(file)) {
          onDropFile(file, side);
        } else if (file) {
          onInvalidDrop();
        }
      }}
    >
      <em>{badge}</em>
      <button
        className="x"
        title="Remove"
        onClick={(e) => {
          e.stopPropagation();
          onRemove(side);
        }}
      >
        ×
      </button>
      <canvas ref={canvasRef} />
      <div className="ph">
        <i>↥</i>
        <b>{label} image or video</b>
        <small>{side === 0 ? 'Drop, paste or click' : 'Drop or click'}</small>
      </div>
    </div>
  );
}
