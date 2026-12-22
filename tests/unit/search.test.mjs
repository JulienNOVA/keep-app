import test from 'node:test';
import assert from 'node:assert/strict';
import { LocalSearchAdapter } from '../../js/adapters/localSearchAdapter.js';
import { createMemory, MEMORY_TYPES } from '../../js/models/Memory.js';
import { createAttachment } from '../../js/models/Attachment.js';

const adapter = new LocalSearchAdapter();
const sample = [
  { id: '1', title: 'Clés coffre de toit', originalText: 'Rangées dans la boîte bleue au garage.', metadata: { tags: ['auto'] }, updatedAt: '2026-01-01T10:00:00Z' },
  { id: '2', title: 'Washing machine label', originalText: 'Model WMX-9000 serial 123', metadata: { tags: [] }, updatedAt: '2026-01-02T10:00:00Z' },
  { id: '3', title: 'Garanzia lavatrice', originalText: 'Scade nel 2028', metadata: { tags: [] }, updatedAt: '2026-01-03T10:00:00Z' }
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

test('creates image memory and attachment with schemaVersion 2', () => {
  const mem = createMemory({ type: MEMORY_TYPES.IMAGE, title: 'Étiquette lave-linge', originalText: 'Série 42' });
  assert.equal(mem.schemaVersion, 2);
  assert.equal(mem.metadata.syncStatus, 'local');
  const att = createAttachment({ memoryId: mem.id, filename: 'label.jpg', mimeType: 'image/jpeg', size: 12, blob: new Blob(['abc']) });
  assert.equal(att.memoryId, mem.id);
});
