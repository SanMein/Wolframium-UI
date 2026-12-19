/* Wolframium UI: логика страницы.
   Меню, подсветка разделов, живой образец, паспорт семейства, вкладки, горячие клавиши, офлайн-режим.
   Пользовательские значения никогда не вставляются в разметку как HTML: узлы создаются через textContent. */

const theme = window.WolframiumTheme;
const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];

/* ---------- Вспомогательные функции ---------- */

function el(tag, options = {}, children = []) {
  const node = document.createElement(tag);
  if (options.className) node.className = options.className;
  if (options.text !== undefined) node.textContent = options.text;
  for (const [name, value] of Object.entries(options.attrs || {})) node.setAttribute(name, value);
  for (const child of [].concat(children)) if (child) node.append(child);
  return node;
}

let toastTimer = null;
function showToast(message) {
  const toast = $('#toast');
  if (!toast) return;
  toast.textContent = message;
  toast.classList.add('is-visible');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove('is-visible'), 2400);
}

async function copyText(text, successMessage) {
  try {
    await navigator.clipboard.writeText(text);
    showToast(successMessage);
  } catch {
    showToast('Не удалось обратиться к буферу обмена. Выделите текст вручную и скопируйте его.');
  }
}

const formatRatio = (value) => `${value.toFixed(2).replace('.', ',')}:1`;

function isTypingTarget(target) {
  return Boolean(target && (target.closest?.('input, textarea, select') || target.isContentEditable));
}

/* Вкладки: roving tabindex, стрелки, Home и End. */
function initTabs(tablist, onChange) {
  const tabs = $$('[role="tab"]', tablist);

  function select(tab, moveFocus = false) {
    for (const item of tabs) {
      const active = item === tab;
      item.setAttribute('aria-selected', String(active));
      item.tabIndex = active ? 0 : -1;
      const panel = document.getElementById(item.getAttribute('aria-controls'));
      if (panel) panel.hidden = !active;
    }
    if (moveFocus) tab.focus();
    onChange?.(tab);
  }

  tablist.addEventListener('click', (event) => {
    const tab = event.target.closest('[role="tab"]');
    if (tab) select(tab);
  });

  tablist.addEventListener('keydown', (event) => {
    const index = tabs.indexOf(document.activeElement);
    if (index < 0) return;
    let next = null;
    if (event.key === 'ArrowRight') next = tabs[(index + 1) % tabs.length];
    else if (event.key === 'ArrowLeft') next = tabs[(index - 1 + tabs.length) % tabs.length];
    else if (event.key === 'Home') next = tabs[0];
    else if (event.key === 'End') next = tabs[tabs.length - 1];
    if (next) {
      event.preventDefault();
      event.stopPropagation();
      select(next, true);
    }
  });

  return { select, tabs };
}

/* ---------- Мобильное меню ---------- */

function initMenu() {
  const button = $('#mobile-menu-btn');
  const menu = $('#header-menu');
  if (!button || !menu) return;

  const setOpen = (open) => {
    button.setAttribute('aria-expanded', String(open));
    button.setAttribute('aria-label', open ? 'Закрыть меню' : 'Открыть меню');
    const long = $('.btn-long', button);
    if (long) long.textContent = open ? 'Закрыть меню' : 'Открыть меню';
    menu.classList.toggle('is-open', open);
  };

  button.addEventListener('click', () => setOpen(button.getAttribute('aria-expanded') !== 'true'));
  menu.addEventListener('click', (event) => {
    if (event.target.closest('a')) setOpen(false);
  });
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && menu.classList.contains('is-open')) {
      setOpen(false);
      button.focus();
    }
  });
}

/* ---------- Подсветка текущего раздела в навигации ---------- */

