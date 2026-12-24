import test from 'node:test';
import assert from 'node:assert/strict';
import {
  alignLayerInCanvas,
  buildBackgroundCss,
  clampZoom,
  computeCurvedTextPath,
  computeSnapPosition,
  computeWrapperShadow,
  createLayer,
  expandGroupSelection,
  getShapeStyles,
  groupLayersByIds,
  hexToRgba,
  moveLayersByDelta,
  resizeLayerDims,
  sanitizeImportedProjectState,
  sanitizeMediaSrc,
  scaleCanvasPreset,
  scaleCustomCanvasDims,
  seedDefaultState,
  ungroupLayersByIds,
} from './studioMath';
import { buildTemplate } from './templates';

test('hexToRgba converts 3-digit and 6-digit hex colors accurately', () => {
  assert.equal(hexToRgba('#fff', 0.5), 'rgba(255, 255, 255, 0.5)');
  assert.equal(hexToRgba('#2f9a79', 0.8), 'rgba(47, 154, 121, 0.8)');
  assert.equal(hexToRgba('rgba(1,2,3,0.4)', 1), 'rgba(1,2,3,0.4)');
});

test('computeSnapPosition snaps layer center to artboard center within threshold', () => {
  const snapped = computeSnapPosition(395, 196, 220, 180, 1020, 574, 8);
  assert.equal(snapped.x, 400);
  assert.equal(snapped.y, 197);
  assert.equal(snapped.guideV, 510);
  assert.equal(snapped.guideH, 287);

  const free = computeSnapPosition(100, 120, 200, 150, 1020, 574, 8);
  assert.equal(free.x, 100);
  assert.equal(free.y, 120);
  assert.equal(free.guideV, null);
  assert.equal(free.guideH, null);
});

test('alignLayerInCanvas aligns unlocked layers and ignores locked layers', () => {
  const l = createLayer('a', 'card', { x: 10, y: 20, width: 200, height: 100 });
  assert.equal(alignLayerInCanvas(l, 'centerX', 1000, 600).x, 400);
  assert.equal(alignLayerInCanvas(l, 'centerY', 1000, 600).y, 250);
  assert.equal(alignLayerInCanvas(l, 'right', 1000, 600).x, 800);
  assert.equal(alignLayerInCanvas(l, 'bottom', 1000, 600).y, 500);

  const locked = { ...l, locked: true };
  assert.equal(alignLayerInCanvas(locked, 'centerX', 1000, 600).x, 10);
});

test('clampZoom bounds zoom between 0.25 and 2.5', () => {
  assert.equal(clampZoom(0.1), 0.25);
  assert.equal(clampZoom(4.2), 2.5);
  assert.equal(clampZoom(1.234), 1.23);
});

test('buildBackgroundCss handles solid, linear, radial, and transparent modes', () => {
  assert.equal(
    buildBackgroundCss({
      bgMode: 'linear',
      bgTransparent: true,
      bgSolid: '#000',
      bgAngle: 90,
      bgC1: '#111',
      bgC2: '#222',
      bgC3: '#333',
      bgUseC3: true,
    }),
    'transparent'
  );
  assert.equal(
    buildBackgroundCss({
      bgMode: 'solid',
      bgTransparent: false,
      bgSolid: '#140f2c',
      bgAngle: 90,
      bgC1: '#111',
      bgC2: '#222',
      bgC3: '#333',
      bgUseC3: true,
    }),
    '#140f2c'
  );
  assert.equal(
    buildBackgroundCss({
      bgMode: 'linear',
      bgTransparent: false,
      bgSolid: '#000',
      bgAngle: 135,
      bgC1: '#111',
      bgC2: '#222',
      bgC3: '#333',
      bgUseC3: false,
    }),
    'linear-gradient(135deg, #111, #222)'
  );
});

test('computeWrapperShadow generates shadow and glow layers when enabled', () => {
  const l = createLayer('s1', 'card', { shadowEnabled: true, shadowIntensity: 50, glowIntensity: 40 });
  const sh = computeWrapperShadow(l);
  assert.ok(sh.includes('rgba(0, 0, 0, 0.50)'));
  assert.ok(sh.includes('rgba(34, 211, 238, 0.4'));
  assert.equal(computeWrapperShadow({ ...l, shadowEnabled: false }), 'none');
});

