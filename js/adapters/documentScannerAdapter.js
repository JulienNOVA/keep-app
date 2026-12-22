export const SCAN_FILTERS = Object.freeze({
  DOCUMENT: 'document',
  BW: 'bw',
  GRAYSCALE: 'grayscale'
});

export function defaultQuadCorners() {
  return [
    { x: 0.08, y: 0.08 },
    { x: 0.92, y: 0.08 },
    { x: 0.92, y: 0.92 },
    { x: 0.08, y: 0.92 }
  ];
}

export function rotateQuadCorners90(corners) {
  return corners.map(({ x, y }) => ({
    x: 1 - y,
    y: x
  }));
}

function clamp01(v) {
  return Math.max(0, Math.min(1, Number(v) || 0));
}

export function suggestCornersFromLuminanceGrid(lumaGrid, width, height) {
  if (!Array.isArray(lumaGrid) || width < 16 || height < 16 || lumaGrid.length < width * height) {
    return null;
  }

  const grad = new Float32Array(width * height);
  let sumGrad = 0;
  for (let y = 1; y < height - 1; y++) {
    for (let x = 1; x < width - 1; x++) {
      const idx = y * width + x;
      const gx = Math.abs(lumaGrid[idx + 1] - lumaGrid[idx - 1]);
      const gy = Math.abs(lumaGrid[idx + width] - lumaGrid[idx - width]);
      const g = gx + gy;
      grad[idx] = g;
      sumGrad += g;
    }
  }

  const meanGrad = sumGrad / ((width - 2) * (height - 2));
  if (meanGrad < 8) return null;

  const rowScore = new Float32Array(height);
  const colScore = new Float32Array(width);
  for (let y = 1; y < height - 1; y++) {
    let rSum = 0;
    for (let x = 1; x < width - 1; x++) {
      const g = grad[y * width + x];
      if (g > meanGrad * 1.35) rSum += g;
    }
    rowScore[y] = rSum / width;
  }
  for (let x = 1; x < width - 1; x++) {
    let cSum = 0;
    for (let y = 1; y < height - 1; y++) {
      const g = grad[y * width + x];
      if (g > meanGrad * 1.35) cSum += g;
    }
    colScore[x] = cSum / height;
  }

  const minY = Math.floor(height * 0.05);
  const maxY = Math.ceil(height * 0.95);
  const minX = Math.floor(width * 0.05);
  const maxX = Math.ceil(width * 0.95);

  const rowThresh = Math.max(2.5, meanGrad * 0.45);
  const colThresh = Math.max(2.5, meanGrad * 0.45);

  let top = minY;
  while (top < maxY - 4 && rowScore[top] < rowThresh) top++;
  let bottom = maxY - 1;
  while (bottom > top + 4 && rowScore[bottom] < rowThresh) bottom--;

  let left = minX;
  while (left < maxX - 4 && colScore[left] < colThresh) left++;
  let right = maxX - 1;
  while (right > left + 4 && colScore[right] < colThresh) right--;

  const boxW = (right - left) / width;
  const boxH = (bottom - top) / height;
  if (boxW < 0.25 || boxH < 0.25) return null;

  const padX = 0.02;
  const padY = 0.02;
  const x0 = clamp01(left / width - padX);
  const x1 = clamp01(right / width + padX);
  const y0 = clamp01(top / height - padY);
  const y1 = clamp01(bottom / height + padY);

  if (x1 - x0 < 0.2 || y1 - y0 < 0.2) return null;

  return [
    { x: x0, y: y0 },
    { x: x1, y: y0 },
    { x: x1, y: y1 },
    { x: x0, y: y1 }
  ];
}

