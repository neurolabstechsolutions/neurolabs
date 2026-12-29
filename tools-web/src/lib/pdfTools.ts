export interface PdfFileMeta {
  pageCount: number;
}

async function yieldToMain(): Promise<void> {
  const w = window as Window & { scheduler?: { yield?: () => Promise<void> } };
  if (w.scheduler?.yield) {
    await w.scheduler.yield();
    return;
  }
  await new Promise<void>((resolve) => window.setTimeout(resolve, 0));
}

async function loadPdfLib() {
  return import('pdf-lib');
}

async function loadPdfJs() {
  const pdfjs = await import('pdfjs-dist');
  const workerModule = await import('pdfjs-dist/build/pdf.worker.min.mjs?url');
  pdfjs.GlobalWorkerOptions.workerSrc = workerModule.default;
  return pdfjs;
}

export async function getPdfPageCount(file: File): Promise<number> {
  const { PDFDocument } = await loadPdfLib();
  const bytes = await file.arrayBuffer();
  const doc = await PDFDocument.load(bytes, { ignoreEncryption: true });
  return doc.getPageCount();
}

export async function renderPdfPageThumbnail(
  file: File,
  pageNumber = 1,
  targetWidth = 340,
): Promise<{ dataUrl: string; width: number; height: number; totalPages: number }> {
  const pdfjs = await loadPdfJs();
  const buffer = await file.arrayBuffer();
  const pdf = await pdfjs.getDocument({ data: new Uint8Array(buffer) }).promise;
  const safePage = Math.min(Math.max(1, pageNumber), pdf.numPages);
  const page = await pdf.getPage(safePage);
  const baseVp = page.getViewport({ scale: 1 });
  const scale = targetWidth / Math.max(1, baseVp.width);
  const vp = page.getViewport({ scale });

  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.floor(vp.width));
  canvas.height = Math.max(1, Math.floor(vp.height));
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  await page.render({ canvasContext: ctx, viewport: vp }).promise;

  const dataUrl = canvas.toDataURL('image/jpeg', 0.85);
  const width = canvas.width;
  const height = canvas.height;
  canvas.width = 0;
  canvas.height = 0;
  return { dataUrl, width, height, totalPages: pdf.numPages };
}

export async function renderPdfPagesGridThumbnails(
  file: File,
  maxThumbs = 12,
  targetWidth = 220,
): Promise<{ page: number; dataUrl: string; width: number; height: number }[]> {
  const pdfjs = await loadPdfJs();
  const buffer = await file.arrayBuffer();
  const pdf = await pdfjs.getDocument({ data: new Uint8Array(buffer) }).promise;
  const count = Math.min(pdf.numPages, maxThumbs);
  const out: { page: number; dataUrl: string; width: number; height: number }[] = [];

  for (let p = 1; p <= count; p++) {
    const page = await pdf.getPage(p);
    const baseVp = page.getViewport({ scale: 1 });
    const scale = targetWidth / Math.max(1, baseVp.width);
    const vp = page.getViewport({ scale });
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.floor(vp.width));
    canvas.height = Math.max(1, Math.floor(vp.height));
    const ctx = canvas.getContext('2d')!;
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    await page.render({ canvasContext: ctx, viewport: vp }).promise;
    out.push({
      page: p,
      dataUrl: canvas.toDataURL('image/jpeg', 0.82),
      width: canvas.width,
      height: canvas.height,
    });
    canvas.width = 0;
    canvas.height = 0;
    await yieldToMain();
  }
  return out;
}

export async function mergePdfFiles(
  files: File[],
  onProgress?: (pct: number) => void,
): Promise<Uint8Array> {
  const { PDFDocument } = await loadPdfLib();
  const out = await PDFDocument.create();
  for (let i = 0; i < files.length; i++) {
    const bytes = await files[i].arrayBuffer();
    const src = await PDFDocument.load(bytes);
    const pages = await out.copyPages(src, src.getPageIndices());
    for (const p of pages) out.addPage(p);
    onProgress?.(Math.round(((i + 1) / files.length) * 100));
    await yieldToMain();
  }
  return out.save();
}

