#!/usr/bin/env node
// Статический аудит проекта без внешних зависимостей.
//   1. Обязательные файлы и валидность JSON.
//   2. Синхронность theme.css, реестра семейств и манифестов PWA с токенами.
//   3. Разметка: атрибуты, уникальность id, внутренние ссылки, ресурсы, политика CSP.
//   4. Структура главной страницы по ТЗ (шапка, hero, разделы 01–04, сообщество, подвал).
//   5. Офлайн-список service worker и размеры изображений.
//   6. Матрица контраста на странице совпадает с расчётом по токенам.
//   7. Языковой контроль: стоп-слова, типографика, английские декоративные строки.

import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { deriveTokens, contrastPairs } from './lib/color.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const abs = (p) => path.join(ROOT, p);
const exists = (p) => fs.existsSync(abs(p));
const read = (p) => fs.readFileSync(abs(p), 'utf8');

const errors = [];
const notes = [];
const fail = (file, msg) => errors.push(`${file}: ${msg}`);

const FAMILIES = ['wolframium', 'uranium', 'aurum', 'argentum', 'cuprum', 'titanium', 'graphite'];
const MODES = ['dark', 'light'];
const PAGES = ['index.html', 'components.html', '404.html', 'about.html', 'sources.html', 'privacy.html', 'accessibility.html', 'terms.html'];

/* ---------- 1. Обязательные файлы ---------- */
const REQUIRED = [
  ...PAGES, 'manifest.webmanifest', 'service-worker.js', '_headers', 'robots.txt', 'LICENSE', 'README.md', 'CHANGELOG.md',
  'package.json',
  'assets/css/theme.css', 'dist/wolframium-ui.css', 'assets/css/style.css', 'assets/css/components.css', 'assets/js/theme.js', 'assets/js/app.js', 'assets/js/components.js', 'assets/data/families.json',
  'assets/icons/favicon.svg', 'assets/icons/icon-192.png', 'assets/icons/icon-512.png',
  'tokens/core.json', 'tokens/planned.json', 'tokens/exceptions.json',
  'docs/SPECIFICATION.md', 'docs/COMPONENT-API.md', 'docs/ROADMAP.md', 'docs/GOVERNANCE.md', 'docs/INTEGRATION.md', 'docs/ARCHITECTURE.md',
  'components/contract.json',
  'scripts/build-tokens.mjs', 'scripts/lint-tokens.mjs', 'scripts/check-component-contract.mjs', 'scripts/check-project.mjs', 'scripts/visual-qa.mjs',
  ...FAMILIES.map((f) => `tokens/families/${f}.json`),
  ...FAMILIES.flatMap((f) => MODES.map((m) => `theme-${f}-${m}.webmanifest`))
];
for (const file of REQUIRED) if (!exists(file)) fail(file, 'обязательный файл отсутствует');

for (const file of REQUIRED.filter((f) => /\.(json|webmanifest)$/.test(f) && exists(f))) {
  try { JSON.parse(read(file)); } catch (e) { fail(file, `некорректный JSON: ${e.message}`); }
}

/* ---------- 2. Синхронность с токенами ---------- */
const build = spawnSync(process.execPath, [abs('scripts/build-tokens.mjs'), '--check'], { encoding: 'utf8' });
if (build.status !== 0) fail('tokens', `theme.css, families.json или манифесты PWA не совпадают с токенами:\n${build.stderr.trim()}`);


