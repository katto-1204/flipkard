export type TabKey = 'img' | 'mot' | 'exp';

export type MaterialName = 'Original' | 'Matte' | 'Glossy' | 'Metal' | 'Holo';

export type LayoutName = 'Single' | 'Duo' | 'Overlap' | 'Fan';

export type ExportFormat = 'mp4' | 'mov' | 'webm' | 'apng' | 'gif' | 'zip' | 'png' | 'html';

export type ExportBgMode = 't' | 'w' | 'b' | 'c' | 'i';

export type ThemeName = 'mono' | 'blue' | 'orange';

export type BackgroundName =
  | 'Studio'
  | 'Paper'
  | 'Black'
  | 'White'
  | 'Ocean'
  | 'Sunset'
  | 'Aurora'
  | 'Midnight'
  | 'Mint'
  | 'Sand'
  | 'Transparent'
  | 'Custom'
  | 'Image';

export type CubicBezier = [number, number, number, number];

export type MediaElement = HTMLImageElement | HTMLVideoElement | (HTMLCanvasElement & { dm?: number });

export interface StudioSettings {
  // Motion & timing
  dur: number;
  rot: number;
  fps: number;
  an: number[];
  loop: boolean;
  rev: 1 | -1;
  ez: number;
  cbz: CubicBezier;

  // Card appearance
  mat: MaterialName;
  lay: number;
  rad: number;
  thick: number;
  edge: string;
  shine: number;
  aspect: number;

  // Stage & lighting
  bgn: BackgroundName;
  bgc: string;
  bgBlur: number;
  shd: boolean;
  ref: boolean;
  tilt: boolean;
  camP: number;
  fov: number;
  lx: number;
  ly: number;

  // Export
  fmt: ExportFormat;
  size: number;
  xb: ExportBgMode;
  xcl: string;
  vbr: number;
  xsc: number;
  fileName: string;
  htmlDrag: boolean;
  htmlSolidBg: boolean;
  htmlBgColor: string;

  // Theme
  theme: ThemeName;
}

export interface SavedPreset {
  an: number[];
  mat: MaterialName;
  lay: number;
  dur: number;
  rot: number;
  loop: boolean | number;
  rev: 1 | -1;
  ez: number;
  rad: number;
  thick: number;
  shine: number;
  edge: string;
  bgn: BackgroundName;
  bgc: string;
  AS: number;
  SHD: boolean | number;
  REF: boolean | number;
  TILT: boolean | number;
  camP: number;
  fov: number;
  LX: number;
  LY: number;
  CBZ: CubicBezier;
  TH: ThemeName;
}

export interface ExportOverlayState {
  visible: boolean;
  done: boolean;
  progress: number;
  title: string;
  subtitle: string;
}

export interface SideMediaInfo {
  hasMedia: boolean;
  isDemo: boolean;
  fileName: string | null;
  loading: boolean;
}
