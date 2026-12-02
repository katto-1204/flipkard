import * as THREE from 'three';
import {
  CAMERA_PRESETS,
  LAYOUT_NAMES,
  LAYOUTS,
  MATERIALS,
} from '../constants/studio';
import type { MediaElement, StudioSettings } from '../types/studio';
import { getMediaDimensions, isDemoCanvas } from '../utils/media';
import {
  applyCardUVs,
  createAlphaLayerMaterial,
  createRoundedRectShape,
  createShadowMesh,
} from './cardGeometry';
import { computeRotationAngle } from './easing';
import {
  createCardFaceTexture,
  createDemoCardCanvas,
  createEnvTexture,
} from './textures';

export interface EngineCallbacks {
  onToast: (message: string) => void;
  onPlayingChange: (playing: boolean) => void;
  onScrubSync: (fraction: number) => void;
  onThumbnailsUpdate: (
    front: HTMLCanvasElement | null,
    back: HTMLCanvasElement | null,
    width: number,
    height: number
  ) => void;
  onResize?: () => void;
  onFirstPointerDown?: () => void;
}

export class CardStageEngine {
  private canvas: HTMLCanvasElement;
  private container: HTMLElement;
  private callbacks: EngineCallbacks;
  private settings: StudioSettings;

  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private root: THREE.Group;
  private tiltGroup: THREE.Group;
  private dirLight: THREE.DirectionalLight;
  private sweepLight: THREE.PointLight;
  private pmrem: THREE.PMREMGenerator;
  private envStandard: THREE.Texture;
  private envHolo: THREE.Texture;

  private materials: {
    f: THREE.MeshPhysicalMaterial;
    b: THREE.MeshPhysicalMaterial;
    e: THREE.MeshStandardMaterial;
  };
  private layerMaterial: THREE.MeshStandardMaterial | null = null;
  private reflectionMaterials: THREE.Material[] | null = null;
  private shadowMesh: THREE.Mesh;
  private reflectionGroup: THREE.Group;
  private reflectionRoot: THREE.Group;

  private disposables: { dispose: () => void }[] = [];
  private cards: THREE.Group[] = [];

  private imgs: [MediaElement | null, MediaElement | null] = [null, null];
  private fileSources: [File | null, File | null] = [null, null];
  private texCanvases: [HTMLCanvasElement | null, HTMLCanvasElement | null] = [null, null];
  private texAlpha: [boolean, boolean] = [false, false];
  private videoLastTime: [number, number] = [-1, -1];

  public cardW = 2;
  public cardH = 2.8;
  public cardExt = 2.5;

  private playing = true;
  private time = 0;
  private zoom = 1;
  private zoomTarget = 1;
  private dirty = true;
  private busy = false;
  private contextLost = false;
  private scrubDown = false;

  // Orbit & inertia
  private pointers = new Map<number, [number, number]>();
  private pinchDist0 = 0;
  private dragging = false;
  private pvx = 0;
  private pvy = 0;
  private pointerMoveTime = 0;

  // Hover/gyro tilt & camera preset interpolation
  private tiltTarget: [number, number] = [0, 0];
  private camAngles: [number, number] = [0, 0];
  private camTarget: [number, number] = [0, 0];

  // Adaptive quality
  private aq = 1;
  private frameTimeAvg = 16.7;
  private aqUpAfter = 0;
  private aqLastChange = 0;
  private frameCounter = 0;

  private rafId = 0;
  private lastTick = performance.now();
  private resizeObserver: ResizeObserver;
  private gyroActive = false;
  private disposed = false;

  // Saved state during export
  private savedPixelRatio = 1;

