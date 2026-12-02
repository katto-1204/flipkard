import type { CubicBezier } from '../types/studio';

export function clamp01(x: number): number {
  return Math.min(1, Math.max(0, x));
}

export function smootherstep(x: number): number {
  return x * x * x * (x * (x * 6 - 15) + 10);
}

export function solveCubicBezier(c: CubicBezier, x: number): number {
  if (x <= 0) return 0;
  if (x >= 1) return 1;
  let lo = 0;
  let hi = 1;
  let t = x;
  for (let i = 0; i < 24; i++) {
    t = (lo + hi) / 2;
    const u = 1 - t;
    if (3 * u * u * t * c[0] + 3 * u * t * t * c[2] + t * t * t < x) {
      lo = t;
    } else {
      hi = t;
    }
  }
  const u = 1 - t;
  return 3 * u * u * t * c[1] + 3 * u * t * t * c[3] + t * t * t;
}

export function evalEasing(ezIndex: number, x: number, customBezier: CubicBezier): number {
  switch (ezIndex) {
    case 0:
      return smootherstep(x);
    case 1:
      return x;
    case 2:
      return 1 + 2.70158 * (x - 1) ** 3 + 1.70158 * (x - 1) ** 2;
    case 3:
      return x * x * x;
    case 4:
      return 1 - (1 - x) ** 3;
    case 5: {
      const n = 7.5625;
      const d = 2.75;
      let t = x;
      if (t < 1 / d) return n * t * t;
      if (t < 2 / d) {
        t -= 1.5 / d;
        return n * t * t + 0.75;
      }
      if (t < 2.5 / d) {
        t -= 2.25 / d;
        return n * t * t + 0.9375;
      }
      t -= 2.625 / d;
      return n * t * t + 0.984375;
    }
    case 6:
      return x <= 0
        ? 0
        : x >= 1
        ? 1
        : Math.pow(2, -10 * x) * Math.sin((x * 10 - 0.75) * 2.0943951) + 1;
    case 7:
      return 2.70158 * x * x * x - 1.70158 * x * x;
    case 8:
      return Math.min(1, Math.floor(x * 5) / 4);
    case 9:
      return solveCubicBezier(customBezier, x);
    default:
      return smootherstep(x);
  }
}

export function computeRotationAngle(
  p: number,
  rotDeg: number,
  ezIndex: number,
  customBezier: CubicBezier
): number {
  if (rotDeg % 360) {
    const tri = p < 0.5 ? p * 2 : 2 - 2 * p;
    return evalEasing(ezIndex, clamp01((tri - 0.1) / 0.8), customBezier) * Math.PI;
  }
  const s = (p * rotDeg) / 180;
  const k = Math.floor(s);
  return (k + evalEasing(ezIndex, clamp01((s - k - 0.14) / 0.72), customBezier)) * Math.PI;
}