export function suggestDocumentCorners(sourceCanvasOrImg, { sampleMaxDim = 220 } = {}) {
  if (typeof document === 'undefined' || !sourceCanvasOrImg) {
    return { corners: defaultQuadCorners(), autoDetected: false };
  }
  const srcW = sourceCanvasOrImg.naturalWidth || sourceCanvasOrImg.width;
  const srcH = sourceCanvasOrImg.naturalHeight || sourceCanvasOrImg.height;
  if (!srcW || !srcH) {
    return { corners: defaultQuadCorners(), autoDetected: false };
  }

  const scale = Math.min(1, sampleMaxDim / Math.max(srcW, srcH));
  const w = Math.max(24, Math.round(srcW * scale));
  const h = Math.max(24, Math.round(srcH * scale));

  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) return { corners: defaultQuadCorners(), autoDetected: false };

  ctx.drawImage(sourceCanvasOrImg, 0, 0, w, h);
  const rgba = ctx.getImageData(0, 0, w, h).data;
  const luma = new Float32Array(w * h);
  for (let i = 0, p = 0; i < rgba.length; i += 4, p++) {
    luma[p] = 0.299 * rgba[i] + 0.587 * rgba[i + 1] + 0.114 * rgba[i + 2];
  }

  const suggested = suggestCornersFromLuminanceGrid(luma, w, h);
  if (!suggested) {
    return { corners: defaultQuadCorners(), autoDetected: false };
  }
  return { corners: suggested, autoDetected: true };
}

function solveLinearSystem(A, b) {
  const n = b.length;
  const M = A.map((row, i) => [...row, b[i]]);
  for (let col = 0; col < n; col++) {
    let pivot = col;
    for (let row = col + 1; row < n; row++) {
      if (Math.abs(M[row][col]) > Math.abs(M[pivot][col])) pivot = row;
    }
    [M[col], M[pivot]] = [M[pivot], M[col]];
    const div = M[col][col] || 1e-12;
    for (let j = col; j <= n; j++) M[col][j] /= div;
    for (let row = 0; row < n; row++) {
      if (row === col) continue;
      const factor = M[row][col];
      for (let j = col; j <= n; j++) M[row][j] -= factor * M[col][j];
    }
  }
  return M.map((row) => row[n]);
}

// Maps destination unit square (u, v) in [0,1]x[0,1] -> source normalized quad [TL, TR, BR, BL]
export function computeHomographyUnitToQuad(quad) {
  const [tl, tr, br, bl] = quad.map((p) => ({ x: clamp01(p.x), y: clamp01(p.y) }));
  const src = [
    { u: 0, v: 0, x: tl.x, y: tl.y },
    { u: 1, v: 0, x: tr.x, y: tr.y },
    { u: 1, v: 1, x: br.x, y: br.y },
    { u: 0, v: 1, x: bl.x, y: bl.y }
  ];
  const A = [];
  const B = [];
  for (const pt of src) {
    A.push([pt.u, pt.v, 1, 0, 0, 0, -pt.x * pt.u, -pt.x * pt.v]);
    B.push(pt.x);
    A.push([0, 0, 0, pt.u, pt.v, 1, -pt.y * pt.u, -pt.y * pt.v]);
    B.push(pt.y);
  }
  const h = solveLinearSystem(A, B);
  return [...h, 1];
}

export function applyHomography(H, u, v) {
  const w = H[6] * u + H[7] * v + H[8] || 1e-12;
  return {
    x: (H[0] * u + H[1] * v + H[2]) / w,
    y: (H[3] * u + H[4] * v + H[5]) / w
  };
}

// Preserves real document proportions by measuring edge lengths in real image pixel coordinates (srcW x srcH)
export function estimateOutputDimensions(quad, maxDim = 1600, aspectRatio = 1) {
  const [tl, tr, br, bl] = quad;
  const safeAspect = Number.isFinite(aspectRatio) && aspectRatio > 0 ? aspectRatio : 1;
  const scaleX = safeAspect >= 1 ? safeAspect : 1;
  const scaleY = safeAspect < 1 ? 1 / safeAspect : 1;

  const realDist = (a, b) => Math.hypot((a.x - b.x) * scaleX, (a.y - b.y) * scaleY);
  const realW = Math.max(realDist(tl, tr), realDist(bl, br));
  const realH = Math.max(realDist(tl, bl), realDist(tr, br));

  if (realW <= 1e-6 || realH <= 1e-6) {
    return { width: 480, height: 480 };
  }

  const ratio = realW / realH;
  if (ratio >= 1) {
    const width = Math.max(240, Math.min(maxDim, Math.round(maxDim)));
    const height = Math.max(240, Math.round(width / ratio));
    return { width, height };
  } else {
    const height = Math.max(240, Math.min(maxDim, Math.round(maxDim)));
    const width = Math.max(240, Math.round(height * ratio));
    return { width, height };
  }
}

