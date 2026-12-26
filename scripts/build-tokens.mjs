#!/usr/bin/env node
// Генератор слоя визуальной спецификации.
// Источник истины: tokens/core.json, tokens/families/*.json, tokens/partials/*.css, tokens/planned.json.
// Результат: assets/css/theme.css, dist/wolframium-ui.css, реестр семейств и манифесты PWA.
//
// Использование:
//   node scripts/build-tokens.mjs --write   записать файлы
//   node scripts/build-tokens.mjs --check   проверить, что файлы совпадают с манифестами (по умолчанию)

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { deriveTokens, contrastPairs } from './lib/color.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const rel = (...p) => path.join(ROOT, ...p);
const read = (p) => fs.readFileSync(p, 'utf8');
const json = (p) => JSON.parse(read(p));

const FAMILY_ORDER = ['wolframium', 'uranium', 'aurum', 'argentum', 'cuprum', 'titanium', 'graphite'];
const MODES = ['dark', 'light'];

const core = json(rel('tokens', 'core.json'));
const planned = json(rel('tokens', 'planned.json'));
const exceptions = json(rel('tokens', 'exceptions.json'));
const families = FAMILY_ORDER.map((id) => json(rel('tokens', 'families', `${id}.json`)));
const partialFiles = fs.readdirSync(rel('tokens', 'partials')).filter((f) => f.endsWith('.css')).sort();

function buildCss() {
  const out = [];
  out.push(`/* Wolframium UI ${core.version} — слой визуальной спецификации.`);
  out.push(`   Файл создан скриптом scripts/build-tokens.mjs из манифестов каталога tokens/.`);
  out.push(`   Вручную не редактируется: изменения вносятся в манифесты и в tokens/partials/. */`);
  out.push('');
  out.push(':root {');
  for (const [k, v] of Object.entries(core.radii)) out.push(`  --radius-${k}: ${v};`);
  out.push('');
  out.push(`  --ease-mechanical: ${core.motion.easeMechanical};`);
  out.push(`  --duration-fast: ${core.motion.durationFast};`);
  out.push(`  --duration-normal: ${core.motion.durationNormal};`);
  out.push(`  --duration-slow: ${core.motion.durationSlow};`);
  out.push('');
  out.push(`  --font-ui: ${core.typography.fontUi};`);
  out.push(`  --font-data: ${core.typography.fontData};`);
  out.push(`  --font-display: ${core.typography.fontDisplay};`);
  for (const [i, value] of core.spacingScale.entries()) out.push(`  --space-${i + 1}: ${value};`);
  for (const [key, value] of Object.entries(core.controlHeights)) out.push(`  --control-height-${key}: ${value};`);
  for (const [key, value] of Object.entries(core.density)) out.push(`  --density-${key}: ${value};`);
  for (const [key, value] of Object.entries(core.typography.scale)) out.push(`  --font-size-${key}: ${value};`);
  for (let i = 0; i < core.chartLineStyles.length; i++) {
    out.push(`  --chart-dash-${i + 1}: ${core.chartLineStyles[i]};`);
    out.push(`  --chart-marker-${i + 1}: ${core.chartMarkers[i]};`);
  }
  out.push('}');
  for (const mode of MODES) {
    out.push(`:root[data-theme="${mode}"] {`);
    for (const [i, value] of core.chartSeries[mode].entries()) out.push(`  --chart-series-${i + 1}: ${value};`);
    out.push('}');
  }
  out.push('');

  for (const fam of families) {
    for (const mode of ['dark', 'light'].sort((a) => (fam.id === 'wolframium' && a === 'dark' ? -1 : 0))) {
      const m = fam.modes[mode];
      const base = `:root[data-theme-family="${fam.id}"][data-theme="${mode}"]`;
      const selector = fam.id === 'wolframium' && mode === 'dark'
        ? `/* Профиль по умолчанию: wolframium dark */\n:root,\n${base}`
        : `/* ${fam.latinName} (${mode}) */\n${base}`;
      out.push(`${selector} {`);
      out.push(`  color-scheme: ${m.colorScheme};`);
      for (const [k, v] of Object.entries(m.tokens)) out.push(`  ${k}: ${v};`);
      out.push('}');
      out.push('');
    }
  }

  out.push('/* Максимальный радиус семейств: 6px независимо от режима */');
  const narrow = families.filter((f) => f.radiusLg !== core.radii.lg);
  out.push(narrow.map((f) => `:root[data-theme-family="${f.id}"]`).join(',\n') + ' {');
  out.push(`  --radius-lg: ${narrow[0].radiusLg};`);
  out.push('}');
  out.push('');

  out.push('/* Главный и вторичный акценты семейства (профиль по умолчанию: wolframium) */');
  for (const fam of families) {
    const sel = fam.id === 'wolframium'
      ? ':root,\n:root[data-theme-family="wolframium"]'
      : `:root[data-theme-family="${fam.id}"]`;
    out.push(`${sel} {`);
    out.push(`  --accent-primary: var(${fam.accentPrimaryToken});`);
    out.push(`  --accent-secondary: var(${fam.accentSecondaryToken});`);
    out.push('}');
  }
  out.push('');

  for (const f of partialFiles) out.push(read(rel('tokens', 'partials', f)).trim() + '\n');
  return out.join('\n').replace(/\n{3,}/g, '\n\n').trimEnd() + '\n';
}