export function parsePageRanges(spec: string, maxPages: number): number[] {
  const cleaned = spec.trim();
  if (!cleaned) return [];
  const indices: number[] = [];
  const seen = new Set<number>();

  for (const token of cleaned.split(',')) {
    const part = token.trim();
    if (!part) continue;
    const rangeMatch = /^(\d+)\s*-\s*(\d+)$/.exec(part);
    if (rangeMatch) {
      let start = Number(rangeMatch[1]);
      let end = Number(rangeMatch[2]);
      const step = start <= end ? 1 : -1;
      while (true) {
        if (start >= 1 && start <= maxPages && !seen.has(start - 1)) {
          seen.add(start - 1);
          indices.push(start - 1);
        }
        if (start === end) break;
        start += step;
      }
    } else if (/^\d+$/.test(part)) {
      const p = Number(part);
      if (p >= 1 && p <= maxPages && !seen.has(p - 1)) {
        seen.add(p - 1);
        indices.push(p - 1);
      }
    } else {
      throw new Error(`Rango inválido: "${part}". Usa formato como 1-3, 5, 8.`);
    }
  }
  return indices;
}

export async function extractPdfPages(file: File, zeroBasedIndices: number[]): Promise<Uint8Array> {
  const { PDFDocument } = await loadPdfLib();
  const bytes = await file.arrayBuffer();
  const src = await PDFDocument.load(bytes);
  const out = await PDFDocument.create();
  const copied = await out.copyPages(src, zeroBasedIndices);
  for (const page of copied) out.addPage(page);
  return out.save();
}

export async function rotatePdfFile(file: File, angleDeg: 90 | 180 | 270): Promise<Uint8Array> {
  const { PDFDocument, degrees } = await loadPdfLib();
  const bytes = await file.arrayBuffer();
  const doc = await PDFDocument.load(bytes);
  for (const page of doc.getPages()) {
    const current = page.getRotation().angle;
    page.setRotation(degrees((current + angleDeg) % 360));
  }
  return doc.save();
}

export async function removePdfPages(file: File, oneBasedPagesToRemove: number[]): Promise<Uint8Array> {
  const { PDFDocument } = await loadPdfLib();
  const bytes = await file.arrayBuffer();
  const src = await PDFDocument.load(bytes);
  const total = src.getPageCount();
  const dropSet = new Set(oneBasedPagesToRemove.filter((p) => p >= 1 && p <= total).map((p) => p - 1));
  const keepIndices = src.getPageIndices().filter((idx) => !dropSet.has(idx));
  if (keepIndices.length === 0) {
    throw new Error('Debes dejar al menos una página en el documento PDF.');
  }
  const out = await PDFDocument.create();
  const copied = await out.copyPages(src, keepIndices);
  for (const page of copied) out.addPage(page);
  return out.save();
}

export async function reorderPdfPages(file: File, oneBasedOrder: number[]): Promise<Uint8Array> {
  const { PDFDocument } = await loadPdfLib();
  const bytes = await file.arrayBuffer();
  const src = await PDFDocument.load(bytes);
  const total = src.getPageCount();
  const zeroOrder = oneBasedOrder.filter((p) => p >= 1 && p <= total).map((p) => p - 1);
  if (zeroOrder.length === 0) throw new Error('El orden de páginas no puede estar vacío.');
  const out = await PDFDocument.create();
  const copied = await out.copyPages(src, zeroOrder);
  for (const page of copied) out.addPage(page);
  return out.save();
}

export async function addWatermarkToPdf(
  file: File,
  text: string,
  opacity = 0.22,
  fontSize = 48,
): Promise<Uint8Array> {
  const { PDFDocument, StandardFonts, degrees, rgb } = await loadPdfLib();
  const cleanText = text.trim() || 'CONFIDENCIAL';
  const bytes = await file.arrayBuffer();
  const doc = await PDFDocument.load(bytes);
  const font = await doc.embedFont(StandardFonts.HelveticaBold);

  for (const page of doc.getPages()) {
    const { width, height } = page.getSize();
    const textWidth = font.widthOfTextAtSize(cleanText, fontSize);
    page.drawText(cleanText, {
      x: Math.max(24, (width - textWidth * 0.72) / 2),
      y: height * 0.42,
      size: fontSize,
      font,
      color: rgb(0.06, 0.32, 0.2),
      opacity: Math.min(0.6, Math.max(0.08, opacity)),
      rotate: degrees(35),
    });
  }
  return doc.save();
}

export async function addPageNumbersToPdf(
  file: File,
  position: 'bottom-center' | 'bottom-right' | 'bottom-left' = 'bottom-center',
  prefix = 'Página ',
): Promise<Uint8Array> {
  const { PDFDocument, StandardFonts, rgb } = await loadPdfLib();
  const bytes = await file.arrayBuffer();
  const doc = await PDFDocument.load(bytes);
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const pages = doc.getPages();
  const total = pages.length;

  pages.forEach((page, idx) => {
    const { width } = page.getSize();
    const label = `${prefix}${idx + 1} de ${total}`;
    const size = 10;
    const textWidth = font.widthOfTextAtSize(label, size);
    let x = (width - textWidth) / 2;
    if (position === 'bottom-right') x = width - textWidth - 36;
    else if (position === 'bottom-left') x = 36;

    page.drawText(label, {
      x,
      y: 22,
      size,
      font,
      color: rgb(0.28, 0.3, 0.33),
    });
  });

  return doc.save();
}

