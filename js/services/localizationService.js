import { CONFIG } from '../core/config.js';

export class LocalizationService {
  constructor(eventBus) {
    this.eventBus = eventBus;
    this.cache = new Map();
    this.locale = CONFIG.DEFAULT_LOCALE;
  }

  detectInitialLocale() {
    const saved = localStorage.getItem(CONFIG.PREF_LOCALE_KEY);
    if (saved && CONFIG.SUPPORTED_LOCALES.includes(saved)) return saved;
    const browser = (navigator.language || '').slice(0, 2).toLowerCase();
    return CONFIG.SUPPORTED_LOCALES.includes(browser) ? browser : CONFIG.DEFAULT_LOCALE;
  }

  async init() {
    await this.setLocale(this.detectInitialLocale(), { silent: true });
  }

  async setLocale(locale, { silent = false } = {}) {
    const target = CONFIG.SUPPORTED_LOCALES.includes(locale) ? locale : CONFIG.DEFAULT_LOCALE;
    if (!this.cache.has(target)) {
      const response = await fetch(`./locales/${target}.json`, { cache: 'no-store' });
      this.cache.set(target, await response.json());
    }
    this.locale = target;
    localStorage.setItem(CONFIG.PREF_LOCALE_KEY, target);
    document.documentElement.lang = target;
    this.applyToDOM();
    if (!silent) this.eventBus.emit('locale:changed', target);
  }

  t(key) {
    return this.cache.get(this.locale)?.[key] ?? key;
  }

  formatDate(isoString) {
    return new Intl.DateTimeFormat(this.locale, { dateStyle: 'medium', timeStyle: 'short' })
      .format(new Date(isoString));
  }

  applyToDOM() {
    document.querySelectorAll('[data-i18n]').forEach((node) => {
      node.textContent = this.t(node.dataset.i18n);
    });
    document.querySelectorAll('[data-i18n-placeholder]').forEach((node) => {
      node.placeholder = this.t(node.dataset.i18nPlaceholder);
    });
    document.querySelectorAll('[data-i18n-aria]').forEach((node) => {
      node.setAttribute('aria-label', this.t(node.dataset.i18nAria));
    });
  }
}
