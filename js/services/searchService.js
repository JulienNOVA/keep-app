export class SearchService {
  constructor(memoryService, searchAdapter) {
    this.memoryService = memoryService;
    this.searchAdapter = searchAdapter;
  }

  async search(query) {
    const memories = await this.memoryService.listActive();
    return this.searchAdapter.search(memories, query);
  }
}
