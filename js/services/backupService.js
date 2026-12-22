function blobToBase64(blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = String(reader.result || '');
      resolve(result.split(',')[1] || '');
    };
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
}

function base64ToBlob(base64, mimeType) {
  const binary = atob(base64 || '');
  const len = binary.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) bytes[i] = binary.charCodeAt(i);
  return new Blob([bytes], { type: mimeType || 'application/octet-stream' });
}

export class BackupService {
  constructor(repository, eventBus) {
    this.repository = repository;
    this.eventBus = eventBus;
  }

  async exportBackup() {
    const memories = await this.repository.getAll('memories');
    const rawAttachments = await this.repository.getAll('attachments');
    const attachments = [];

    for (const att of rawAttachments) {
      attachments.push({
        ...att,
        blob: undefined,
        thumbnailBlob: undefined,
        blobBase64: att.blob ? await blobToBase64(att.blob) : null,
        thumbnailBase64: att.thumbnailBlob ? await blobToBase64(att.thumbnailBlob) : null
      });
    }

    return {
      format: 'keep-backup-v1',
      exportedAt: new Date().toISOString(),
      memories,
      attachments
    };
  }

  async importBackup(payload) {
    if (!payload || payload.format !== 'keep-backup-v1' || !Array.isArray(payload.memories)) {
      throw new Error('Invalid KEEP backup format.');
    }

    for (const memory of payload.memories) {
      await this.repository.put('memories', memory);
    }

    for (const att of payload.attachments || []) {
      const blob = att.blobBase64 ? base64ToBlob(att.blobBase64, att.mimeType) : att.blob;
      const thumbnailBlob = att.thumbnailBase64 ? base64ToBlob(att.thumbnailBase64, 'image/jpeg') : null;
      if (!blob) continue;
      await this.repository.put('attachments', {
        id: att.id,
        memoryId: att.memoryId,
        filename: att.filename,
        mimeType: att.mimeType,
        size: att.size ?? blob.size,
        blob,
        thumbnailBlob,
        createdAt: att.createdAt || new Date().toISOString()
      });
    }

    this.eventBus?.emit('memories:changed');
    return {
      memoriesCount: payload.memories.length,
      attachmentsCount: (payload.attachments || []).length
    };
  }
}
