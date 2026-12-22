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
  const fallbackByType = {
    [MEMORY_TYPES.IMAGE]: 'Photo',
    [MEMORY_TYPES.DOCUMENT]: 'Document',
    [MEMORY_TYPES.AUDIO]: 'Audio',
    [MEMORY_TYPES.LINK]: 'Link',
    [MEMORY_TYPES.TEXT]: 'Note'
  };
  return {
    id: crypto.randomUUID(),
    type,
    title: cleanTitle || cleanText.slice(0, 60) || fallbackByType[type] || 'Note',
    description: description ? description.trim() : null,
    originalText: cleanText || null,
    extractedText: null,
    metadata: {
      tags: [],
      attachmentIds: [],
      url: null,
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
