#!/usr/bin/env node
// Визуальный контроль страницы без внешних зависимостей (Node.js 22+, Chrome или Chromium).
// Для каждой комбинации «семейство × режим» проверяет настольную ширину 1440px, узкую рабочую область 720px (приближённый сценарий увеличения интерфейса до 200%), мобильную ширину 390px и узкий экран 320px:
//   - отсутствие горизонтальной прокрутки;
//   - отсутствие ошибок консоли, исключений и неудачных сетевых запросов;
//   - загрузку всех изображений;
//   - применение профиля: атрибуты, theme-color, ссылка на манифест;
//   - долю площади, залитой главным акцентом, не выше 5% видимой области (раздел 5.4 спецификации).
// Дополнительно выполняет клавиатурный сценарий и проверку офлайн-режима.
//
// Использование:
//   node scripts/visual-qa.mjs                 полный прогон, скриншоты в каталог qa/
//   node scripts/visual-qa.mjs --quick         один профиль на каждую ширину
//   node scripts/visual-qa.mjs --no-shots      без сохранения скриншотов
//   CHROME_BIN=/путь/к/chrome node scripts/visual-qa.mjs

import fs from 'node:fs';
import http from 'node:http';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const FAMILIES = ['wolframium', 'uranium', 'aurum', 'argentum', 'cuprum', 'titanium', 'graphite'];
const MODES = ['dark', 'light'];
const VIEWPORTS = [{ name: 'desktop', width: 1440, height: 900, mobile: false }, { name: 'scale-200', width: 720, height: 900, mobile: false }, { name: 'mobile', width: 390, height: 844, mobile: true }, { name: 'narrow', width: 320, height: 740, mobile: true }];
const args = new Set(process.argv.slice(2));
const QUICK = args.has('--quick');
const SHOTS = !args.has('--no-shots');
const MAX_ACCENT = 5;

const MIME = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8', '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.txt': 'text/plain; charset=utf-8'
};

