import {
  EXPORT_BG_OPTIONS,
  FORMAT_DESCRIPTIONS,
  FORMAT_EXT,
  FORMATS,
  FRAME_RATES,
  HAS_WEBCODECS,
  SIZES,
  VIDEO_QUALITY_OPTIONS,
} from '../../constants/studio';
import type { BackgroundName, ExportBgMode, StudioSettings } from '../../types/studio';

interface FormatTabProps {
  hidden: boolean;
  settings: StudioSettings;
  hasBgImage: boolean;
  copyingEmbed: boolean;
  onUpdate: (patch: Partial<StudioSettings>) => void;
  onPickBgImage: () => void;
  onCopyEmbed: () => void;
}

export function FormatTab({
  hidden,
  settings,
  hasBgImage,
  copyingEmbed,
  onUpdate,
  onPickBgImage,
  onCopyEmbed,
}: FormatTabProps) {
  const isHtml = settings.fmt === 'html';
  const isPng = settings.fmt === 'png';
  const isVideoFmt = ['webm', 'mp4', 'mov'].includes(settings.fmt);

  const selectExportBg = (mode: ExportBgMode) => {
    if (mode === 'i') {
      if (hasBgImage) {
        onUpdate({ xb: 'i', bgn: 'Image' });
      } else {
        onPickBgImage();
      }
      return;
    }
    const bgMap: Record<Exclude<ExportBgMode, 'i'>, BackgroundName> = {
      t: 'Transparent',
      w: 'White',
      b: 'Black',
      c: 'Custom',
    };
    const nextBgn = bgMap[mode];
    onUpdate(
      mode === 'c'
        ? { xb: mode, bgn: nextBgn, bgc: settings.xcl }
        : { xb: mode, bgn: nextBgn }
    );
  };

  return (
    <div className="pane" id="p-exp" hidden={hidden}>
      <div className="grp">
        <label>Format</label>
        <div id="fm">
          {FORMATS.map((fmt) => {
            const disabled = !HAS_WEBCODECS && (fmt === 'mp4' || fmt === 'mov');
            return (
              <button
                key={fmt}
                className={`ch${settings.fmt === fmt ? ' on' : ''}`}
                disabled={disabled}
                title={disabled ? 'Needs Chrome, Edge or Safari 16.4+' : undefined}
                onClick={() => onUpdate({ fmt })}
              >
                {fmt.toUpperCase()}
              </button>
            );
          })}
        </div>
        <p className="nt" id="fn">
          {FORMAT_DESCRIPTIONS[settings.fmt]}
        </p>
      </div>

      <div className="grp" id="szg" hidden={isHtml}>
        <label>Size</label>
        <div id="sz">
          {SIZES.map((s) => (
            <button
              key={s}
              className={`ch${settings.size === s ? ' on' : ''}`}
              onClick={() => onUpdate({ size: s })}
            >
              {s} px
            </button>
          ))}
        </div>
      </div>

      <div className="grp" id="fgr" hidden={isPng || isHtml}>
        <label>Frame rate</label>
        <div id="fr">
          {FRAME_RATES.map((fps) => (
            <button
              key={fps}
              className={`ch${settings.fps === fps ? ' on' : ''}`}
              onClick={() => onUpdate({ fps })}
            >
              {fps} fps
            </button>
          ))}
        </div>
      </div>

      <div className="grp" id="xqg" hidden={!isVideoFmt}>
        <label>Video quality</label>
        <div id="xq">
          {VIDEO_QUALITY_OPTIONS.map(([vbr, label]) => (
            <button
              key={label}
              className={`ch${settings.vbr === vbr ? ' on' : ''}`}
              onClick={() => onUpdate({ vbr })}
            >
              {label}
            </button>
          ))}
        </div>
        <p className="nt">Higher bitrate, bigger file.</p>
      </div>

      <div className="grp" id="xbg-g" hidden={isHtml}>
        <label>Background</label>
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            gap: '8px',
            alignItems: 'center',
          }}
        >
          <div id="xbg">
            {EXPORT_BG_OPTIONS.map(([mode, label]) => (
              <button
                key={mode}
                className={`ch${settings.xb === mode ? ' on' : ''}`}
                onClick={() => selectExportBg(mode)}
              >
                {label}
              </button>
            ))}
          </div>
          <input
            type="color"
            id="xbc"
            aria-label="Custom export background"
            hidden={settings.xb !== 'c'}
            value={settings.xcl}
            onChange={(e) =>
              onUpdate({
                xcl: e.target.value,
                xb: 'c',
                bgc: e.target.value,
                bgn: 'Custom',
              })
            }
            style={{
              width: '36px',
              height: '30px',
              padding: 0,
              border: 0,
              background: 0,
              cursor: 'pointer',
            }}
          />
        </div>
        <p className="nt">
          Flat colors and images bake into every frame. Gradients are preview
          only. Set image blur in the Card tab.
        </p>
      </div>

      <div className="rw2">
        <div className="grp" id="xsg" hidden={isHtml}>
          <label>Framing</label>
          <div className="sr">
            <label>Card scale</label>
            <input
              type="range"
              id="xsc"
              min={60}
              max={120}
              step={5}
              value={settings.xsc}
              onChange={(e) => onUpdate({ xsc: Number(e.target.value) })}
            />
            <span id="xsv">{settings.xsc}%</span>
          </div>
          <p className="nt">
            How much of the frame the card fills. Stage preview follows.
          </p>
        </div>

        <div className="grp">
          <label>File name</label>
          <div className="fnw">
            <input
              className="in"
              id="pj"
              spellCheck={false}
              maxLength={60}
              aria-label="File name"
              value={settings.fileName}
              onChange={(e) => onUpdate({ fileName: e.target.value })}
            />
            <span className="nt" id="fext">
              {FORMAT_EXT[settings.fmt]}
            </span>
          </div>
        </div>
      </div>

      <div className="hx" id="hx" hidden={!isHtml}>
        <label className="tg" style={{ margin: 0 }}>
          <input
            type="checkbox"
            id="hd"
            checked={settings.htmlDrag}
            onChange={(e) => onUpdate({ htmlDrag: e.target.checked })}
          />
          <span />
          Let visitors drag to rotate
        </label>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <label className="tg" style={{ margin: 0 }}>
            <input
              type="checkbox"
              id="hb"
              checked={settings.htmlSolidBg}
              onChange={(e) => onUpdate({ htmlSolidBg: e.target.checked })}
            />
            <span />
            Solid background
          </label>
          <input
            type="color"
            id="hc"
            value={settings.htmlBgColor}
            onChange={(e) => onUpdate({ htmlBgColor: e.target.value })}
            style={{
              width: '36px',
              height: '26px',
              padding: 0,
              border: 0,
              background: 0,
              cursor: 'pointer',
            }}
          />
        </div>
        <div>
          <button
            className="ch"
            id="cp"
            disabled={copyingEmbed}
            onClick={onCopyEmbed}
          >
            Copy embed code
          </button>
        </div>
        <p className="nt">
          Paste the code where the card should appear. Cards with video can’t be
          pasted inline, so upload the HTML file and the code will point to it.
        </p>
      </div>
    </div>
  );
}
