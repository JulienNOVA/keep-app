export class MemoryService {
  constructor(repository, eventBus) {
    this.repository = repository;
    this.eventBus = eventBus;
  }

  async listActive() {
    const all = await this.repository.getAll('memories');
    return all
      .filter((m) => !m.deletedAt)
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  }

  async getAttachmentsForMemory(memoryId) {
    if (typeof this.repository.getByIndex === 'function') {
      return this.repository.getByIndex('attachments', 'memoryId', memoryId);
    }
    const all = await this.repository.getAll('attachments');
    return all.filter((a) => a.memoryId === memoryId);
  }

  async create(memory, attachments = []) {
    await this.repository.put('memories', memory);
    for (const att of attachments) {
      await this.repository.put('attachments', att);
    }
    this.eventBus.emit('memories:changed');
    return memory;
  }

  async update(id, updates) {
    const existing = await this.repository.get('memories', id);
    if (!existing) throw new Error('Memory not found.');
    const updated = {
      ...existing,
      ...updates,
      title: (updates.title ?? existing.title).trim(),
      originalText: (updates.originalText ?? existing.originalText ?? '').trim() || null,
      updatedAt: new Date().toISOString()
    };
    await this.repository.put('memories', updated);
    this.eventBus.emit('memories:changed');
    return updated;
  }

  async remove(id) {
    const attachments = await this.getAttachmentsForMemory(id);
    for (const att of attachments) {
      await this.repository.delete('attachments', att.id);
    }
    await this.repository.delete('memories', id);
    this.eventBus.emit('memories:changed');
  }

  async clearAll() {
    await this.repository.clearAll();
    this.eventBus.emit('memories:changed');
  }
}
