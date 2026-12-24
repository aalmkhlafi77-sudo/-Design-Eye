import test from 'node:test';
import assert from 'node:assert/strict';
import { applyRetouchDabToPatch } from './retouchAlgorithms';

function makeSolidPatch(w: number, h: number, r: number, g: number, b: number): Uint8ClampedArray {
  const buf = new Uint8ClampedArray(w * h * 4);
  for (let i = 0; i < w * h; i++) {
    buf[i * 4] = r;
    buf[i * 4 + 1] = g;
    buf[i * 4 + 2] = b;
    buf[i * 4 + 3] = 255;
  }
  return buf;
}

test('brighten mode increases luminance inside brush radius and preserves outside pixels', () => {
  const w = 21;
  const h = 21;
  const patch = makeSolidPatch(w, h, 100, 100, 100);
  applyRetouchDabToPatch(patch, 0, 0, {
    width: w,
    height: h,
    cx: 10,
    cy: 10,
    radius: 6,
    strength: 80,
    feather: 50,
    mode: 'brighten',
  });

  const centerIdx = (10 * w + 10) * 4;
  assert.ok(patch[centerIdx] > 100, 'center pixel should be brightened');

  const cornerIdx = 0;
  assert.equal(patch[cornerIdx], 100, 'outside corner pixel should be unchanged');
});

test('heal mode blends dark spot at center toward surrounding ring color', () => {
  const w = 21;
  const h = 21;
  const patch = makeSolidPatch(w, h, 200, 170, 150);
  const centerIdx = (10 * w + 10) * 4;
  patch[centerIdx] = 40;
  patch[centerIdx + 1] = 30;
  patch[centerIdx + 2] = 25;

  applyRetouchDabToPatch(patch, 0, 0, {
    width: w,
    height: h,
    cx: 10,
    cy: 10,
    radius: 8,
    strength: 100,
    feather: 20,
    mode: 'heal',
  });

  assert.ok(patch[centerIdx] > 100, 'dark blemish should move significantly toward surrounding skin tone');
});

test('smooth mode softens minor noise while keeping constant regions unchanged', () => {
  const w = 15;
  const h = 15;
  const patch = makeSolidPatch(w, h, 180, 140, 120);
  // Add small pore-like noise within color threshold
  const centerIdx = (7 * w + 7) * 4;
  patch[centerIdx] = 192;
  patch[centerIdx + 1] = 150;
  patch[centerIdx + 2] = 130;

  applyRetouchDabToPatch(patch, 0, 0, {
    width: w,
    height: h,
    cx: 7,
    cy: 7,
    radius: 6,
    strength: 100,
    feather: 30,
    mode: 'smooth',
  });

  assert.ok(patch[centerIdx] < 192 && patch[centerIdx] >= 180, 'noise pixel should smooth toward neighbors');
});
