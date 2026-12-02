import * as THREE from 'three';
import type { MediaElement } from '../types/studio';
import { getMediaDimensions } from '../utils/media';

export function createEnvTexture(
  pmrem: THREE.PMREMGenerator,
  isHolo: boolean
): THREE.Texture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 256;
  const x = c.getContext('2d')!;
  const g = x.createLinearGradient(0, 0, 512, 0);
  if (isHolo) {
    ['#ff3df0', '#19e6ff', '#fff23d', '#2dff9a', '#ff3df0'].forEach((k, i) =>
      g.addColorStop(i / 4, k)
    );
  } else {
    g.addColorStop(0, '#e8e8e8');
    g.addColorStop(1, '#8e8e8e');
  }
  x.fillStyle = g;
  x.fillRect(0, 0, 512, 256);
  x.fillStyle = 'rgba(255,255,255,.95)';
  x.fillRect(60, 40, 90, 60);
  x.fillRect(330, 70, 120, 40);
  x.fillStyle = 'rgba(0,0,0,.35)';
  x.fillRect(0, 170, 512, 86);

  const tx = new THREE.CanvasTexture(c);
  tx.mapping = THREE.EquirectangularReflectionMapping;
  const env = pmrem.fromEquirectangular(tx).texture;
  tx.dispose();
  return env;
}

export function createDemoCardCanvas(
  side: 0 | 1,
  aspect: number
): HTMLCanvasElement & { dm?: number } {
  const a = aspect || 0.714;
  const c = document.createElement('canvas') as HTMLCanvasElement & { dm?: number };
  c.height = 900;
  c.width = Math.round(900 * a);
  const x = c.getContext('2d')!;
  const w = c.width;
  const h = 900;
  const m = Math.min(w, h);
  const g = x.createLinearGradient(0, 0, w, h);
  c.dm = 1;
  x.textAlign = 'center';

  if (side === 0) {
    g.addColorStop(0, '#1d2b64');
    g.addColorStop(0.55, '#7b3fe4');
    g.addColorStop(1, '#f8a05c');
    x.fillStyle = g;
    x.fillRect(0, 0, w, h);
    for (let k = 0; k < 6; k++) {
      x.fillStyle = `rgba(255,255,255,${0.05 + k * 0.012})`;
      x.beginPath();
      x.arc(w / 2, h * 0.46, m * (0.52 - k * 0.07), 0, 7);
      x.fill();
    }
    x.fillStyle = '#fff';
    x.font = `800 ${m * 0.15}px Manrope,sans-serif`;
    x.fillText('FLIPKARD', w / 2, h * 0.5);
    x.font = `600 ${m * 0.045}px Manrope,sans-serif`;
    x.fillText('STUDIO · SAMPLE FRONT', w / 2, h * 0.58);
    x.strokeStyle = 'rgba(255,255,255,.55)';
    x.lineWidth = m * 0.012;
    x.strokeRect(m * 0.05, m * 0.05, w - m * 0.1, h - m * 0.1);
  } else {
    g.addColorStop(0, '#0b0b12');
    g.addColorStop(1, '#2a2a3a');
    x.fillStyle = g;
    x.fillRect(0, 0, w, h);
    x.strokeStyle = 'rgba(255,255,255,.12)';
    x.lineWidth = 2;
    for (let k = -h; k < w + h; k += m * 0.08) {
      x.beginPath();
      x.moveTo(k, 0);
      x.lineTo(k + h, h);
      x.moveTo(k + h, 0);
      x.lineTo(k, h);
      x.stroke();
    }
    x.fillStyle = '#fff';
    x.beginPath();
    x.arc(w / 2, h / 2, m * 0.17, 0, 7);
    x.fill();
    x.fillStyle = '#0b0b12';
    x.font = `800 ${m * 0.2}px Manrope,sans-serif`;
    x.fillText('F', w / 2, h / 2 + m * 0.07);
    x.fillStyle = 'rgba(255,255,255,.8)';
    x.font = `600 ${m * 0.045}px Manrope,sans-serif`;
    x.fillText('SAMPLE BACK', w / 2, h * 0.78);
  }
  return c;
}

export interface FaceTextureResult {
  texture: THREE.CanvasTexture;
  canvas: HTMLCanvasElement;
  hasAlpha: boolean;
}

export function createCardFaceTexture(
  side: 0 | 1,
  media: MediaElement | null,
  cardWidth: number,
  cardHeight: number,
  maxAnisotropy: number,
  frontAlphaMask: { hasAlpha: boolean; canvas: HTMLCanvasElement | null }
): FaceTextureResult {
  const aspect = cardWidth / cardHeight;
  const c = document.createElement('canvas');
  c.height = 1024;
  c.width = Math.round(1024 * aspect);
  const x = c.getContext('2d')!;
  x.imageSmoothingQuality = 'high';

  if (media) {
    const [iw, ih] = getMediaDimensions(media);
    const s = Math.max(c.width / iw, 1024 / ih);
    const w = iw * s;
    const h = ih * s;
    x.drawImage(media, (c.width - w) / 2, (1024 - h) / 2, w, h);
  } else {
    const g = x.createLinearGradient(0, 0, c.width, 1024);
    g.addColorStop(0, side ? '#000' : '#4a4a4a');
    g.addColorStop(1, side ? '#555' : '#0a0a0a');
    x.fillStyle = g;
    x.fillRect(0, 0, c.width, 1024);
    x.fillStyle = 'rgba(255,255,255,.92)';
    x.font = `700 ${c.width / 5}px Manrope,sans-serif`;
    x.textAlign = 'center';
    x.fillText(side ? 'BACK' : 'FRONT', c.width / 2, 560);
    x.font = `500 ${c.width / 16}px Manrope,sans-serif`;
    x.fillText('upload your art', c.width / 2, 650);
  }

  let hasAlpha = false;
  if (media) {
    try {
      const data = x.getImageData(0, 0, c.width, 1024).data;
      for (let k = 3; k < data.length; k += 32) {
        if (data[k] < 250) {
          hasAlpha = true;
          break;
        }
      }
    } catch {
      // Cross-origin canvas safeguard
    }
  } else if (side === 1 && frontAlphaMask.hasAlpha && frontAlphaMask.canvas) {
    x.globalCompositeOperation = 'destination-in';
    x.save();
    x.translate(c.width, 0);
    x.scale(-1, 1);
    x.drawImage(frontAlphaMask.canvas, 0, 0, c.width, 1024);
    x.restore();
    x.globalCompositeOperation = 'source-over';
    hasAlpha = true;
  }

  if (!hasAlpha) {
    x.globalCompositeOperation = 'destination-over';
    x.fillStyle = '#fff';
    x.fillRect(0, 0, c.width, 1024);
    x.globalCompositeOperation = 'source-over';
  }

  const texture = new THREE.CanvasTexture(c);
  texture.colorSpace = THREE.SRGBColorSpace;
  if (media instanceof HTMLVideoElement) {
    texture.generateMipmaps = false;
    texture.minFilter = THREE.LinearFilter;
  }
  texture.anisotropy = maxAnisotropy;

  return { texture, canvas: c, hasAlpha };
}
