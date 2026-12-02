import * as THREE from 'three';

export function createRoundedRectShape(w: number, h: number, r: number): THREE.Shape {
  const s = new THREE.Shape();
  const x = -w / 2;
  const y = -h / 2;
  s.moveTo(x + r, y);
  s.lineTo(x + w - r, y);
  s.quadraticCurveTo(x + w, y, x + w, y + r);
  s.lineTo(x + w, y + h - r);
  s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  s.lineTo(x + r, y + h);
  s.quadraticCurveTo(x, y + h, x, y + h - r);
  s.lineTo(x, y + r);
  s.quadraticCurveTo(x, y, x + r, y);
  return s;
}

export function applyCardUVs(
  geometry: THREE.BufferGeometry,
  cardWidth: number,
  cardHeight: number
): void {
  const uv = geometry.attributes.uv;
  for (let i = 0; i < uv.count; i++) {
    uv.setXY(i, uv.getX(i) / cardWidth + 0.5, uv.getY(i) / cardHeight + 0.5);
  }
}

export function createAlphaLayerMaterial(
  srcCanvas: HTMLCanvasElement,
  flipX: boolean,
  edgeColor: string
): { material: THREE.MeshStandardMaterial; texture: THREE.CanvasTexture } {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = Math.round((512 * srcCanvas.height) / srcCanvas.width);
  const x = c.getContext('2d')!;
  x.fillStyle = '#000';
  x.fillRect(0, 0, c.width, c.height);

  const q = document.createElement('canvas');
  q.width = c.width;
  q.height = c.height;
  const y = q.getContext('2d')!;
  if (flipX) {
    y.translate(c.width, 0);
    y.scale(-1, 1);
  }
  y.drawImage(srcCanvas, 0, 0, c.width, c.height);
  y.globalCompositeOperation = 'source-in';
  y.setTransform(1, 0, 0, 1, 0, 0);
  y.fillStyle = '#fff';
  y.fillRect(0, 0, c.width, c.height);
  x.drawImage(q, 0, 0);

  const texture = new THREE.CanvasTexture(c);
  const material = new THREE.MeshStandardMaterial({
    color: edgeColor,
    roughness: 0.4,
    alphaMap: texture,
    alphaTest: 0.5,
    side: THREE.DoubleSide,
  });

  return { material, texture };
}

export function createShadowMesh(): THREE.Mesh {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const x = c.getContext('2d')!;
  const g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, 'rgba(0,0,0,.6)');
  g.addColorStop(1, 'rgba(0,0,0,0)');
  x.fillStyle = g;
  x.fillRect(0, 0, 128, 128);

  const tex = new THREE.CanvasTexture(c);
  const mat = new THREE.MeshBasicMaterial({
    map: tex,
    transparent: true,
    depthWrite: false,
  });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), mat);
  mesh.rotation.x = -Math.PI / 2;
  mesh.renderOrder = -1;
  return mesh;
}