test('getShapeStyles and computeCurvedTextPath return valid CSS and SVG paths', () => {
  assert.equal(getShapeStyles('circle', 12).br, '50%');
  assert.ok(getShapeStyles('hexagon', 0).clip.startsWith('polygon('));
  const arc = computeCurvedTextPath(300, 300, 120, 100);
  assert.ok(arc.pathD.includes(' A 100 100 '));
  const circle = computeCurvedTextPath(300, 300, 360, 100);
  assert.equal((circle.pathD.match(/ A /g) || []).length, 2);
});

test('resizeLayerDims maintains aspect ratio for icons and scales fontSize', () => {
  const icon = createLayer('i1', 'icon', { x: 100, y: 100, width: 72, height: 72, fontSize: 44 });
  const next = resizeLayerDims(icon, 100, 72, 72, -28, 28);
  assert.equal(next.width, 100);
  assert.equal(next.height, 100);
  assert.equal(next.fontSize, 72);
});

test('scaleCanvasPreset, scaleCustomCanvasDims, and seedDefaultState produce valid artboard geometry', () => {
  assert.deepEqual(scaleCanvasPreset('1080x1080'), { canvasW: 900, canvasH: 900 });
  assert.equal(scaleCanvasPreset('invalid'), null);
  assert.deepEqual(scaleCustomCanvasDims(800, 600), { canvasW: 800, canvasH: 600 });
  assert.deepEqual(scaleCustomCanvasDims(2400, 1200), { canvasW: 1020, canvasH: 510 });

  const seeded = seedDefaultState();
  assert.equal(seeded.layers.length, 3);
  assert.equal(seeded.pages.length, 1);

  const menu = buildTemplate('menu', 'data:image/png;base64,abc');
  assert.ok(menu.layers.length >= 8);
  assert.equal(menu.presetValue, '794x1123');
});

test('layer grouping, expansion, ungrouping, and batch movement behave consistently', () => {
  const l1 = createLayer('a', 'card', { x: 10, y: 20 });
  const l2 = createLayer('b', 'card', { x: 50, y: 80 });
  const l3 = createLayer('c', 'text', { x: 100, y: 120, locked: true });
  const grouped = groupLayersByIds([l1, l2, l3], ['a', 'b'], 'grp_1');

  assert.equal(grouped[0].groupId, 'grp_1');
  assert.equal(grouped[1].groupId, 'grp_1');
  assert.equal(grouped[2].groupId, undefined);

  assert.deepEqual(expandGroupSelection(grouped, ['a']).sort(), ['a', 'b']);

  const moved = moveLayersByDelta(grouped, ['a', 'b', 'c'], 15, -5);
  assert.equal(moved[0].x, 25);
  assert.equal(moved[0].y, 15);
  assert.equal(moved[1].x, 65);
  assert.equal(moved[2].x, 100); // Locked layer stays put

  const ungrouped = ungroupLayersByIds(moved, ['a']);
  assert.equal(ungrouped[0].groupId, undefined);
  assert.equal(ungrouped[1].groupId, undefined);
});

test('sanitizeMediaSrc and sanitizeImportedProjectState block unsafe URLs and bound canvas geometry', () => {
  assert.equal(sanitizeMediaSrc('javascript:alert(1)'), undefined);
  assert.equal(sanitizeMediaSrc('data:text/html,<script>alert(1)</script>'), undefined);
  assert.equal(sanitizeMediaSrc('data:image/png;base64,iVBOR'), 'data:image/png;base64,iVBOR');
  assert.equal(sanitizeMediaSrc('/brand/logo-mark.png'), '/brand/logo-mark.png');
  assert.equal(sanitizeMediaSrc('https://example.com/img.png'), 'https://example.com/img.png');

  const maliciousJson = JSON.parse(
    JSON.stringify({
      canvasW: 999999,
      canvasH: -50,
      activePageIdx: 99,
      layers: [
        { id: 'l1', type: 'image', src: 'javascript:alert(1)' },
        { id: 'l2', type: 'image', src: 'data:image/png;base64,AAA' },
      ],
    })
  );
  const sanitized = sanitizeImportedProjectState(maliciousJson);
  assert.equal(sanitized.canvasW, 8000);
  assert.equal(sanitized.canvasH, 120);
  assert.equal(sanitized.activePageIdx, 0);
  assert.equal(sanitized.layers[0].src, undefined);
  assert.equal(sanitized.layers[1].src, 'data:image/png;base64,AAA');
});

