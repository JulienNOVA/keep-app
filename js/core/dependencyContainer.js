import { CONFIG } from './config.js';
import { EventBus } from './eventBus.js';
import { IndexedDBAdapter } from '../adapters/indexedDBAdapter.js';
import { LocalSearchAdapter } from '../adapters/localSearchAdapter.js';
import { LocalizationService } from '../services/localizationService.js';
import { MemoryService } from '../services/memoryService.js';
import { MemoryImportService } from '../services/importService.js';
import { SearchService } from '../services/searchService.js';

export function createContainer() {
  const eventBus = new EventBus();
  const dbAdapter = new IndexedDBAdapter(CONFIG.DB_NAME, CONFIG.DB_VERSION);
  const searchAdapter = new LocalSearchAdapter();
  const i18n = new LocalizationService(eventBus);
  const memoryService = new MemoryService(dbAdapter, eventBus);
  const importService = new MemoryImportService(memoryService);
  const searchService = new SearchService(memoryService, searchAdapter);
  return { eventBus, dbAdapter, i18n, memoryService, importService, searchService };
}
