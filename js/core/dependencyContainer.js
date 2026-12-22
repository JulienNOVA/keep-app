import { CONFIG } from './config.js';
import { EventBus } from './eventBus.js';
import { IndexedDBAdapter } from '../adapters/indexedDBAdapter.js';
import { LocalSearchAdapter } from '../adapters/localSearchAdapter.js';
import { CloudSyncAdapter } from '../adapters/cloudSyncStubAdapter.js';
import { LocalizationService } from '../services/localizationService.js';
import { MemoryService } from '../services/memoryService.js';
import { MemoryImportService } from '../services/importService.js';
import { BackupService } from '../services/backupService.js';
import { SearchService } from '../services/searchService.js';
import { SyncService } from '../services/syncService.js';
import { AIProcessingService } from '../services/aiService.js';

export function createContainer() {
  const eventBus = new EventBus();
  const dbAdapter = new IndexedDBAdapter(CONFIG.DB_NAME, CONFIG.DB_VERSION);
  const searchAdapter = new LocalSearchAdapter();
  const syncAdapter = new CloudSyncAdapter();
  const i18n = new LocalizationService(eventBus);
  const memoryService = new MemoryService(dbAdapter, eventBus);
  const importService = new MemoryImportService(memoryService);
  const backupService = new BackupService(dbAdapter, eventBus);
  const searchService = new SearchService(memoryService, searchAdapter);
  const syncService = new SyncService(syncAdapter);
  const aiService = new AIProcessingService(null);
  return {
    eventBus,
    dbAdapter,
    i18n,
    memoryService,
    importService,
    backupService,
    searchService,
    syncService,
    aiService
  };
}