function clampByte(n) {
  return n < 0 ? 0 : (n > 255 ? 255 : Math.round(n));
}

// Applies a genuine document-scan look (paper whitening + crisp ink/contrast, never a photo filter)
export function applyScanPixelEffect(imageData, filterMode = SCAN_FILTERS.DOCUMENT) {
  const data = imageData.data;
  const mode = Object.values(SCAN_FILTERS).includes(filterMode) ? filterMode : SCAN_FILTERS.DOCUMENT;

  for (let i = 0; i < data.length; i += 4) {
    const r = data[i];
    const g = data[i + 1];
    const b = data[i + 2];
    const lum = 0.299 * r + 0.587 * g + 0.114 * b;

    if (mode === SCAN_FILTERS.BW) {
      const v = lum > 168 ? 255 : clampByte((lum - 70) * 1.65);
      data[i] = v;
      data[i + 1] = v;
      data[i + 2] = v;
    } else if (mode === SCAN_FILTERS.GRAYSCALE) {
      const lifted = lum > 205 ? 252 : clampByte((lum - 24) * 1.18);
      data[i] = lifted;
      data[i + 1] = lifted;
      data[i + 2] = lifted;
    } else {
      const contrast = 1.38;
      const base = clampByte((lum - 135) * contrast + 165);
      const paperBoost = base > 215 ? 255 : base;
      data[i] = paperBoost;
      data[i + 1] = paperBoost;
      data[i + 2] = clampByte(paperBoost * 0.98);
    }
  }
  return imageData;
}

export async function renderScannedDocumentBlob(sourceCanvasOrImg, {
  corners = defaultQuadCorners(),
  filter = SCAN_FILTERS.DOCUMENT,
  maxDim = 1600
} = {}) {
  if (typeof document === 'undefined') {
    throw new Error('Document canvas is not available in this environment.');
  }
  const srcW = sourceCanvasOrImg.naturalWidth || sourceCanvasOrImg.width;
  const srcH = sourceCanvasOrImg.naturalHeight || sourceCanvasOrImg.height;
  if (!srcW || !srcH) {
    throw new Error('Invalid source image dimensions for scan.');
  }

  const srcCanvas = document.createElement('canvas');
  srcCanvas.width = srcW;
  srcCanvas.height = srcH;
  const srcCtx = srcCanvas.getContext('2d');
  srcCtx.drawImage(sourceCanvasOrImg, 0, 0, srcW, srcH);
  const srcData = srcCtx.getImageData(0, 0, srcW, srcH).data;

  const { width: outW, height: outH } = estimateOutputDimensions(corners, maxDim, srcW / srcH);
  const outCanvas = document.createElement('canvas');
  outCanvas.width = outW;
  outCanvas.height = outH;
  const outCtx = outCanvas.getContext('2d');
  const outImg = outCtx.createImageData(outW, outH);
  const outData = outImg.data;

  const H = computeHomographyUnitToQuad(corners);

  for (let y = 0; y < outH; y++) {
    const v = (y + 0.5) / outH;
    for (let x = 0; x < outW; x++) {
      const u = (x + 0.5) / outW;
      const mapped = applyHomography(H, u, v);
      const sx = Math.max(0, Math.min(srcW - 1, Math.round(mapped.x * (srcW - 1))));
      const sy = Math.max(0, Math.min(srcH - 1, Math.round(mapped.y * (srcH - 1))));
      const sIdx = (sy * srcW + sx) * 4;
      const dIdx = (y * outW + x) * 4;
      outData[dIdx] = srcData[sIdx];
      outData[dIdx + 1] = srcData[sIdx + 1];
      outData[dIdx + 2] = srcData[sIdx + 2];
      outData[dIdx + 3] = 255;
    }
  }

  applyScanPixelEffect(outImg, filter);
  outCtx.putImageData(outImg, 0, 0);

  return await new Promise((resolve, reject) => {
    outCanvas.toBlob((blob) => {
      if (blob) resolve(blob);
      else reject(new Error('Failed to export scanned document image.'));
    }, 'image/jpeg', 0.9);
  });
}
