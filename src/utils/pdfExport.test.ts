import test from 'node:test';
import assert from 'node:assert/strict';
import { computePdfPrintLayout } from './pdfExport';

test('computePdfPrintLayout computes exact A4 dimensions, 3mm bleed, and 8 corner crop marks', () => {
  const a4Portrait = computePdfPrintLayout(636, 900, {
    includeBleed: true,
    includeCropMarks: true,
  });
  assert.equal(a4Portrait.trimWidthMm, 210);
  assert.equal(a4Portrait.trimHeightMm, 297);
  assert.equal(a4Portrait.bleedMm, 3);
  assert.equal(a4Portrait.orientation, 'portrait');
  assert.equal(a4Portrait.artboardW, 216);
  assert.equal(a4Portrait.artboardH, 303);
  assert.equal(a4Portrait.cropMarks.length, 8);
  assert.ok(a4Portrait.pageWidthMm > a4Portrait.artboardW);

  const a4Landscape = computePdfPrintLayout(900, 636, {
    includeBleed: false,
    includeCropMarks: false,
  });
  assert.equal(a4Landscape.trimWidthMm, 297);
  assert.equal(a4Landscape.trimHeightMm, 210);
  assert.equal(a4Landscape.orientation, 'landscape');
  assert.equal(a4Landscape.pageWidthMm, 297);
  assert.equal(a4Landscape.cropMarks.length, 0);
});

test('computePdfPrintLayout scales custom canvas sizes proportionally for print', () => {
  const square = computePdfPrintLayout(1080, 1080, {
    includeBleed: true,
    includeCropMarks: true,
  });
  assert.equal(square.trimWidthMm, square.trimHeightMm);
  assert.ok(square.trimWidthMm >= 180 && square.trimWidthMm <= 350);
  assert.equal(square.cropMarks.length, 8);
});
