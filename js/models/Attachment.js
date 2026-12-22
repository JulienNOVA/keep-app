export function createAttachment({ memoryId, filename, mimeType, size, blob, thumbnailBlob = null }) {
  if (!memoryId) throw new Error('Attachment requires a memoryId.');
  if (!blob) throw new Error('Attachment requires a Blob.');
  return {
    id: crypto.randomUUID(),
    memoryId,
    filename: filename || 'attachment',
    mimeType: mimeType || blob.type || 'application/octet-stream',
    size: Number(size ?? blob.size ?? 0),
    blob,
    thumbnailBlob,
    createdAt: new Date().toISOString()
  };
}
