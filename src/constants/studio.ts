import type {
  BackgroundName,
  ExportBgMode,
  ExportFormat,
  LayoutName,
  MaterialName,
  StudioSettings,
  ThemeName,
} from '../types/studio';

export const ANIMATIONS = [
  'Horizontal flip',
  'Vertical flip',
  'Diagonal flip',
  'Gentle float',
  'Pendulum swing',
] as const;

export const FORMATS: ExportFormat[] = [
  'mp4',
  'mov',
  'webm',
  'apng',
  'gif',
  'zip',
  'png',
  'html',
];

export const FORMAT_EXT: Record<ExportFormat, string> = {
  mp4: '.mp4',
  mov: '.mov',
  webm: '.webm',
  gif: '.gif',
  apng: '-animated.png',
  zip: '-frames.zip',
  png: '.png',
  html: '.html',
};

// [roughness, metalness, clearcoat, clearcoatRoughness, isHolo]
export const MATERIALS: Record<MaterialName, [number, number, number, number, number]> = {
  Original: [0.4, 0, 0.25, 0.35, 0],
  Matte: [0.9, 0, 0, 0, 0],
  Glossy: [0.15, 0, 1, 0.12, 0],
  Metal: [0.3, 0.8, 0.3, 0.35, 0],
  Holo: [0.22, 0.5, 0.6, 0.2, 1],
};

export const MATERIAL_NAMES = Object.keys(MATERIALS) as MaterialName[];

export const MATERIAL_DESCRIPTIONS: Record<MaterialName, string> = {
  Original: 'Soft satin coating that keeps your artwork true.',
  Matte: 'Flat paper feel with no reflections.',
  Glossy: 'Mirror-clear coat with sharp highlights.',
  Metal: 'Foil-like shine with a metallic tint.',
  Holo: 'Rainbow reflections that shift as the card turns.',
};

export const FORMAT_DESCRIPTIONS: Record<ExportFormat, string> = {
  mp4: 'H.264 video. Rendered frame by frame, so it is smooth on any computer. Plays everywhere. No transparency, transparent turns black.',
  mov: 'QuickTime MOV (H.264). Rendered frame by frame. Opens in Final Cut, Premiere, iPhone. No transparency.',
  webm: 'Video with transparency in Chrome and Edge. Rendered frame by frame, smooth.',
  gif: 'Animated GIF. Plays and shares anywhere. 256 colors, max 720 px. Transparent bg works with hard edges, so shadow and reflection are skipped.',
  apng: 'Animated PNG with true transparency. Plays in browsers.',
  zip: 'Every frame as a transparent PNG. Works everywhere.',
  png: 'One high-resolution still with a transparent background.',
  html: 'One HTML file with the card built in. Paste it into any page with an iframe.',
};

// [xOffsetFactor, yOffset, zOffset, zRotation]
export const LAYOUTS: Record<LayoutName, [number, number, number, number][]> = {
  Single: [[0, 0, 0, 0]],
  Duo: [
    [-0.6, 0, 0, -0.04],
    [0.6, 0, 0, 0.04],
  ],
  Overlap: [
    [-0.28, 0.15, -0.1, -0.08],
    [0.28, -0.15, 0.1, 0.08],
  ],
  Fan: [
    [-0.55, -0.1, -0.2, 0.2],
    [0, 0.08, 0, 0],
    [0.55, -0.1, -0.2, -0.2],
  ],
};

export const LAYOUT_NAMES = Object.keys(LAYOUTS) as LayoutName[];

export const EASING_OPTIONS: [number, string][] = [
  [0, 'Smooth'],
  [1, 'Linear'],
  [2, 'Overshoot'],
  [3, 'Ease in'],
  [4, 'Ease out'],
  [5, 'Bounce'],
  [6, 'Elastic'],
  [7, 'Wind-up'],
  [8, 'Steps'],
  [9, 'Custom'],
];

export const BUILTIN_PRESETS: Record<
  string,
  { an: number[]; mat: MaterialName; lay: number; dur: number; rot: number }
> = {
  Showcase: { an: [0], mat: 'Glossy', lay: 0, dur: 3, rot: 360 },
  Hologram: { an: [0, 3], mat: 'Holo', lay: 0, dur: 4, rot: 360 },
  Pendulum: { an: [4], mat: 'Matte', lay: 0, dur: 4, rot: 360 },
  'Duo spin': { an: [0], mat: 'Metal', lay: 1, dur: 4, rot: 360 },
  'Fan deck': { an: [3], mat: 'Original', lay: 3, dur: 6, rot: 360 },
  Tumble: { an: [2], mat: 'Glossy', lay: 2, dur: 4, rot: 720 },
};

export const BACKGROUNDS: Record<
  Exclude<BackgroundName, 'Custom' | 'Image'>,
  [string, string]
