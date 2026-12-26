/* Wolframium UI theme controller. Supports shareable URLs and external application integration. */
(() => {
  'use strict';

  const FAMILIES = ['wolframium', 'uranium', 'aurum', 'argentum', 'cuprum', 'titanium', 'graphite'];
  const MODES = ['light', 'dark'];
  const FAMILY_NAMES = { wolframium: 'Wolframium', uranium: 'Uranium', aurum: 'Aurum', argentum: 'Argentum', cuprum: 'Cuprum', titanium: 'Titanium', graphite: 'Graphite' };
  const MODE_NAMES = { light: 'светлая тема', dark: 'тёмная тема' };
  const KEY_FAMILY = 'theme-family';
  const KEY_MODE = 'theme-mode';
  const DEFAULT = { family: 'wolframium', mode: 'dark' };
  const root = document.documentElement;
  const scriptUrl = document.currentScript?.src || new URL('assets/js/theme.js', location.href).href;
  const assetBase = new URL('../../', scriptUrl);

  const safeFamily = (value) => (FAMILIES.includes(value) ? value : DEFAULT.family);
  const safeMode = (value) => (MODES.includes(value) ? value : DEFAULT.mode);

  function readStored() {
    try {
      return { family: localStorage.getItem(KEY_FAMILY), mode: localStorage.getItem(KEY_MODE) };
    } catch {
      return { family: null, mode: null };
    }
  }

  function persist(family, mode) {
    try {
      localStorage.setItem(KEY_FAMILY, family);
      localStorage.setItem(KEY_MODE, mode);
    } catch {
      /* хранилище недоступно: выбор действует до закрытия вкладки */
    }
  }

  function get() {
    return {
      family: safeFamily(root.getAttribute('data-theme-family')),
      mode: safeMode(root.getAttribute('data-theme'))
    };
  }

  function label(family = get().family, mode = get().mode) {
    return `${FAMILY_NAMES[family]} · ${MODE_NAMES[mode]}`;
  }

  function getShareUrl(family = get().family, mode = get().mode, base = location.href) {
    const url = new URL(base);
    url.searchParams.set('theme-family', safeFamily(family));
    url.searchParams.set('theme', safeMode(mode));
    return url.href;
  }

  function getStylesheetUrl() {
    return new URL('dist/wolframium-ui.css', assetBase).href;
  }

  /* Метаданные PWA: цвет интерфейса браузера и манифест выбранного профиля. */
  function syncMeta(family, mode) {
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) {
      const value = getComputedStyle(root).getPropertyValue('--bg-surface').trim();
      if (value) meta.setAttribute('content', value);
    }
    const manifest = document.getElementById('app-manifest');
    if (manifest?.hasAttribute('data-wolframium-manifest')) {
      const manifestUrl = new URL(`theme-${family}-${mode}.webmanifest`, assetBase);
      manifest.setAttribute('href', manifestUrl.origin === location.origin ? `theme-${family}-${mode}.webmanifest` : manifestUrl.href);
    }
  }

  function syncControls(family, mode) {
    const select = document.getElementById('family-select');
    if (select && select.value !== family) select.value = family;

    const toggle = document.getElementById('mode-toggle');
    if (toggle) toggle.setAttribute('aria-pressed', String(mode === 'dark'));

    document.querySelectorAll('[data-profile-label]').forEach((el) => {
      el.textContent = label(family, mode);
    });
  }

  function apply(family, mode, save = true) {
    const nextFamily = safeFamily(family);
    const nextMode = safeMode(mode);
    root.setAttribute('data-theme-family', nextFamily);
    root.setAttribute('data-theme', nextMode);
    if (save) persist(nextFamily, nextMode);
    syncMeta(nextFamily, nextMode);
    syncControls(nextFamily, nextMode);
    document.dispatchEvent(new CustomEvent('wolframium:theme-change', { detail: { family: nextFamily, mode: nextMode } }));
  }

  /* Приоритет: параметры адреса (для проверки и ссылок), сохранённый выбор, профиль по умолчанию. */
  (function init() {
    const stored = readStored();
    let params = new URLSearchParams();
    try { params = new URLSearchParams(location.search); } catch { /* пустой набор */ }
    const family = params.get('theme-family') || stored.family;
    const mode = params.get('theme') || stored.mode;
    root.setAttribute('data-theme-family', safeFamily(family));
    root.setAttribute('data-theme', safeMode(mode));
  })();

  document.addEventListener('DOMContentLoaded', () => {
    const select = document.getElementById('family-select');
    if (select) {
      for (const id of FAMILIES) {
        let option = select.querySelector(`option[value="${id}"]`);
        if (!option) {
          option = document.createElement('option');
          option.value = id;
          select.append(option);
        }
        option.textContent = FAMILY_NAMES[id];
      }
    }
    const { family, mode } = get();
    syncMeta(family, mode);
    syncControls(family, mode);

    document.getElementById('family-select')?.addEventListener('change', (event) => {
      apply(event.target.value, get().mode);
    });
    document.getElementById('mode-toggle')?.addEventListener('click', () => {
      apply(get().family, get().mode === 'dark' ? 'light' : 'dark');
    });
  });

  window.WolframiumTheme = Object.freeze({ version: '0.4.1', families: FAMILIES, modes: MODES, names: FAMILY_NAMES, get, apply, label, getShareUrl, getStylesheetUrl });
})();