  constructor(
    canvas: HTMLCanvasElement,
    container: HTMLElement,
    initialSettings: StudioSettings,
    callbacks: EngineCallbacks
  ) {
    this.canvas = canvas;
    this.container = container;
    this.settings = initialSettings;
    this.callbacks = callbacks;

    this.renderer = new THREE.WebGLRenderer({
      canvas,
      alpha: true,
      antialias: true,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.setClearColor(0, 0);

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(initialSettings.fov, 1, 0.1, 100);
    this.root = new THREE.Group();
    this.tiltGroup = new THREE.Group();
    this.scene.add(this.tiltGroup);
    this.tiltGroup.add(this.root);

    this.scene.add(new THREE.AmbientLight(0xffffff, 0.55));
    this.dirLight = new THREE.DirectionalLight(0xffffff, 0.9);
    this.dirLight.position.set(3, 4, 5);
    this.scene.add(this.dirLight);

    this.sweepLight = new THREE.PointLight(0xffffff, 0.5, 0);
    this.scene.add(this.sweepLight);

    this.pmrem = new THREE.PMREMGenerator(this.renderer);
    this.envStandard = createEnvTexture(this.pmrem, false);
    this.envHolo = createEnvTexture(this.pmrem, true);

    this.materials = {
      f: new THREE.MeshPhysicalMaterial(),
      b: new THREE.MeshPhysicalMaterial(),
      e: new THREE.MeshStandardMaterial({
        color: initialSettings.edge,
        roughness: 0.4,
      }),
    };

    this.shadowMesh = createShadowMesh();
    this.scene.add(this.shadowMesh);

    this.reflectionGroup = new THREE.Group();
    this.reflectionRoot = new THREE.Group();
    this.reflectionGroup.scale.y = -1;
    this.reflectionGroup.add(this.reflectionRoot);
    this.scene.add(this.reflectionGroup);

    // Initialize camera angles to preset
    const cp = CAMERA_PRESETS[initialSettings.camP] || CAMERA_PRESETS[0];
    this.camAngles = [cp[0], cp[1]];
    this.camTarget = [cp[0], cp[1]];

    // Initialize demo cards
    this.imgs = [
      createDemoCardCanvas(0, initialSettings.aspect),
      createDemoCardCanvas(1, initialSettings.aspect),
    ];

    this.bindEvents();
    this.resizeObserver = new ResizeObserver(() => this.resize());
    this.resizeObserver.observe(this.container);

    this.refresh();
    this.resize();
    this.lastTick = performance.now();
    this.rafId = requestAnimationFrame(this.tick);

    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(() => {
        if (this.disposed) return;
        if (this.regenerateDemoCards() || (!this.imgs[0] && !this.imgs[1])) {
          this.refresh();
        }
      });
    }
  }

  private bindEvents(): void {
    this.canvas.addEventListener('webglcontextlost', this.onContextLost);
    this.canvas.addEventListener('webglcontextrestored', this.onContextRestored);
    this.canvas.addEventListener('pointerdown', this.onPointerDown);
    this.canvas.addEventListener('pointermove', this.onPointerMove);
    this.canvas.addEventListener('pointerup', this.onPointerUp);
    this.canvas.addEventListener('pointercancel', this.onPointerUp);
    this.canvas.addEventListener('pointerleave', this.onPointerLeave);
    this.canvas.addEventListener('wheel', this.onWheel, { passive: false });
  }

  private unbindEvents(): void {
    this.canvas.removeEventListener('webglcontextlost', this.onContextLost);
    this.canvas.removeEventListener('webglcontextrestored', this.onContextRestored);
    this.canvas.removeEventListener('pointerdown', this.onPointerDown);
    this.canvas.removeEventListener('pointermove', this.onPointerMove);
    this.canvas.removeEventListener('pointerup', this.onPointerUp);
    this.canvas.removeEventListener('pointercancel', this.onPointerUp);
    this.canvas.removeEventListener('pointerleave', this.onPointerLeave);
    this.canvas.removeEventListener('wheel', this.onWheel);
    if (this.gyroActive) {
      window.removeEventListener('deviceorientation', this.onGyro);
    }
  }

  private onContextLost = (e: Event): void => {
    e.preventDefault();
    this.contextLost = true;
    this.callbacks.onToast('Graphics paused. Restoring...');
  };

  private onContextRestored = (): void => {
    try {
      this.envStandard = createEnvTexture(this.pmrem, false);
      this.envHolo = createEnvTexture(this.pmrem, true);
      this.applyMaterials();
      this.refresh();
      this.contextLost = false;
      this.callbacks.onToast('Graphics restored');
    } catch {
      this.callbacks.onToast('Could not restore graphics. Reload the page.');
    }
  };

  private pinchDist(): number {
    const [a, b] = [...this.pointers.values()];
    return Math.hypot(a[0] - b[0], a[1] - b[1]) || 1;
  }

  private onPointerDown = (e: PointerEvent): void => {
    this.callbacks.onFirstPointerDown?.();
    this.pointers.set(e.pointerId, [e.clientX, e.clientY]);
    this.canvas.setPointerCapture(e.pointerId);
    this.dragging = this.pointers.size === 1;
    this.pinchDist0 = this.pointers.size === 2 ? this.pinchDist() : 0;
    this.pvx = 0;
    this.pvy = 0;
    this.pointerMoveTime = performance.now();
    this.canvas.style.cursor = 'grabbing';
  };

  private onPointerMove = (e: PointerEvent): void => {
    // Hover tilt when mouse moves freely
    if (e.pointerType === 'mouse' && !this.dragging) {
      const r = this.canvas.getBoundingClientRect();
      if (r.width > 0 && r.height > 0) {
        this.tiltTarget[1] = ((e.clientX - r.left) / r.width - 0.5) * 0.7;
        this.tiltTarget[0] = ((e.clientY - r.top) / r.height - 0.5) * 0.5;
        this.dirty = true;
      }
    }

    const p = this.pointers.get(e.pointerId);
    if (!p) return;
    const dx = e.clientX - p[0];
    const dy = e.clientY - p[1];
    p[0] = e.clientX;
    p[1] = e.clientY;

    if (this.pointers.size === 2) {
      const d = this.pinchDist();
      if (this.pinchDist0) {
        this.zoomTarget = Math.max(0.5, Math.min(2, (this.zoomTarget * this.pinchDist0) / d));
      }
      this.pinchDist0 = d;
    } else if (this.dragging) {
      const now = performance.now();
      const dp = Math.max(8, now - this.pointerMoveTime) / 1000;
      const clampVel = (v: number) => Math.max(-14, Math.min(14, v));
      this.pointerMoveTime = now;
      this.root.rotation.y += dx * 0.01;
      this.root.rotation.x = this.playing
        ? Math.max(-0.9, Math.min(0.9, this.root.rotation.x + dy * 0.01))
        : this.root.rotation.x + dy * 0.01;
      this.pvy = clampVel(this.pvy * 0.4 + ((dx * 0.01) / dp) * 0.6);
      this.pvx = clampVel(this.pvx * 0.4 + ((dy * 0.01) / dp) * 0.6);
    }
    this.dirty = true;
  };

  private onPointerUp = (e: PointerEvent): void => {
    this.pointers.delete(e.pointerId);
    this.pinchDist0 = 0;
    this.dragging = this.pointers.size === 1;
    if (!this.pointers.size) {
      this.canvas.style.cursor = '';
      if (this.playing || performance.now() - this.pointerMoveTime > 90) {
        this.pvx = 0;
        this.pvy = 0;
      }
    }
  };

  private onPointerLeave = (): void => {
    this.tiltTarget[0] = 0;
    this.tiltTarget[1] = 0;
    this.dirty = true;
  };

  private onWheel = (e: WheelEvent): void => {
    e.preventDefault();
    const dy = Math.max(
      -120,
      Math.min(120, e.deltaMode === 1 ? e.deltaY * 16 : e.deltaY)
    );
    this.zoomTarget = Math.max(0.5, Math.min(2, this.zoomTarget * Math.exp(dy * 0.001)));
    this.dirty = true;
  };

  private onGyro = (e: DeviceOrientationEvent): void => {
    if (e.gamma == null || e.beta == null) return;
    this.tiltTarget[1] = Math.max(-1, Math.min(1, e.gamma / 40)) * 0.6;
    this.tiltTarget[0] = Math.max(-1, Math.min(1, (e.beta - 45) / 40)) * 0.5;
    this.dirty = true;
  };

  public async enableGyro(): Promise<boolean> {
    try {
      const devOri = window.DeviceOrientationEvent as unknown as {
        requestPermission?: () => Promise<string>;
      };
      if (devOri && devOri.requestPermission) {
        const res = await devOri.requestPermission();
        if (res !== 'granted') {
          this.callbacks.onToast('Motion access denied');
          return false;
        }
      }
    } catch {
      // Ignore permission API errors on non-iOS
    }
    if (!this.gyroActive) {
      window.addEventListener('deviceorientation', this.onGyro);
      this.gyroActive = true;
    }
    this.callbacks.onToast('Phone tilt on');
    return true;
  }

  public applySettings(next: StudioSettings): void {
    const prev = this.settings;
    this.settings = next;

    const aspectChanged = prev.aspect !== next.aspect;
    const geomChanged =
      prev.lay !== next.lay ||
      prev.rad !== next.rad ||
      prev.thick !== next.thick;
    const matChanged =
      prev.mat !== next.mat ||
      prev.edge !== next.edge ||
      prev.shine !== next.shine;
    const floorChanged = prev.shd !== next.shd || prev.ref !== next.ref;
    const fovChanged = prev.fov !== next.fov;
    const camChanged = prev.camP !== next.camP;

    if (prev.dur !== next.dur) {
      this.time = this.time % next.dur;
    }

    if (fovChanged) {
      this.camera.fov = next.fov;
      this.camera.updateProjectionMatrix();
    }

    if (camChanged) {
      const cp = CAMERA_PRESETS[next.camP] || CAMERA_PRESETS[0];
      this.camTarget[0] = cp[0];
      this.camTarget[1] = cp[1];
    }

    if (aspectChanged) {
      this.regenerateDemoCards();
      this.refresh();
    } else {
      if (matChanged) this.applyMaterials();
      if (geomChanged) this.buildCards();
      else if (floorChanged) this.updateFloor();
    }

    this.dirty = true;
  }

  public setPlaying(play: boolean): void {
    this.playing = play;
    if (this.playing && this.time >= this.settings.dur) {
      this.time = 0;
    }
    this.syncVideoPlayback();
    this.dirty = true;
  }

  public isPlaying(): boolean {
    return this.playing;
  }

  public setTime(seconds: number): void {
    this.time = seconds;
    this.dirty = true;
  }

  public getTime(): number {
    return this.time;
  }

  public setScrubbing(down: boolean): void {
    this.scrubDown = down;
  }

  public resetView(): void {
    this.time = 0;
    this.zoom = 1;
    this.zoomTarget = 1;
    this.root.rotation.set(0, 0, 0);
    this.tiltGroup.rotation.set(0, 0, 0);
    this.tiltTarget = [0, 0];
    this.pvx = 0;
    this.pvy = 0;
    this.dirty = true;
  }

  public setMedia(side: 0 | 1, media: MediaElement | null, file: File | null): void {
    this.imgs[side] = media;
    this.fileSources[side] = file;
    this.refresh();
    this.syncVideoPlayback();
  }

  public swapSides(): void {
    this.imgs.reverse();
    this.fileSources.reverse();
    this.refresh();
    this.syncVideoPlayback();
  }

  public resetToDemoCards(aspect: number): void {
    this.imgs = [createDemoCardCanvas(0, aspect), createDemoCardCanvas(1, aspect)];
    this.fileSources = [null, null];
    this.resetView();
    this.refresh();
  }

  public hasUserMedia(): boolean {
    return Boolean(
      (this.imgs[0] && !isDemoCanvas(this.imgs[0])) ||
        (this.imgs[1] && !isDemoCanvas(this.imgs[1]))
    );
  }

  public getVideos(): HTMLVideoElement[] {
    return this.imgs.filter(
      (m): m is HTMLVideoElement => m instanceof HTMLVideoElement
    );
  }

  public getMediaTuple(): [MediaElement | null, MediaElement | null] {
    return this.imgs;
  }

  public getFileSources(): [File | null, File | null] {
    return this.fileSources;
  }

  public getTextureCanvases(): [HTMLCanvasElement | null, HTMLCanvasElement | null] {
    return this.texCanvases;
  }

  public getCanvas(): HTMLCanvasElement {
    return this.canvas;
  }

  public syncVideoPlayback(): void {
    this.getVideos().forEach((v) => {
      if (this.playing && v.paused) {
        v.play().catch(() => {});
      } else if (!this.playing && !v.paused) {
        v.pause();
      }
    });
  }

  private regenerateDemoCards(): boolean {
    let changed = false;
    ([0, 1] as const).forEach((i) => {
      if (isDemoCanvas(this.imgs[i])) {
        this.imgs[i] = createDemoCardCanvas(i, this.settings.aspect);
        changed = true;
      }
    });
    return changed;
  }

  private applyMaterials(): void {
    const [r, m, cc, ccr, holo] = MATERIALS[this.settings.mat];
    [this.materials.f, this.materials.b].forEach((mat, i) => {
      mat.alphaTest = this.texAlpha[i] ? 0.4 : 0;
      mat.alphaToCoverage = this.texAlpha[i];
      mat.roughness = r;
      mat.metalness = m;
      mat.clearcoat = cc;
      mat.clearcoatRoughness = ccr;
      mat.envMap = holo ? this.envHolo : this.envStandard;
      mat.envMapIntensity = (holo ? 1.3 : 0.9) * this.settings.shine;
      mat.needsUpdate = true;
    });
    this.materials.e.color.set(this.settings.edge);
    if (this.layerMaterial) {
      this.layerMaterial.color.set(this.settings.edge);
    }
    this.syncReflectionMaterials();
  }

  private syncReflectionMaterials(): void {
    const src = [this.materials.f, this.materials.b, this.materials.e];
    if (!this.reflectionMaterials) {
      this.reflectionMaterials = src.map((m) => m.clone());
    }
    src.forEach((m, i) => {
      const rm = this.reflectionMaterials![i];
      rm.copy(m);
      rm.transparent = true;
      rm.opacity = i < 2 ? 0.22 : 0.15;
      rm.depthWrite = false;
      rm.needsUpdate = true;
    });
  }

  private updateFloor(): void {
    const fy = -this.cardH / 2 - 0.16;
    this.shadowMesh.visible = this.settings.shd;
    this.shadowMesh.position.y = fy;
    this.shadowMesh.scale.set(
      Math.max(this.cardW * 1.6, this.cardExt * 0.8),
      this.cardW * 0.7,
      1
    );

    this.reflectionRoot.clear();
    this.reflectionGroup.visible = this.settings.ref;
    this.reflectionGroup.position.y = 2 * fy;

    if (this.settings.ref) {
      this.syncReflectionMaterials();
      const rm = this.reflectionMaterials!;
      this.cards.forEach((c) => {
        const clone = c.clone();
        clone.traverse((o) => {
          if (o instanceof THREE.Mesh) {
            o.material =
              o.material === this.materials.f
                ? rm[0]
                : o.material === this.materials.b
                ? rm[1]
                : o.material === this.materials.e
                ? rm[2]
                : o.material;
          }
        });
        this.reflectionRoot.add(clone);
      });
    }
  }

  public setFloorVisible(visible: boolean): void {
    if (!visible) {
      this.shadowMesh.visible = false;
      this.reflectionGroup.visible = false;
    } else {
      this.updateFloor();
    }
  }

  private buildCards(): void {
    this.disposables.forEach((d) => d.dispose());
    this.disposables = [];
    this.root.clear();
    this.cards = [];
    this.layerMaterial = null;

    const layoutName = LAYOUT_NAMES[this.settings.lay] || 'Single';
    const layout = LAYOUTS[layoutName];
    const sh = createRoundedRectShape(
      this.cardW,
      this.cardH,
      Math.min(this.cardW, this.cardH) * this.settings.rad
    );
    const T = this.settings.thick;

    const gs = new THREE.ShapeGeometry(sh, 32);
    const ge = new THREE.ExtrudeGeometry(sh, {
      depth: T,
      bevelEnabled: false,
      curveSegments: 32,
    });
    applyCardUVs(gs, this.cardW, this.cardH);
    this.disposables.push(gs, ge);

    const hasAnyAlpha = this.texAlpha[0] || this.texAlpha[1];
    if (hasAnyAlpha) {
      const srcCanvas = this.texCanvases[this.texAlpha[0] ? 0 : 1];
      if (srcCanvas) {
        const { material, texture } = createAlphaLayerMaterial(
          srcCanvas,
          !this.texAlpha[0],
          this.settings.edge
        );
        this.layerMaterial = material;
        this.disposables.push(material, texture);
      }
    }

    layout.forEach(() => {
      const g = new THREE.Group();
      const f = new THREE.Mesh(gs, this.materials.f);
      const b = new THREE.Mesh(gs, this.materials.b);
      const e = new THREE.Mesh(ge, this.materials.e);
      f.position.z = T / 2 + 0.001;
      b.position.z = -T / 2 - 0.001;
      b.rotation.y = Math.PI;
      e.position.z = -T / 2;
      e.visible = !hasAnyAlpha;
      g.add(f, b, e);

      if (this.layerMaterial) {
        const n = Math.min(12, Math.max(3, Math.round(T * 400)));
        for (let k = 0; k < n; k++) {
          const layer = new THREE.Mesh(gs, this.layerMaterial);
          layer.position.z = -T / 2 + (T * k) / (n - 1);
          g.add(layer);
        }
      }

      this.root.add(g);
      this.cards.push(g);
    });

    this.cardExt =
      (Math.max(...layout.map((l) => Math.abs(l[0]))) * this.cardW * 2 +
        this.cardW) *
      1.25;
    this.updateFloor();
  }

  public refresh(): void {
    this.dirty = true;
    const d = this.imgs[0] ? getMediaDimensions(this.imgs[0]) : null;
    const aspect =
      this.settings.aspect ||
      (d && d[1] > 0 ? Math.min(2.2, Math.max(0.45, d[0] / d[1])) : 0.714);
    this.videoLastTime = [-1, -1];
    this.cardH = aspect > 1 ? 2.8 / aspect : 2.8;
    this.cardW = this.cardH * aspect;

    const maxAniso = this.renderer.capabilities.getMaxAnisotropy();

    ([0, 1] as const).forEach((i) => {
      const mat = i === 0 ? this.materials.f : this.materials.b;
      if (mat.map) mat.map.dispose();
      const res = createCardFaceTexture(
        i,
        this.imgs[i],
        this.cardW,
        this.cardH,
        maxAniso,
        { hasAlpha: this.texAlpha[0], canvas: this.texCanvases[0] }
      );
      this.texCanvases[i] = res.canvas;
      this.texAlpha[i] = res.hasAlpha;
      mat.map = res.texture;
      mat.needsUpdate = true;
    });

    this.applyMaterials();
    this.buildCards();
    this.emitThumbnails();
  }

  private emitThumbnails(): void {
    this.callbacks.onThumbnailsUpdate(
      this.texCanvases[0],
      this.texCanvases[1],
      this.cardW,
      this.cardH
    );
  }

  public syncVideoTextures(): void {
    ([0, 1] as const).forEach((i) => {
      const v = this.imgs[i];
      if (
        v instanceof HTMLVideoElement &&
        v.readyState > 1 &&
        v.currentTime !== this.videoLastTime[i]
      ) {
        this.videoLastTime[i] = v.currentTime;
        const c = this.texCanvases[i];
        if (!c) return;
        const x = c.getContext('2d')!;
        const [iw, ih] = getMediaDimensions(v);
        const s = Math.max(c.width / iw, c.height / ih);
        const w = iw * s;
        const h = ih * s;
        x.imageSmoothingQuality = 'medium';
        x.drawImage(v, (c.width - w) / 2, (c.height - h) / 2, w, h);
        const mat = i === 0 ? this.materials.f : this.materials.b;
        if (mat.map) mat.map.needsUpdate = true;
      }
    });
  }

  public fitDistance(aspect: number, margin: number): number {
    return (
      Math.max(this.cardH * margin, (this.cardExt * 1.1) / aspect) /
      (2 * Math.tan(0.30543))
    );
  }

  private updateCameraPosition(dist: number): void {
    const adjusted = dist * (0.3153 / Math.tan((this.camera.fov * Math.PI) / 360));
    const a = this.camAngles[0];
    const e = this.camAngles[1];
    this.camera.position.set(
      adjusted * Math.sin(a) * Math.cos(e),
      adjusted * Math.sin(e),
      adjusted * Math.cos(a) * Math.cos(e)
    );
    this.camera.lookAt(0, 0, 0);
  }

  public poseAtTime(tm: number): void {
    const { dur, rot, ez, cbz, rev, an, lay, lx, ly, mat, ref } = this.settings;
    const p0 = tm / dur;
    const hh = this.cardH / 2;
    const layoutName = LAYOUT_NAMES[lay] || 'Single';
    const layout = LAYOUTS[layoutName];
    const anSet = new Set(an);

    this.cards.forEach((c, i) => {
      const p = (((p0 - i * 0.1) % 1) + 1) % 1;
      const l = layout[i] || [0, 0, 0, 0];
      const a = computeRotationAngle(p, rot, ez, cbz) * rev;
      const s = Math.sin(p * 6.2832);
      let rx = 0;
      let ry = 0;
      let rz = l[3];
      let x = l[0] * this.cardW;
      let y = l[1];

      if (anSet.has(0)) ry += a;
      if (anSet.has(1)) rx += a;
      if (anSet.has(2)) {
        rx += a * 0.6;
        ry += a * 0.8;
      }
      if (anSet.has(3)) {
        y += s * 0.2;
        ry += s * 0.35;
        rx += Math.cos(p * 6.2832) * 0.1;
      }
      if (anSet.has(4)) {
        const th = s * 0.5;
        rz += th;
        x += hh * Math.sin(th);
        y += hh * (1 - Math.cos(th));
        ry += s * 0.15;
      }

      c.scale.setScalar(1);
      c.position.set(x, y, l[2]);
      c.rotation.set(rx, ry, rz);
    });

    this.sweepLight.position.set(Math.sin(p0 * 6.2832) * 4, 2, 5);

    if (ref) {
      this.reflectionRoot.rotation.set(
        this.root.rotation.x + this.tiltGroup.rotation.x,
        this.root.rotation.y + this.tiltGroup.rotation.y,
        this.root.rotation.z
      );
      this.cards.forEach((c, i) => {
        const r = this.reflectionRoot.children[i];
        if (r) {
          r.position.copy(c.position);
          r.rotation.copy(c.rotation);
        }
      });
    }

    this.dirLight.position.set(lx * 6, ly * 6, 5);
    this.sweepLight.position.x += (lx - 0.5) * 8;
    this.sweepLight.position.y += (ly - 0.67) * 6;
    const isHolo = mat === 'Holo';
    this.sweepLight.color.setHSL(
      isHolo ? (((lx + 1) / 2 + p0) % 1) : 0,
      isHolo ? 1 : 0,
      isHolo ? 0.7 : 1
    );
    this.sweepLight.intensity = isHolo ? 1.3 : 0.5;
  }

  private stepTiltAndCamera(dt: number): boolean {
    let moved = false;
    const k = 1 - Math.pow(0.001, dt);
    const targets: ['x' | 'y', number][] = [
      ['x', this.settings.tilt ? this.tiltTarget[0] : 0],
      ['y', this.settings.tilt ? this.tiltTarget[1] : 0],
    ];
    for (const [axis, v] of targets) {
      const cur = this.tiltGroup.rotation[axis];
      if (Math.abs(v - cur) > 5e-4) {
        this.tiltGroup.rotation[axis] =
          Math.abs(v - cur) < 2e-3 ? v : cur + (v - cur) * k;
        moved = true;
      }
    }
    for (let i = 0; i < 2; i++) {
      const cur = this.camAngles[i];
      const v = this.camTarget[i];
      if (Math.abs(v - cur) > 5e-4) {
        this.camAngles[i] = Math.abs(v - cur) < 2e-3 ? v : cur + (v - cur) * k;
        moved = true;
      }
    }
    return moved;
  }

  public resize(): void {
    if (this.busy || this.disposed) return;
    const w = this.container.clientWidth;
    const h = this.container.clientHeight;
    if (!w || !h) return;
    const d = Math.max(0.5, Math.min(1.75, window.devicePixelRatio || 1) * this.aq);
    this.renderer.setPixelRatio(
      w * h * d * d > 2.6e6 ? Math.sqrt(2.6e6 / (w * h)) : d
    );
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.callbacks.onResize?.();
    this.dirty = true;
  }

  private tick = (now: number): void => {
    if (this.disposed) return;
    this.rafId = requestAnimationFrame(this.tick);
    const dtMs = now - this.lastTick;
    const dt = Math.min(0.05, dtMs / 1000);
    this.lastTick = now;

    if (this.busy || this.contextLost) return;

    if (this.playing && dtMs < 100) {
      this.frameTimeAvg += (dtMs - this.frameTimeAvg) * 0.08;
      if (now - this.aqLastChange > 1500 && this.frameTimeAvg > 25 && this.aq > 0.5) {
        this.aq = Math.max(0.5, this.aq - 0.15);
        this.aqLastChange = now;
        this.aqUpAfter = now + 15000;
        this.resize();
      } else if (
        now > this.aqUpAfter &&
        now - this.aqLastChange > 3000 &&
        this.frameTimeAvg < 17.8 &&
        this.aq < 1
      ) {
        this.aq = Math.min(1, this.aq + 0.1);
        this.aqLastChange = now;
        this.resize();
      }
    }

    let go = this.dirty;
    this.dirty = false;

    if (this.playing) {
      go = true;
      this.time += dt;
      if (this.time >= this.settings.dur) {
        if (this.settings.loop) {
          this.time %= this.settings.dur;
        } else {
          this.time = this.settings.dur;
          this.playing = false;
          this.syncVideoPlayback();
          this.callbacks.onPlayingChange(false);
        }
      }
    }

    const rx = this.root.rotation.x;
    const ry = this.root.rotation.y;
    if (!this.dragging && !this.playing) {
      if (this.pvx || this.pvy) {
        this.root.rotation.y += this.pvy * dt;
        this.root.rotation.x += this.pvx * dt;
        const f = Math.pow(0.08, dt);
        this.pvx *= f;
        this.pvy *= f;
        if (Math.abs(this.pvx) < 0.01 && Math.abs(this.pvy) < 0.01) {
          this.pvx = 0;
          this.pvy = 0;
        }
        go = true;
      }
    } else if (!this.dragging && (rx || ry)) {
      const k = Math.pow(0.92, dt * 60);
      this.root.rotation.x = Math.abs(rx * k) < 5e-4 ? 0 : rx * k;
      this.root.rotation.y = Math.abs(ry * k) < 5e-4 ? 0 : ry * k;
      go = true;
    }

    if (this.zoom !== this.zoomTarget) {
      this.zoom =
        Math.abs(this.zoomTarget - this.zoom) < 0.002
          ? this.zoomTarget
          : this.zoom + (this.zoomTarget - this.zoom) * (1 - Math.pow(0.001, dt));
      go = true;
    }

    if (this.stepTiltAndCamera(dt)) go = true;
    if (!go) return;

    if (!this.scrubDown) {
      this.callbacks.onScrubSync(this.time / this.settings.dur);
    }

    this.updateCameraPosition(
      (this.fitDistance(this.camera.aspect, 1.9) * this.zoom * 100) /
        this.settings.xsc
    );
    this.poseAtTime(this.time);
    this.syncVideoTextures();

    if (++this.frameCounter % 15 === 0 && this.getVideos().length > 0) {
      this.emitThumbnails();
    }

    this.renderer.render(this.scene, this.camera);
  };

  // --- Export helpers ---

  public beginExport(
    isWebExport: boolean,
    size: number,
    clearColor: THREE.ColorRepresentation,
    clearAlpha: number
  ): void {
    this.busy = true;
    this.savedPixelRatio = this.renderer.getPixelRatio();
    if (!isWebExport) {
      this.root.rotation.set(0, 0, 0);
      this.tiltGroup.rotation.set(0, 0, 0);
      this.tiltTarget = [0, 0];
      this.canvas.style.opacity = '0.2';
      this.renderer.setPixelRatio(1);
      this.renderer.setSize(size, size, false);
      this.camera.aspect = 1;
      this.camera.updateProjectionMatrix();
      this.renderer.setClearColor(clearColor, clearAlpha);
      this.updateCameraPosition(
        (this.fitDistance(1, 1.6) * this.zoom * 100) / this.settings.xsc
      );
    }
  }

  public renderExportFrame(timeSeconds: number): void {
    this.syncVideoTextures();
    this.poseAtTime(timeSeconds);
    this.renderer.render(this.scene, this.camera);
  }

  public renderCurrent(): void {
    this.renderer.render(this.scene, this.camera);
  }

  public endExport(): void {
    this.busy = false;
    this.renderer.setClearColor(0, 0);
    this.canvas.style.opacity = '';
    this.renderer.setPixelRatio(this.savedPixelRatio);
    this.resize();
    this.syncVideoPlayback();
    this.dirty = true;
  }

  public dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.rafId);
    this.resizeObserver.disconnect();
    this.unbindEvents();
    this.disposables.forEach((d) => d.dispose());
    this.materials.f.map?.dispose();
    this.materials.b.map?.dispose();
    this.materials.f.dispose();
    this.materials.b.dispose();
    this.materials.e.dispose();
    this.reflectionMaterials?.forEach((m) => m.dispose());
    this.envStandard.dispose();
    this.envHolo.dispose();
    this.pmrem.dispose();
    this.renderer.dispose();
  }
}
