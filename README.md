<div align="center">

<br />

<img src="docs/assets/logo.svg" alt="flipkard" width="240" />

<br />

Turn any image or video into an interactive 3D card and export it anywhere.

`React 19` · `TypeScript` · `Vite` · `Three.js` · `WebCodecs`

<br />

<img src="docs/assets/hero.svg" alt="FlipKard Studio 3D Stage" width="100%" />

</div>

---

### Overview

FlipKard is a client-side 3D card studio. Drop images or videos onto the front and back faces, tune physical materials and motion curves in real time at 60fps, and render frame-accurate exports directly in the browser with no backend.

| Surface & Material | Motion & Camera | Stage & Controls |
| :--- | :--- | :--- |
| `Original`, `Matte`, `Glossy`, `Metal`, `Holo` | 5 combinable motions across 4 layouts | Orbit with inertia, pinch/scroll zoom |
| Roundness, thickness, shine, edge color | 9 easings + SVG cubic-bezier editor | Hover tilt and mobile gyroscope tilt |
| Automatic layered edges for alpha cutouts | Duration, rotation, loop, reverse | Draggable light source, shadow, reflection |
| Custom colors, gradients, blurred image bg | Built-in and `localStorage` presets | 3 tactile UI themes (`Mono`, `Blue`, `Orange`) |

---

### Themes

<img src="docs/assets/themes-strip.svg" alt="Mono, Blue, and Orange Themes" width="100%" />

---

### Export Pipeline

<img src="docs/assets/formats-grid.svg" alt="MP4, MOV, WebM, APNG, GIF, ZIP, PNG, HTML" width="100%" />

- **Video (`MP4` / `MOV` / `WebM`)** — Frame-by-frame WebCodecs encoding via `mediabunny` (with `MediaRecorder` fallback for WebM).
- **Raster Sequences (`APNG` / `GIF` / `ZIP` / `PNG`)** — Built-in TypeScript APNG and LZW GIF encoders with alpha support, plus PNG frame archives.
- **Embed (`HTML`)** — Self-contained interactive Three.js page or copyable `<iframe>` snippet.

---

### Architecture

The Three.js render loop runs imperatively inside `CardStageEngine` so React never re-renders per frame. State changes are diffed and pushed to the engine; exporters are lazy-loaded only when triggered.

```text
src/
├── App.tsx                     Root coordinator, shortcuts, drag/drop/paste
├── types/studio.ts             Shared TypeScript interfaces
├── constants/studio.ts         Materials, layouts, backgrounds, presets
├── state/persistence.ts        localStorage settings & custom presets
├── utils/media.ts              Media loading, video seeking, canvas helpers
├── engine/                     Pure Three.js (no React)
│   ├── CardStageEngine.ts      Renderer, lights, physics, adaptive quality
│   ├── cardGeometry.ts         Rounded card shapes, UVs, alpha edge layers
│   ├── textures.ts             Image/video textures, demo cards, env maps
│   └── easing.ts               Easing curves & cubic-bezier solver
├── exporters/                  Isolated format pipelines
│   ├── exportManager.ts        Frame-stepping orchestrator & cancellation
│   ├── apng.ts                 APNG encoder
│   ├── gif.ts                  LZW GIF encoder
│   ├── embedHtml.ts            Standalone HTML & iframe generator
│   └── download.ts             Blob saver
└── components/                 Separated UI panels & stage controls
    ├── HeaderBar.tsx
    ├── TabBar.tsx
    ├── tabs/                   CardTab, DropZone, MotionTab, CurveEditor, FormatTab
    └── stage/                  StageViewport, ExportOverlay
```

---

### Shortcuts

| Key | Action |
| :--- | :--- |
| `Space` | Play / Pause |
| `1` `2` `3` | Switch tabs (`Card`, `Motion`, `Format`) |
| `S` | Swap front and back sides |
| `F` | Toggle fullscreen |
| `L` | Toggle loop |
| `Ctrl/Cmd + V` | Paste image or video |

---

### Development

```bash
npm install
npm run dev
```

```bash
npm run build
npm run preview
```
