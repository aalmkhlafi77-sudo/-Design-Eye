import { RetouchMode } from '../types/studio';

export interface DabParams {
  width: number;
  height: number;
  cx: number;
  cy: number;
  radius: number;
  strength: number; // 0..100
  feather: number; // 0..100
  mode: RetouchMode;
}

/**
 * Pure pixel-level local brush algorithm operating on an RGBA Uint8ClampedArray patch.
 * Decoupled from DOM Canvas2D so it can be unit-tested deterministically.
 */
export function applyRetouchDabToPatch(
  data: Uint8ClampedArray,
  patchX0: number,
  patchY0: number,
  params: DabParams
): Uint8ClampedArray {
  const { width: w, height: h, cx, cy, radius, mode } = params;
  const r = Math.max(3, Math.round(radius));
  const strength = Math.max(0, Math.min(1, params.strength / 100));
  const feather = Math.max(0, Math.min(1, params.feather / 100));
  const copy = new Uint8ClampedArray(data);

  // Average surrounding ring color for Spot Heal
  let avgR = 0;
  let avgG = 0;
  let avgB = 0;
  let count = 0;
  if (mode === 'heal') {
    for (let py = 0; py < h; py += 2) {
      for (let px = 0; px < w; px += 2) {
        const dx = patchX0 + px - cx;
        const dy = patchY0 + py - cy;
        const dist = Math.hypot(dx, dy);
        if (dist >= r * 0.55 && dist <= r * 0.98) {
          const i = (py * w + px) * 4;
          avgR += copy[i];
          avgG += copy[i + 1];
          avgB += copy[i + 2];
          count++;
        }
      }
    }
    if (count > 0) {
      avgR /= count;
      avgG /= count;
      avgB /= count;
    }
  }

  const innerR = r * (1 - feather * 0.85);
  const blurRad = mode === 'smooth' ? Math.max(1, Math.min(4, Math.round(r / 10))) : 0;

  for (let py = 0; py < h; py++) {
    for (let px = 0; px < w; px++) {
      const dx = patchX0 + px - cx;
      const dy = patchY0 + py - cy;
      const dist = Math.hypot(dx, dy);
      if (dist > r) continue;

      let falloff = 1;
      if (dist > innerR) {
        falloff = 1 - (dist - innerR) / Math.max(1, r - innerR);
        falloff = falloff * falloff * (3 - 2 * falloff);
      }
      const alpha = Math.min(1, falloff * strength);
      const i = (py * w + px) * 4;

      if (mode === 'brighten') {
        const boost = 1 + alpha * 0.28;
        const lift = alpha * 14;
        data[i] = Math.min(255, copy[i] * boost + lift);
        data[i + 1] = Math.min(255, copy[i + 1] * boost + lift);
        data[i + 2] = Math.min(255, copy[i + 2] * boost + lift * 0.9);
      } else if (mode === 'heal' && count > 0) {
        const blend = alpha * 0.65;
        data[i] = copy[i] * (1 - blend) + avgR * blend;
        data[i + 1] = copy[i + 1] * (1 - blend) + avgG * blend;
        data[i + 2] = copy[i + 2] * (1 - blend) + avgB * blend;
      } else if (mode === 'smooth') {
        let sumR = 0;
        let sumG = 0;
        let sumB = 0;
        let wSum = 0;
        const cR = copy[i];
        const cG = copy[i + 1];
        const cB = copy[i + 2];
        const colorThreshold = 34 + strength * 28;
        for (let ky = -blurRad; ky <= blurRad; ky++) {
          const ny = py + ky;
          if (ny < 0 || ny >= h) continue;
          for (let kx = -blurRad; kx <= blurRad; kx++) {
            const nx = px + kx;
            if (nx < 0 || nx >= w) continue;
            const ni = (ny * w + nx) * 4;
            const diff =
              Math.abs(copy[ni] - cR) +
              Math.abs(copy[ni + 1] - cG) +
              Math.abs(copy[ni + 2] - cB);
            if (diff < colorThreshold) {
              const weight = 1 - diff / colorThreshold;
              sumR += copy[ni] * weight;
              sumG += copy[ni + 1] * weight;
              sumB += copy[ni + 2] * weight;
              wSum += weight;
            }
          }
        }
        if (wSum > 0) {
          const blend = alpha * 0.72;
          data[i] = cR * (1 - blend) + (sumR / wSum) * blend;
          data[i + 1] = cG * (1 - blend) + (sumG / wSum) * blend;
          data[i + 2] = cB * (1 - blend) + (sumB / wSum) * blend;
        }
      }
    }
  }
  return data;
}
