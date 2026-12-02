<div align="center">

# 🃏 FlipKard Studio

**Flip any image or video into an interactive 3D card — and export it anywhere.**

[![React](https://img.shields.io/badge/React-19-20232A?style=for-the-badge&logo=react&logoColor=61DAFB)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.8-3178C6?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Vite](https://img.shields.io/badge/Vite-6-646CFF?style=for-the-badge&logo=vite&logoColor=white)](https://vite.dev/)
[![Three.js](https://img.shields.io/badge/Three.js-WebGL-000000?style=for-the-badge&logo=threedotjs&logoColor=white)](https://threejs.org/)
[![WebCodecs](https://img.shields.io/badge/Export-8_Formats-111111?style=for-the-badge)](#export-formats)

*100% client-side 3D card studio with tactile mono/blue/orange themes, real-time Three.js lighting, custom cubic-bezier motion, and frame-accurate video, GIF, APNG, PNG, ZIP, and standalone HTML exports.*

</div>

---

## ✨ Highlights

| Area | What’s Included |
| :--- | :--- |
| **🖼️ Media Input** | Drag-and-drop, click, or paste (`Ctrl/Cmd+V`) images or videos onto Front & Back faces. Supports transparent PNG/WebP cutouts with layered 3D edges. |
| **🎨 Finishes & Tuning** | `Original`, `Matte`, `Glossy`, `Metal`, and rainbow `Holo` materials with live **Roundness**, **Thickness**, **Shine**, and **Edge color** controls. |
| **🎬 Combinable Motion** | Layer `Horizontal flip`, `Vertical flip`, `Diagonal flip`, `Gentle float`, and `Pendulum swing` across `Single`, `Duo`, `Overlap`, and `Fan` layouts. |
| **📈 Easing & Curve Editor** | 9 built-in easings + interactive SVG **Custom Cubic-Bezier** editor with draggable handles, duration/rotation cycling, loop, and reverse. |
| **💡 Interactive 3D Stage** | Drag to orbit with inertia, scroll/pinch to zoom, hover tilt & mobile gyro tilt, draggable glowing light source, ground shadow, floor reflection, camera presets (`Front`, `3/4`, `Top`), and FOV slider. |
| **💾 Presets & Themes** | 6 built-in presets, unlimited custom **My presets** saved to `localStorage`, and 3 tactile UI themes (`Mono`, `Blue`, `Orange`). |

---

## 🏗️ Architecture

FlipKard Studio keeps **60fps WebGL rendering** completely decoupled from React state so the UI stays crisp without triggering frame-by-frame React re-renders.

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
    CE -- "direct DOM scrubber sync" --> SV
    SV -- "Export" --> EM
    EM --> CE
    EM --> MB & GA & JZ
```

---

## 📁 Project Structure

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

---

## 📦 Export Formats

| Format | Transparency | Method | Notes |
| :--- | :---: | :--- | :--- |
| **MP4** | ❌ | Frame-by-frame (WebCodecs H.264) | Smooth on any machine; plays everywhere |
| **MOV** | ❌ | Frame-by-frame (WebCodecs H.264) | Ready for Final Cut, Premiere, and iOS |
| **WebM** | ✅ | Frame-by-frame (VP9) / MediaRecorder fallback | Transparent video for Chrome & Edge |
| **APNG** | ✅ | Built-in encoder | Full 24-bit + alpha animated PNG |
| **GIF** | ✅ | Built-in LZW encoder | 256 colors, capped at 720 px |
| **ZIP** | ✅ | JSZip (`STORE`) | Numbered transparent PNG frame sequence |
| **PNG** | ✅ | Single high-res still | Minimum 1080 px transparent snapshot |
| **HTML** | ✅ | Self-contained page | Downloadable file or copyable `<iframe>` snippet |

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

## 🚀 Getting Started

```bash
# 1. Install dependencies
npm install

# 2. Start the dev server
npm run dev

# 3. Typecheck and build for production
npm run build

# 4. Preview the production build locally
npm run preview
```

---

## 🌐 Browser Notes

- **WebGL** is required for the 3D stage.
- **MP4 / MOV / fast WebM** exports use the browser’s native **WebCodecs API** (Chrome, Edge, or Safari 16.4+). On browsers without WebCodecs, `APNG`, `GIF`, `ZIP`, `PNG`, `HTML`, and real-time `WebM` remain available.