/* ---------- 2.1. Синхронность версии ---------- */
try {
  const packageVersion = JSON.parse(read('package.json')).version;
  const coreVersion = JSON.parse(read('tokens/core.json')).version;
  const registryVersion = JSON.parse(read('assets/data/families.json')).version;
  const cssVersion = read('assets/css/theme.css').match(/^\/\* Wolframium UI ([^ ]+)/)?.[1];
  const distVersion = read('dist/wolframium-ui.css').match(/^\/\* Wolframium UI ([^ ]+)/)?.[1];
  const cacheVersion = read('service-worker.js').match(/CACHE_NAME = 'wolframium-ui-([^']+)'/)?.[1];
  for (const [file, version] of [
    ['tokens/core.json', coreVersion],
    ['assets/data/families.json', registryVersion],
    ['assets/css/theme.css', cssVersion],
    ['dist/wolframium-ui.css', distVersion]
  ]) if (version !== packageVersion) fail(file, 'версия ' + String(version) + ' не совпадает с package.json (' + packageVersion + ')');
  if (!cacheVersion || !cacheVersion.startsWith(packageVersion)) fail('service-worker.js', 'версия кэша не соответствует релизу ' + packageVersion);
  if (!read('service-worker.js').includes("'./dist/wolframium-ui.css'")) fail('service-worker.js', 'дистрибутивный CSS отсутствует в офлайн-кэше');
} catch (error) {
  fail('version', 'не удалось сверить номера версий: ' + error.message);
}

try {
  const registry = JSON.parse(read('assets/data/families.json'));
  for (const family of [...registry.families, ...registry.planned]) {
    if (family.name !== family.latinName) fail('assets/data/families.json', 'название семейства должно совпадать с латинским именем: ' + family.id);
  }
  for (const family of registry.families) {
    for (const mode of MODES) {
      const tokens = family.modes[mode].tokens;
      for (const key of ['--material-texture', '--material-detail', '--material-radius', '--material-border-style', '--material-detail-style']) {
        if (!tokens[key]) fail('assets/data/families.json', family.id + '/' + mode + ': отсутствует ' + key);
      }
    }
  }
  const controller = read('assets/js/theme.js');
  if (!controller.includes("wolframium: 'Wolframium'") || controller.includes("wolframium: 'Вольфрам'")) fail('assets/js/theme.js', 'названия семейств должны быть латинскими');
} catch (error) {
  fail('registry', 'не удалось проверить латинскую номенклатуру и материальные токены: ' + error.message);
}

/* ---------- 3. Разметка ---------- */
function walk(dir) {
  const out = [];
  for (const name of fs.readdirSync(abs(dir), { withFileTypes: true })) {
    const rel = path.posix.join(dir, name.name);
    if (name.isDirectory()) out.push(...walk(rel));
    else out.push(rel);
  }
  return out;
}

const decode = (s) => s.replace(/&nbsp;/g, ' ').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&amp;/g, '&');

