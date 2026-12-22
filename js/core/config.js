export const CONFIG = Object.freeze({
  APP_VERSION: '2.4.0-alpha.1',
  DB_NAME: 'keep_db',
  DB_VERSION: 2,
  SUPPORTED_LOCALES: ['fr', 'en', 'it'],
  DEFAULT_LOCALE: 'fr',
  PREF_LOCALE_KEY: 'keep.preferences.locale',
  PREF_THEME_KEY: 'keep.preferences.theme',
  MAX_IMAGE_BYTES: 25 * 1024 * 1024,
  MAX_DOCUMENT_BYTES: 100 * 1024 * 1024,
  MAX_AUDIO_BYTES: 100 * 1024 * 1024,
  THUMBNAIL_MAX_PX: 240
});