async function imageFileToJpegOrPngBytes(
  file: File,
): Promise<{ type: 'jpg' | 'png'; bytes: ArrayBuffer }> {
  if (file.type === 'image/jpeg' || /\.jpe?g$/i.test(file.name)) {
    return { type: 'jpg', bytes: await file.arrayBuffer() };
  }
  if (file.type === 'image/png' || /\.png$/i.test(file.name)) {
    return { type: 'png', bytes: await file.arrayBuffer() };
  }
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error(`No se pudo leer la imagen ${file.name}`));
      el.src = url;
    });
    const canvas = document.createElement('canvas');
    canvas.width = img.naturalWidth;
    canvas.height = img.naturalHeight;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas no disponible');
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0);
    const blob = await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob(
        (b) => (b ? resolve(b) : reject(new Error('Error al convertir imagen'))),
        'image/jpeg',
        0.92,
      );
    });
    return { type: 'jpg', bytes: await blob.arrayBuffer() };
  } finally {
    URL.revokeObjectURL(url);
  }
}

export type ImagePagePreset = 'letter' | 'a4' | 'fit';

export async function imagesToPdf(
  files: File[],
  preset: ImagePagePreset,
  marginPt = 28,
  onProgress?: (pct: number) => void,
): Promise<Uint8Array> {
  const { PDFDocument } = await loadPdfLib();
  const doc = await PDFDocument.create();

  for (let i = 0; i < files.length; i++) {
    const prepared = await imageFileToJpegOrPngBytes(files[i]);
    const embedded =
      prepared.type === 'jpg'
        ? await doc.embedJpg(prepared.bytes)
        : await doc.embedPng(prepared.bytes);

    let pageWidth = embedded.width;
    let pageHeight = embedded.height;

    if (preset === 'letter') {
      pageWidth = embedded.width > embedded.height ? 792 : 612;
      pageHeight = embedded.width > embedded.height ? 612 : 792;
    } else if (preset === 'a4') {
      pageWidth = embedded.width > embedded.height ? 841.89 : 595.28;
      pageHeight = embedded.width > embedded.height ? 595.28 : 841.89;
    }

    const page = doc.addPage([pageWidth, pageHeight]);
    if (preset === 'fit') {
      page.drawImage(embedded, { x: 0, y: 0, width: pageWidth, height: pageHeight });
    } else {
      const maxW = pageWidth - marginPt * 2;
      const maxH = pageHeight - marginPt * 2;
      const scale = Math.min(maxW / embedded.width, maxH / embedded.height);
      const drawW = embedded.width * scale;
      const drawH = embedded.height * scale;
      page.drawImage(embedded, {
        x: (pageWidth - drawW) / 2,
        y: (pageHeight - drawH) / 2,
        width: drawW,
        height: drawH,
      });
    }

    onProgress?.(Math.round(((i + 1) / files.length) * 100));
    await yieldToMain();
  }

  return doc.save();
}

export type CompressionProfile = 'light' | 'balanced' | 'maximum';