/* ---------- Статический сервер ---------- */
function startServer() {
  return new Promise((resolve) => {
    const server = http.createServer((req, res) => {
      const url = new URL(req.url, 'http://localhost');
      let rel = decodeURIComponent(url.pathname);
      if (rel.endsWith('/')) rel += 'index.html';
      const file = path.join(ROOT, path.normalize(rel));
      if (!file.startsWith(ROOT) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) {
        res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
        res.end('Не найдено');
        return;
      }
      res.writeHead(200, { 'Content-Type': MIME[path.extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-store' });
      fs.createReadStream(file).pipe(res);
    });
    server.listen(0, '127.0.0.1', () => resolve({ server, port: server.address().port }));
  });
}

function freePort() {
  return new Promise((resolve) => {
    const s = net.createServer();
    s.listen(0, '127.0.0.1', () => { const { port } = s.address(); s.close(() => resolve(port)); });
  });
}

function findChrome() {
  const candidates = [
    process.env.CHROME_BIN,
    '/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium', '/usr/bin/chromium-browser',
    '/opt/google/chrome/chrome',
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe'
  ].filter(Boolean);
  return candidates.find((c) => fs.existsSync(c));
}

/* ---------- Клиент CDP ---------- */
class Cdp {
  constructor(ws) {
    this.ws = ws;
    this.id = 0;
    this.pending = new Map();
    this.listeners = [];
    ws.addEventListener('message', (event) => {
      const msg = JSON.parse(event.data);
      if (msg.id && this.pending.has(msg.id)) {
        const { resolve, reject } = this.pending.get(msg.id);
        this.pending.delete(msg.id);
        if (msg.error) reject(new Error(`${msg.error.message}`)); else resolve(msg.result);
      } else if (msg.method) {
        for (const l of this.listeners) l(msg);
      }
    });
  }
  send(method, params = {}, sessionId) {
    const id = ++this.id;
    this.ws.send(JSON.stringify({ id, method, params, sessionId }));
    return new Promise((resolve, reject) => this.pending.set(id, { resolve, reject }));
  }
  on(fn) { this.listeners.push(fn); }
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function launch() {
  const chrome = findChrome();
  if (!chrome) throw new Error('Chrome или Chromium не найден. Укажите путь в переменной CHROME_BIN.');
  const port = await freePort();
  const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'wolframium-qa-'));
  const proc = spawn(chrome, [
    '--headless=new', `--remote-debugging-port=${port}`, `--user-data-dir=${profile}`,
    '--no-first-run', '--no-default-browser-check', '--disable-gpu', '--no-sandbox', '--hide-scrollbars', 'about:blank'
  ], { stdio: 'ignore' });

  let version = null;
  for (let i = 0; i < 60 && !version; i++) {
    try { version = await (await fetch(`http://127.0.0.1:${port}/json/version`)).json(); } catch { await sleep(250); }
  }
  if (!version) { proc.kill(); throw new Error('Не удалось подключиться к Chrome по протоколу DevTools.'); }
  const ws = new WebSocket(version.webSocketDebuggerUrl);
  await new Promise((resolve, reject) => { ws.addEventListener('open', resolve); ws.addEventListener('error', reject); });
  return { cdp: new Cdp(ws), proc, profile, version: version.Browser };
}

/* ---------- Проверки внутри страницы ---------- */
const PAGE_CHECKS = `(() => {
  const root = document.documentElement;
  const cs = getComputedStyle(root);
  const probe = (token) => {
    const el = document.createElement('i');
    el.style.cssText = 'position:fixed;left:-99px;width:1px;height:1px;background:var(' + token + ')';
    document.body.append(el);
    const value = getComputedStyle(el).backgroundColor;
    el.remove();
    return value;
  };
  const accentColors = new Set(['--accent-fill', '--accent-fill-hover', '--accent-primary'].map(probe));
  const viewport = { w: innerWidth, h: innerHeight };
  const area = (rect) => Math.max(0, Math.min(rect.right, viewport.w) - Math.max(rect.left, 0)) * Math.max(0, Math.min(rect.bottom, viewport.h) - Math.max(rect.top, 0));
  const accentShare = () => {
    let sum = 0;
    for (const el of document.querySelectorAll('body *')) {
      const style = getComputedStyle(el);
      if (style.visibility === 'hidden' || style.display === 'none') continue;
      if (accentColors.has(style.backgroundColor)) sum += area(el.getBoundingClientRect());
    }
    return sum / (viewport.w * viewport.h) * 100;
  };
  return {
    family: root.getAttribute('data-theme-family'),
    mode: root.getAttribute('data-theme'),
    themeColor: document.querySelector('meta[name="theme-color"]')?.content.toLowerCase(),
    surface: cs.getPropertyValue('--bg-surface').trim().toLowerCase(),
    materialTexture: cs.getPropertyValue('--material-texture').trim(),
    materialRadius: cs.getPropertyValue('--material-radius').trim(),
    materialBorderStyle: cs.getPropertyValue('--material-border-style').trim(),
    manifest: document.getElementById('app-manifest')?.getAttribute('href'),
    scrollWidth: root.scrollWidth,
    innerWidth: innerWidth,
    brokenImages: [...document.images].filter((i) => i.loading !== 'lazy' || i.getBoundingClientRect().width > 0).filter((i) => !i.complete || i.naturalWidth === 0).map((i) => i.getAttribute('src')),
    accentShare: accentShare(),
    pageHeight: root.scrollHeight
  };
})()`;

async function main() {
  const { server, port } = await startServer();
  const base = `http://127.0.0.1:${port}`;
  const { cdp, proc, profile, version } = await launch();
  const failures = [];
  let runs = 0;
  let maxAccent = 0;

  const { targetId } = await cdp.send('Target.createTarget', { url: 'about:blank' });
  const { sessionId } = await cdp.send('Target.attachToTarget', { targetId, flatten: true });
  const call = (method, params) => cdp.send(method, params, sessionId);
  const evaluate = async (expression) => {
    const r = await call('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
    if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text);
    return r.result.value;
  };

  let issues = [];
  cdp.on((msg) => {
    if (msg.sessionId !== sessionId) return;
    if (msg.method === 'Runtime.exceptionThrown') issues.push(`исключение: ${msg.params.exceptionDetails.exception?.description || msg.params.exceptionDetails.text}`);
    if (msg.method === 'Runtime.consoleAPICalled' && msg.params.type === 'error') issues.push(`console.error: ${msg.params.args.map((a) => a.value ?? a.description).join(' ')}`);
    if (msg.method === 'Log.entryAdded' && msg.params.entry.level === 'error') issues.push(`журнал: ${msg.params.entry.text} ${msg.params.entry.url ?? ''}`);
    if (msg.method === 'Network.loadingFailed' && !msg.params.canceled) issues.push(`сетевая ошибка: ${msg.params.errorText}`);
    if (msg.method === 'Network.responseReceived' && msg.params.response.status >= 400) issues.push(`HTTP ${msg.params.response.status}: ${msg.params.response.url}`);
  });
  for (const domain of ['Page', 'Runtime', 'Network', 'Log']) await call(`${domain}.enable`);
  await call('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });

  const loaded = (url) => new Promise((resolve) => {
    const handler = (msg) => { if (msg.sessionId === sessionId && msg.method === 'Page.loadEventFired') { cdp.listeners = cdp.listeners.filter((l) => l !== handler); resolve(); } };
    cdp.on(handler);
    call('Page.navigate', { url });
  });

  async function scrollThrough() {
    const height = await evaluate('document.documentElement.scrollHeight');
    for (let y = 0; y < height; y += 500) { await evaluate(`window.scrollTo(0, ${y})`); await sleep(40); }
    await evaluate('window.scrollTo(0, 0)');
    await sleep(250);
  }

  async function shot(name) {
    if (!SHOTS) return;
    const dir = path.join(ROOT, 'qa');
    fs.mkdirSync(dir, { recursive: true });
    const { data } = await call('Page.captureScreenshot', { format: 'png' });
    fs.writeFileSync(path.join(dir, `${name}.png`), Buffer.from(data, 'base64'));
  }

  const viewports = QUICK ? VIEWPORTS : VIEWPORTS;
  const profiles = QUICK ? [['wolframium', 'dark']] : FAMILIES.flatMap((f) => MODES.map((m) => [f, m]));

  /* --- Матрица профилей --- */
  for (const vp of viewports) {
    await call('Emulation.setDeviceMetricsOverride', { width: vp.width, height: vp.height, deviceScaleFactor: 1, mobile: vp.mobile });
    for (const [family, mode] of profiles) {
      const label = `${vp.name} ${vp.width}px, ${family}/${mode}`;
      issues = [];
      await loaded(`${base}/index.html?theme-family=${family}&theme=${mode}`);
      await sleep(300);
      await scrollThrough();
      const r = await evaluate(PAGE_CHECKS);
      runs++;

      if (r.family !== family || r.mode !== mode) failures.push(`${label}: профиль не применён (${r.family}/${r.mode})`);
      if (r.scrollWidth > r.innerWidth) failures.push(`${label}: горизонтальная прокрутка (${r.scrollWidth} > ${r.innerWidth})`);
      if (r.themeColor !== r.surface) failures.push(`${label}: theme-color ${r.themeColor} не совпадает с --bg-surface ${r.surface}`);
      if (r.manifest !== `theme-${family}-${mode}.webmanifest`) failures.push(`${label}: манифест ${r.manifest}`);
      if (!r.materialTexture.includes('gradient')) failures.push(`${label}: материальная текстура не задана`);
      const materialRadius = Number.parseFloat(r.materialRadius);
      if (!Number.isFinite(materialRadius) || materialRadius < 0 || materialRadius > 8) failures.push(`${label}: некорректный радиус материального слоя ${r.materialRadius}`);
      if (!['solid', 'double', 'dashed', 'dotted'].includes(r.materialBorderStyle)) failures.push(`${label}: некорректный стиль материальной кромки ${r.materialBorderStyle}`);
      const cardTexture = await evaluate(`getComputedStyle(document.querySelector('#card-${family}')).backgroundImage`);
      if (!cardTexture || cardTexture === 'none') failures.push(`${label}: текстура не применяется к карточке семейства`);
      if (r.brokenImages.length) failures.push(`${label}: не загружены изображения: ${r.brokenImages.join(', ')}`);
      if (issues.length) failures.push(`${label}: ${[...new Set(issues)].join('; ')}`);

      // Доля акцента: в первом экране и по ходу прокрутки
      let share = r.accentShare;
      for (let y = vp.height; y < r.pageHeight; y += vp.height) {
        await evaluate(`window.scrollTo(0, ${y})`);
        await sleep(30);
        share = Math.max(share, await evaluate(`(${PAGE_CHECKS}).accentShare`));
      }
      maxAccent = Math.max(maxAccent, share);
      if (share > MAX_ACCENT) failures.push(`${label}: заливка акцентом занимает ${share.toFixed(1)}% видимой области, предел ${MAX_ACCENT}%`);

      await evaluate('window.scrollTo(0, 0)');
      await sleep(100);
      await shot(`${vp.name}-${family}-${mode}`);
    }
  }

  /* --- Библиотека компонентов на главной странице --- */
  await call('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
  issues = [];
  await loaded(`${base}/index.html?theme-family=aurum&theme=light#components`);
  await sleep(250);
  const homepageCatalog = await evaluate(`({
    count: document.querySelectorAll('#components [data-component]').length,
    overflow: document.documentElement.scrollWidth > innerWidth,
    hasStyles: [...document.styleSheets].some((sheet) => sheet.href?.endsWith('/assets/css/components.css')),
    hasScript: [...document.scripts].some((script) => script.src.endsWith('/assets/js/components.js')),
    states: ['loading', 'empty', 'error', 'disabled'].every((name) => document.querySelector(`[data-component-state="${name}"]`)),
    loadingBusy: document.querySelector('[data-component-state="loading"]')?.getAttribute('aria-busy') === 'true',
    disabledNative: document.querySelector('[data-component-state="disabled"] button')?.disabled === true,
    errorAnnounced: !!document.querySelector('[data-component-state="error"] [role="alert"]')
  })`);
  if (homepageCatalog.count !== 31) failures.push(`главная страница: компонентных паттернов ${homepageCatalog.count}, ожидалось 31`);
  if (homepageCatalog.overflow) failures.push('главная страница: горизонтальная прокрутка на ширине 1440px');
  if (!homepageCatalog.hasStyles || !homepageCatalog.hasScript) failures.push('главная страница: не загружены стили или интерактивность компонентов');
  if (!homepageCatalog.states || !homepageCatalog.loadingBusy || !homepageCatalog.disabledNative || !homepageCatalog.errorAnnounced) failures.push('главная страница: не соблюдена семантика состояний loading / empty / error / disabled');
  await evaluate(`document.querySelector('#components #wui-tab-details').click()`);
  if (!(await evaluate(`document.getElementById('wui-panel-details').hidden === false`))) failures.push('главная страница: вкладки компонентов не переключают панели');
  await evaluate(`document.getElementById('sample-toggle').click()`);
  if (await evaluate(`document.getElementById('sample-toggle').getAttribute('aria-checked') !== 'false'`)) failures.push('главная страница: переключатель компонентов не меняет состояние');
  if (issues.length) failures.push(`главная страница: ${[...new Set(issues)].join('; ')}`);

  await call('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
  issues = [];
  await loaded(`${base}/index.html?theme-family=cuprum&theme=dark#components`);
  await sleep(250);
  const homepageMobile = await evaluate(`({ overflow: document.documentElement.scrollWidth > innerWidth, width: innerWidth, scroll: document.documentElement.scrollWidth })`);
  if (homepageMobile.overflow) failures.push(`главная страница: горизонтальная прокрутка на ширине 390px (${homepageMobile.scroll} > ${homepageMobile.width})`);
  if (issues.length) failures.push(`главная страница на мобильной ширине: ${[...new Set(issues)].join('; ')}`);

  /* --- Каталог компонентов --- */
  await call('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
  issues = [];
  await loaded(`${base}/components.html?theme-family=aurum&theme=light`);
  await sleep(250);
  const catalogDesktop = await evaluate(`({
    family: document.documentElement.getAttribute('data-theme-family'),
    mode: document.documentElement.getAttribute('data-theme'),
    overflow: document.documentElement.scrollWidth > innerWidth,
    states: ['loading', 'empty', 'error', 'disabled'].every((name) => document.querySelector(`[data-component-state="${name}"]`)),
    missingStyles: ![...document.styleSheets].some((sheet) => sheet.href?.endsWith('/assets/css/components.css')),
    missingScript: ![...document.scripts].some((script) => script.src.endsWith('/assets/js/components.js'))
  })`);
  if (catalogDesktop.family !== 'aurum' || catalogDesktop.mode !== 'light') failures.push('каталог компонентов: профиль темы не применён');
  if (catalogDesktop.overflow) failures.push('каталог компонентов: горизонтальная прокрутка на ширине 1440px');
  if (!catalogDesktop.states) failures.push('каталог компонентов: отсутствуют примеры обязательных состояний');
  if (catalogDesktop.missingStyles || catalogDesktop.missingScript) failures.push('каталог компонентов: не загружены компонентные CSS или JavaScript');
  await evaluate(`document.getElementById('wui-tab-details').click()`);
  if (!(await evaluate(`document.getElementById('wui-panel-details').hidden === false`))) failures.push('каталог компонентов: вкладка не переключает панель');
  await evaluate(`document.getElementById('sample-toggle').click()`);
  if (await evaluate(`document.getElementById('sample-toggle').getAttribute('aria-checked') !== 'false'`)) failures.push('каталог компонентов: переключатель не меняет состояние');
  await evaluate(`document.getElementById('dataset-search').value = 'Tree'; document.getElementById('dataset-search').dispatchEvent(new Event('input', { bubbles: true }));`);
  if (await evaluate(`!document.getElementById('dataset-table').querySelector('tbody tr:not([hidden])')?.textContent.includes('Tree View')`)) failures.push('каталог компонентов: поиск не фильтрует строки');
  await evaluate(`document.getElementById('dataset-search').value = ''; document.getElementById('dataset-search').dispatchEvent(new Event('input', { bubbles: true })); document.getElementById('dataset-next').click()`);
  if (await evaluate(`document.getElementById('dataset-page').textContent !== '2 / 3'`)) failures.push('каталог компонентов: пагинация не переключает страницу');
  await evaluate(`document.getElementById('context-trigger').click()`);
  if (!(await evaluate(`document.getElementById('context-trigger').getAttribute('aria-expanded') === 'true'`))) failures.push('каталог компонентов: контекстное меню не открывается');
  await evaluate(`document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))`);
  if (!(await evaluate(`document.getElementById('context-menu').hidden`))) failures.push('каталог компонентов: Escape не закрывает контекстное меню');
  if (issues.length) failures.push(`каталог компонентов: ${[...new Set(issues)].join('; ')}`);

  await call('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
  issues = [];
  await loaded(`${base}/components.html?theme-family=cuprum&theme=dark`);
  await sleep(250);
  const catalogMobile = await evaluate(`({ overflow: document.documentElement.scrollWidth > innerWidth, width: innerWidth, scroll: document.documentElement.scrollWidth })`);
  if (catalogMobile.overflow) failures.push(`каталог компонентов: горизонтальная прокрутка на ширине 390px (${catalogMobile.scroll} > ${catalogMobile.width})`);
  if (issues.length) failures.push(`каталог компонентов на мобильной ширине: ${[...new Set(issues)].join('; ')}`);

  /* --- Клавиатурный сценарий --- */
  await call('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
  issues = [];
  await loaded(`${base}/index.html`);
  await sleep(300);
  const key = async (name, code, vk, mods = 0) => {
    // Enter должен породить символ, иначе браузер не активирует кнопку
    const type = name === 'Enter' ? 'keyDown' : 'rawKeyDown';
    await call('Input.dispatchKeyEvent', { type, key: name, code, windowsVirtualKeyCode: vk, modifiers: mods, ...(name === 'Enter' ? { text: '\r' } : {}) });
    await call('Input.dispatchKeyEvent', { type: 'keyUp', key: name, code, windowsVirtualKeyCode: vk, modifiers: mods });
  };
  await evaluate("document.querySelector('[data-open-passport=\"cuprum\"]').focus()");
  await key('Enter', 'Enter', 13);
  await sleep(500);
  if (!(await evaluate("document.getElementById('passport').open"))) failures.push('клавиатура: Enter на кнопке карточки не открыл паспорт');
  else {
    await key('ArrowRight', 'ArrowRight', 39);
    await sleep(400);
    const title = await evaluate("document.getElementById('passport-title').textContent");
    if (!title.includes('Wolframium')) failures.push(`клавиатура: стрелка вправо не переключила семейство (${title})`);
    await key('Escape', 'Escape', 27);
    await sleep(300);
    if (await evaluate("document.getElementById('passport').open")) failures.push('клавиатура: Esc не закрыл паспорт');
  }
  await key('k', 'KeyK', 75, 2);
  await sleep(500);
  if ((await evaluate('document.activeElement && document.activeElement.id')) !== 'passport-filter') failures.push('клавиатура: Ctrl + K не перевёл фокус в фильтр токенов');
  await key('Escape', 'Escape', 27);
  await sleep(300);
  if (issues.length) failures.push(`клавиатурный сценарий: ${[...new Set(issues)].join('; ')}`);

  /* --- Офлайн-режим --- */
  let offlineStatus = 'пропущено';
  if (!QUICK) {
    issues = [];
    await loaded(`${base}/index.html`);
    const ready = await evaluate(`navigator.serviceWorker.ready.then(() => true)`);
    await sleep(2500);
    await loaded(`${base}/index.html`);
    await call('Network.emulateNetworkConditions', { offline: true, latency: 0, downloadThroughput: -1, uploadThroughput: -1 });
    issues = [];
    await loaded(`${base}/index.html?theme-family=aurum&theme=light`);
    await sleep(500);
    await scrollThrough();
    const offline = await evaluate(`({
      title: document.title,
      bg: getComputedStyle(document.body).backgroundColor,
      images: [...document.images].filter((i) => i.getBoundingClientRect().width > 0).every((i) => i.complete && i.naturalWidth > 0),
      sw: !!navigator.serviceWorker.controller
    })`);
    await call('Network.emulateNetworkConditions', { offline: false, latency: 0, downloadThroughput: -1, uploadThroughput: -1 });
    if (!ready || !offline.sw || !offline.title.includes('Wolframium UI') || !offline.images || offline.bg === 'rgba(0, 0, 0, 0)') failures.push(`офлайн-режим: страница не открылась без сети (${JSON.stringify(offline)})`);
    offlineStatus = failures.some((f) => f.startsWith('офлайн')) ? 'ошибка' : 'пройдена';
  }

  /* --- Итог --- */
  cdp.ws.close();
  const exited = new Promise((resolve) => proc.once('exit', resolve));
  proc.kill();
  await Promise.race([exited, sleep(3000)]);
  server.close();
  try { fs.rmSync(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }); } catch { /* временный профиль браузера удалит система */ }

  console.log(`Браузер: ${version}`);
  console.log(`Прогонов страницы: ${runs}. Максимальная доля акцента: ${maxAccent.toFixed(2)}%. Клавиатурный сценарий выполнен. Офлайн-проверка: ${offlineStatus}.`);
  if (SHOTS) console.log('Скриншоты сохранены в каталоге qa/.');
  if (failures.length) {
    for (const f of failures) console.error(`[Ошибка] ${f}`);
    console.error(`\nВизуальный контроль не пройден. Ошибок: ${failures.length}.`);
    process.exit(1);
  }
  console.log('Визуальный контроль пройден.');
  process.exit(0);
}

main().catch((e) => { console.error(`[Ошибка] ${e.message}`); process.exit(1); });
