import { useState } from 'react';
import {
  ANIMATIONS,
  BUILTIN_PRESETS,
  DURATIONS,
  EASING_OPTIONS,
  LAYOUT_NAMES,
  ROTATIONS,
} from '../../constants/studio';
import type { CubicBezier, SavedPreset, StudioSettings } from '../../types/studio';
import { CurveEditor } from './CurveEditor';

interface MotionTabProps {
  hidden: boolean;
  settings: StudioSettings;
  savedPresets: Record<string, SavedPreset>;
  onUpdate: (patch: Partial<StudioSettings>) => void;
  onToggleMotion: (index: number) => void;
  onApplyBuiltinPreset: (name: string) => void;
  onSavePreset: (name: string) => boolean;
  onLoadPreset: (name: string) => void;
  onDeletePreset: (name: string) => void;
}

function nextInCycle<T>(list: readonly T[], current: T): T {
  const idx = list.indexOf(current);
  return list[(idx + 1) % list.length];
}

export function MotionTab({
  hidden,
  settings,
  savedPresets,
  onUpdate,
  onToggleMotion,
  onApplyBuiltinPreset,
  onSavePreset,
  onLoadPreset,
  onDeletePreset,
}: MotionTabProps) {
  const [presetName, setPresetName] = useState('');

  const handleSave = () => {
    const trimmed = presetName.trim().slice(0, 24);
    if (onSavePreset(trimmed)) {
      setPresetName('');
    }
  };

  const presetKeys = Object.keys(savedPresets);

  return (
    <div className="pane" id="p-mot" hidden={hidden}>
      <div className="grp">
        <label>Motion · tap several to combine them</label>
        <div id="md">
          {ANIMATIONS.map((label, idx) => (
            <button
              key={label}
              className={`ch${settings.an.includes(idx) ? ' on' : ''}`}
              onClick={() => onToggleMotion(idx)}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      <div className="grp">
        <label>Presets</label>
        <div id="prs">
          {Object.keys(BUILTIN_PRESETS).map((name) => (
            <button
              key={name}
              className="ch"
              onClick={() => onApplyBuiltinPreset(name)}
            >
              {name}
            </button>
          ))}
        </div>
      </div>

      <div className="grp">
        <label>Layout</label>
        <div id="lys">
          {LAYOUT_NAMES.map((name, idx) => (
            <button
              key={name}
              className={`ch${settings.lay === idx ? ' on' : ''}`}
              onClick={() => onUpdate({ lay: idx })}
            >
              {name}
            </button>
          ))}
        </div>
      </div>

      <div className="grp">
        <label>Easing</label>
        <div id="ezs">
          {EASING_OPTIONS.map(([idx, label]) => (
            <button
              key={label}
              className={`ch${settings.ez === idx ? ' on' : ''}`}
              onClick={() => onUpdate({ ez: idx })}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      <div className="grp">
        <label>Custom curve · drag handles</label>
        <CurveEditor
          value={settings.cbz}
          onChange={(cbz: CubicBezier) => onUpdate({ cbz, ez: 9 })}
        />
      </div>

      <div className="grp">
        <label>My presets</label>
        <div className="fnw" style={{ marginBottom: '12px' }}>
          <input
            className="in"
            id="mpn"
            placeholder="Name this look"
            maxLength={24}
            spellCheck={false}
            value={presetName}
            onChange={(e) => setPresetName(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') handleSave();
            }}
          />
          <button className="ch" id="mpb" onClick={handleSave}>
            Save
          </button>
        </div>
        <div id="mps">
          {presetKeys.length === 0 ? (
            <p className="nt">No saved looks yet.</p>
          ) : (
            presetKeys.map((name) => (
              <span key={name} className="mpi">
                <button className="ch" onClick={() => onLoadPreset(name)}>
                  {name}
                </button>
                <button
                  className="ch"
                  title={`Delete ${name}`}
                  aria-label={`Delete ${name}`}
                  onClick={() => onDeletePreset(name)}
                >
                  ×
                </button>
              </span>
            ))
          )}
        </div>
      </div>

      <div className="grp">
        <label>Timing</label>
        <div className="stats">
          <button
            className="st"
            id="s1"
            title="Change duration"
            onClick={() => onUpdate({ dur: nextInCycle(DURATIONS, settings.dur) })}
          >
            <div className="ic">
              <i />
              <i>◷</i>
            </div>
            <div className="v">
              <b id="v1">{settings.dur.toFixed(1)}s</b>
              <span>Duration</span>
            </div>
          </button>

          <button
            className="st"
            id="s2"
            title="Change rotation"
            onClick={() => onUpdate({ rot: nextInCycle(ROTATIONS, settings.rot) })}
          >
            <div className="ic">
              <i />
              <i>↻</i>
            </div>
            <div className="v">
              <b id="v2">{settings.rot}°</b>
              <span>Rotation</span>
            </div>
          </button>

          <button
            className={`ch${settings.loop ? ' on' : ''}`}
            id="lp"
            onClick={() => onUpdate({ loop: !settings.loop })}
          >
            Loop
          </button>

          <button
            className={`ch${settings.rev < 0 ? ' on' : ''}`}
            id="rv"
            onClick={() => onUpdate({ rev: settings.rev < 0 ? 1 : -1 })}
          >
            Reverse
          </button>
        </div>
      </div>
    </div>
  );
}