export async function compressPdfFile(
  file: File,
  profile: CompressionProfile,
  onProgress?: (pct: number) => void,
): Promise<{ bytes: Uint8Array; originalBytes: number; usedOriginal: boolean }> {
  const originalBuffer = await file.arrayBuffer();
  const originalBytes = originalBuffer.byteLength;

  const settings = {
    light: { scale: 1.5, quality: 0.84 },
    balanced: { scale: 1.25, quality: 0.68 },
    maximum: { scale: 1.0, quality: 0.5 },
  }[profile];

  const [pdfjs, { PDFDocument }] = await Promise.all([loadPdfJs(), loadPdfLib()]);
  const loadingTask = pdfjs.getDocument({ data: new Uint8Array(originalBuffer.slice(0)) });
  const pdf = await loadingTask.promise;
  const out = await PDFDocument.create();

  for (let p = 1; p <= pdf.numPages; p++) {
    const page = await pdf.getPage(p);
    const baseViewport = page.getViewport({ scale: 1 });
    const renderViewport = page.getViewport({ scale: settings.scale });

    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.floor(renderViewport.width));
    canvas.height = Math.max(1, Math.floor(renderViewport.height));
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('No se pudo inicializar el motor gráfico Canvas.');

    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    await page.render({ canvasContext: ctx, viewport: renderViewport }).promise;

    const jpegBlob = await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob(
        (b) => (b ? resolve(b) : reject(new Error('Fallo al comprimir página'))),
        'image/jpeg',
        settings.quality,
      );
    });
    const jpg = await out.embedJpg(await jpegBlob.arrayBuffer());
    const outPage = out.addPage([baseViewport.width, baseViewport.height]);
    outPage.drawImage(jpg, {
      x: 0,
      y: 0,
      width: baseViewport.width,
      height: baseViewport.height,
    });

    canvas.width = 0;
    canvas.height = 0;
    onProgress?.(Math.round((p / pdf.numPages) * 100));
    await yieldToMain();
  }

  const compressed = await out.save({ useObjectStreams: true });
  if (compressed.byteLength >= originalBytes) {
    return {
      bytes: new Uint8Array(originalBuffer),
      originalBytes,
      usedOriginal: true,
    };
  }
  return {
    bytes: compressed,
    originalBytes,
    usedOriginal: false,
  };
}

export type PdfToWordMode = 'structured' | 'exact';

interface PdfTextSpan {
  x: number;
  endX: number;
  y: number;
  fontSize: number;
  bold: boolean;
  italic: boolean;
  text: string;
}

interface ColumnSegment {
  x: number;
  endX: number;
  spans: PdfTextSpan[];
}

function splitRowIntoColumns(spans: PdfTextSpan[], gapThreshold = 22): ColumnSegment[] {
  const sorted = [...spans].sort((a, b) => a.x - b.x);
  const cols: ColumnSegment[] = [];
  for (const sp of sorted) {
    const prev = cols[cols.length - 1];
    if (!prev || sp.x - prev.endX > gapThreshold) {
      cols.push({ x: sp.x, endX: sp.endX, spans: [sp] });
    } else {
      prev.spans.push(sp);
      prev.endX = Math.max(prev.endX, sp.endX);
    }
  }
  return cols;
}