function initScrollSpy() {
  const links = new Map($$('.main-nav .nav-link').map((link) => [link.getAttribute('href').slice(1), link]));
  const sections = [...links.keys()].map((id) => document.getElementById(id)).filter(Boolean);
  if (!sections.length) return;

  const mark = (id) => links.forEach((link, key) => {
    if (key === id) link.setAttribute('aria-current', 'true');
    else link.removeAttribute('aria-current');
  });
  mark('hero');

  if (!('IntersectionObserver' in window)) return;
  const observer = new IntersectionObserver((entries) => {
    for (const entry of entries) if (entry.isIntersecting) mark(entry.target.id);
  }, { rootMargin: '-30% 0px -60% 0px' });
  sections.forEach((section) => observer.observe(section));
}

/* ---------- Переход к карточкам семейств ---------- */

function highlightCard(id) {
  const card = document.getElementById(id);
  if (!card) return;
  card.classList.add('is-highlighted');
  setTimeout(() => card.classList.remove('is-highlighted'), 1200);
}

function initCardLinks() {
  document.addEventListener('click', (event) => {
    const link = event.target.closest('a[href^="#card-"]');
    if (link) highlightCard(link.getAttribute('href').slice(1));
  });
  if (location.hash.startsWith('#card-')) setTimeout(() => highlightCard(location.hash.slice(1)), 300);
}

/* ---------- Живой образец ---------- */

function initSpecimen() {
  const table = $('#specimen-table');
  if (!table) return;
  const rows = $$('tbody tr', table);
  const filter = $('#specimen-filter');
  const empty = $('#specimen-empty');

  function readRow(row) {
    const cells = $$('td', row);
    const z = Number.parseInt(cells[1].textContent, 10);
    const mass = Number.parseFloat(cells[2].textContent.replace(',', '.'));
    return { z, neutrons: Math.round(mass) - z };
  }

  function sync() {
    const { family } = theme.get();
    for (const row of rows) {
      const active = row.dataset.rowFamily === family;
      $('.row-link', row).setAttribute('aria-pressed', String(active));
      if (active) {
        const { z, neutrons } = readRow(row);
        $('#count-p').textContent = String(z);
        $('#count-n').textContent = String(neutrons);
        $('#count-e').textContent = String(z);
      }
    }
    $$('.dock-tile').forEach((tile) => {
      if (tile.dataset.dock === family) tile.setAttribute('aria-current', 'true');
      else tile.removeAttribute('aria-current');
    });
  }

  function applyFilter() {
    const query = (filter?.value || '').trim().toLowerCase();
    let visible = 0;
    for (const row of rows) {
      const match = !query || row.textContent.toLowerCase().includes(query);
      row.hidden = !match;
      if (match) visible += 1;
    }
    if (empty) empty.hidden = visible > 0;
  }

  table.addEventListener('click', (event) => {
    const button = event.target.closest('[data-apply-family]');
    if (button) theme.apply(button.dataset.applyFamily, theme.get().mode);
  });
  filter?.addEventListener('input', applyFilter);
  $('#specimen-reset')?.addEventListener('click', () => {
    if (filter) filter.value = '';
    applyFilter();
    filter?.focus();
  });

  document.addEventListener('wolframium:theme-change', sync);
  sync();
}

/* ---------- Сопутствующий инструмент ---------- */

function initCompanionTabs() {
  const list = $('#companion .tabs');
  if (list) initTabs(list);
}

/* ---------- Паспорт семейства ---------- */

const CONTRAST_ROWS = [
  { key: 'textPrimary', label: 'Основной текст на поверхности', threshold: 7 },
  { key: 'textSecondary', label: 'Вторичный текст на поверхности', threshold: 4.5 },
  { key: 'onAccent', label: 'Текст кнопки на заливке акцента', threshold: 7 },
  { key: 'accentText', label: 'Акцентный текст на поверхности', threshold: 4.5 },
  { key: 'success', label: 'Статус «Принято» на поверхности', threshold: 4.5 },
  { key: 'warning', label: 'Статус «Предупреждение» на поверхности', threshold: 4.5 },
  { key: 'danger', label: 'Статус «Ошибка» на поверхности', threshold: 4.5 }
];