function buildRegistry() {
  const list = families.map((fam) => {
    const modes = {};
    for (const mode of MODES) {
      const t = fam.modes[mode].tokens;
      const derived = deriveTokens(mode, t, t[fam.accentPrimaryToken]);
      modes[mode] = {
        colorScheme: fam.modes[mode].colorScheme,
        tokens: t,
        derived,
        contrast: contrastPairs(t, derived)
      };
    }
    return {
      id: fam.id, index: fam.index, name: fam.name, latinName: fam.latinName, symbol: fam.symbol,
      atomicNumber: fam.atomicNumber, status: fam.status, since: fam.since, category: fam.category,
      reference: fam.reference, description: fam.description, feature: fam.feature,
      radiusLg: fam.radiusLg, material: fam.material, accentPrimaryToken: fam.accentPrimaryToken,
      accentSecondaryToken: fam.accentSecondaryToken, modes
    };
  });
  return { version: core.version, exceptions: exceptions.contrast, families: list, planned: planned.families.map((p, i) => ({ ...p, index: String(list.length + i + 1).padStart(2, '0'), stage: planned.stage, stageLabel: planned.stageLabel })) };
}

function buildManifest(fam, mode) {
  const t = fam.modes[mode].tokens;
  return {
    name: `Wolframium UI — ${fam.latinName} (${mode})`,
    short_name: 'Wolframium UI',
    description: 'Универсальная дизайн-система визуального оформления',
    lang: 'ru',
    start_url: './index.html',
    scope: './',
    display: 'standalone',
    background_color: t['--bg-canvas'],
    theme_color: t['--bg-surface'],
    icons: [
      { src: 'assets/icons/icon-192.png', sizes: '192x192', type: 'image/png' },
      { src: 'assets/icons/icon-512.png', sizes: '512x512', type: 'image/png' },
      { src: 'assets/icons/favicon.svg', sizes: 'any', type: 'image/svg+xml' }
    ]
  };
}

const files = new Map();
const builtCss = buildCss();
files.set(rel('assets', 'css', 'theme.css'), builtCss);
files.set(rel('dist', 'wolframium-ui.css'), `/* Wolframium UI ${core.version} — distributable stylesheet. */\n${builtCss}`);
files.set(rel('assets', 'data', 'families.json'), JSON.stringify(buildRegistry(), null, 2) + '\n');
const baseFam = families[0];
files.set(rel('manifest.webmanifest'), JSON.stringify({ ...buildManifest(baseFam, 'dark'), name: 'Wolframium UI — дизайн-система' }, null, 2) + '\n');
for (const fam of families) {
  for (const mode of MODES) {
    files.set(rel(`theme-${fam.id}-${mode}.webmanifest`), JSON.stringify(buildManifest(fam, mode), null, 2) + '\n');
  }
}

const write = process.argv.includes('--write');
let drift = 0;
for (const [file, content] of files) {
  const current = fs.existsSync(file) ? read(file) : null;
  if (write) {
    fs.mkdirSync(path.dirname(file), { recursive: true });
    if (current !== content) fs.writeFileSync(file, content, 'utf8');
  } else if (current !== content) {
    console.error(`[Ошибка] Файл не совпадает с манифестами токенов: ${path.relative(ROOT, file)}`);
    drift++;
  }
}

if (write) {
  console.log(`Записано файлов: ${files.size} (theme.css, distributable CSS, registry and PWA manifests).`);
} else if (drift) {
  console.error(`Расхождений: ${drift}. Выполните: node scripts/build-tokens.mjs --write`);
  process.exit(1);
} else {
  console.log(`Сборка токенов: ${files.size} файлов синхронны с манифестами (семейств: ${families.length}, профилей: ${families.length * MODES.length}).`);
}