export async function pdfToWordDocx(
  file: File,
  mode: PdfToWordMode = 'structured',
  onProgress?: (pct: number) => void,
): Promise<{ bytes: Uint8Array; extractedChars: number; pages: number }> {
  const [pdfjs, docx] = await Promise.all([loadPdfJs(), import('docx')]);
  const buffer = await file.arrayBuffer();
  const pdf = await pdfjs.getDocument({ data: new Uint8Array(buffer) }).promise;

  let extractedChars = 0;

  if (mode === 'exact') {
    const sections: import('docx').ISectionOptions[] = [];
    for (let p = 1; p <= pdf.numPages; p++) {
      const page = await pdf.getPage(p);
      const baseVp = page.getViewport({ scale: 1 });
      const renderVp = page.getViewport({ scale: 1.8 });

      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.floor(renderVp.width));
      canvas.height = Math.max(1, Math.floor(renderVp.height));
      const ctx = canvas.getContext('2d')!;
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      await page.render({ canvasContext: ctx, viewport: renderVp }).promise;

      const pngBlob = await new Promise<Blob>((resolve, reject) =>
        canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('Error renderizando página'))), 'image/png'),
      );
      const pngBytes = new Uint8Array(await pngBlob.arrayBuffer());
      canvas.width = 0;
      canvas.height = 0;

      // Convertir puntos PDF (72 DPI) a píxeles CSS (96 DPI) para ImageRun y a twips (pt * 20) para página
      const imgWidthPx = Math.round(baseVp.width * (96 / 72));
      const imgHeightPx = Math.round(baseVp.height * (96 / 72));
      extractedChars += 100;

      sections.push({
        properties: {
          page: {
            size: {
              width: Math.round(baseVp.width * 20),
              height: Math.round(baseVp.height * 20),
            },
            margin: { top: 0, right: 0, bottom: 0, left: 0 },
          },
        },
        children: [
          new docx.Paragraph({
            spacing: { before: 0, after: 0 },
            children: [
              new docx.ImageRun({
                data: pngBytes,
                transformation: { width: imgWidthPx, height: imgHeightPx },
                type: 'png',
              }),
            ],
          }),
        ],
      });

      onProgress?.(Math.round((p / pdf.numPages) * 100));
      await yieldToMain();
    }

    const wordDoc = new docx.Document({ sections });
    const blob = await docx.Packer.toBlob(wordDoc);
    return { bytes: new Uint8Array(await blob.arrayBuffer()), extractedChars, pages: pdf.numPages };
  }

  // Modo 'structured': reconstruye márgenes reales, alineación, negritas/cursivas, espaciado vertical y tablas multi-columna
  const sections: import('docx').ISectionOptions[] = [];

  for (let p = 1; p <= pdf.numPages; p++) {
    const page = await pdf.getPage(p);
    const baseVp = page.getViewport({ scale: 1 });
    const pageWidthPt = baseVp.width;
    const pageHeightPt = baseVp.height;
    const content = await page.getTextContent();
    const styles = content.styles as Record<string, { fontFamily?: string }>;

    const rowMap: { y: number; spans: PdfTextSpan[] }[] = [];
    let minX = pageWidthPt;
    let maxX = 0;

    for (const rawItem of content.items) {
      if (!('str' in rawItem) || !rawItem.str.trim()) continue;
      const x = rawItem.transform[4] ?? 0;
      const y = rawItem.transform[5] ?? 0;
      const w = Math.max(2, rawItem.width || rawItem.str.length * 5);
      const fontSize = Math.max(7, Math.abs(rawItem.transform[0] || rawItem.height || 11));
      const fontMeta = (rawItem.fontName || '') + ' ' + (styles[rawItem.fontName]?.fontFamily || '');
      const bold = /bold|black|heavy|semibold|demi/i.test(fontMeta);
      const italic = /italic|oblique/i.test(fontMeta);

      minX = Math.min(minX, x);
      maxX = Math.max(maxX, x + w);

      let bucket = rowMap.find((r) => Math.abs(r.y - y) <= 3.5);
      if (!bucket) {
        bucket = { y, spans: [] };
        rowMap.push(bucket);
      }
      bucket.spans.push({ x, endX: x + w, y, fontSize, bold, italic, text: rawItem.str });
    }

    rowMap.sort((a, b) => b.y - a.y);

    const marginLeftPt = rowMap.length ? Math.max(28, Math.min(90, minX)) : 54;
    const marginRightPt = rowMap.length ? Math.max(28, Math.min(90, pageWidthPt - maxX)) : 54;
    const contentWidthPt = Math.max(200, pageWidthPt - marginLeftPt - marginRightPt);

    const children: (import('docx').Paragraph | import('docx').Table)[] = [];

    if (rowMap.length === 0) {
      children.push(
        new docx.Paragraph({
          children: [
            new docx.TextRun({
              text: `[Página ${p}: documento escaneado sin texto digital. Prueba el modo "Diseño exacto" si deseas conservar las imágenes completas.]`,
              italics: true,
              color: '666666',
            }),
          ],
        }),
      );
    } else {
      const makeRuns = (spans: PdfTextSpan[]) => {
        const runs: import('docx').TextRun[] = [];
        const ordered = [...spans].sort((a, b) => a.x - b.x);
        ordered.forEach((sp, idx) => {
          const prev = ordered[idx - 1];
          const needsSpace = prev && sp.x - prev.endX > 1.5 && !sp.text.startsWith(' ') && !prev.text.endsWith(' ');
          const textVal = (needsSpace ? ' ' : '') + sp.text;
          extractedChars += textVal.length;
          runs.push(
            new docx.TextRun({
              text: textVal,
              bold: sp.bold,
              italics: sp.italic,
              size: Math.round(sp.fontSize * 2),
              font: 'Calibri',
            }),
          );
        });
        return runs;
      };

      const rowsWithCols = rowMap.map((r) => ({
        y: r.y,
        cols: splitRowIntoColumns(r.spans, 22),
      }));

      let idx = 0;
      let prevY = pageHeightPt - 40;

      while (idx < rowsWithCols.length) {
        const current = rowsWithCols[idx];
        const gapY = Math.max(0, prevY - current.y);
        const spaceBefore = idx === 0 ? 0 : Math.min(480, Math.max(40, Math.round((gapY - 12) * 14)));

        // Si hay filas consecutivas con >= 2 columnas separadas, agrupar como tabla limpia sin distorsionar columnas
        if (current.cols.length >= 2) {
          const colCount = current.cols.length;
          const group: typeof rowsWithCols = [current];
          let look = idx + 1;
          while (
            look < rowsWithCols.length &&
            rowsWithCols[look].cols.length === colCount &&
            rowsWithCols[look - 1].y - rowsWithCols[look].y < 36
          ) {
            group.push(rowsWithCols[look]);
            look++;
          }

          const colBounds = Array.from({ length: colCount }, (_, cIdx) => {
            const minColX = Math.min(...group.map((g) => g.cols[cIdx].x));
            return minColX;
          });

          const tableRows = group.map(
            (gRow) =>
              new docx.TableRow({
                children: gRow.cols.map((col, cIdx) => {
                  const nextColX = cIdx < colCount - 1 ? colBounds[cIdx + 1] : pageWidthPt - marginRightPt;
                  const colW = Math.max(60, nextColX - colBounds[cIdx]);
                  const isRightCol = cIdx === colCount - 1 && col.endX > pageWidthPt * 0.72 && col.x > pageWidthPt * 0.52;
                  return new docx.TableCell({
                    width: { size: Math.round(colW * 20), type: docx.WidthType.DXA },
                    borders: {
                      top: { style: docx.BorderStyle.NONE, size: 0, color: 'FFFFFF' },
                      bottom: { style: docx.BorderStyle.NONE, size: 0, color: 'FFFFFF' },
                      left: { style: docx.BorderStyle.NONE, size: 0, color: 'FFFFFF' },
                      right: { style: docx.BorderStyle.NONE, size: 0, color: 'FFFFFF' },
                    },
                    children: [
                      new docx.Paragraph({
                        alignment: isRightCol ? docx.AlignmentType.RIGHT : docx.AlignmentType.LEFT,
                        spacing: { before: 40, after: 40 },
                        children: makeRuns(col.spans),
                      }),
                    ],
                  });
                }),
              }),
          );

          children.push(
            new docx.Table({
              width: { size: Math.round(contentWidthPt * 20), type: docx.WidthType.DXA },
              rows: tableRows,
            }),
          );
          prevY = group[group.length - 1].y;
          idx = look;
          continue;
        }

        const single = current.cols[0];
        if (!single) {
          idx++;
          continue;
        }

        const lineWidth = single.endX - single.x;
        const lineCenter = single.x + lineWidth / 2;
        let alignment: (typeof docx.AlignmentType)[keyof typeof docx.AlignmentType] = docx.AlignmentType.LEFT;
        let indentLeft = 0;

        if (lineWidth < pageWidthPt * 0.75 && Math.abs(lineCenter - pageWidthPt / 2) < 28 && single.x > marginLeftPt + 24) {
          alignment = docx.AlignmentType.CENTER;
        } else if (single.endX > pageWidthPt * 0.75 && single.x > pageWidthPt * 0.48) {
          alignment = docx.AlignmentType.RIGHT;
        } else if (single.x - marginLeftPt > 14) {
          indentLeft = Math.round((single.x - marginLeftPt) * 20);
        }

        children.push(
          new docx.Paragraph({
            alignment,
            indent: indentLeft > 0 ? { left: indentLeft } : undefined,
            spacing: { before: spaceBefore, after: 60 },
            children: makeRuns(single.spans),
          }),
        );

        prevY = current.y;
        idx++;
      }
    }

    sections.push({
      properties: {
        page: {
          size: {
            width: Math.round(pageWidthPt * 20),
            height: Math.round(pageHeightPt * 20),
          },
          margin: {
            top: 720,
            bottom: 720,
            left: Math.round(marginLeftPt * 20),
            right: Math.round(marginRightPt * 20),
          },
        },
      },
      children,
    });

    onProgress?.(Math.round((p / pdf.numPages) * 100));
    await yieldToMain();
  }

  const wordDoc = new docx.Document({ sections });
  const blob = await docx.Packer.toBlob(wordDoc);
  return {
    bytes: new Uint8Array(await blob.arrayBuffer()),
    extractedChars,
    pages: pdf.numPages,
  };
}

