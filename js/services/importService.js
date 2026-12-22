import { CONFIG } from '../core/config.js';
import { createMemory, MEMORY_TYPES } from '../models/Memory.js';
import { createAttachment } from '../models/Attachment.js';
import { createImageThumbnail } from '../adapters/localMediaAdapter.js';
import { sanitizeUrl } from '../utils/dom.js';

export class MemoryImportService {
  constructor(memoryService, thumbnailGenerator = createImageThumbnail) {
    this.memoryService = memoryService;
    this.thumbnailGenerator = thumbnailGenerator;
  }

  async importText({ title, text }) {
    const memory = createMemory({ type: MEMORY_TYPES.TEXT, title, originalText: text });
    return this.memoryService.create(memory);
  }

  async importImages({ files, title = '', note = '' }) {
    const list = Array.from(files || []).filter(Boolean);
    if (!list.length) throw new Error('No image selected.');

    const attachments = [];
    for (const file of list) {
      if (file.size > CONFIG.MAX_IMAGE_BYTES) {
        throw new Error(`File too large: ${file.name}`);
      }
      const thumb = await this.thumbnailGenerator(file, CONFIG.THUMBNAIL_MAX_PX);
      attachments.push({ file, thumb });
    }

    const baseTitle = (title || '').trim() || list[0].name.replace(/\.[^.]+$/, '');
    const memory = createMemory({
      type: MEMORY_TYPES.IMAGE,
      title: baseTitle,
      originalText: note
    });

    const builtAttachments = attachments.map(({ file, thumb }) =>
      createAttachment({
        memoryId: memory.id,
        filename: file.name,
        mimeType: file.type || 'image/*',
        size: file.size,
        blob: file,
        thumbnailBlob: thumb
      })
    );

    memory.metadata.attachmentIds = builtAttachments.map((a) => a.id);
    return this.memoryService.create(memory, builtAttachments);
  }

  async importDocument({ file, title = '', note = '' }) {
    if (!file) throw new Error('No document selected.');
    if (file.size > CONFIG.MAX_DOCUMENT_BYTES) {
      throw new Error(`Document too large: ${file.name}`);
    }
    const baseTitle = (title || '').trim() || file.name.replace(/\.[^.]+$/, '');
    const memory = createMemory({
      type: MEMORY_TYPES.DOCUMENT,
      title: baseTitle,
      originalText: note
    });
    const attachment = createAttachment({
      memoryId: memory.id,
      filename: file.name,
      mimeType: file.type || 'application/octet-stream',
      size: file.size,
      blob: file,
      thumbnailBlob: null
    });
    memory.metadata.attachmentIds = [attachment.id];
    return this.memoryService.create(memory, [attachment]);
  }

  async importScannedDocument({ blob, filename = '', title = '', note = '', scanMeta = {} }) {
    if (!blob) throw new Error('No scanned image generated.');
    if (blob.size > CONFIG.MAX_DOCUMENT_BYTES) {
      throw new Error('Scanned document too large.');
    }
    const safeName = filename || `scan-${Date.now()}.jpg`;
    const baseTitle = (title || '').trim() || safeName.replace(/\.[^.]+$/, '');
    const memory = createMemory({
      type: MEMORY_TYPES.DOCUMENT,
      title: baseTitle,
      originalText: note,
      metadata: {
        scanMode: scanMeta.filter || 'document',
        corners: scanMeta.corners || null,
        autoDetected: Boolean(scanMeta.autoDetected)
      }
    });
    const thumb = await this.thumbnailGenerator(blob, CONFIG.THUMBNAIL_MAX_PX);
    const attachment = createAttachment({
      memoryId: memory.id,
      filename: safeName,
      mimeType: blob.type || 'image/jpeg',
      size: blob.size,
      blob,
      thumbnailBlob: thumb
    });
    memory.metadata.attachmentIds = [attachment.id];
    return this.memoryService.create(memory, [attachment]);
  }

  async importAudio({ file, title = '', note = '' }) {
    if (!file) throw new Error('No audio file selected.');
    if (file.size > CONFIG.MAX_AUDIO_BYTES) {
      throw new Error(`Audio file too large: ${file.name}`);
    }
    const filename = file.name || `vocal-${Date.now()}.webm`;
    const baseTitle = (title || '').trim() || filename.replace(/\.[^.]+$/, '');
    const memory = createMemory({
      type: MEMORY_TYPES.AUDIO,
      title: baseTitle,
      originalText: note
    });
    const attachment = createAttachment({
      memoryId: memory.id,
      filename,
      mimeType: file.type || 'audio/*',
      size: file.size,
      blob: file,
      thumbnailBlob: null
    });
    memory.metadata.attachmentIds = [attachment.id];
    return this.memoryService.create(memory, [attachment]);
  }

  async importURL({ url, title = '', note = '' }) {
    const safeUrl = sanitizeUrl(url);
    const parsed = new URL(safeUrl);
    const fallbackTitle = parsed.hostname.replace(/^www\./, '');
    const memory = createMemory({
      type: MEMORY_TYPES.LINK,
      title: (title || '').trim() || fallbackTitle,
      originalText: note,
      metadata: { url: safeUrl }
    });
    return this.memoryService.create(memory);
  }
}
