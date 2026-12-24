import { jsPDF } from 'jspdf';

export interface PdfPrintLayout {
  trimWidthMm: number;
  trimHeightMm: number;
  bleedMm: number;
  pageWidthMm: number;
  pageHeightMm: number;
  artboardX: number;
  artboardY: number;
  artboardW: number;
  artboardH: number;
  orientation: 'portrait' | 'landscape';
  cropMarks: { x1: number; y1: number; x2: number; y2: number }[];
}

/**
 * Computes physical millimeter page dimensions, print bleed extension, and vector crop marks
 * for a given studio canvas pixel size. Recognizes A4 portrait/landscape precisely (210x297mm).
 */
export function computePdfPrintLayout(
  canvasW: number,
  canvasH: number,
  opts: { includeBleed: boolean; includeCropMarks: boolean; bleedMm?: number }
): PdfPrintLayout {
  const ratio = canvasW / Math.max(1, canvasH);
  let trimWidthMm: number;
  let trimHeightMm: number;

  if (Math.abs(ratio - 636 / 900) < 0.03) {
    trimWidthMm = 210;
    trimHeightMm = 297;
  } else if (Math.abs(ratio - 900 / 636) < 0.03) {
    trimWidthMm = 297;
    trimHeightMm = 210;
  } else {
    // Convert pixels at ~96 DPI (0.264583 mm/px), clamped to reasonable print scale (100..420mm max side)
    const rawW = canvasW * 0.264583;
    const rawH = canvasH * 0.264583;
    const scale = Math.min(350 / Math.max(rawW, rawH), Math.max(1, 180 / Math.max(rawW, rawH)));
    trimWidthMm = Number((rawW * scale).toFixed(2));
    trimHeightMm = Number((rawH * scale).toFixed(2));
  }

  const bleedMm = opts.includeBleed ? (opts.bleedMm ?? 3) : 0;
  const marginMm = opts.includeCropMarks ? Math.max(bleedMm + 5, 8) : bleedMm;

  const pageWidthMm = Number((trimWidthMm + marginMm * 2).toFixed(2));
  const pageHeightMm = Number((trimHeightMm + marginMm * 2).toFixed(2));

  // Image covers trim box + bleed when bleed is active
  const artboardX = Number((marginMm - bleedMm).toFixed(2));
  const artboardY = Number((marginMm - bleedMm).toFixed(2));
  const artboardW = Number((trimWidthMm + bleedMm * 2).toFixed(2));
  const artboardH = Number((trimHeightMm + bleedMm * 2).toFixed(2));

  const cropMarks: { x1: number; y1: number; x2: number; y2: number }[] = [];
  if (opts.includeCropMarks) {
    const tx0 = marginMm;
    const ty0 = marginMm;
    const tx1 = marginMm + trimWidthMm;
    const ty1 = marginMm + trimHeightMm;
    const offset = Math.max(1.5, bleedMm > 0 ? bleedMm + 0.8 : 2);
    const len = 4.5;

    // Top-left
    cropMarks.push({ x1: tx0 - offset - len, y1: ty0, x2: tx0 - offset, y2: ty0 });
    cropMarks.push({ x1: tx0, y1: ty0 - offset - len, x2: tx0, y2: ty0 - offset });
    // Top-right
    cropMarks.push({ x1: tx1 + offset, y1: ty0, x2: tx1 + offset + len, y2: ty0 });
    cropMarks.push({ x1: tx1, y1: ty0 - offset - len, x2: tx1, y2: ty0 - offset });
    // Bottom-left
    cropMarks.push({ x1: tx0 - offset - len, y1: ty1, x2: tx0 - offset, y2: ty1 });
    cropMarks.push({ x1: tx0, y1: ty1 + offset, x2: tx0, y2: ty1 + offset + len });
    // Bottom-right
    cropMarks.push({ x1: tx1 + offset, y1: ty1, x2: tx1 + offset + len, y2: ty1 });
    cropMarks.push({ x1: tx1, y1: ty1 + offset, x2: tx1, y2: ty1 + offset + len });
  }

  return {
    trimWidthMm,
    trimHeightMm,
    bleedMm,
    pageWidthMm,
    pageHeightMm,
    artboardX,
    artboardY,
    artboardW,
    artboardH,
    orientation: pageWidthMm >= pageHeightMm ? 'landscape' : 'portrait',
    cropMarks,
  };
}

/**
 * Generates a print-ready multi-page PDF document from rendered page PNG data URLs,
 * embedding vector crop marks and exact trim/bleed geometry on every page.
 */
export function buildAndSavePdfFromPages(
  fileName: string,
  pageImages: string[],
  canvasW: number,
  canvasH: number,
  opts: { includeBleed: boolean; includeCropMarks: boolean }
): void {
  const layout = computePdfPrintLayout(canvasW, canvasH, opts);
  const doc = new jsPDF({
    orientation: layout.orientation,
    unit: 'mm',
    format: [layout.pageWidthMm, layout.pageHeightMm],
    compress: true,
  });

  pageImages.forEach((imgData, idx) => {
    if (idx > 0) {
      doc.addPage([layout.pageWidthMm, layout.pageHeightMm], layout.orientation);
    }

    doc.addImage(
      imgData,
      'PNG',
      layout.artboardX,
      layout.artboardY,
      layout.artboardW,
      layout.artboardH,
      undefined,
      'FAST'
    );

    if (opts.includeCropMarks && layout.cropMarks.length > 0) {
      doc.setDrawColor(20, 20, 20);
      doc.setLineWidth(0.2);
      for (const mark of layout.cropMarks) {
        doc.line(mark.x1, mark.y1, mark.x2, mark.y2);
      }

      if (opts.includeBleed) {
        // Subtle dashed trim hairline reference only if user turned on bleed + crop marks
        const margin = layout.artboardX + layout.bleedMm;
        doc.setDrawColor(140, 140, 140);
        doc.setLineWidth(0.1);
        doc.rect(margin, margin, layout.trimWidthMm, layout.trimHeightMm, 'S');
      }
    }
  });

  doc.save(`${fileName}.pdf`);
}