export async function wordDocxToPdf(file: File): Promise<Uint8Array> {
  const [mammoth, { jsPDF }] = await Promise.all([import('mammoth'), import('jspdf')]);
  const arrayBuffer = await file.arrayBuffer();
  const htmlRes = await mammoth.convertToHtml({ arrayBuffer });
  const htmlStr = (htmlRes.value || '').trim();
  if (!htmlStr) {
    throw new Error('El archivo .docx no contiene contenido legible o está vacío.');
  }

  const parsed = new DOMParser().parseFromString(htmlStr, 'text/html');
  const doc = new jsPDF({ orientation: 'portrait', unit: 'pt', format: 'letter' });
  const margin = 56;
  const maxW = 612 - margin * 2;
  let y = 64;

  const ensureSpace = (needed = 18) => {
    if (y + needed > 740) {
      doc.addPage();
      y = 64;
    }
  };

  const renderBlock = (text: string, fontSize: number, bold: boolean, indent = 0, extraBottom = 6) => {
    const clean = text.replace(/\s+/g, ' ').trim();
    if (!clean) return;
    doc.setFont('helvetica', bold ? 'bold' : 'normal');
    doc.setFontSize(fontSize);
    doc.setTextColor(24, 26, 27);
    const lines = doc.splitTextToSize(clean, maxW - indent) as string[];
    const lh = Math.round(fontSize * 1.38);
    for (const line of lines) {
      ensureSpace(lh);
      doc.text(line, margin + indent, y);
      y += lh;
    }
    y += extraBottom;
  };

  for (const el of Array.from(parsed.body.children)) {
    const tag = el.tagName.toLowerCase();
    if (tag === 'h1') {
      renderBlock(el.textContent || '', 17, true, 0, 10);
    } else if (tag === 'h2') {
      renderBlock(el.textContent || '', 14, true, 0, 8);
    } else if (tag === 'h3' || tag === 'h4') {
      renderBlock(el.textContent || '', 12, true, 0, 6);
    } else if (tag === 'ul' || tag === 'ol') {
      const items = Array.from(el.querySelectorAll(':scope > li'));
      items.forEach((li, i) => {
        const prefix = tag === 'ol' ? `${i + 1}. ` : '• ';
        renderBlock(`${prefix}${li.textContent || ''}`, 11, false, 14, 4);
      });
      y += 4;
    } else if (tag === 'table') {
      const rows = Array.from(el.querySelectorAll('tr'));
      for (const tr of rows) {
        const cells = Array.from(tr.querySelectorAll('th, td'));
        const isHeader = cells.some((c) => c.tagName.toLowerCase() === 'th');
        const rowText = cells.map((c) => (c.textContent || '').replace(/\s+/g, ' ').trim()).join('   |   ');
        renderBlock(rowText, 10, isHeader, 0, 5);
      }
      y += 6;
    } else {
      const hasOnlyBold =
        el.children.length > 0 &&
        Array.from(el.childNodes).every(
          (n) => (n.nodeType === 1 && ['STRONG', 'B'].includes((n as Element).tagName)) || (n.textContent || '').trim() === '',
        );
      renderBlock(el.textContent || '', 11, hasOnlyBold, 0, 6);
    }
  }

  return new Uint8Array(doc.output('arraybuffer'));
}

