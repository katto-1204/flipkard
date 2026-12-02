<div align="center">

<br />

<img src="docs/assets/logo.svg" alt="flipkard" width="280" />

<br />

**Flip any image or video into a 3D card — and export it anywhere.**

[![React](https://img.shields.io/badge/React-19-20232A?style=for-the-badge&logo=react&logoColor=61DAFB)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.8-3178C6?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Vite](https://img.shields.io/badge/Vite-6-646CFF?style=for-the-badge&logo=vite&logoColor=white)](https://vite.dev/)
[![Three.js](https://img.shields.io/badge/Three.js-WebGL-000000?style=for-the-badge&logo=threedotjs&logoColor=white)](https://threejs.org/)
[![Client-Side](https://img.shields.io/badge/100%25_Client--Side-Zero_Backend-1fb774?style=for-the-badge)](#)

<br />

<img src="docs/assets/hero-banner.jpg" alt="FlipKard Studio 3D Stage" width="100%" />

</div>

---

## ✨ 5 Real-Time 3D Finishes

<div align="center">
  <img src="docs/assets/finishes-showcase.jpg" alt="Original, Matte, Glossy, Metal, and Holo Finishes" width="100%" />
  <p><sub><b>Original</b> (soft satin) &nbsp;·&nbsp; <b>Matte</b> (flat paper) &nbsp;·&nbsp; <b>Glossy</b> (mirror clearcoat) &nbsp;·&nbsp; <b>Metal</b> (foil shine) &nbsp;·&nbsp; <b>Holo</b> (rainbow prismatic)</sub></p>
</div>

| Studio Feature | Details |
| :--- | :--- |
| **🖼️ Drag, Drop & Paste Media** | Drop or paste (`Ctrl/Cmd+V`) images or videos onto Front & Back faces. Transparent PNG/WebP cutouts automatically get layered 3D edges. |
| **🎬 Combinable Motion** | Stack `Horizontal flip`, `Vertical flip`, `Diagonal flip`, `Gentle float`, and `Pendulum swing` across `Single`, `Duo`, `Overlap`, and `Fan` layouts. |
| **📈 Custom Bezier Curve** | 9 built-in easings + interactive SVG cubic-bezier handle editor, duration/rotation cycling, loop, and reverse. |
| **💡 Interactive 3D Stage** | Orbit with inertia, scroll/pinch zoom, hover & mobile gyro tilt, draggable glowing light dot, ground shadow, reflection, camera presets, and FOV slider. |
| **💾 Local Presets** | 6 built-in presets + unlimited custom **My presets** persisted automatically in `localStorage`. |

---

## 🎨 Tactile 3D Themes

<div align="center">
  <img src="docs/assets/themes-strip.svg" alt="FlipKard Mono, Blue, and Orange Themes" width="100%" />
</div>

---

## 📦 8 Export Formats — Zero Server Required

<div align="center">
  <img src="docs/assets/formats-grid.svg" alt="FlipKard Export Formats: MP4, MOV, WebM, APNG, GIF, ZIP, PNG, HTML" width="100%" />
</div>

- **WebCodecs (`MP4` / `MOV` / `WebM`)** renders frame-by-frame via `mediabunny` for butter-smooth exports regardless of hardware speed.
- **Built-in Encoders (`APNG` / `GIF`)** run natively in TypeScript with transparency support.
- **Standalone `HTML`** bundles your card into a single self-contained file or copyable `<iframe>` snippet.

---

## 🏗️ Clean Modular Architecture

**60fps WebGL rendering** runs inside an imperative Three.js engine completely decoupled from React state — zero unnecessary re-renders, zero spaghetti.

```mermaid
flowchart LR
    subgraph UI["React UI (Declarative)"]
        HB["HeaderBar & TabBar"]
        CT["CardTab + DropZone"]
        MT["MotionTab + CurveEditor"]
        FT["FormatTab"]
        SV["StageViewport & ExportOverlay"]
    end

    subgraph State["State & Persistence"]
        ST["StudioSettings + Presets"]
        LS["localStorage Sync"]
    end

    subgraph Engine["Imperative 3D Engine (Three.js)"]
        CE["CardStageEngine (rAF Loop)"]
        CG["cardGeometry.ts"]
        TX["textures.ts"]
        EZ["easing.ts"]
    end

    subgraph Exporters["Lazy-Loaded Exporters"]
        EM["exportManager.ts"]
        MB["Mediabunny (MP4 / MOV / WebM)"]
        GA["GIF & APNG Encoders"]
        JZ["JSZip & Standalone HTML"]
    end

    UI <--> State
    State <--> LS
    State -- "diffed settings" --> CE
    CE --> CG & TX & EZ
    CE -- "direct scrubber sync" --> SV
    SV -- "Export" --> EM
    EM --> CE
    EM --> MB & GA & JZ
```

<details>
<summary><b>📁 View full folder structure</b></summary>

```text
src/
├── App.tsx                          # Top-level coordinator (shortcuts, drag/drop/paste, export lifecycle)
├── main.tsx                         # React entry point
├── types/
│   └── studio.ts                    # Shared TypeScript interfaces & union types
├── constants/
│   └── studio.ts                    # Finishes, layouts, backgrounds, presets, defaults
├── state/
│   └── persistence.ts               # localStorage settings & custom presets
├── utils/
│   └── media.ts                     # File/video loading, seeking, blurred bg canvas, clipboard
├── engine/                          # Pure Three.js (no React)
│   ├── CardStageEngine.ts           # WebGL renderer, lights, orbit/tilt physics, adaptive quality
│   ├── cardGeometry.ts              # Rounded card shapes, UVs, alpha-cutout edge layers, shadow mesh
│   ├── textures.ts                  # Image/video textures, procedural demo cards, env maps
│   └── easing.ts                    # 10 easing functions & cubic-bezier solver
├── exporters/                       # Isolated export pipelines
│   ├── exportManager.ts             # Frame-by-frame coordinator with cancel & progress
│   ├── apng.ts                      # Built-in CRC32 / acTL / fcTL / fdAT APNG encoder
│   ├── gif.ts                       # Built-in 256-color LZW GIF encoder
│   ├── embedHtml.ts                 # Standalone HTML + <iframe> embed generator
│   └── download.ts                  # Blob file saver
├── components/
│   ├── HeaderBar.tsx                # Logo, theme switcher, reset, download + summary
│   ├── TabBar.tsx                   # Card / Motion / Format switcher
│   ├── tabs/
│   │   ├── CardTab.tsx              # Media, finish, fine-tune, backgrounds, aspect, stage
│   │   ├── DropZone.tsx             # Front/Back dropzone with live thumbnail canvas
│   │   ├── MotionTab.tsx            # Motions, presets, layouts, easings, saved looks, timing
│   │   ├── CurveEditor.tsx          # Draggable SVG cubic-bezier editor
│   │   └── FormatTab.tsx            # Format, size, fps, quality, framing, HTML embed options
│   └── stage/
│       ├── StageViewport.tsx        # 3D canvas, light dot, scrubber, toolbar, drop overlay, toast
│       └── ExportOverlay.tsx        # Circular SVG progress ring & completion state
└── styles/
    └── studio.css                   # Tactile 3D Mono/Blue/Orange styling & responsive breakpoints
```

</details>

---

## ⌨️ Keyboard Shortcuts

| Key | Action |
| :---: | :--- |
| `Space` | Play / Pause animation |
| `1` `2` `3` | Switch between **Card**, **Motion**, and **Format** tabs |
| `S` | Swap front & back sides |
| `F` | Toggle stage fullscreen |
| `L` | Toggle loop |
| `Ctrl/Cmd + V` | Paste an image or video directly onto the card |

---

## 🚀 Quick Start

```bash
npm install
npm run dev
```

Build for production:

```bash
npm run build
npm run preview
```
