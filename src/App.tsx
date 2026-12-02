import { useCallback, useEffect, useRef, useState } from 'react';
import { HeaderBar } from './components/HeaderBar';
import { StageViewport } from './components/stage/StageViewport';
import { TabBar } from './components/TabBar';
import { CardTab } from './components/tabs/CardTab';
import { FormatTab } from './components/tabs/FormatTab';
import { MotionTab } from './components/tabs/MotionTab';
import {
  BUILTIN_PRESETS,
  DEFAULT_SETTINGS,
  THEMES,
} from './constants/studio';
import { CardStageEngine } from './engine/CardStageEngine';
import { buildIframeEmbedCode } from './exporters/embedHtml';
import { runExport } from './exporters/exportManager';
import {
  applyPresetToSettings,
  loadInitialSettings,
  loadPresets,
  persistSettings,
  savePresets,
  snapshotPreset,
} from './state/persistence';
import type {
  ExportOverlayState,
  SavedPreset,
  SideMediaInfo,
  StudioSettings,
  TabKey,
} from './types/studio';
import {
  copyToClipboard,
  isMediaFile,
  isVideoFile,
  loadMediaFile,
  sleep,
} from './utils/media';

const INITIAL_OVERLAY: ExportOverlayState = {
  visible: false,
  done: false,
  progress: 0,
  title: '',
  subtitle: '',
};

