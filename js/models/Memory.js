export const MEMORY_TYPES = Object.freeze({
  TEXT: 'text',
  IMAGE: 'image',
  DOCUMENT: 'document',
  AUDIO: 'audio',
  LINK: 'link'
});

export function createMemory({ type = MEMORY_TYPES.TEXT, title, originalText, description = null, metadata = {} }) {
  const now = new Date().toISOString();
  const cleanTitle = (title || '').trim();
  const cleanText = (originalText || '').trim();
  if (!cleanTitle && !cleanText && type === MEMORY_TYPES.TEXT) {
    throw new Error('Memory requires a title or content.');
  }
  return {
    id: crypto.randomUUID(),
    type,
    title: cleanTitle || cleanText.slice(0, 60) || 'Photo',
    description: description ? description.trim() : null,
    originalText: cleanText || null,
    extractedText: null,
    metadata: {
      tags: [],
      attachmentIds: [],
      syncStatus: 'local',
      processingStatus: 'pending',
      ...metadata
    },
    createdAt: now,
    updatedAt: now,
    deletedAt: null,
    schemaVersion: 2
  };
}
