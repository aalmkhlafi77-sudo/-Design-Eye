import test from 'node:test';
import assert from 'node:assert/strict';
import {
  paintMaskBrush,
  removeBackgroundEdgeSafe,
  sampleBorderBackgroundPalette,
} from './bgRemoval';

function makeRectScene(width: number, height: number): Uint8ClampedArray {
  // White backdrop (250, 250, 250), crisp teal foreground square (24, 150, 120) at [10..30, 10..30]
  // with a 1px anti-aliased border ring blended 50/50 at the perimeter.
  const rgba = new Uint8ClampedArray(width * height * 4);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const p = (y * width + x) * 4;
      const inCore = x >= 11 && x <= 29 && y >= 11 && y <= 29;
      const onEdge = !inCore && x >= 10 && x <= 30 && y >= 10 && y <= 30;
      if (inCore) {
        rgba[p] = 24;
        rgba[p + 1] = 150;
        rgba[p + 2] = 120;
        rgba[p + 3] = 255;
      } else if (onEdge) {
        rgba[p] = Math.round((250 + 24) / 2);
        rgba[p + 1] = Math.round((250 + 150) / 2);
        rgba[p + 2] = Math.round((250 + 120) / 2);
        rgba[p + 3] = 255;
      } else {
        rgba[p] = 250;
        rgba[p + 1] = 250;
        rgba[p + 2] = 250;
        rgba[p + 3] = 255;
      }
    }
  }
  return rgba;
}

test('sampleBorderBackgroundPalette detects outer rim color accurately', () => {
  const scene = makeRectScene(40, 40);
  const pal = sampleBorderBackgroundPalette(scene, 40, 40);
  assert.ok(pal.length >= 1);
  assert.ok(pal[0].r > 240 && pal[0].g > 240 && pal[0].b > 240);
});

test('removeBackgroundEdgeSafe removes background cleanly without distorting interior foreground RGB or alpha', () => {
  const w = 40;
  const h = 40;
  const scene = makeRectScene(w, h);
  const res = removeBackgroundEdgeSafe(scene, w, h, {
    tolerance: 34,
    edgeSoftness: 40,
    defringe: 75,
    edgeProtection: 70,
    pickedBg: null,
  });

  // Outer background corner must be 100% transparent
  assert.equal(res.rgba[3], 0);
  assert.equal(res.rgba[(2 * w + 2) * 4 + 3], 0);

  // Deep interior foreground pixel must remain 100% opaque with exact untouched RGB
  const centerIdx = (20 * w + 20) * 4;
  assert.equal(res.rgba[centerIdx + 3], 255);
  assert.equal(res.rgba[centerIdx], 24);
  assert.equal(res.rgba[centerIdx + 1], 150);
  assert.equal(res.rgba[centerIdx + 2], 120);

  // Edge transition pixels should have smooth partial alpha instead of binary jagged cutout
  const edgeAlpha = res.rgba[(10 * w + 20) * 4 + 3];
  assert.ok(edgeAlpha > 0 && edgeAlpha < 255, `Expected partial alpha at edge, got ${edgeAlpha}`);
  assert.ok(res.stats.foregroundPixels > 250);
  assert.ok(res.stats.backgroundPixels > 900);
});

test('enclosed white highlight inside foreground border is protected from flood removal', () => {
  const w = 40;
  const h = 40;
  const scene = makeRectScene(w, h);
  // Paint an enclosed bright white specular dot inside the teal object (18..22, 18..22)
  for (let y = 18; y <= 22; y++) {
    for (let x = 18; x <= 22; x++) {
      const p = (y * w + x) * 4;
      scene[p] = 250;
      scene[p + 1] = 250;
      scene[p + 2] = 250;
    }
  }
  const res = removeBackgroundEdgeSafe(scene, w, h, {
    tolerance: 34,
    edgeSoftness: 30,
    defringe: 60,
    edgeProtection: 70,
  });

  // Interior highlight should stay opaque because the solid border blocks outer flood fill
  const innerWhiteAlpha = res.rgba[(20 * w + 20) * 4 + 3];
  assert.equal(innerWhiteAlpha, 255);
});

test('paintMaskBrush keep (+1) and erase (-1) strictly override automated segmentation', () => {
  const w = 40;
  const h = 40;
  const scene = makeRectScene(w, h);
  const mask = new Int8Array(w * h);

  // Force keep at (2, 2) which is background
  paintMaskBrush(mask, w, h, 2, 2, 2, 1);
  // Force erase at (20, 20) which is core foreground
  paintMaskBrush(mask, w, h, 20, 20, 2, -1);

  const res = removeBackgroundEdgeSafe(
    scene,
    w,
    h,
    {
      tolerance: 34,
      edgeSoftness: 0,
      defringe: 0,
      edgeProtection: 65,
    },
    mask
  );

  assert.equal(res.rgba[(2 * w + 2) * 4 + 3], 255);
  assert.equal(res.rgba[(20 * w + 20) * 4 + 3], 0);
});
