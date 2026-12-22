import { CONFIG } from './core/config.js';
import { createContainer } from './core/dependencyContainer.js';
import { handleError } from './core/errorHandler.js';
import { renderMemories } from './features/memories/memoriesView.js';
import { openCaptureSheet, openMemoryDetailSheet } from './features/capture/captureSheet.js';
import { initSearchBar } from './features/search/searchBar.js';
import { openSettingsSheet } from './features/settings/settingsSheet.js';

const savedTheme = localStorage.getItem(CONFIG.PREF_THEME_KEY);
if (savedTheme && savedTheme !== 'system') {
  document.documentElement.setAttribute('data-theme', savedTheme);
}

const { eventBus, dbAdapter, i18n, memoryService, importService, backupService, searchService, syncService } = createContainer();
const modalRoot = document.getElementById('modal-root');
const toastEl = document.getElementById('toast');
let toastTimer = null;
let currentQuery = '';

function showToast(message) {
  toastEl.textContent = message;
  toastEl.classList.remove('hidden');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastEl.classList.add('hidden'), 2400);
}

async function refresh() {
  try {
    const memories = await searchService.search(currentQuery);
    await renderMemories({
      container: document.getElementById('memories-list'),
      emptyState: document.getElementById('empty-state'),
      countEl: document.getElementById('memories-count'),
      headingEl: document.getElementById('feed-heading'),
      memories,
      memoryService,
      query: currentQuery.trim(),
      i18n,
      onSelect: (memory) => openMemoryDetailSheet({ modalRoot, memory, i18n, memoryService, showToast })
    });
  } catch (err) {
    handleError(err, showToast);
  }
}

modalRoot.addEventListener('click', (e) => {
  if (e.target === modalRoot) {
    modalRoot.classList.add('hidden');
    modalRoot.replaceChildren();
  }
});

document.getElementById('fab-add').addEventListener('click', () => {
  openCaptureSheet({ modalRoot, i18n, importService, showToast });
});
document.getElementById('settings-btn').addEventListener('click', () => {
  openSettingsSheet({ modalRoot, i18n, memoryService, backupService, syncService, showToast });
});

initSearchBar({
  inputEl: document.getElementById('search-input'),
  clearEl: document.getElementById('search-clear'),
  onSearch: (q) => {
    currentQuery = q;
    refresh();
  }
});

eventBus.on('memories:changed', refresh);
eventBus.on('locale:changed', refresh);

(async () => {
  try {
    await Promise.all([dbAdapter.init(), i18n.init()]);
    await refresh();
    if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
      const reg = await navigator.serviceWorker.register('./service-worker.js', { scope: './' });
      reg.update().catch(() => {});
      let refreshing = false;
      navigator.serviceWorker.addEventListener('controllerchange', () => {
        if (refreshing) return;
        refreshing = true;
        location.reload();
      });
    }
  } catch (err) {
    handleError(err, showToast);
  }
})();
