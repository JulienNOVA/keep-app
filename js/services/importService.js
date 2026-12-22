import { createMemory, MEMORY_TYPES } from '../models/Memory.js';

export class MemoryImportService {
  constructor(memoryService) {
    this.memoryService = memoryService;
  }

  async importText({ title, text }) {
    const memory = createMemory({ type: MEMORY_TYPES.TEXT, title, originalText: text });
    return this.memoryService.create(memory);
  }
}