let registry = null;
async function loadRegistry() {
  if (registry) return registry;
  const response = await fetch('assets/data/families.json');
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  registry = await response.json();
  return registry;
}

function initPassport() {
  const dialog = $('#passport');
  if (!dialog) return;
  const tokensBody = $('#passport-tokens');
  const filter = $('#passport-filter');
  let currentId = null;
  const tabControl = initTabs($('[role="tablist"]', dialog));

  const cssFor = (family) => ['dark', 'light'].map((mode) => {
    const data = family.modes[mode];
    const lines = [`:root[data-theme-family="${family.id}"][data-theme="${mode}"] {`, `  color-scheme: ${data.colorScheme};`];
    for (const [name, value] of Object.entries(data.tokens)) lines.push(`  ${name}: ${value};`);
    lines.push('}');
    return lines.join('\n');
  }).join('\n\n');

  function tokenCell(value) {
    const swatch = el('span', { className: 'swatch', attrs: { 'aria-hidden': 'true' } });
    swatch.style.setProperty('--swatch', value);
    return el('td', {}, el('span', { className: 'token-cell' }, [swatch, el('span', { className: 'mono', text: value })]));
  }

  function renderTokens(family) {
    tokensBody.replaceChildren();
    const names = Object.keys(family.modes.dark.tokens);
    for (const name of names) {
      const tr = el('tr', { attrs: { 'data-token': name } });
      tr.append(el('td', { className: 'mono', text: name }), tokenCell(family.modes.light.tokens[name]), tokenCell(family.modes.dark.tokens[name]));
      tokensBody.append(tr);
    }
    for (const name of Object.keys(family.modes.dark.derived)) {
      const tr = el('tr', { attrs: { 'data-token': name } });
      tr.append(el('td', { className: 'mono', text: `${name} (расчётный)` }), tokenCell(family.modes.light.derived[name]), tokenCell(family.modes.dark.derived[name]));
      tokensBody.append(tr);
    }
    applyTokenFilter();
  }

  function applyTokenFilter() {
    const query = (filter.value || '').trim().toLowerCase();
    const rows = $$('tr', tokensBody);
    let visible = 0;
    for (const row of rows) {
      const match = !query || row.dataset.token.toLowerCase().includes(query);
      row.hidden = !match;
      if (match) visible += 1;
    }
    $('#passport-count').textContent = `${visible} из ${rows.length}`;
    $('#passport-empty').hidden = visible > 0;
  }

  function renderContrast(family, exceptions) {
    const body = $('#passport-contrast');
    body.replaceChildren();
    for (const row of CONTRAST_ROWS) {
      const tr = el('tr');
      tr.append(el('td', { text: row.label }), el('td', { className: 'is-num mono', text: `${String(row.threshold).replace('.', ',')}:1` }));
      for (const mode of ['light', 'dark']) {
        const value = family.modes[mode].contrast[row.key];
        const cell = el('td', { className: 'is-num mono', text: formatRatio(value) });
        if (value < row.threshold) {
          const known = exceptions.some((e) => e.family === family.id && e.mode === mode && e.pair === row.key);
          cell.append(' ', el('span', { className: 'badge is-warning', text: known ? 'зафиксированное расхождение' : 'ниже порога' }));
        }
        tr.append(cell);
      }
      body.append(tr);
    }
  }

  function renderFacts(family) {
    const facts = $('#passport-facts');
    facts.replaceChildren();
    const items = [
      ['Референс', family.reference],
      ['Конструктивная особенность', family.feature],
      ['Максимальный радиус', family.radiusLg],
      ['Акценты семейства', `${family.accentPrimaryToken}, ${family.accentSecondaryToken}`]
    ];
    for (const [term, value] of items) {
      facts.append(el('div', {}, [el('dt', { text: term }), el('dd', { className: term === 'Акценты семейства' || term === 'Максимальный радиус' ? 'mono' : '', text: value })]));
    }
  }

  async function open(id, { focusFilter = false } = {}) {
    let data;
    try {
      data = await loadRegistry();
    } catch {
      showToast('Не удалось загрузить реестр семейств. Откройте страницу через HTTP-сервер, а не как файл.');
      return;
    }
    const familyId = id === 'current' ? theme.get().family : id;
    const family = data.families.find((item) => item.id === familyId);
    if (!family) return;
    currentId = family.id;

    $('#passport-kicker').textContent = `${family.index} · ${family.symbol} · Z = ${family.atomicNumber} · ${family.category}`;
    $('#passport-title').textContent = `Семейство «${family.name}» (${family.latinName})`;
    $('#passport-desc').textContent = family.description;
    renderFacts(family);
    renderTokens(family);
    renderContrast(family, data.exceptions || []);
    $('#passport-css').textContent = cssFor(family);

    if (!dialog.open) dialog.showModal();
    if (focusFilter) {
      tabControl.select(tabControl.tabs[0]);
      filter.focus();
    }
  }

  async function step(delta) {
    const data = await loadRegistry();
    const index = data.families.findIndex((item) => item.id === currentId);
    const next = data.families[(index + delta + data.families.length) % data.families.length];
    open(next.id);
  }

  document.addEventListener('click', (event) => {
    const trigger = event.target.closest('[data-open-passport]');
    if (trigger) open(trigger.dataset.openPassport);
  });

  filter.addEventListener('input', applyTokenFilter);
  $('#passport-close').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', (event) => { if (event.target === dialog) dialog.close(); });
  $('#passport-prev').addEventListener('click', () => step(-1));
  $('#passport-next').addEventListener('click', () => step(1));
  $('#passport-copy').addEventListener('click', () => copyText($('#passport-css').textContent, 'Фрагмент CSS-токенов скопирован в буфер обмена.'));
  $('#passport-apply').addEventListener('click', () => {
    theme.apply(currentId, theme.get().mode);
    showToast('Профиль применён к странице.');
  });

  dialog.addEventListener('keydown', (event) => {
    if (isTypingTarget(event.target) || event.target.closest('[role="tablist"]')) return;
    if (event.key === 'ArrowLeft') { event.preventDefault(); step(-1); }
    else if (event.key === 'ArrowRight') { event.preventDefault(); step(1); }
  });

  return { open, dialog, filter };
}