export function App() {
  const [settings, setSettings] = useState<StudioSettings>(loadInitialSettings);
  const [savedPresets, setSavedPresets] =
    useState<Record<string, SavedPreset>>(loadPresets);
  const [activeTab, setActiveTab] = useState<TabKey>('img');
  const [playing, setPlaying] = useState(true);
  const [busy, setBusy] = useState(false);
  const [copyingEmbed, setCopyingEmbed] = useState(false);
  const [fatalError, setFatalError] = useState<string | null>(null);

  const [sides, setSides] = useState<[SideMediaInfo, SideMediaInfo]>([
    { hasMedia: true, isDemo: true, fileName: null, loading: false },
    { hasMedia: true, isDemo: true, fileName: null, loading: false },
  ]);

  const [bgImage, setBgImage] = useState<HTMLImageElement | null>(null);
  const [bgImageUrl, setBgImageUrl] = useState('');
  const [stageWidth, setStageWidth] = useState(800);

  const [hintHidden, setHintHidden] = useState(false);
  const [dropOverlayVisible, setDropOverlayVisible] = useState(false);
  const [resetLabel, setResetLabel] = useState('Reset');
  const [exportOverlay, setExportOverlay] =
    useState<ExportOverlayState>(INITIAL_OVERLAY);
  const [toast, setToast] = useState({ message: '', visible: false });

  const [canUseGyro] = useState(
    () =>
      typeof window !== 'undefined' &&
      window.matchMedia('(pointer:coarse)').matches &&
      'DeviceOrientationEvent' in window
  );

  // Refs
  const stageRef = useRef<HTMLElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const scrubberRef = useRef<HTMLInputElement | null>(null);
  const frontThumbRef = useRef<HTMLCanvasElement | null>(null);
  const backThumbRef = useRef<HTMLCanvasElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const bgFileInputRef = useRef<HTMLInputElement | null>(null);

  const engineRef = useRef<CardStageEngine | null>(null);
  const settingsRef = useRef(settings);
  settingsRef.current = settings;

  const pickSideRef = useRef<0 | 1>(0);
  const nextDropSideRef = useRef<0 | 1>(0);
  const toastTimerRef = useRef<number>(0);
  const persistTimerRef = useRef<number>(0);
  const resetTimerRef = useRef<number>(0);
  const scrubWasPlayingRef = useRef(false);
  const scrubbingRef = useRef(false);

  // Export animation refs
  const cancelExportRef = useRef(false);
  const exportIdRef = useRef(0);
  const targetProgRef = useRef(0);
  const displayProgRef = useRef(0);
  const progRafRef = useRef<number>(0);
  const busyRef = useRef(false);
  busyRef.current = busy;

  const showToast = useCallback((message: string) => {
    setToast({ message, visible: true });
    window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => {
      setToast((prev) => ({ ...prev, visible: false }));
    }, 2600);
  }, []);

  const updateSettings = useCallback((patch: Partial<StudioSettings>) => {
    setSettings((prev) => ({ ...prev, ...patch }));
  }, []);

  // Apply theme to body
  useEffect(() => {
    document.body.dataset.th = settings.theme;
  }, [settings.theme]);

  // Debounced persistence + pagehide flush
  useEffect(() => {
    window.clearTimeout(persistTimerRef.current);
    persistTimerRef.current = window.setTimeout(() => {
      persistSettings(settings);
    }, 250);
    return () => window.clearTimeout(persistTimerRef.current);
  }, [settings]);

  useEffect(() => {
    const onPageHide = () => persistSettings(settingsRef.current);
    window.addEventListener('pagehide', onPageHide);
    return () => window.removeEventListener('pagehide', onPageHide);
  }, []);

  // Sync settings to 3D engine
  useEffect(() => {
    engineRef.current?.applySettings(settings);
  }, [settings]);

  // Mount Three.js engine once
  useEffect(() => {
    const canvas = canvasRef.current;
    const stage = stageRef.current;
    if (!canvas || !stage) return;

    let engine: CardStageEngine;
    try {
      engine = new CardStageEngine(canvas, stage, settingsRef.current, {
        onToast: showToast,
        onPlayingChange: (isPlaying) => setPlaying(isPlaying),
        onScrubSync: (fraction) => {
          if (scrubberRef.current) {
            scrubberRef.current.value = String(Math.round(fraction * 1000));
          }
        },
        onThumbnailsUpdate: (front, back, cardW, cardH) => {
          const pairs: [HTMLCanvasElement | null, HTMLCanvasElement | null][] = [
            [frontThumbRef.current, front],
            [backThumbRef.current, back],
          ];
          const w = Math.round((240 * cardW) / cardH);
          pairs.forEach(([dst, src]) => {
            if (!dst || !src) return;
            dst.height = 240;
            dst.width = w;
            dst.getContext('2d')?.drawImage(src, 0, 0, w, 240);
          });
        },
        onResize: () => {
          if (stageRef.current) {
            setStageWidth(stageRef.current.clientWidth);
          }
        },
        onFirstPointerDown: () => setHintHidden(true),
      });
    } catch {
      setFatalError(
        'WebGL is not available in this browser. Enable hardware acceleration or try Chrome.'
      );
      return;
    }

    engineRef.current = engine;
    setStageWidth(stage.clientWidth);

    const hintTimer = window.setTimeout(() => setHintHidden(true), 8000);

    return () => {
      window.clearTimeout(hintTimer);
      engine.dispose();
      engineRef.current = null;
    };
  }, [showToast]);

  // Warn before closing tab during export & surface uncaught errors
  useEffect(() => {
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      if (busyRef.current) {
        e.preventDefault();
        e.returnValue = '';
      }
    };
    const onError = (e: ErrorEvent) => {
      if (!busyRef.current && e.message) showToast(`Error: ${e.message}`);
    };
    const onRejection = (e: PromiseRejectionEvent) => {
      if (!busyRef.current) {
        const msg =
          e.reason && typeof e.reason === 'object' && 'message' in e.reason
            ? String(e.reason.message)
            : 'unknown';
        showToast(`Error: ${msg}`);
      }
    };
    window.addEventListener('beforeunload', onBeforeUnload);
    window.addEventListener('error', onError);
    window.addEventListener('unhandledrejection', onRejection);
    return () => {
      window.removeEventListener('beforeunload', onBeforeUnload);
      window.removeEventListener('error', onError);
      window.removeEventListener('unhandledrejection', onRejection);
    };
  }, [showToast]);

  // Scrubber pointerup handler
  useEffect(() => {
    const onPointerUp = () => {
      if (scrubbingRef.current) {
        scrubbingRef.current = false;
        engineRef.current?.setScrubbing(false);
        if (scrubWasPlayingRef.current) {
          scrubWasPlayingRef.current = false;
          setPlaying(true);
          engineRef.current?.setPlaying(true);
        }
      }
    };
    window.addEventListener('pointerup', onPointerUp);
    return () => window.removeEventListener('pointerup', onPointerUp);
  }, []);

  // Load media file onto a side
  const handleLoadFile = useCallback(
    async (file: File, side: 0 | 1) => {
      setSides((prev) => {
        const next: [SideMediaInfo, SideMediaInfo] = [{ ...prev[0] }, { ...prev[1] }];
        next[side].loading = true;
        return next;
      });
      showToast(`Loading ${file.name || 'file'}...`);

      try {
        const media = await loadMediaFile(file);
        engineRef.current?.setMedia(side, media, file);
        setSides((prev) => {
          const next: [SideMediaInfo, SideMediaInfo] = [{ ...prev[0] }, { ...prev[1] }];
          next[side] = {
            hasMedia: true,
            isDemo: false,
            fileName: file.name || 'file',
            loading: false,
          };
          return next;
        });
      } catch (err) {
        setSides((prev) => {
          const next: [SideMediaInfo, SideMediaInfo] = [{ ...prev[0] }, { ...prev[1] }];
          next[side].loading = false;
          return next;
        });
        showToast(err instanceof Error ? err.message : 'Failed to load file');
      }
    },
    [showToast]
  );

  const handleTakeFiles = useCallback(
    (files: FileList | null) => {
      if (!files || !files.length) return;
      const valid = [...files].filter(isMediaFile).slice(0, 2);
      if (!valid.length) {
        showToast('Drop an image or video file');
        return;
      }
      valid.forEach((f, idx) => {
        const targetSide: 0 | 1 =
          valid.length > 1 ? (idx as 0 | 1) : nextDropSideRef.current;
        void handleLoadFile(f, targetSide);
      });
      if (valid.length === 1) {
        nextDropSideRef.current = nextDropSideRef.current === 0 ? 1 : 0;
      }
    },
    [handleLoadFile, showToast]
  );

  const handleRemoveSide = useCallback((side: 0 | 1) => {
    engineRef.current?.setMedia(side, null, null);
    setSides((prev) => {
      const next: [SideMediaInfo, SideMediaInfo] = [{ ...prev[0] }, { ...prev[1] }];
      next[side] = { hasMedia: false, isDemo: false, fileName: null, loading: false };
      return next;
    });
  }, []);

  const handleSwapSides = useCallback(() => {
    engineRef.current?.swapSides();
    setSides((prev) => [prev[1], prev[0]]);
  }, []);

  const handleTogglePlay = useCallback(() => {
    setPlaying((prev) => {
      const next = !prev;
      engineRef.current?.setPlaying(next);
      return next;
    });
  }, []);

  const handleFullscreen = useCallback(() => {
    stageRef.current?.requestFullscreen?.();
  }, []);

  // Global drag/drop, paste, and keyboard shortcuts
  useEffect(() => {
    const onDragOver = (e: DragEvent) => {
      e.preventDefault();
      if (e.dataTransfer && [...e.dataTransfer.types].includes('Files')) {
        setDropOverlayVisible(true);
      }
    };
    const onDragLeave = (e: DragEvent) => {
      if (!e.relatedTarget) setDropOverlayVisible(false);
    };
    const onDrop = (e: DragEvent) => {
      e.preventDefault();
      setDropOverlayVisible(false);
      handleTakeFiles(e.dataTransfer?.files || null);
    };
    const onPaste = (e: ClipboardEvent) => {
      handleTakeFiles(e.clipboardData?.files || null);
    };
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName || '';
      if (e.code === 'Space' && !/INPUT|BUTTON|TEXTAREA|SELECT/.test(tag)) {
        e.preventDefault();
        handleTogglePlay();
        return;
      }
      if (
        e.metaKey ||
        e.ctrlKey ||
        e.altKey ||
        /INPUT|TEXTAREA|SELECT/.test(tag) ||
        e.key.length !== 1
      ) {
        return;
      }
      const k = e.key.toLowerCase();
      if (k === '1') setActiveTab('img');
      else if (k === '2') setActiveTab('mot');
      else if (k === '3') setActiveTab('exp');
      else if (k === 's') handleSwapSides();
      else if (k === 'f') handleFullscreen();
      else if (k === 'l') {
        setSettings((prev) => ({ ...prev, loop: !prev.loop }));
      }
    };

    window.addEventListener('dragover', onDragOver);
    window.addEventListener('dragleave', onDragLeave);
    window.addEventListener('drop', onDrop);
    window.addEventListener('paste', onPaste);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('dragover', onDragOver);
      window.removeEventListener('dragleave', onDragLeave);
      window.removeEventListener('drop', onDrop);
      window.removeEventListener('paste', onPaste);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [handleFullscreen, handleSwapSides, handleTakeFiles, handleTogglePlay]);

  // Background image file picker
  const handleBgImageSelected = useCallback(
    (file: File | undefined) => {
      if (!file) return;
      if (isVideoFile(file) || !isMediaFile(file)) {
        showToast('Pick an image file');
        return;
      }
      let url = URL.createObjectURL(file);
      let triedFallback = false;
      const img = new Image();
      const fail = () =>
        showToast(
          `Cannot open ${file.name || 'image'}. Try JPG, PNG or WebP.`
        );
      showToast('Loading background...');
      img.onload = () => {
        setBgImageUrl((prevUrl) => {
          if (prevUrl && prevUrl.startsWith('blob:')) URL.revokeObjectURL(prevUrl);
          return url;
        });
        setBgImage(img);
        updateSettings({ bgn: 'Image', xb: 'i' });
        showToast('Background set');
      };
      img.onerror = () => {
        if (triedFallback || file.size > 3e8) return fail();
        triedFallback = true;
        const r = new FileReader();
        r.onload = () => {
          URL.revokeObjectURL(url);
          url = String(r.result);
          img.src = url;
        };
        r.onerror = fail;
        r.readAsDataURL(file);
      };
      img.src = url;
    },
    [showToast, updateSettings]
  );

  // Reset handler with double-click confirmation when user media is loaded
  const handleReset = useCallback(() => {
    const hasUserMedia = engineRef.current?.hasUserMedia() ?? false;
    if (hasUserMedia && !resetTimerRef.current) {
      setResetLabel('Click again');
      showToast('Reset removes your images');
      resetTimerRef.current = window.setTimeout(() => {
        resetTimerRef.current = 0;
        setResetLabel('Reset');
      }, 2500);
      return;
    }
    window.clearTimeout(resetTimerRef.current);
    resetTimerRef.current = 0;
    setResetLabel('Reset');

    setSettings((prev) => ({
      ...DEFAULT_SETTINGS,
      fmt: prev.fmt,
      size: prev.size,
      vbr: prev.vbr,
      xsc: prev.xsc,
      fileName: prev.fileName,
      theme: prev.theme,
      xb: prev.xb === 'i' ? 't' : prev.xb,
    }));
    setPlaying(true);
    engineRef.current?.setPlaying(true);
    engineRef.current?.resetToDemoCards(0);
    nextDropSideRef.current = 0;
    setSides([
      { hasMedia: true, isDemo: true, fileName: null, loading: false },
      { hasMedia: true, isDemo: true, fileName: null, loading: false },
    ]);
  }, [showToast]);

  // Motion & Preset handlers
  const handleToggleMotion = useCallback((idx: number) => {
    setSettings((prev) => {
      const next = new Set(prev.an);
      if (next.has(idx)) {
        if (next.size > 1) next.delete(idx);
      } else {
        next.add(idx);
      }
      return { ...prev, an: [...next] };
    });
    setPlaying(true);
    engineRef.current?.setPlaying(true);
  }, []);

  const handleApplyBuiltinPreset = useCallback((name: string) => {
    const p = BUILTIN_PRESETS[name];
    if (!p) return;
    setSettings((prev) => ({
      ...prev,
      an: [...p.an],
      mat: p.mat,
      lay: p.lay,
      dur: p.dur,
      rot: p.rot,
    }));
    engineRef.current?.setTime(0);
    setPlaying(true);
    engineRef.current?.setPlaying(true);
  }, []);

  const handleSavePreset = useCallback(
    (name: string): boolean => {
      if (!name) {
        showToast('Name your look first');
        return false;
      }
      const next = { ...savedPresets, [name]: snapshotPreset(settingsRef.current) };
      if (!savePresets(next)) {
        showToast('Cannot save here. Storage blocked.');
        return false;
      }
      setSavedPresets(next);
      showToast(`Saved ${name}`);
      return true;
    },
    [savedPresets, showToast]
  );

  const handleLoadPreset = useCallback(
    (name: string) => {
      const preset = savedPresets[name];
      if (!preset) return;
      setSettings((prev) => applyPresetToSettings(prev, preset));
      engineRef.current?.setTime(0);
      setPlaying(true);
      engineRef.current?.setPlaying(true);
      showToast(`Loaded ${name}`);
    },
    [savedPresets, showToast]
  );

  const handleDeletePreset = useCallback(
    (name: string) => {
      const next = { ...savedPresets };
      delete next[name];
      savePresets(next);
      setSavedPresets(next);
    },
    [savedPresets]
  );

  // Copy HTML iframe embed code
  const handleCopyEmbed = useCallback(async () => {
    if (busyRef.current || !engineRef.current) return;
    setCopyingEmbed(true);
    try {
      const { code, hasVideo, fileName } = await buildIframeEmbedCode(
        engineRef.current,
        settingsRef.current
      );
      const copied = await copyToClipboard(code);
      showToast(
        copied
          ? hasVideo
            ? `Copied. Upload ${fileName}.html next to your page`
            : 'Embed code copied'
          : 'Copy was blocked. Use Export HTML instead'
      );
    } catch {
      showToast('Could not build the embed code');
    } finally {
      setCopyingEmbed(false);
    }
  }, [showToast]);

  // Smooth progress ring animation loop
  const stepProgressAnim = useCallback(() => {
    const target = targetProgRef.current;
    let cur = displayProgRef.current;
    cur += (target - cur) * 0.2;
    if (Math.abs(target - cur) < 0.003) cur = target;
    displayProgRef.current = cur;
    setExportOverlay((prev) => ({ ...prev, progress: cur }));
    if (busyRef.current || cur !== target) {
      progRafRef.current = requestAnimationFrame(stepProgressAnim);
    } else {
      progRafRef.current = 0;
    }
  }, []);

  const setExportProgress = useCallback(
    (p: number, title?: string, subtitle?: string) => {
      targetProgRef.current = p;
      setExportOverlay((prev) => ({
        ...prev,
        title: title !== undefined ? title : prev.title,
        subtitle: subtitle !== undefined ? subtitle : prev.subtitle,
      }));
      if (!progRafRef.current) {
        progRafRef.current = requestAnimationFrame(stepProgressAnim);
      }
    },
    [stepProgressAnim]
  );

  // Main export handler
  const handleExport = useCallback(async () => {
    if (busyRef.current) {
      cancelExportRef.current = true;
      return;
    }
    const engine = engineRef.current;
    if (!engine) return;

    const id = ++exportIdRef.current;
    cancelExportRef.current = false;
    targetProgRef.current = 0;
    displayProgRef.current = 0;
    setBusy(true);
    setExportOverlay({
      visible: true,
      done: false,
      progress: 0,
      title: settingsRef.current.fmt === 'html' ? 'Packing media' : 'Getting ready',
      subtitle: '',
    });

    const result = await runExport(engine, settingsRef.current, bgImage, {
      onProgress: setExportProgress,
      onToast: showToast,
      isCancelled: () => cancelExportRef.current,
    });

    setBusy(false);

    if (result.cancelled) {
      exportIdRef.current++;
      setExportOverlay(INITIAL_OVERLAY);
      return;
    }

    if (result.error) {
      setExportProgress(targetProgRef.current, 'Download failed', result.error);
      await sleep(2800);
      if (exportIdRef.current === id) {
        setExportOverlay((prev) => ({ ...prev, visible: false }));
      }
      return;
    }

    setExportProgress(1, 'Saved', result.outputName || '');
    await sleep(520);
    if (exportIdRef.current !== id) return;
    setExportOverlay((prev) => ({ ...prev, done: true }));
    await sleep(1800);
    if (exportIdRef.current === id) {
      setExportOverlay((prev) => ({ ...prev, visible: false }));
    }
  }, [bgImage, setExportProgress, showToast]);

  if (fatalError) {
    return (
      <div
        style={{
          font: '600 15px Manrope,system-ui,sans-serif',
          padding: 40,
          maxWidth: 480,
          margin: 'auto',
          textAlign: 'center',
        }}
      >
        {fatalError}
        <br />
        <br />
        <button
          onClick={() => window.location.reload()}
          style={{
            padding: '10px 22px',
            borderRadius: 99,
            border: 0,
            background: '#000',
            color: '#fff',
            font: 'inherit',
          }}
        >
          Reload
        </button>
      </div>
    );
  }

  return (
    <>
      <div className="app">
        <section className="L">
          <HeaderBar
            theme={settings.theme}
            fmt={settings.fmt}
            dur={settings.dur}
            fps={settings.fps}
            size={settings.size}
            busy={busy}
            exportProgress={exportOverlay.progress}
            resetLabel={resetLabel}
            onCycleTheme={() =>
              updateSettings({
                theme:
                  THEMES[(THEMES.indexOf(settings.theme) + 1) % THEMES.length],
              })
            }
            onReset={handleReset}
            onExport={handleExport}
          />

          <TabBar activeTab={activeTab} onChange={setActiveTab} />

          <CardTab
            hidden={activeTab !== 'img'}
            settings={settings}
            sides={sides}
            frontCanvasRef={frontThumbRef}
            backCanvasRef={backThumbRef}
            bgImageUrl={bgImageUrl}
            canUseGyro={canUseGyro}
            onUpdate={updateSettings}
            onPickSide={(s) => {
              pickSideRef.current = s;
              fileInputRef.current?.click();
            }}
            onDropSide={handleLoadFile}
            onRemoveSide={handleRemoveSide}
            onInvalidDrop={() => showToast('Drop an image or video file')}
            onPickBgImage={() => bgFileInputRef.current?.click()}
            onEnableGyro={async () => {
              const ok = await engineRef.current?.enableGyro();
              if (ok) updateSettings({ tilt: true });
            }}
          />

          <MotionTab
            hidden={activeTab !== 'mot'}
            settings={settings}
            savedPresets={savedPresets}
            onUpdate={updateSettings}
            onToggleMotion={handleToggleMotion}
            onApplyBuiltinPreset={handleApplyBuiltinPreset}
            onSavePreset={handleSavePreset}
            onLoadPreset={handleLoadPreset}
            onDeletePreset={handleDeletePreset}
          />

          <FormatTab
            hidden={activeTab !== 'exp'}
            settings={settings}
            hasBgImage={Boolean(bgImage)}
            copyingEmbed={copyingEmbed}
            onUpdate={updateSettings}
            onPickBgImage={() => bgFileInputRef.current?.click()}
            onCopyEmbed={handleCopyEmbed}
          />
        </section>

        <StageViewport
          stageRef={stageRef}
          canvasRef={canvasRef}
          scrubberRef={scrubberRef}
          settings={settings}
          bgImageUrl={bgImageUrl}
          bgBlurPx={(settings.bgBlur * stageWidth) / 1000}
          playing={playing}
          hintHidden={hintHidden}
          dropOverlayVisible={dropOverlayVisible}
          resetLabel={resetLabel}
          exportOverlay={exportOverlay}
          toastMessage={toast.message}
          toastVisible={toast.visible}
          onMoveLight={(lx, ly) => updateSettings({ lx, ly })}
          onScrubStart={() => {
            scrubbingRef.current = true;
            scrubWasPlayingRef.current = playing;
            engineRef.current?.setScrubbing(true);
            setPlaying(false);
            engineRef.current?.setPlaying(false);
          }}
          onScrubChange={(fraction) => {
            engineRef.current?.setTime(fraction * settingsRef.current.dur);
          }}
          onTogglePlay={handleTogglePlay}
          onSwapSides={handleSwapSides}
          onFullscreen={handleFullscreen}
          onReset={handleReset}
          onCancelExport={() => {
            cancelExportRef.current = true;
          }}
        />
      </div>

      <input
        ref={fileInputRef}
        type="file"
        id="fi"
        accept="image/*,video/*,.heic,.heif,.avif,.mkv,.mov,.avi,.3gp,.wmv"
        hidden
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) void handleLoadFile(file, pickSideRef.current);
          e.target.value = '';
        }}
      />

      <input
        ref={bgFileInputRef}
        type="file"
        accept="image/*,.heic,.avif"
        hidden
        onChange={(e) => {
          const file = e.target.files?.[0];
          e.target.value = '';
          handleBgImageSelected(file);
        }}
      />
    </>
  );
}

export default App;