export async function pdfToMarkdownText(
  file: File,
  onProgress?: (pct: number) => void,
): Promise<{ markdown: string; pages: number; words: number }> {
  const pdfjs = await loadPdfJs();
  const buffer = await file.arrayBuffer();
  const pdf = await pdfjs.getDocument({ data: new Uint8Array(buffer) }).promise;
  const sections: string[] = [];

  for (let p = 1; p <= pdf.numPages; p++) {
    const page = await pdf.getPage(p);
    const content = await page.getTextContent();
    const styles = content.styles as Record<string, { fontFamily?: string }>;
    const rowMap: { y: number; spans: PdfTextSpan[] }[] = [];

    for (const item of content.items) {
      if (!('str' in item) || !item.str.trim()) continue;
      const x = item.transform[4] ?? 0;
      const y = item.transform[5] ?? 0;
      const w = Math.max(2, item.width || item.str.length * 5);
      const fontSize = Math.abs(item.transform[0] || item.height || 11);
      const fontMeta = (item.fontName || '') + ' ' + (styles[item.fontName]?.fontFamily || '');
      const bold = /bold|black|heavy|semibold/i.test(fontMeta);

      let bucket = rowMap.find((r) => Math.abs(r.y - y) <= 3.5);
      if (!bucket) {
        bucket = { y, spans: [] };
        rowMap.push(bucket);
      }
      bucket.spans.push({ x, endX: x + w, y, fontSize, bold, italic: false, text: item.str });
    }

    rowMap.sort((a, b) => b.y - a.y);
    const lines: string[] = [];
    for (const row of rowMap) {
      const cols = splitRowIntoColumns(row.spans, 24);
      if (cols.length >= 2) {
        const cellTexts = cols.map((c) =>
          c.spans.map((s) => s.text).join(' ').replace(/\s+/g, ' ').trim(),
        );
        lines.push(`| ${cellTexts.join(' | ')} |`);
      } else if (cols[0]) {
        const txt = cols[0].spans.map((s) => s.text).join(' ').replace(/\s+/g, ' ').trim();
        const maxFont = Math.max(...cols[0].spans.map((s) => s.fontSize));
        const allBold = cols[0].spans.every((s) => s.bold);
        if (!txt) continue;
        if (maxFont >= 15 && txt.length <= 120) lines.push(`## ${txt}`);
        else if (allBold && txt.length <= 90) lines.push(`**${txt}**`);
        else lines.push(txt);
      }
    }

    sections.push(`<!-- Página ${p} -->\n\n${lines.join('\n\n') || '_[Página sin texto digital seleccionable]_'}`);
    onProgress?.(Math.round((p / pdf.numPages) * 100));
    await yieldToMain();
  }

  const markdown = sections.join('\n\n---\n\n');
  const words = markdown.split(/\s+/).filter(Boolean).length;
  return { markdown, pages: pdf.numPages, words };
}