/* ---------- Быстрый старт ---------- */

function initQuickstart() {
  const dialog = $('#quickstart');
  if (!dialog) return;
  $$('[data-open-quickstart]').forEach((button) => button.addEventListener('click', () => dialog.showModal()));
  $('#quickstart-close').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', (event) => { if (event.target === dialog) dialog.close(); });
  $('#quickstart-copy').addEventListener('click', () => copyText($('#quickstart-code').textContent, 'Пример подключения скопирован в буфер обмена.'));
}

/* ---------- Ссылка на страницу ---------- */

function initShare() {
  $('#copy-share-link')?.addEventListener('click', () => {
    const url = `${location.origin}${location.pathname}`;
    copyText(url, 'Ссылка на страницу скопирована в буфер обмена.');
  });
}

/* ---------- Горячие клавиши ---------- */

function initShortcuts(passport) {
  document.addEventListener('keydown', (event) => {
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
      event.preventDefault();
      passport?.open('current', { focusFilter: true });
      return;
    }
    if (event.key === '/' && !isTypingTarget(event.target)) {
      event.preventDefault();
      if (passport?.dialog.open) passport.filter.focus();
      else $('#specimen-filter')?.focus();
    }
  });
}

/* ---------- Запуск ---------- */

function start() {
  initMenu();
  initScrollSpy();
  initCardLinks();
  initSpecimen();
  initCompanionTabs();
  initQuickstart();
  initShare();
  const passport = initPassport();
  initShortcuts(passport);

  if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
    navigator.serviceWorker.register('service-worker.js').catch(() => { /* офлайн-режим недоступен, страница работает онлайн */ });
  }
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
else start();
