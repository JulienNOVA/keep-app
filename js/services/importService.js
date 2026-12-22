import { CONFIG } from '../core/config.js';
import { createMemory, MEMORY_TYPES } from '../models/Memory.js';
import { createAttachment } from '../models/Attachment.js';
import { createImageThumbnail } from '../adapters/localMediaAdapter.js';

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
      attachments.push({
        file,
        thumb
      });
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
}
