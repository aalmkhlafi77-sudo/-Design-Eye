export interface RgbColor {
  r: number;
  g: number;
  b: number;
}

export interface BgRemovalOptions {
  /** 10..120 color distance threshold */
  tolerance: number;
  /** 0..100 edge transition softness */
  edgeSoftness: number;
  /** 0..100 color decontamination / halo removal strength */
  defringe: number;
  /** 0..100 Sobel gradient barrier strength to prevent bleeding across edges */
  edgeProtection: number;
  /** Optional explicit background color picked by user */
  pickedBg?: RgbColor | null;
}

export interface BgRemovalResult {
  rgba: Uint8ClampedArray;
  stats: {
    foregroundPixels: number;
    edgePixels: number;
    backgroundPixels: number;
  };
}

/**
 * Redmean perceptual squared color distance (returns roughly 0..585000).
 * Far better than raw Euclidean RGB for preserving edge detail without haloing.
 */
export function perceptualColorDistSq(
  r1: number,
  g1: number,
  b1: number,
  r2: number,
  g2: number,
  b2: number
): number {
  const rMean = (r1 + r2) * 0.5;
  const dr = r1 - r2;
  const dg = g1 - g2;
  const db = b1 - b2;
  const wr = 2 + rMean / 256;
  const wg = 4;
  const wb = 2 + (255 - rMean) / 256;
  return wr * dr * dr + wg * dg * dg + wb * db * db;
}

/**
 * Samples representative background colors along the outer border rim.
 * Clusters border pixels coarsely so gradients or two-tone backdrops are handled cleanly.
 */
export function sampleBorderBackgroundPalette(
  data: Uint8ClampedArray,
  width: number,
  height: number
): RgbColor[] {
  if (width <= 0 || height <= 0) return [{ r: 255, g: 255, b: 255 }];

  const bins = new Map<number, { rSum: number; gSum: number; bSum: number; count: number }>();
  const addPixel = (x: number, y: number) => {
    const idx = (y * width + x) * 4;
    if (data[idx + 3] < 32) return; // Ignore already-transparent pixels
    const r = data[idx];
    const g = data[idx + 1];
    const b = data[idx + 2];
    const key = ((r >> 4) << 8) | ((g >> 4) << 4) | (b >> 4);
    const entry = bins.get(key);
    if (entry) {
      entry.rSum += r;
      entry.gSum += g;
      entry.bSum += b;
      entry.count += 1;
    } else {
      bins.set(key, { rSum: r, gSum: g, bSum: b, count: 1 });
    }
  };

  const rim = Math.min(3, Math.floor(Math.min(width, height) / 4));
  const stepX = Math.max(1, Math.floor(width / 120));
  const stepY = Math.max(1, Math.floor(height / 120));

  for (let d = 0; d <= rim; d++) {
    for (let x = 0; x < width; x += stepX) {
      addPixel(x, d);
      addPixel(x, height - 1 - d);
    }
    for (let y = 0; y < height; y += stepY) {
      addPixel(d, y);
      addPixel(width - 1 - d, y);
    }
  }

  if (bins.size === 0) return [{ r: 255, g: 255, b: 255 }];

  const sorted = Array.from(bins.values()).sort((a, b) => b.count - a.count);
  const palette: RgbColor[] = [];
  for (const b of sorted.slice(0, 6)) {
    const avg = {
      r: Math.round(b.rSum / b.count),
      g: Math.round(b.gSum / b.count),
      b: Math.round(b.bSum / b.count),
    };
    const isDuplicate = palette.some(
      (p) => perceptualColorDistSq(p.r, p.g, p.b, avg.r, avg.g, avg.b) < 900
    );
    if (!isDuplicate) palette.push(avg);
    if (palette.length >= 4) break;
  }

  return palette.length ? palette : [{ r: 255, g: 255, b: 255 }];
}

function minDistSqToPalette(r: number, g: number, b: number, palette: RgbColor[]): { distSq: number; nearest: RgbColor } {
  let best = Infinity;
  let nearest = palette[0];
  for (let i = 0; i < palette.length; i++) {
    const c = palette[i];
    const d = perceptualColorDistSq(r, g, b, c.r, c.g, c.b);
    if (d < best) {
      best = d;
      nearest = c;
    }
  }
  return { distSq: best, nearest };
}

/**
 * Edge-safe local background removal pipeline:
 * 1. Computes Sobel gradient magnitude per pixel so strong edges block flood leak into the subject.
 * 2. Seeds geodesic flood fill from border pixels (and user erase marks) using perceptual color distance + gradient barrier.
 * 3. Builds a tight narrow Trimap band along the transition edge ONLY.
 * 4. Projects unknown edge pixels onto local Foreground (F) & Background (B) vectors for crisp sub-pixel alpha.
 * 5. Performs edge-only color decontamination (despill) without altering interior foreground pixels at all.
 */