function attrs(tag) {
  const out = {};
  for (const m of tag.matchAll(/([\w:-]+)(?:="([^"]*)")?/g)) if (m[1] !== tag.match(/^<(\w+)/)?.[1]) out[m[1]] = m[2] ?? '';
  return out;
}

const htmlInfo = {};
for (const page of PAGES.filter(exists)) {
  const html = read(page);
  const info = { html, ids: new Set(), tags: [...html.matchAll(/<[a-zA-Z][^>]*>/g)].map((m) => m[0]) };
  htmlInfo[page] = info;

  if (!/<html[^>]*\slang="ru"/.test(html)) fail(page, 'нет lang="ru"');
  if (!/<title>[^<]+<\/title>/.test(html)) fail(page, 'нет заголовка <title>');
  if (!/<meta name="description" content="[^"]{20,}"/.test(html)) fail(page, 'нет meta description');
  if (!/<meta name="viewport"/.test(html)) fail(page, 'нет meta viewport');
  if (!/class="skip-link"/.test(html)) fail(page, 'нет ссылки быстрого перехода');
  for (const [tag, label] of [['<header', 'header'], ['<main', 'main'], ['<footer', 'footer'], ['<nav', 'nav']]) {
    if (!html.includes(tag)) fail(page, `нет области <${label}>`);
  }
  if ((html.match(/<h1[\s>]/g) || []).length !== 1) fail(page, 'на странице должен быть ровно один <h1>');

  // Порядок подключения: theme.css раньше style.css
  const iTheme = html.indexOf('assets/css/theme.css');
  const iStyle = html.indexOf('assets/css/style.css');
  if (iTheme < 0 || iStyle < 0 || iTheme > iStyle) fail(page, 'theme.css должен подключаться первым, затем style.css');
  if (!/<script src="assets\/js\/theme\.js"><\/script>/.test(html)) fail(page, 'theme.js должен подключаться обычным скриптом в <head>');

  // Политика CSP: никаких встроенных стилей и скриптов
  if (/\sstyle="/.test(html)) fail(page, 'встроенный атрибут style нарушает CSP');
  if (/<style[\s>]/.test(html)) fail(page, 'встроенный <style> нарушает CSP');
  if (/<script(?![^>]*\ssrc=)[^>]*>/.test(html)) fail(page, 'встроенный <script> нарушает CSP');
  if (/\son[a-z]+="/.test(html)) fail(page, 'обработчики событий в атрибутах нарушают CSP');

  // Идентификаторы
  for (const tag of info.tags) {
    const id = tag.match(/\sid="([^"]+)"/)?.[1];
    if (!id) continue;
    if (info.ids.has(id)) fail(page, `повторяющийся id «${id}»`);
    info.ids.add(id);
  }

  // Изображения
  for (const tag of info.tags.filter((t) => t.startsWith('<img'))) {
    const a = attrs(tag);
    if (!a.alt || a.alt.length < 20) fail(page, `у изображения ${a.src} нет содержательного alt`);
    if (!a.width || !a.height) fail(page, `у изображения ${a.src} нет width и height`);
    if (a.loading !== 'lazy') fail(page, `изображение ${a.src} должно загружаться лениво`);
    if (!exists(a.src)) fail(page, `файл изображения не найден: ${a.src}`);
  }
}

for (const [page, info] of Object.entries(htmlInfo)) {
  for (const tag of info.tags) {
    const href = tag.match(/\s(?:href|src)="([^"]*)"/)?.[1];
    if (href === undefined) continue;
    if (/^(https?:|mailto:)/.test(href)) {
      if (/^http:/.test(href)) fail(page, `небезопасная ссылка ${href}`);
      continue;
    }
    const [file, hash] = href.split('#');
    const target = file ? file.split('?')[0] : page;
    if (!exists(target)) { fail(page, `ссылка ведёт на несуществующий файл: ${href}`); continue; }
    if (hash && target.endsWith('.html') && htmlInfo[target] && !htmlInfo[target].ids.has(hash)) fail(page, `якорь #${hash} не найден в ${target}`);
  }
  // aria-controls и подписи ссылок
  for (const tag of info.tags) {
    const controls = tag.match(/\saria-controls="([^"]+)"/)?.[1];
    if (controls && !info.ids.has(controls)) fail(page, `aria-controls ссылается на отсутствующий id «${controls}»`);
  }
}

