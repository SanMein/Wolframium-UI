/* Wolframium UI 0.3.4 — интерактивность каталога компонентов. */
const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];

$$('[data-wui-tabs]').forEach((group) => {
  const tabs = $$('[role="tab"]', group);
  const select = (tab, moveFocus = false) => {
    tabs.forEach((item) => {
      const active = item === tab;
      item.setAttribute('aria-selected', String(active));
      item.tabIndex = active ? 0 : -1;
      const panel = document.getElementById(item.getAttribute('aria-controls'));
      if (panel) panel.hidden = !active;
    });
    if (moveFocus) tab.focus();
  };
  group.addEventListener('click', (event) => {
    const tab = event.target.closest('[role="tab"]');
    if (tab && tabs.includes(tab)) select(tab);
  });
  group.addEventListener('keydown', (event) => {
    const index = tabs.indexOf(document.activeElement);
    if (index < 0) return;
    let next = null;
    if (event.key === 'ArrowRight') next = tabs[(index + 1) % tabs.length];
    if (event.key === 'ArrowLeft') next = tabs[(index - 1 + tabs.length) % tabs.length];
    if (event.key === 'Home') next = tabs[0];
    if (event.key === 'End') next = tabs[tabs.length - 1];
    if (next) { event.preventDefault(); select(next, true); }
  });
});

$$('[data-sidebar-item]').forEach((button) => button.addEventListener('click', () => {
  $$('[data-sidebar-item]').forEach((item) => item.removeAttribute('aria-current'));
  button.setAttribute('aria-current', 'page');
  $('#sidebar-current').textContent = button.textContent.trim();
}));

$('#sample-toggle')?.addEventListener('click', (event) => {
  const button = event.currentTarget;
  const enabled = button.getAttribute('aria-checked') !== 'true';
  button.setAttribute('aria-checked', String(enabled));
  $('#toggle-state').textContent = enabled ? 'Включено' : 'Выключено';
});
$('#sample-slider')?.addEventListener('input', (event) => { $('#slider-value').value = event.currentTarget.value + '%'; });
$('#sample-select')?.addEventListener('change', (event) => { $('#select-state').textContent = 'Выбран режим «' + event.currentTarget.value + '».'; });
$('#progress-control')?.addEventListener('input', (event) => {
  const value = Number(event.currentTarget.value);
  $('#sample-progress').value = value;
  $('#progress-value').textContent = value + '%';
});

$$('[data-snap]').forEach((button) => button.addEventListener('click', () => {
  const layout = $('#snap-layout');
  if (!layout) return;
  layout.dataset.layout = button.dataset.snap;
  $$('[data-snap]').forEach((item) => item.setAttribute('aria-pressed', String(item === button)));
}));
$$('[data-task-select]').forEach((button) => button.addEventListener('click', () => {
  $$('[data-task-select]').forEach((item) => item.setAttribute('aria-pressed', String(item === button)));
}));

const contextTrigger = $('#context-trigger');
const contextMenu = $('#context-menu');
const setContextOpen = (open) => {
  if (!contextMenu || !contextTrigger) return;
  const restoreFocus = !open && contextMenu.contains(document.activeElement);
  contextMenu.hidden = !open;
  contextTrigger.setAttribute('aria-expanded', String(open));
  if (open) $('[role="menuitem"]', contextMenu)[0]?.focus();
  else if (restoreFocus) contextTrigger.focus();
};
contextTrigger?.addEventListener('click', () => setContextOpen(contextMenu.hidden));
contextMenu?.addEventListener('click', (event) => {
  if (event.target.closest('[role="menuitem"]')) setContextOpen(false);
});
contextMenu?.addEventListener('keydown', (event) => {
  const items = $('[role="menuitem"]', contextMenu);
  const index = items.indexOf(document.activeElement);
  if (!items.length || index < 0) return;
  let next = null;
  if (event.key === 'ArrowDown') next = items[(index + 1) % items.length];
  if (event.key === 'ArrowUp') next = items[(index - 1 + items.length) % items.length];
  if (event.key === 'Home') next = items[0];
  if (event.key === 'End') next = items[items.length - 1];
  if (next) { event.preventDefault(); next.focus(); }
});
document.addEventListener('click', (event) => {
  if (contextMenu && !event.target.closest('.wui-context-anchor')) setContextOpen(false);
});
document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && contextMenu && !contextMenu.hidden) setContextOpen(false);
});

const dialog = $('#sample-dialog');
$('#dialog-open')?.addEventListener('click', () => dialog?.showModal());
$$('[data-dialog-close]').forEach((button) => button.addEventListener('click', () => dialog?.close()));
dialog?.addEventListener('click', (event) => { if (event.target === dialog) dialog.close(); });

let toastTimer = null;
$('#show-notification')?.addEventListener('click', () => {
  const toast = $('#component-toast');
  if (!toast) return;
  toast.textContent = 'Состояние демонстрационного компонента обновлено.';
  toast.classList.add('is-visible');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove('is-visible'), 2600);
});

const table = $('#dataset-table');
if (table) {
  const tbody = $('tbody', table);
  const originalRows = [...tbody.rows];
  const search = $('#dataset-search');
  const filter = $('#dataset-filter');
  const sortButton = $('#dataset-sort');
  const previous = $('#dataset-prev');
  const next = $('#dataset-next');
  const pageLabel = $('#dataset-page');
  const summary = $('#dataset-summary');
  const empty = $('#dataset-empty');
  let page = 0;
  let ascending = true;
  const pageSize = 3;
  const render = () => {
    const query = search.value.trim().toLocaleLowerCase('ru');
    const category = filter.value;
    const rows = originalRows.filter((row) => row.textContent.toLocaleLowerCase('ru').includes(query) && (category === 'all' || row.dataset.category === category));
    rows.sort((a, b) => {
      const result = $('th[scope="row"]', a).textContent.localeCompare($('th[scope="row"]', b).textContent, 'ru');
      return ascending ? result : -result;
    });
    const pages = Math.max(1, Math.ceil(rows.length / pageSize));
    page = Math.min(page, pages - 1);
    originalRows.forEach((row) => { row.hidden = true; });
    rows.slice(page * pageSize, (page + 1) * pageSize).forEach((row) => { row.hidden = false; });
    pageLabel.textContent = (page + 1) + ' / ' + pages;
    previous.disabled = page === 0;
    next.disabled = page >= pages - 1;
    const first = rows.length ? page * pageSize + 1 : 0;
    const last = Math.min((page + 1) * pageSize, rows.length);
    summary.textContent = 'Показано ' + first + '–' + last + ' из ' + rows.length + ' записей';
    empty.hidden = rows.length > 0;
  };
  search.addEventListener('input', () => { page = 0; render(); });
  filter.addEventListener('change', () => { page = 0; render(); });
  sortButton.addEventListener('click', () => {
    ascending = !ascending;
    sortButton.setAttribute('aria-pressed', String(!ascending));
    sortButton.textContent = ascending ? 'Сортировать по названию ↑' : 'Сортировать по названию ↓';
    render();
  });
  previous.addEventListener('click', () => { page = Math.max(0, page - 1); render(); });
  next.addEventListener('click', () => { page += 1; render(); });
  render();
}