export function removeBackgroundEdgeSafe(
  srcRgba: Uint8ClampedArray,
  width: number,
  height: number,
  options: BgRemovalOptions,
  userMask?: Int8Array // 1 = force keep foreground, -1 = force erase background, 0 = auto
): BgRemovalResult {
  const total = width * height;
  const out = new Uint8ClampedArray(srcRgba);
  if (total === 0) {
    return { rgba: out, stats: { foregroundPixels: 0, edgePixels: 0, backgroundPixels: 0 } };
  }

  const palette = options.pickedBg
    ? [options.pickedBg, ...sampleBorderBackgroundPalette(srcRgba, width, height).slice(0, 2)]
    : sampleBorderBackgroundPalette(srcRgba, width, height);

  // Luma buffer for fast Sobel edge barrier
  const luma = new Float32Array(total);
  for (let i = 0; i < total; i++) {
    const p = i * 4;
    luma[i] = 0.299 * srcRgba[p] + 0.587 * srcRgba[p + 1] + 0.114 * srcRgba[p + 2];
  }

  const grad = new Float32Array(total);
  for (let y = 1; y < height - 1; y++) {
    const row = y * width;
    for (let x = 1; x < width - 1; x++) {
      const idx = row + x;
      const gx =
        -luma[idx - width - 1] +
        luma[idx - width + 1] -
        2 * luma[idx - 1] +
        2 * luma[idx + 1] -
        luma[idx + width - 1] +
        luma[idx + width + 1];
      const gy =
        -luma[idx - width - 1] -
        2 * luma[idx - width] -
        luma[idx - width + 1] +
        luma[idx + width - 1] +
        2 * luma[idx + width] +
        luma[idx + width + 1];
      grad[idx] = Math.hypot(gx, gy) * 0.25;
    }
  }

  // Tolerance maps 10..120 -> perceptual distance threshold
  const tol = Math.max(8, Math.min(130, options.tolerance));
  const maxDistSq = tol * tol * 4.5;
  const gradScale = (Math.max(0, Math.min(100, options.edgeProtection)) / 100) * 1.4;

  // Mask: 0 = foreground, 1 = background
  const bgMask = new Uint8Array(total);
  const visited = new Uint8Array(total);
  const queue = new Int32Array(total);
  let qHead = 0;
  let qTail = 0;

  const trySeed = (idx: number, force = false) => {
    if (visited[idx]) return;
    if (userMask && userMask[idx] === 1) return; // Protected foreground
    const p = idx * 4;
    if (srcRgba[p + 3] < 20) {
      visited[idx] = 1;
      bgMask[idx] = 1;
      queue[qTail++] = idx;
      return;
    }
    if (force) {
      visited[idx] = 1;
      bgMask[idx] = 1;
      queue[qTail++] = idx;
      return;
    }
    const { distSq } = minDistSqToPalette(srcRgba[p], srcRgba[p + 1], srcRgba[p + 2], palette);
    if (distSq <= maxDistSq) {
      visited[idx] = 1;
      bgMask[idx] = 1;
      queue[qTail++] = idx;
    }
  };

  // Seed perimeter
  for (let x = 0; x < width; x++) {
    trySeed(x);
    trySeed((height - 1) * width + x);
  }
  for (let y = 1; y < height - 1; y++) {
    trySeed(y * width);
    trySeed(y * width + width - 1);
  }

  // Seed user erase strokes
  if (userMask) {
    for (let i = 0; i < total; i++) {
      if (userMask[i] === -1) {
        trySeed(i, true);
      }
    }
  }

  // Edge-aware flood fill from seeds
  const dx4 = [1, -1, 0, 0];
  const dy4 = [0, 0, 1, -1];
  while (qHead < qTail) {
    const curr = queue[qHead++];
    const cx = curr % width;
    const cy = (curr / width) | 0;
    const cp = curr * 4;
    const cr = srcRgba[cp];
    const cg = srcRgba[cp + 1];
    const cb = srcRgba[cp + 2];

    for (let k = 0; k < 4; k++) {
      const nx = cx + dx4[k];
      const ny = cy + dy4[k];
      if (nx < 0 || nx >= width || ny < 0 || ny >= height) continue;
      const nIdx = ny * width + nx;
      if (visited[nIdx]) continue;
      if (userMask && userMask[nIdx] === 1) {
        visited[nIdx] = 1;
        continue;
      }

      const np = nIdx * 4;
      if (srcRgba[np + 3] < 20) {
        visited[nIdx] = 1;
        bgMask[nIdx] = 1;
        queue[qTail++] = nIdx;
        continue;
      }

      const nr = srcRgba[np];
      const ng = srcRgba[np + 1];
      const nb = srcRgba[np + 2];
      const { distSq: palDistSq } = minDistSqToPalette(nr, ng, nb, palette);
      const stepDistSq = perceptualColorDistSq(cr, cg, cb, nr, ng, nb);

      // Edge barrier attenuates effective allowed tolerance on sharp boundaries
      const edgePenalty = 1 + (grad[nIdx] / 38) * gradScale;
      const effectivePalLimit = maxDistSq / edgePenalty;
      const stepLimit = maxDistSq * 0.45;

      if (palDistSq <= effectivePalLimit || (stepDistSq <= stepLimit && palDistSq <= maxDistSq * 1.15)) {
        visited[nIdx] = 1;
        bgMask[nIdx] = 1;
        queue[qTail++] = nIdx;
      }
    }
  }

  // Build narrow Trimap ONLY along border transitions between bgMask=1 and bgMask=0
  // trimap: 0 = sure bg, 255 = sure fg, 128 = unknown edge band
  const trimap = new Uint8Array(total);
  for (let i = 0; i < total; i++) {
    trimap[i] = bgMask[i] ? 0 : 255;
  }

  const bandRadius = options.edgeSoftness > 0 ? Math.max(1, Math.min(4, Math.round(options.edgeSoftness / 28) + 1)) : 1;
  const distToFg = new Uint8Array(total);
  distToFg.fill(255);
  const distToBg = new Uint8Array(total);
  distToBg.fill(255);

  for (let y = 1; y < height - 1; y++) {
    for (let x = 1; x < width - 1; x++) {
      const idx = y * width + x;
      const cur = bgMask[idx];
      if (
        bgMask[idx - 1] !== cur ||
        bgMask[idx + 1] !== cur ||
        bgMask[idx - width] !== cur ||
        bgMask[idx + width] !== cur
      ) {
        if (cur === 1) distToFg[idx] = 1;
        else distToBg[idx] = 1;
      }
    }
  }

  for (let pass = 1; pass < bandRadius; pass++) {
    for (let y = 1; y < height - 1; y++) {
      for (let x = 1; x < width - 1; x++) {
        const idx = y * width + x;
        if (bgMask[idx] === 1 && distToFg[idx] === 255) {
          if (
            distToFg[idx - 1] === pass ||
            distToFg[idx + 1] === pass ||
            distToFg[idx - width] === pass ||
            distToFg[idx + width] === pass
          ) {
            distToFg[idx] = pass + 1;
          }
        } else if (bgMask[idx] === 0 && distToBg[idx] === 255) {
          if (
            distToBg[idx - 1] === pass ||
            distToBg[idx + 1] === pass ||
            distToBg[idx - width] === pass ||
            distToBg[idx + width] === pass
          ) {
            distToBg[idx] = pass + 1;
          }
        }
      }
    }
  }

  for (let i = 0; i < total; i++) {
    if (userMask && userMask[i] === 1) {
      trimap[i] = 255;
    } else if (userMask && userMask[i] === -1) {
      trimap[i] = 0;
    } else if (
      (bgMask[i] === 1 && distToFg[i] <= bandRadius) ||
      (bgMask[i] === 0 && distToBg[i] <= bandRadius)
    ) {
      trimap[i] = 128;
    }
  }

  // Compute initial alpha channel
  const alpha = new Float32Array(total);
  const localBgR = new Float32Array(total);
  const localBgG = new Float32Array(total);
  const localBgB = new Float32Array(total);

  const searchR = bandRadius + 2;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const idx = y * width + x;
      if (trimap[idx] === 0) {
        alpha[idx] = 0;
        continue;
      }
      if (trimap[idx] === 255) {
        alpha[idx] = 1;
        continue;
      }

      // Unknown edge pixel: gather nearby sure-F and sure-B samples
      let fR = 0, fG = 0, fB = 0, fCnt = 0;
      let bR = 0, bG = 0, bB = 0, bCnt = 0;
      const yMin = Math.max(0, y - searchR);
      const yMax = Math.min(height - 1, y + searchR);
      const xMin = Math.max(0, x - searchR);
      const xMax = Math.min(width - 1, x + searchR);

      for (let sy = yMin; sy <= yMax; sy++) {
        for (let sx = xMin; sx <= xMax; sx++) {
          const sIdx = sy * width + sx;
          const sp = sIdx * 4;
          if (trimap[sIdx] === 255) {
            fR += srcRgba[sp];
            fG += srcRgba[sp + 1];
            fB += srcRgba[sp + 2];
            fCnt++;
          } else if (trimap[sIdx] === 0) {
            bR += srcRgba[sp];
            bG += srcRgba[sp + 1];
            bB += srcRgba[sp + 2];
            bCnt++;
          }
        }
      }

      const p = idx * 4;
      const cr = srcRgba[p];
      const cg = srcRgba[p + 1];
      const cb = srcRgba[p + 2];
      const { nearest } = minDistSqToPalette(cr, cg, cb, palette);

      const B = bCnt > 0 ? { r: bR / bCnt, g: bG / bCnt, b: bB / bCnt } : nearest;
      localBgR[idx] = B.r;
      localBgG[idx] = B.g;
      localBgB[idx] = B.b;

      if (fCnt === 0) {
        alpha[idx] = bgMask[idx] ? 0 : 1;
        continue;
      }

      const F = { r: fR / fCnt, g: fG / fCnt, b: fB / fCnt };
      const vR = F.r - B.r;
      const vG = F.g - B.g;
      const vB = F.b - B.b;
      const denom = vR * vR + vG * vG + vB * vB;

      if (denom < 48) {
        // Similar colors at boundary -> soft mask distance fallback
        alpha[idx] = bgMask[idx] ? 0.25 : 0.85;
      } else {
        const dot = (cr - B.r) * vR + (cg - B.g) * vG + (cb - B.b) * vB;
        const proj = Math.max(0, Math.min(1, dot / denom));
        // Gentle S-curve keeps crisp boundary contrast without staircase aliasing
        alpha[idx] = proj * proj * (3 - 2 * proj);
      }
    }
  }

  // Edge-only subtle alpha smoothing when edgeSoftness > 10
  const smoothedAlpha = new Float32Array(alpha);
  if (options.edgeSoftness > 10) {
    const mix = Math.min(0.65, options.edgeSoftness / 150);
    for (let y = 1; y < height - 1; y++) {
      for (let x = 1; x < width - 1; x++) {
        const idx = y * width + x;
        if (trimap[idx] !== 128) continue;
        const avg =
          (alpha[idx] * 2 +
            alpha[idx - 1] +
            alpha[idx + 1] +
            alpha[idx - width] +
            alpha[idx + width]) /
          6;
        smoothedAlpha[idx] = alpha[idx] * (1 - mix) + avg * mix;
      }
    }
  }

  // Finalize RGBA output + edge color decontamination (despill)
  const defringeStrength = Math.max(0, Math.min(1, options.defringe / 100));
  let foregroundPixels = 0;
  let edgePixels = 0;
  let backgroundPixels = 0;

  for (let i = 0; i < total; i++) {
    const p = i * 4;
    const origA = srcRgba[p + 3] / 255;
    const finalA = smoothedAlpha[i] * origA;
    const aByte = Math.max(0, Math.min(255, Math.round(finalA * 255)));

    out[p + 3] = aByte;

    if (aByte === 0) {
      backgroundPixels++;
    } else if (aByte === 255) {
      foregroundPixels++;
      // Interior foreground pixels remain 100% untouched in RGB
    } else {
      edgePixels++;
      if (defringeStrength > 0 && trimap[i] === 128 && finalA > 0.08) {
        const invA = 1 / Math.max(0.22, finalA);
        const bgR = localBgR[i];
        const bgG = localBgG[i];
        const bgB = localBgB[i];
        const cleanR = Math.max(0, Math.min(255, (srcRgba[p] - (1 - finalA) * bgR) * invA));
        const cleanG = Math.max(0, Math.min(255, (srcRgba[p + 1] - (1 - finalA) * bgG) * invA));
        const cleanB = Math.max(0, Math.min(255, (srcRgba[p + 2] - (1 - finalA) * bgB) * invA));
        const w = defringeStrength * (1 - finalA * 0.65);
        out[p] = Math.round(srcRgba[p] * (1 - w) + cleanR * w);
        out[p + 1] = Math.round(srcRgba[p + 1] * (1 - w) + cleanG * w);
        out[p + 2] = Math.round(srcRgba[p + 2] * (1 - w) + cleanB * w);
      }
    }
  }

  return {
    rgba: out,
    stats: { foregroundPixels, edgePixels, backgroundPixels },
  };
}

/**
 * Applies a keep (+1) or erase (-1) circular brush dab onto the manual override mask.
 */
export function paintMaskBrush(
  mask: Int8Array,
  width: number,
  height: number,
  cx: number,
  cy: number,
  radius: number,
  value: 1 | -1 | 0
): void {
  const rSq = radius * radius;
  const x0 = Math.max(0, Math.floor(cx - radius));
  const y0 = Math.max(0, Math.floor(cy - radius));
  const x1 = Math.min(width - 1, Math.ceil(cx + radius));
  const y1 = Math.min(height - 1, Math.ceil(cy + radius));
  for (let y = y0; y <= y1; y++) {
    const dy = y - cy;
    for (let x = x0; x <= x1; x++) {
      const dx = x - cx;
      if (dx * dx + dy * dy <= rSq) {
        mask[y * width + x] = value;
      }
    }
  }
}
