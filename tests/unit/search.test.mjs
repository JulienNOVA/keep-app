import test from 'node:test';
import assert from 'node:assert/strict';
import { LocalSearchAdapter } from '../../js/adapters/localSearchAdapter.js';
import { createMemory, MEMORY_TYPES } from '../../js/models/Memory.js';
import { createAttachment } from '../../js/models/Attachment.js';
import { BackupService } from '../../js/services/backupService.js';
import { sanitizeUrl } from '../../js/utils/dom.js';
import {
  SCAN_FILTERS,
  defaultQuadCorners,
  rotateQuadCorners90,
  suggestCornersFromLuminanceGrid,
  computeHomographyUnitToQuad,
  applyHomography,
  estimateOutputDimensions,
  applyScanPixelEffect
} from '../../js/adapters/documentScannerAdapter.js';

const adapter = new LocalSearchAdapter();
const sample = [
  { id: '1', title: 'Clés coffre de toit', originalText: 'Rangées dans la boîte bleue au garage.', metadata: { tags: ['auto'] }, updatedAt: '2026-01-01T10:00:00Z' },
  { id: '2', title: 'Washing machine label', originalText: 'Model WMX-9000 serial 123', metadata: { tags: [] }, updatedAt: '2026-01-02T10:00:00Z' },
  { id: '3', title: 'Garanzia lavatrice', originalText: 'Scade nel 2028', metadata: { tags: [] }, updatedAt: '2026-01-03T10:00:00Z' },
  { id: '4', title: 'Facture chaudière', originalText: 'Entretien annuel', metadata: { tags: [], url: 'https://edf.fr' }, updatedAt: '2026-01-04T10:00:00Z' }
];

test('matches French accents insensitively', () => {
  const res = adapter.search(sample, 'cles garage');
  assert.equal(res.length, 1);
  assert.equal(res[0].id, '1');
});

test('matches English and Italian terms', () => {
  assert.equal(adapter.search(sample, 'washing machine')[0].id, '2');
  assert.equal(adapter.search(sample, 'lavatrice')[0].id, '3');
});

test('creates document, audio, and link memories with attachments', () => {
  const docMem = createMemory({ type: MEMORY_TYPES.DOCUMENT, title: 'Présentation projet', originalText: 'Slides Q4' });
  const docAtt = createAttachment({ memoryId: docMem.id, filename: 'deck.pptx', mimeType: 'application/vnd.openxmlformats-officedocument.presentationml.presentation', size: 2048, blob: new Blob(['PK']) });
  assert.equal(docAtt.memoryId, docMem.id);

  const audioMem = createMemory({ type: MEMORY_TYPES.AUDIO, title: 'Note vocale garage', originalText: 'Clés sur l’étagère' });
  const audioAtt = createAttachment({ memoryId: audioMem.id, filename: 'memo.m4a', mimeType: 'audio/mp4', size: 4096, blob: new Blob(['audio']) });
  assert.equal(audioAtt.memoryId, audioMem.id);

  assert.equal(sanitizeUrl('example.com/doc'), 'https://example.com/doc');
  assert.throws(() => sanitizeUrl('javascript:alert(1)'));
});

test('scanner perspective warp preserves document aspect ratio, and auto-suggestion + filters work', () => {
  const quad = [
    { x: 0.1, y: 0.1 },
    { x: 0.9, y: 0.1 },
    { x: 0.9, y: 0.9 },
    { x: 0.1, y: 0.9 }
  ];
  const H = computeHomographyUnitToQuad(quad);
  const center = applyHomography(H, 0.5, 0.5);
  assert.ok(Math.abs(center.x - 0.5) < 1e-6);
  assert.ok(Math.abs(center.y - 0.5) < 1e-6);

  // Portrait source (3:4) with square normalized quad -> output preserves ~3:4 aspect ratio
  const dimsPortrait = estimateOutputDimensions(quad, 1200, 0.75);
  assert.equal(dimsPortrait.height, 1200);
  assert.equal(dimsPortrait.width, 900);

  // Landscape source (16:9) with square normalized quad -> output preserves ~16:9 aspect ratio
  const dimsLandscape = estimateOutputDimensions(quad, 1600, 16 / 9);
  assert.equal(dimsLandscape.width, 1600);
  assert.equal(dimsLandscape.height, 900);

  const rotated = rotateQuadCorners90(defaultQuadCorners());
  assert.equal(rotated.length, 4);

  const w = 80;
  const h = 80;
  const grid = new Float32Array(w * h).fill(25);
  for (let y = 16; y < 64; y++) {
    for (let x = 20; x < 60; x++) {
      grid[y * w + x] = 235;
    }
  }
  const suggested = suggestCornersFromLuminanceGrid(Array.from(grid), w, h);
  assert.ok(Array.isArray(suggested) && suggested.length === 4);

  const fakeImg = { data: new Uint8ClampedArray([30, 30, 30, 255, 240, 240, 240, 255]) };
  applyScanPixelEffect(fakeImg, SCAN_FILTERS.DOCUMENT);
  assert.ok(fakeImg.data[0] < 100);
  assert.equal(fakeImg.data[4], 255);
});

test('backup service rejects malformed payloads', async () => {
  const repo = { getAll: async () => [], put: async () => {} };
  const svc = new BackupService(repo);
  await assert.rejects(() => svc.importBackup({ invalid: true }));
});
