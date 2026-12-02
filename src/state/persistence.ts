import {
  BACKGROUNDS,
  CAMERA_PRESETS,
  DEFAULT_SETTINGS,
  FORMATS,
  HAS_WEBCODECS,
  LAYOUT_NAMES,
  MATERIALS,
  STORAGE_KEYS,
  THEMES,
  VALID_ASPECTS,
} from '../constants/studio';
import type {
  BackgroundName,
  CubicBezier,
  ExportBgMode,
  ExportFormat,
  MaterialName,
  SavedPreset,
  StudioSettings,
  ThemeName,
} from '../types/studio';

const HEX_COLOR = /^#[0-9a-f]{6}$/i;

export function loadInitialSettings(): StudioSettings {
  const next: StudioSettings = {
    ...DEFAULT_SETTINGS,
    an: [...DEFAULT_SETTINGS.an],
    cbz: [...DEFAULT_SETTINGS.cbz] as CubicBezier,
  };

  try {
    const rawX = localStorage.getItem(STORAGE_KEYS.extras);
    if (rawX) {
      const o = JSON.parse(rawX);
      if (o && typeof o === 'object') {
        if ('SHD' in o) next.shd = Boolean(o.SHD);
        if ('REF' in o) next.ref = Boolean(o.REF);
        if ('TILT' in o) next.tilt = Boolean(o.TILT);
        if (CAMERA_PRESETS[o.camP]) next.camP = o.camP;
        if (typeof o.fov === 'number' && o.fov >= 20 && o.fov <= 80) next.fov = o.fov;
        if (typeof o.LX === 'number' && Math.abs(o.LX) <= 1) next.lx = o.LX;
        if (typeof o.LY === 'number' && Math.abs(o.LY) <= 1) next.ly = o.LY;
        if (
          Array.isArray(o.CBZ) &&
          o.CBZ.length === 4 &&
          o.CBZ.every((v: unknown) => typeof v === 'number' && Number.isFinite(v))
        ) {
          next.cbz = [o.CBZ[0], o.CBZ[1], o.CBZ[2], o.CBZ[3]];
        }
        if (THEMES.includes(o.TH as ThemeName)) next.theme = o.TH as ThemeName;
        if (VALID_ASPECTS.includes(o.AS)) next.aspect = o.AS;
      }
    }
  } catch {
    // Ignore corrupted storage
  }

  try {
    const raw = localStorage.getItem(STORAGE_KEYS.settings);
    if (raw) {
      const o = JSON.parse(raw);
      if (
        o &&
        typeof o === 'object' &&
        MATERIALS[o.mat as MaterialName] &&
        LAYOUT_NAMES[o.lay] &&
        FORMATS.includes(o.fmt as ExportFormat)
      ) {
        if (typeof o.dur === 'number') next.dur = o.dur;
        if (typeof o.rot === 'number') next.rot = o.rot;
        if (typeof o.fps === 'number') next.fps = o.fps;
        next.mat = o.mat as MaterialName;
        next.lay = o.lay;
        next.fmt = o.fmt as ExportFormat;
        next.loop = Boolean(o.loop);
        if (typeof o.rad === 'number') next.rad = o.rad;
        if (typeof o.thick === 'number') next.thick = o.thick;
        if (typeof o.edge === 'string') next.edge = o.edge;
        if (typeof o.shine === 'number') next.shine = o.shine;
        next.rev = o.rev < 0 ? -1 : 1;
        if (typeof o.ez === 'number' && o.ez >= 0 && o.ez <= 9) next.ez = o.ez;
        if (typeof o.size === 'number') next.size = o.size;
        if (Array.isArray(o.an) && o.an.length) next.an = o.an.map(Number);
        if (typeof o.pj === 'string' && o.pj) next.fileName = o.pj;
        if (o.bgn === 'Custom' || o.bgn in BACKGROUNDS) next.bgn = o.bgn as BackgroundName;
        if (HEX_COLOR.test(o.bgc || '')) next.bgc = o.bgc;
        if (['t', 'w', 'b', 'c'].includes(o.xb)) next.xb = o.xb as ExportBgMode;
        if (HEX_COLOR.test(o.xcl || '')) next.xcl = o.xcl;
        if ([4e6, 8e6, 16e6].includes(o.vbr)) next.vbr = o.vbr;
        if (typeof o.xsc === 'number' && o.xsc >= 60 && o.xsc <= 120) next.xsc = o.xsc;
      }
    }
  } catch {
    // Ignore corrupted storage
  }

  if (!HAS_WEBCODECS && (next.fmt === 'mp4' || next.fmt === 'mov')) {
    next.fmt = 'apng';
  }

  return next;
}

