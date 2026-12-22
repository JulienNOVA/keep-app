import { CONFIG } from '../../core/config.js';
import { el } from '../../utils/dom.js';
import { handleError } from '../../core/errorHandler.js';

export function openSettingsSheet({ modalRoot, i18n, memoryService, backupService, syncService, showToast }) {
  const close = () => {
    modalRoot.classList.add('hidden');
    modalRoot.replaceChildren();
  };

  const langSelect = el('select', {
    onChange: async (e) => {
      await i18n.setLocale(e.target.value);
      openSettingsSheet({ modalRoot, i18n, memoryService, backupService, syncService, showToast });
    }
  }, [
    el('option', { value: 'fr', text: 'Français' }),
    el('option', { value: 'en', text: 'English' }),
    el('option', { value: 'it', text: 'Italiano' })
  ]);
  langSelect.value = i18n.locale;

  const currentTheme = localStorage.getItem(CONFIG.PREF_THEME_KEY) || 'system';
  const themeSelect = el('select', {
    onChange: (e) => {
      const value = e.target.value;
      localStorage.setItem(CONFIG.PREF_THEME_KEY, value);
      if (value === 'system') document.documentElement.removeAttribute('data-theme');
      else document.documentElement.setAttribute('data-theme', value);
    }
  }, [
    el('option', { value: 'system', text: i18n.t('settings.theme.system') }),
    el('option', { value: 'light', text: i18n.t('settings.theme.light') }),
    el('option', { value: 'dark', text: i18n.t('settings.theme.dark') })
  ]);
  themeSelect.value = currentTheme;

  const restoreInput = el('input', {
    type: 'file',
    accept: 'application/json,.json',
    className: 'hidden',
    onChange: async (e) => {
      const file = e.target.files?.[0];
      if (!file || !backupService) return;
      if (!confirm(i18n.t('settings.backupRestoreConfirm'))) return;
      try {
        const parsed = JSON.parse(await file.text());
        await backupService.importBackup(parsed);
        showToast(i18n.t('settings.backupRestored'));
        close();
      } catch (err) {
        handleError(err, showToast);
      }
    }
  });

  const exportBtn = el('button', {
    type: 'button',
    className: 'btn btn-secondary',
    text: i18n.t('settings.exportBackup'),
    onClick: async () => {
      try {
        if (!backupService) return;
        const data = await backupService.exportBackup();
        const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `keep-backup-${new Date().toISOString().slice(0, 10)}.json`;
        a.click();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
        showToast(i18n.t('settings.backupExported'));
      } catch (err) {
        handleError(err, showToast);
      }
    }
  });

  const importBtn = el('button', {
    type: 'button',
    className: 'btn btn-secondary',
    text: i18n.t('settings.importBackup'),
    onClick: () => restoreInput.click()
  });

  const checkUpdateBtn = el('button', {
    type: 'button',
    className: 'btn btn-secondary',
    text: i18n.t('settings.checkUpdate'),
    onClick: async () => {
      showToast(i18n.t('settings.checkingUpdate'));
      try {
        if ('serviceWorker' in navigator) {
          const reg = await navigator.serviceWorker.getRegistration();
          if (reg) {
            await reg.update();
            if (reg.waiting) {
              reg.waiting.postMessage({ type: 'SKIP_WAITING' });
            }
          }
        }
        if ('caches' in window) {
          const keys = await caches.keys();
          await Promise.all(keys.map((k) => caches.delete(k)));
        }
        location.reload();
      } catch {
        location.reload();
      }
    }
  });

  const sheet = el('div', { className: 'sheet' }, [
    el('div', { className: 'sheet-header' }, [
      el('h2', { className: 'sheet-title', text: i18n.t('settings.title') }),
      el('button', { type: 'button', className: 'icon-btn', text: '×', 'aria-label': i18n.t('common.close'), onClick: close })
    ]),
    el('div', { className: 'field' }, [el('label', { text: i18n.t('settings.language') }), langSelect]),
    el('div', { className: 'field' }, [el('label', { text: i18n.t('settings.theme') }), themeSelect]),
    el('div', { className: 'field' }, [
      el('label', { text: i18n.t('settings.backupSection') }),
      el('div', { className: 'btn-row' }, [exportBtn, importBtn, checkUpdateBtn, restoreInput])
    ]),
    el('p', { className: 'memory-meta', text: `${i18n.t('settings.syncStatus')}: ${i18n.t('settings.syncLocalOnly')}` }),
    el('p', { className: 'settings-note', text: i18n.t('settings.storageNotice') }),
    el('p', { className: 'memory-meta', text: `${i18n.t('settings.version')}: ${CONFIG.APP_VERSION}` }),
    el('div', { className: 'btn-row' }, [
      el('button', {
        type: 'button',
        className: 'btn btn-danger',
        text: i18n.t('settings.clearAll'),
        onClick: async () => {
          if (!confirm(i18n.t('settings.clearConfirm'))) return;
          await memoryService.clearAll();
          showToast(i18n.t('settings.cleared'));
          close();
        }
      })
    ])
  ]);

  modalRoot.replaceChildren(sheet);
  modalRoot.classList.remove('hidden');
}
