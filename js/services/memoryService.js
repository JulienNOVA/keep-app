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

  async create(memory) {
    await this.repository.put('memories', memory);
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
    await this.repository.delete('memories', id);
    this.eventBus.emit('memories:changed');
  }

  async clearAll() {
    await this.repository.clearAll();
    this.eventBus.emit('memories:changed');
  }
}