export async function pdfToJpgArchive(
  file: File,
  scale = 1.75,
  onProgress?: (pct: number) => void,
): Promise<{ bytes: Uint8Array; isZip: boolean; pages: number }> {
  const [pdfjs, JSZipMod] = await Promise.all([loadPdfJs(), import('jszip')]);
  const buffer = await file.arrayBuffer();
  const pdf = await pdfjs.getDocument({ data: new Uint8Array(buffer) }).promise;
  const baseName = file.name.replace(/\.pdf$/i, '') || 'pagina';

  if (pdf.numPages === 1) {
    const page = await pdf.getPage(1);
    const viewport = page.getViewport({ scale });
    const canvas = document.createElement('canvas');
    canvas.width = Math.floor(viewport.width);
    canvas.height = Math.floor(viewport.height);
    const ctx = canvas.getContext('2d')!;
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    await page.render({ canvasContext: ctx, viewport }).promise;
    const blob = await new Promise<Blob>((resolve, reject) =>
      canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('Error al exportar JPG'))), 'image/jpeg', 0.92),
    );
    onProgress?.(100);
    return { bytes: new Uint8Array(await blob.arrayBuffer()), isZip: false, pages: 1 };
  }

  const JSZip = JSZipMod.default;
  const zip = new JSZip();
  for (let p = 1; p <= pdf.numPages; p++) {
    const page = await pdf.getPage(p);
    const viewport = page.getViewport({ scale });
    const canvas = document.createElement('canvas');
    canvas.width = Math.floor(viewport.width);
    canvas.height = Math.floor(viewport.height);
    const ctx = canvas.getContext('2d')!;
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    await page.render({ canvasContext: ctx, viewport }).promise;

    const blob = await new Promise<Blob>((resolve, reject) =>
      canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('Error al exportar JPG'))), 'image/jpeg', 0.92),
    );
    zip.file(`${baseName}-pagina-${String(p).padStart(2, '0')}.jpg`, await blob.arrayBuffer());
    canvas.width = 0;
    canvas.height = 0;
    onProgress?.(Math.round((p / pdf.numPages) * 100));
    await yieldToMain();
  }

  const zipBytes = await zip.generateAsync({ type: 'uint8array' });
  return { bytes: zipBytes, isZip: true, pages: pdf.numPages };
}

export type SignaturePosition = 'bottom-right' | 'bottom-left' | 'bottom-center';

export async function signPdfWithPng(
  file: File,
  signaturePngDataUrl: string,
  pageNumber: number,
  position: SignaturePosition,
  widthRatio = 0.28,
): Promise<Uint8Array> {
  const { PDFDocument } = await loadPdfLib();
  const bytes = await file.arrayBuffer();
  const doc = await PDFDocument.load(bytes);
  const total = doc.getPageCount();
  const targetIdx = Math.min(Math.max(0, pageNumber - 1), total - 1);
  const page = doc.getPage(targetIdx);

  const pngBytes = await fetch(signaturePngDataUrl).then((r) => r.arrayBuffer());
  const pngImage = await doc.embedPng(pngBytes);

  const { width: pw } = page.getSize();
  const drawW = pw * Math.min(0.5, Math.max(0.14, widthRatio));
  const drawH = (pngImage.height / pngImage.width) * drawW;
  const margin = 42;

  let x = pw - drawW - margin;
  if (position === 'bottom-left') x = margin;
  else if (position === 'bottom-center') x = (pw - drawW) / 2;

  page.drawImage(pngImage, {
    x,
    y: margin,
    width: drawW,
    height: drawH,
  });

  return doc.save();
}

export function triggerBytesDownload(bytes: Uint8Array, filename: string, mime = 'application/pdf'): void {
  const copy = new Uint8Array(bytes.byteLength);
  copy.set(bytes);
  const blob = new Blob([copy.buffer], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1500);
}