/* ---------- 4. Структура главной страницы (главное ТЗ) ---------- */
const index = htmlInfo['index.html']?.html ?? '';
if (index) {
  const order = ['hero', 'overview', 'lineup', 'principles', 'components', 'companion', 'community'];
  let last = -1;
  for (const id of order) {
    const pos = index.indexOf(`id="${id}"`);
    if (pos < 0) fail('index.html', `нет раздела #${id}`);
    else { if (pos < last) fail('index.html', `раздел #${id} нарушает порядок`); last = pos; }
  }

  const nav = index.match(/<nav class="main-nav"[\s\S]*?<\/nav>/)?.[0] ?? '';
  const navLinks = (nav.match(/<a /g) || []).length;
  if (navLinks < 4 || navLinks > 6) fail('index.html', `в главном меню ${navLinks} пунктов, требуется 4–6`);
  if (!/id="mobile-menu-btn"[^>]*aria-expanded="false"[^>]*aria-controls="header-menu"/.test(index)) fail('index.html', 'нет кнопки мобильного меню с aria-expanded и aria-controls');
  if (!/id="family-select"/.test(index) || !/id="mode-toggle"[^>]*aria-pressed/.test(index)) fail('index.html', 'нет контроллера темы (select и переключатель с aria-pressed)');
  const headerActions = index.match(/<div class="header-actions">[\s\S]*?<\/div>/)?.[0] ?? '';
  if (!/class="secondary-button"/.test(headerActions) || !/class="primary-button"/.test(headerActions)) fail('index.html', 'в шапке должны быть вторичная и главная кнопки');

  const h1 = decode(index.match(/<h1[^>]*>([\s\S]*?)<\/h1>/)?.[1] ?? '').trim();
  const words = h1.split(/\s+/).length;
  if (words < 3 || words > 6) fail('index.html', `заголовок H1 содержит ${words} слов, требуется 3–6`);
  const lead = decode(index.match(/class="hero-lead">([\s\S]*?)<\/p>/)?.[1] ?? '').trim();
  const sentences = lead.split(/(?<=[.!?])\s+/).filter(Boolean).length;
  if (sentences < 1 || sentences > 2) fail('index.html', `подзаголовок hero содержит ${sentences} предложений, требуется 1–2`);
  if (!/class="hero-tag mono"/.test(index) || !/class="proof-strip"/.test(index)) fail('index.html', 'в hero нет шильдика или строки подтверждений');
  if ((index.match(/class="hero-actions"[\s\S]*?<\/div>/)?.[0].match(/-button/g) || []).length < 2) fail('index.html', 'в hero должны быть две кнопки');

  for (const [id, num] of [['overview', '01/'], ['lineup', '02/'], ['principles', '03/'], ['components', '04/'], ['companion', '05/']]) {
    const section = index.match(new RegExp(`id="${id}"[\\s\\S]*?<p class="section-index mono"><span>([^<]+)</span>`));
    if (!section || !section[1].startsWith(num)) fail('index.html', `индекс раздела #${id} должен начинаться с «${num}»`);
  }

  const homepageCatalog = index.match(/id="components"[\\s\\S]*?id="companion"/)?.[0] ?? '';
  const homepageComponents = ['sidebar', 'toolbar', 'breadcrumbs', 'tabs', 'window', 'titlebar', 'taskbar', 'snap-layout', 'button', 'toggle', 'slider', 'select', 'data-grid', 'tree-view', 'property-inspector', 'parameter-panel', 'progress', 'status', 'notification', 'context-menu', 'tooltip', 'dialog', 'search', 'filter', 'sort', 'pagination', 'chart', 'measurement-scale', 'technical-indicator', 'schematic', 'monitoring-dashboard'];
  for (const name of homepageComponents) if (!homepageCatalog.includes('data-component="' + name + '"')) fail('index.html', 'нет демонстрации компонента ' + name + ' в библиотеке на главной странице');
  if ((homepageCatalog.match(/data-component="/g) || []).length !== homepageComponents.length) fail('index.html', 'количество компонентных паттернов в библиотеке не совпадает с реестром');

  const cards = [...index.matchAll(/<article class="panel module-card[^"]*" id="card-(\w+)" data-family="(\w+)"[\s\S]*?<\/article>/g)];
  if (cards.length !== FAMILIES.length) fail('index.html', `карточек семейств ${cards.length}, ожидалось ${FAMILIES.length}`);
  for (const [block, , fam] of cards) {
    if ((block.match(/<img /g) || []).length !== 2 && !block.includes('class="material-preview')) fail('index.html', `карточка ${fam}: нужны два скриншота или материальный образец`);
    for (const need of ['<h3', '<p class="is-secondary">', 'class="badge-row"', `data-open-passport="${fam}"`, 'class="card-index mono"', 'class="card-category label"']) {
      if (!block.includes(need)) fail('index.html', `карточка ${fam}: нет элемента ${need}`);
    }
  }
  if (!index.includes('id="card-planned"')) fail('index.html', 'нет карточки запланированных семейств');
  if ((index.match(/class="panel principle"/g) || []).length !== 6) fail('index.html', 'в разделе принципов должно быть ровно 6 блоков');
  if (!/class="data-table matrix"/.test(index)) fail('index.html', 'нет матрицы совместимости');

  const companion = index.match(/id="companion"[\s\S]*?id="community"/)?.[0] ?? '';
  if (!/role="tablist"/.test(companion)) fail('index.html', 'в разделе «Экосистема» нет вкладок');
  if ((companion.match(/class="(primary|secondary)-button"/g) || []).length < 2) fail('index.html', 'в разделе «Экосистема» должны быть две кнопки');
  if (!/class="community panel"/.test(index) || !/\/issues"/.test(index)) fail('index.html', 'нет блока призыва к участию со ссылкой на обсуждения');
  if (!index.includes('href="#components"')) fail('index.html', 'нет перехода к библиотеке компонентов на главной странице');
  if (!index.includes('assets/css/components.css') || !index.includes('assets/js/components.js')) fail('index.html', 'не подключены стили или интерактивность компонентов');
  for (const state of ['loading', 'empty', 'error', 'disabled']) if (!index.includes(`data-component-state="${state}"`)) fail('index.html', `нет примера состояния ${state}`);
  if (index.includes('desktop-shell') || index.includes('window-controls') || index.includes('Wolframium Desktop') || index.includes('Windows')) fail('index.html', 'в главной странице остались элементы экспериментальной оболочки');

  const footerCols = (index.match(/<nav class="footer-col"/g) || []).length;
  if (footerCols !== 4) fail('index.html', `в подвале ${footerCols} колонок навигации, требуется 4`);
  if (!/©\s*2026/.test(index) || !/MIT/.test(index.match(/<footer[\s\S]*<\/footer>/)?.[0] ?? '')) fail('index.html', 'в подвале нет копирайта и сведений о лицензии');
}


/* ---------- 5. Каталог компонентов ---------- */
const componentPage = htmlInfo['components.html']?.html ?? '';
if (componentPage) {
  const sections = ['navigation', 'workspace', 'controls', 'data', 'feedback', 'overlays', 'tools', 'engineering'];
  for (const id of sections) if (!componentPage.includes('id="components-' + id + '"')) fail('components.html', 'нет раздела компонентов ' + id);
  const components = ['sidebar', 'toolbar', 'breadcrumbs', 'tabs', 'window', 'titlebar', 'taskbar', 'snap-layout', 'button', 'toggle', 'slider', 'select', 'data-grid', 'tree-view', 'property-inspector', 'parameter-panel', 'progress', 'status', 'notification', 'context-menu', 'tooltip', 'dialog', 'search', 'filter', 'sort', 'pagination', 'chart', 'measurement-scale', 'technical-indicator', 'schematic', 'monitoring-dashboard'];
  for (const name of components) if (!componentPage.includes('data-component="' + name + '"')) fail('components.html', 'нет демонстрации компонента ' + name);
  for (const selector of ['assets/css/components.css', 'assets/js/components.js']) if (!componentPage.includes(selector)) fail('components.html', 'не подключён ресурс ' + selector);
  if (!componentPage.includes('id="dataset-search"') || !componentPage.includes('id="dataset-filter"') || !componentPage.includes('id="dataset-sort"') || !componentPage.includes('id="dataset-next"')) fail('components.html', 'неполный блок поиска, фильтрации, сортировки и пагинации');
  if (componentPage.includes('style="') || componentPage.includes('onclick=')) fail('components.html', 'в компонентном каталоге обнаружен встроенный стиль или обработчик события');
}
if (exists('assets/css/components.css')) {
  const componentCss = read('assets/css/components.css');
  if (/backdrop-filter\s*:/.test(componentCss)) fail('assets/css/components.css', 'размытие фона запрещено нормативной спецификацией');
  const radii = [...componentCss.matchAll(/border-radius\s*:\s*([^;]+);/g)].flatMap((m) => [...m[1].matchAll(/([\d.]+)px/g)].map((v) => Number(v[1])));
  if (radii.some((value) => value > 8)) fail('assets/css/components.css', 'радиус компонента превышает 8px');
}
if (exists('assets/js/components.js')) {
  const syntax = spawnSync(process.execPath, ['--check', abs('assets/js/components.js')], { encoding: 'utf8' });
  if (syntax.status !== 0) fail('assets/js/components.js', 'ошибка синтаксиса: ' + syntax.stderr.trim());
}

/* ---------- 6. Офлайн-список, размеры изображений, заголовки ---------- */

if (exists('service-worker.js')) {
  const sw = read('service-worker.js');
  const listed = new Set([...sw.matchAll(/'\.\/([^']*)'/g)].map((m) => m[1]).filter(Boolean));
  const expected = new Set([
    ...PAGES, 'manifest.webmanifest',
    ...FAMILIES.flatMap((f) => MODES.map((m) => `theme-${f}-${m}.webmanifest`)),
    ...walk('assets').filter((f) => !f.endsWith('.DS_Store'))
  ]);
  for (const f of expected) if (!listed.has(f)) fail('service-worker.js', `ресурс не включён в офлайн-кэш: ${f}`);
  for (const f of listed) if (!expected.has(f)) fail('service-worker.js', `в кэше лишний или отсутствующий файл: ${f}`);
}

function webpSize(file) {
  const b = fs.readFileSync(abs(file));
  if (b.toString('ascii', 0, 4) !== 'RIFF' || b.toString('ascii', 8, 12) !== 'WEBP') return null;
  const kind = b.toString('ascii', 12, 16);
  if (kind === 'VP8 ') return { w: b.readUInt16LE(26) & 0x3fff, h: b.readUInt16LE(28) & 0x3fff };
  if (kind === 'VP8X') return { w: 1 + b.readUIntLE(24, 3), h: 1 + b.readUIntLE(27, 3) };
  if (kind === 'VP8L') { const bits = b.readUInt32LE(21); return { w: (bits & 0x3fff) + 1, h: ((bits >> 14) & 0x3fff) + 1 }; }
  return null;
}

for (const [page, info] of Object.entries(htmlInfo)) {
  for (const tag of info.tags.filter((t) => t.startsWith('<img'))) {
    const a = attrs(tag);
    if (!a.src?.endsWith('.webp') || !exists(a.src)) continue;
    const size = webpSize(a.src);
    if (!size) { fail(page, `не удалось прочитать размеры ${a.src}`); continue; }
    if (String(size.w) !== a.width || String(size.h) !== a.height) fail(page, `размеры ${a.src}: в разметке ${a.width}×${a.height}, в файле ${size.w}×${size.h}`);
    if (Math.abs(size.w / size.h - 1.6) > 0.01) fail(page, `соотношение сторон ${a.src} должно быть 16:10`);
  }
}
for (const file of walk('assets/img')) {
  const kb = fs.statSync(abs(file)).size / 1024;
  if (kb > 150) fail(file, `изображение весит ${kb.toFixed(0)} КБ, предел 150 КБ`);
}

if (exists('_headers')) {
  const headers = read('_headers');
  const csp = headers.match(/Content-Security-Policy:\s*(.+)/)?.[1] ?? '';
  for (const need of ["default-src 'self'", "script-src 'self'", "style-src 'self'", "object-src 'none'", "frame-ancestors 'none'"]) {
    if (!csp.includes(need)) fail('_headers', `в CSP нет директивы ${need}`);
  }
  if (/unsafe-inline|unsafe-eval|https?:\/\//.test(csp)) fail('_headers', 'CSP не должна разрешать unsafe-inline, unsafe-eval и внешние источники');
}

/* ---------- 6. Матрица контраста ---------- */
if (index) {
  const fmt = (v) => v.toFixed(2).replace('.', ',');
  let checked = 0;
  for (const fam of FAMILIES) {
    const data = JSON.parse(read(`tokens/families/${fam}.json`));
    for (const mode of MODES) {
      const t = data.modes[mode].tokens;
      const c = contrastPairs(t, deriveTokens(mode, t, t[data.accentPrimaryToken]));
      for (const metric of ['textPrimary', 'onAccent']) {
        const cell = index.match(new RegExp(`data-family="${fam}" data-mode="${mode}" data-metric="${metric}">([\\d,]+)`));
        if (!cell) { fail('index.html', `в матрице нет ячейки ${fam}/${mode}/${metric}`); continue; }
        checked++;
        if (cell[1] !== fmt(c[metric])) fail('index.html', `матрица: ${fam}/${mode}/${metric} = ${cell[1]}, по токенам ${fmt(c[metric])}`);
      }
    }
  }
  notes.push(`ячеек матрицы контраста сверено с расчётом: ${checked}`);
}

/* ---------- 7. Языковой контроль ---------- */
// В шаблонах «<» и «>» обозначают границы слова с учётом Юникода: \b в JavaScript не распознаёт кириллицу.
const WB_START = '(?<![\\p{L}\\p{N}_])';
const WB_END = '(?![\\p{L}\\p{N}_])';
const word = (src) => new RegExp(src.replaceAll('<', WB_START).replaceAll('>', WB_END), 'iu');

const STOP = [
  // 3.1 рекламные эпитеты
  word('<уникальн\\p{L}*'), word('<инновацион\\p{L}*'), word('<революцион\\p{L}*'), word('<мощн\\p{L}*'),
  word('<передов(ой|ая|ое|ые|ого|ую|ых)>'), word('<непревзойд\\p{L}*'), word('<бесшовн\\p{L}*'), word('<элегантн\\p{L}*'),
  word('<молниеносн\\p{L}*'), word('<похвастаться>'), word('<хвастает\\p{L}*'),
  word('<ярк(ий|ая|ое|ие|ого|ую|их|ими|им)>'), word('<богат(ый|ая|ое|ые|ого|ую|ых|ыми|ым)>'),
  word('<глубок(ий|ая|ое|ие|ого|ую|их|ими|им)>'), word('<воплощ\\p{L}*'), word('<новаторск\\p{L}*'),
  word('<известн(ый|ая|ое|ые|ого|ую|ых|ыми|ым)>'), word('<разнообразн\\p{L}* спектр'),
  // 3.2 штампы значимости
  word('является свидетельством'), word('играет (ключевую|решающую|важную) роль'), word('подч[её]ркивает важность'),
  word('отражает более широкие'), word('<непреходящ\\p{L}*'), word('вносит вклад'), word('открывает новые перспективы'),
  word('<знаменует'), word('формирует часть'),
  // 3.3 деепричастные связки
  word('<(подч[её]ркивая|обеспечивая|отражая|способствуя|культивируя|охватывая|улучшая|соответствуя)>'),
  // 3.4 расплывчатые ссылки
  word('отраслевые отч[её]ты'), word('наблюдатели отмечают'), word('эксперты утверждают'), word('ряд источников'),
  word('<в связи с>'), word('<в ассоциации с>'), word('сформировало дискуссии'), word('породило дебаты'),
  // 3.5 вводные клише
  word('<таким образом>'), word('<в заключение>'), word('<в целом>'), word('<подводя итог>'), word('будущие перспективы'), word('вызовы и наследие')
];

const ENGLISH_DECOR = [/Open main menu/i, /Early alpha/i, /Free and open source/i, /Installers ready/i, /SYSTEM READY/, /NEXT-GEN/i, /POWERED BY/i, /ZERO-DEPENDENCY/i];
const CAPS_OK = new Set(['HTML', 'HTML5', 'CSS', 'CSS3', 'JSON', 'WCAG', 'ARIA', 'MIT', 'PWA', 'CLI', 'API', 'SVG', 'PDF', 'WEBP', 'CDP', 'URL', 'ES2022', 'SPA', 'CAD', 'ESC', 'CTRL', 'IUPAC', 'ISC', 'MDN', 'APACHE', 'HTTP', 'HTTPS', 'CIAAW', 'README']);

function htmlText(html) {
  return decode(html
    .replace(/<!--[\s\S]*?-->/g, ' ')
    .replace(/<t[dh][^>]*>\s*—\s*<\/t[dh]>/g, '<td></td>')
    .replace(/<(script|style|pre|code|kbd)[\s\S]*?<\/\1>/g, ' ')
    .replace(/<[^>]+>/g, ' ')
  ).replace(/\s+/g, ' ');
}

function htmlAttrText(html) {
  return [...html.matchAll(/\s(?:alt|aria-label|placeholder|title|content)="([^"]{12,})"/g)].map((m) => decode(m[1])).join(' | ');
}

function markdownText(md) {
  return md
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/^[ \t]*[-*+][ \t]+/gm, '')
    .replace(/^[ \t]*\|?[ \t]*:?-{2,}.*$/gm, ' ')
    .replace(/`[^`\n]*`/g, ' ')
    .replace(/\]\([^)]*\)/g, ']')
    .replace(/<[^>]+>/g, ' ')
    .replace(/https?:\/\/\S+/g, ' ');
}

function lintLanguage(file, content, { markdown }) {
  const body = markdown ? markdownText(content) : htmlText(content);
  const attrText = markdown ? '' : htmlAttrText(content);
  const full = `${body} | ${attrText}`;

  for (const re of STOP) {
    const m = full.match(re);
    if (m) fail(file, `стоп-слово из ТЗ по языку: «${m[0]}»`);
  }
  for (const re of ENGLISH_DECOR) if (re.test(full)) fail(file, `английская декоративная строка: ${re}`);

  // Типографика
  const stripped = body.replace(/«[^»]*»/g, ' ');
  if (/"[^"]*"/.test(stripped.replace(/[\w-]+="[^"]*"/g, ''))) fail(file, 'прямые кавычки вместо «ёлочек» в тексте');
  if (/\s-\s/.test(full)) fail(file, 'дефис с пробелами вместо длинного тире');
  if (/[^\s(]—|—[^\s.,)]/.test(full.replace(/\|\s*—\s*\|/g, ''))) fail(file, 'длинное тире без пробелов с обеих сторон');
  if (/\d\s*-\s*\d/.test(full.replace(/\d{4}-\d{2}-\d{2}/g, ''))) fail(file, 'диапазон чисел оформлен дефисом вместо короткого тире');
  if (/\.{3}|\u2026\u2026/.test(full)) fail(file, 'многоточие недопустимо в деловом тексте');

  // Избыточное тире: не более двух в одном предложении
  for (const sentence of body.split(/(?<=[.!?])\s+|\n+/)) {
    const count = (sentence.match(/ — /g) || []).length;
    if (count > 2) fail(file, `слишком много длинных тире в одном предложении (${count}): «${sentence.slice(0, 60)}…»`);
  }

  // Верхний регистр
  for (const m of full.matchAll(/\b[A-Z][A-Z0-9]{3,}\b/g)) {
    if (!CAPS_OK.has(m[0])) fail(file, `слово в верхнем регистре на латинице: «${m[0]}»`);
  }
  if (/\b[A-Z]{3,}\s+[A-Z]{3,}\b/.test(full)) fail(file, 'подряд идущие слова в верхнем регистре на латинице');
}

const LANG_FILES = [
  ...PAGES.map((p) => [p, false]),
  ['README.md', true], ['CHANGELOG.md', true], ['docs/ROADMAP.md', true], ['docs/GOVERNANCE.md', true], ['docs/SPECIFICATION.md', true], ['docs/INTEGRATION.md', true], ['docs/ARCHITECTURE.md', true]
];
for (const [file, markdown] of LANG_FILES) {
  if (!exists(file)) continue;
  // docs/SPECIFICATION.md хранится в том виде, в каком его утвердил владелец: проверяются только стоп-слова
  if (file === 'docs/SPECIFICATION.md') {
    const body = markdownText(read(file));
    for (const re of STOP) { const m = body.match(re); if (m) fail(file, `стоп-слово из ТЗ по языку: «${m[0]}»`); }
    continue;
  }
  lintLanguage(file, read(file), { markdown });
}

/* ---------- Итог ---------- */
for (const n of notes) console.log(`[Сведения] ${n}`);
if (errors.length) {
  for (const e of errors) console.error(`[Ошибка] ${e}`);
  console.error(`\nСтатический аудит не пройден. Ошибок: ${errors.length}.`);
  process.exit(1);
}
console.log(`Статический аудит пройден: файлов ${REQUIRED.length}, страниц ${PAGES.length}, профилей ${FAMILIES.length * MODES.length}.`);