export function persistSettings(s: StudioSettings): void {
  try {
    localStorage.setItem(
      STORAGE_KEYS.settings,
      JSON.stringify({
        dur: s.dur,
        rot: s.rot,
        fps: s.fps,
        an: s.an,
        mat: s.mat,
        lay: s.lay,
        fmt: s.fmt,
        loop: s.loop ? 1 : 0,
        rad: s.rad,
        thick: s.thick,
        edge: s.edge,
        shine: s.shine,
        rev: s.rev,
        ez: s.ez,
        size: s.size,
        bgn: s.bgn,
        bgc: s.bgc,
        xb: s.xb,
        xcl: s.xcl,
        vbr: s.vbr,
        xsc: s.xsc,
        pj: s.fileName,
      })
    );
  } catch {
    // Storage unavailable
  }

  try {
    localStorage.setItem(
      STORAGE_KEYS.extras,
      JSON.stringify({
        SHD: s.shd ? 1 : 0,
        REF: s.ref ? 1 : 0,
        TILT: s.tilt ? 1 : 0,
        camP: s.camP,
        fov: s.fov,
        LX: s.lx,
        LY: s.ly,
        CBZ: s.cbz,
        TH: s.theme,
        AS: s.aspect,
      })
    );
  } catch {
    // Storage unavailable
  }
}

export function loadPresets(): Record<string, SavedPreset> {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.presets);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

export function savePresets(presets: Record<string, SavedPreset>): boolean {
  try {
    localStorage.setItem(STORAGE_KEYS.presets, JSON.stringify(presets));
    return true;
  } catch {
    return false;
  }
}

export function snapshotPreset(s: StudioSettings): SavedPreset {
  return {
    an: [...s.an],
    mat: s.mat,
    lay: s.lay,
    dur: s.dur,
    rot: s.rot,
    loop: s.loop ? 1 : 0,
    rev: s.rev,
    ez: s.ez,
    rad: s.rad,
    thick: s.thick,
    shine: s.shine,
    edge: s.edge,
    bgn: s.bgn,
    bgc: s.bgc,
    AS: s.aspect,
    SHD: s.shd ? 1 : 0,
    REF: s.ref ? 1 : 0,
    TILT: s.tilt ? 1 : 0,
    camP: s.camP,
    fov: s.fov,
    LX: s.lx,
    LY: s.ly,
    CBZ: [...s.cbz] as CubicBezier,
    TH: s.theme,
  };
}

export function applyPresetToSettings(
  current: StudioSettings,
  o: SavedPreset
): StudioSettings {
  const next: StudioSettings = { ...current };
  if (MATERIALS[o.mat]) next.mat = o.mat;
  next.an = Array.isArray(o.an) && o.an.length ? o.an.map(Number) : [0];
  if (LAYOUT_NAMES[o.lay]) next.lay = o.lay;
  if (typeof o.dur === 'number') next.dur = o.dur;
  if (typeof o.rot === 'number') next.rot = o.rot;
  if ('loop' in o) next.loop = Boolean(o.loop);
  if (o.rev === 1 || o.rev === -1) next.rev = o.rev;
  if (typeof o.ez === 'number' && o.ez >= 0 && o.ez <= 9) next.ez = o.ez;
  if (typeof o.rad === 'number') next.rad = o.rad;
  if (typeof o.thick === 'number') next.thick = o.thick;
  if (typeof o.shine === 'number') next.shine = o.shine;
  if (typeof o.edge === 'string' && o.edge) next.edge = o.edge;

  if (o.bgn === 'Custom' || (o.bgn in BACKGROUNDS && o.bgn !== 'Image')) {
    next.bgn = o.bgn;
    if (o.bgc) next.bgc = o.bgc;
    const map: Partial<Record<BackgroundName, ExportBgMode>> = {
      Transparent: 't',
      White: 'w',
      Black: 'b',
      Custom: 'c',
    };
    const m = map[next.bgn];
    if (m) {
      next.xb = m;
      if (m === 'c') next.xcl = next.bgc;
    }
  }

  if (VALID_ASPECTS.includes(o.AS)) next.aspect = o.AS;
  next.shd = Boolean(o.SHD);
  next.ref = Boolean(o.REF);
  next.tilt = Boolean(o.TILT);
  if (CAMERA_PRESETS[o.camP]) next.camP = o.camP;
  if (typeof o.fov === 'number' && o.fov >= 20 && o.fov <= 80) next.fov = o.fov;
  if (typeof o.LX === 'number' && Math.abs(o.LX) <= 1) next.lx = o.LX;
  if (typeof o.LY === 'number' && Math.abs(o.LY) <= 1) next.ly = o.LY;
  if (
    Array.isArray(o.CBZ) &&
    o.CBZ.length === 4 &&
    o.CBZ.every((v) => typeof v === 'number' && Number.isFinite(v))
  ) {
    next.cbz = [o.CBZ[0], o.CBZ[1], o.CBZ[2], o.CBZ[3]];
  }
  if (THEMES.includes(o.TH)) next.theme = o.TH;
  return next;
}
