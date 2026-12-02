import type { RefObject } from 'react';
import {
  ASPECT_OPTIONS,
  BACKGROUND_NAMES,
  BACKGROUNDS,
  CAMERA_PRESET_OPTIONS,
  CHECKER_BG,
  MATERIAL_DESCRIPTIONS,
  MATERIAL_NAMES,
  RAINBOW_BG,
} from '../../constants/studio';
import type {
  BackgroundName,
  ExportBgMode,
  SideMediaInfo,
  StudioSettings,
} from '../../types/studio';
import { DropZone } from './DropZone';

interface CardTabProps {
  hidden: boolean;
  settings: StudioSettings;
  sides: [SideMediaInfo, SideMediaInfo];
  frontCanvasRef: RefObject<HTMLCanvasElement | null>;
  backCanvasRef: RefObject<HTMLCanvasElement | null>;
  bgImageUrl: string;
  canUseGyro: boolean;
  onUpdate: (patch: Partial<StudioSettings>) => void;
  onPickSide: (side: 0 | 1) => void;
  onDropSide: (file: File, side: 0 | 1) => void;
  onRemoveSide: (side: 0 | 1) => void;
  onInvalidDrop: () => void;
  onPickBgImage: () => void;
  onEnableGyro: () => void;
}

export function CardTab({
  hidden,
  settings,
  sides,
  frontCanvasRef,
  backCanvasRef,
  bgImageUrl,
  canUseGyro,
  onUpdate,
  onPickSide,
  onDropSide,
  onRemoveSide,
  onInvalidDrop,
  onPickBgImage,
  onEnableGyro,
}: CardTabProps) {
  const selectPresetBg = (bgName: Exclude<BackgroundName, 'Custom' | 'Image'>) => {
    const map: Partial<Record<BackgroundName, ExportBgMode>> = {
      Transparent: 't',
      White: 'w',
      Black: 'b',
    };
    const nextXb = map[bgName];
    onUpdate(nextXb ? { bgn: bgName, xb: nextXb } : { bgn: bgName });
  };

  return (
    <div className="pane" id="p-img" hidden={hidden}>
      <div className="dzs">
        <DropZone
          side={0}
          info={sides[0]}
          canvasRef={frontCanvasRef}
          onPick={onPickSide}
          onDropFile={onDropSide}
          onRemove={onRemoveSide}
          onInvalidDrop={onInvalidDrop}
        />
        <DropZone
          side={1}
          info={sides[1]}
          canvasRef={backCanvasRef}
          onPick={onPickSide}
          onDropFile={onDropSide}
          onRemove={onRemoveSide}
          onInvalidDrop={onInvalidDrop}
        />
      </div>

      <div className="grp">
        <label>Finish</label>
        <div id="chs">
          {MATERIAL_NAMES.map((name) => (
            <button
              key={name}
              className={`ch${settings.mat === name ? ' on' : ''}`}
              onClick={() => onUpdate({ mat: name })}
            >
              {name}
            </button>
          ))}
        </div>
        <p className="nt" id="fdn">
          {MATERIAL_DESCRIPTIONS[settings.mat]}
        </p>
      </div>

      <div className="grp">
        <label>Fine tune</label>
        <div id="sls">
          <div className="sr">
            <label>Roundness</label>
            <input
              type="range"
              min={0}
              max={16}
              step={1}
              value={Math.round(settings.rad * 100)}
              onChange={(e) => onUpdate({ rad: Number(e.target.value) / 100 })}
            />
            <span>{Math.round(settings.rad * 100)}%</span>
          </div>
          <div className="sr">
            <label>Thickness</label>
            <input
              type="range"
              min={4}
              max={30}
              step={1}
              value={Math.round(settings.thick * 500)}
              onChange={(e) => onUpdate({ thick: Number(e.target.value) / 500 })}
            />
            <span>{Math.round(settings.thick * 500)}</span>
          </div>
          <div className="sr">
            <label>Shine</label>
            <input
              type="range"
              min={0}
              max={200}
              step={5}
              value={Math.round(settings.shine * 100)}
              onChange={(e) => onUpdate({ shine: Number(e.target.value) / 100 })}
            />
            <span>{Math.round(settings.shine * 100)}%</span>
          </div>
          <div className="sr">
            <label>Edge color</label>
            <span>
              <input
                type="color"
                id="ec"
                value={settings.edge}
                onChange={(e) => onUpdate({ edge: e.target.value })}
              />
            </span>
            <span />
          </div>
        </div>
      </div>

      <div className="grp bg">
        <label>Background</label>
        <div id="bgs">
          {BACKGROUND_NAMES.map((k) => (
            <button
              key={k}
              className={`bgb${settings.bgn === k ? ' on' : ''}`}
              title={k}
              onClick={() => selectPresetBg(k)}
            >
              <i style={{ background: k === 'Transparent' ? CHECKER_BG : BACKGROUNDS[k][0] }} />
              <span>{k}</span>
            </button>
          ))}

          <label
            className={`bgb${settings.bgn === 'Custom' ? ' on' : ''}`}
            title="Custom color"
            onClick={() => {
              if (settings.bgn !== 'Custom') {
                onUpdate({ bgn: 'Custom', xb: 'c', xcl: settings.bgc });
              }
            }}
          >
            <i
              id="bgci"
              style={{
                background: settings.bgn === 'Custom' ? settings.bgc : RAINBOW_BG,
              }}
            />
            <span>Custom</span>
            <input
              type="color"
              id="bgc"
              aria-label="Custom background color"
              value={settings.bgc}
              onChange={(e) =>
                onUpdate({
                  bgc: e.target.value,
                  bgn: 'Custom',
                  xb: 'c',
                  xcl: e.target.value,
                })
              }
            />
          </label>

          <button
            className={`bgb${settings.bgn === 'Image' ? ' on' : ''}`}
            title="Image background"
            onClick={() => {
              if (bgImageUrl && settings.bgn !== 'Image') {
                onUpdate({ bgn: 'Image', xb: 'i' });
              } else {
                onPickBgImage();
              }
            }}
          >
            <i
              id="bgii"
              style={
                bgImageUrl ? { backgroundImage: `url("${bgImageUrl}")` } : undefined
              }
            >
              {bgImageUrl ? '' : '↥'}
            </i>
            <span>Image</span>
          </button>
        </div>

        <div
          className="sr"
          id="bgbr"
          hidden={settings.bgn !== 'Image'}
          style={{ margin: '14px 0 0' }}
        >
          <label>Blur</label>
          <input
            type="range"
            id="bgb"
            min={0}
            max={60}
            value={settings.bgBlur}
            onChange={(e) => onUpdate({ bgBlur: Number(e.target.value) })}
          />
          <span id="bgbv">{settings.bgBlur}</span>
        </div>

        <p className="nt">
          Flat colors and images bake into exports. Gradients are stage only.
          Image blur is set here.
        </p>
      </div>

      <div className="grp">
        <label>Aspect</label>
        <div id="asp">
          {ASPECT_OPTIONS.map(([val, label]) => (
            <button
              key={label}
              className={`ch${settings.aspect === val ? ' on' : ''}`}
              onClick={() => onUpdate({ aspect: val })}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      <div className="grp">
        <label>Stage</label>
        <div
          className="fnw"
          style={{ flexWrap: 'wrap', gap: '14px', marginBottom: '14px' }}
        >
          <label className="tg">
            <input
              type="checkbox"
              id="shd"
              checked={settings.shd}
              onChange={(e) => onUpdate({ shd: e.target.checked })}
            />
            <span />
            Ground shadow
          </label>
          <label className="tg">
            <input
              type="checkbox"
              id="rfl"
              checked={settings.ref}
              onChange={(e) => onUpdate({ ref: e.target.checked })}
            />
            <span />
            Reflection
          </label>
          <label className="tg">
            <input
              type="checkbox"
              id="tlt"
              checked={settings.tilt}
              onChange={(e) => onUpdate({ tilt: e.target.checked })}
            />
            <span />
            Hover tilt
          </label>
        </div>

        <div id="cps" style={{ marginBottom: '14px' }}>
          {CAMERA_PRESET_OPTIONS.map(([val, label]) => (
            <button
              key={label}
              className={`ch${settings.camP === val ? ' on' : ''}`}
              onClick={() => onUpdate({ camP: val })}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="sr">
          <label>Field of view</label>
          <input
            type="range"
            id="fov"
            min={20}
            max={80}
            value={settings.fov}
            onChange={(e) => onUpdate({ fov: Number(e.target.value) })}
          />
          <span id="fovv">{Math.round(settings.fov)}°</span>
        </div>

        <button
          className="ch"
          id="gyb"
          hidden={!canUseGyro}
          style={{ marginTop: '12px' }}
          onClick={onEnableGyro}
        >
          Enable phone tilt
        </button>

        <p className="nt">Drag the glowing dot on the stage to move the light.</p>
      </div>
    </div>
  );
}