> = {
  Studio: [
    'radial-gradient(45% 40% at 50% 48%,rgba(255,255,255,.3),transparent 72%),radial-gradient(70% 55% at 15% 100%,#555,transparent 70%),linear-gradient(140deg,#000,#1d1d1d 50%,#3b3b3b)',
    'rgba(255,255,255,.09)',
  ],
  Paper: [
    'radial-gradient(50% 45% at 50% 48%,#fff,transparent 75%),linear-gradient(160deg,#ececf0,#d3d3db)',
    'rgba(0,0,0,.1)',
  ],
  Black: ['#000', 'rgba(255,255,255,.08)'],
  White: ['#fff', 'rgba(0,0,0,.1)'],
  Ocean: [
    'radial-gradient(45% 40% at 50% 48%,rgba(160,230,255,.75),transparent 72%),radial-gradient(70% 55% at 15% 100%,#5ab8ff,transparent 70%),linear-gradient(140deg,#1a3fd0,#2d6bf0 50%,#3fa9f5)',
    'rgba(255,255,255,.14)',
  ],
  Sunset: [
    'radial-gradient(50% 45% at 50% 50%,rgba(255,220,160,.55),transparent 72%),linear-gradient(160deg,#ff7a45,#e8437a 50%,#5b2bbf)',
    'rgba(255,255,255,.14)',
  ],
  Aurora: [
    'radial-gradient(60% 50% at 20% 20%,rgba(80,255,190,.42),transparent 65%),radial-gradient(60% 55% at 85% 80%,rgba(140,90,255,.5),transparent 65%),linear-gradient(160deg,#06141f,#0b2a3a)',
    'rgba(255,255,255,.08)',
  ],
  Midnight: [
    'radial-gradient(50% 45% at 50% 48%,rgba(90,110,220,.38),transparent 72%),linear-gradient(160deg,#080b24,#111845 55%,#1d1f66)',
    'rgba(255,255,255,.09)',
  ],
  Mint: [
    'radial-gradient(50% 45% at 50% 48%,rgba(255,255,255,.65),transparent 72%),linear-gradient(160deg,#c3f3de,#5fcf9f)',
    'rgba(0,0,0,.09)',
  ],
  Sand: [
    'radial-gradient(50% 45% at 50% 48%,rgba(255,255,255,.7),transparent 72%),linear-gradient(160deg,#f6ebda,#e2c9a4)',
    'rgba(0,0,0,.09)',
  ],
  Transparent: ['', ''],
};

export const BACKGROUND_NAMES = Object.keys(BACKGROUNDS) as Exclude<
  BackgroundName,
  'Custom' | 'Image'
>[];

export const CHECKER_BG =
  'repeating-conic-gradient(#d9dce4 0 25%,#fff 0 50%) 0 0/12px 12px';
export const RAINBOW_BG =
  'conic-gradient(#ff4d4d,#ffd84d,#4dff88,#4dc9ff,#a64dff,#ff4d4d)';

export const ASPECT_OPTIONS: [number, string][] = [
  [0, 'Auto'],
  [1.586, 'Credit card'],
  [0.716, 'Trading card'],
  [1, 'Square'],
  [0.462, 'Phone'],
  [0.667, 'Poster'],
];

export const VALID_ASPECTS = ASPECT_OPTIONS.map(([v]) => v);

export const CAMERA_PRESETS: [number, number][] = [
  [0, 0],
  [0.6, 0.3],
  [0, 1.4],
];

export const CAMERA_PRESET_OPTIONS: [number, string][] = [
  [0, 'Front'],
  [1, '3/4'],
  [2, 'Top'],
];

export const THEMES: ThemeName[] = ['mono', 'blue', 'orange'];

export const SIZES = [480, 720, 1080, 1440, 2160] as const;
export const FRAME_RATES = [15, 24, 30, 60] as const;
export const DURATIONS = [2, 3, 4, 6] as const;
export const ROTATIONS = [180, 360, 720] as const;

export const EXPORT_BG_OPTIONS: [ExportBgMode, string][] = [
  ['t', 'Transparent'],
  ['w', 'White'],
  ['b', 'Black'],
  ['c', 'Custom'],
  ['i', 'Image'],
];

export const VIDEO_QUALITY_OPTIONS: [number, string][] = [
  [4e6, 'Standard'],
  [8e6, 'High'],
  [16e6, 'Max'],
];

export const STORAGE_KEYS = {
  settings: 'cardflip-settings',
  extras: 'cardflip-x',
  presets: 'cardflip-presets',
} as const;

export const HAS_WEBCODECS =
  typeof window !== 'undefined' &&
  'VideoEncoder' in window &&
  'VideoFrame' in window;

export const HAS_BLOB_WORKER = (() => {
  if (typeof window === 'undefined') return false;
  try {
    const u = URL.createObjectURL(new Blob([''], { type: 'text/javascript' }));
    const w = new Worker(u);
    w.terminate();
    URL.revokeObjectURL(u);
    return true;
  } catch {
    return false;
  }
})();

export const DEFAULT_SETTINGS: StudioSettings = {
  dur: 3,
  rot: 360,
  fps: 30,
  an: [0],
  loop: true,
  rev: 1,
  ez: 0,
  cbz: [0.65, 0, 0.35, 1],
  mat: 'Original',
  lay: 0,
  rad: 0.07,
  thick: 0.022,
  edge: '#e9ecf3',
  shine: 1,
  aspect: 0,
  bgn: 'Studio',
  bgc: '#14213d',
  bgBlur: 12,
  shd: true,
  ref: false,
  tilt: true,
  camP: 0,
  fov: 35,
  lx: 0.5,
  ly: 0.67,
  fmt: HAS_WEBCODECS ? 'mp4' : 'apng',
  size: 720,
  xb: 't',
  xcl: '#ffffff',
  vbr: 8e6,
  xsc: 100,
  fileName: 'flipkard',
  htmlDrag: true,
  htmlSolidBg: false,
  htmlBgColor: '#0a0a0a',
  theme: 'mono',
};
