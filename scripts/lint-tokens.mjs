#!/usr/bin/env node
// Линтер токенов и визуальных правил (разделы 2–5 спецификации оформления).
//   1. Полнота и формат манифестов токенов.
//   2. Смысловая стабильность статусных цветов.
//   3. Контраст по профилям: WCAG 2.2 AA и внутренние пороги эталона (раздел 5.6).
//   4. Запреты в CSS: размытие, градиенты, тени, радиусы, шкала отступов, кривая плавности.

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { deriveTokens, contrastPairs, hueDistance } from './lib/color.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const json = (...p) => JSON.parse(fs.readFileSync(path.join(ROOT, ...p), 'utf8'));
const text = (...p) => fs.readFileSync(path.join(ROOT, ...p), 'utf8');

const errors = [];
const warnings = [];
const fail = (msg) => errors.push(msg);
const warn = (msg) => warnings.push(msg);

const FAMILIES = ['wolframium', 'uranium', 'aurum', 'argentum', 'cuprum', 'titanium', 'graphite'];
const MODES = ['dark', 'light'];
const REQUIRED = [
  '--bg-canvas', '--bg-surface', '--bg-elevated', '--bg-hover', '--bg-active',
  '--border-subtle', '--border-strong', '--specular-top',
  '--text-primary', '--text-secondary', '--text-disabled',
  '--status-success', '--status-warning', '--status-danger'
];
const HEX = /^#[0-9A-Fa-f]{6}$/;
const RGBA = /^rgba\(\s*\d{1,3}\s*,\s*\d{1,3}\s*,\s*\d{1,3}\s*,\s*(0|1|0?\.\d+)\s*\)$/;

const core = json('tokens', 'core.json');
const exceptions = json('tokens', 'exceptions.json').contrast;

/* ---------- 1. Манифесты ---------- */
let profiles = 0;
for (const id of FAMILIES) {
  const file = path.join('tokens', 'families', `${id}.json`);
  if (!fs.existsSync(path.join(ROOT, file))) { fail(`${file}: файл отсутствует`); continue; }
  const fam = json(file);
  if (fam.id !== id) fail(`${file}: поле id должно быть «${id}»`);
  for (const key of ['accentPrimaryToken', 'accentSecondaryToken', 'radiusLg']) if (!fam[key]) fail(`${file}: нет поля ${key}`);
  const expectedRadius = id === 'wolframium' || id === 'uranium' ? '8px' : '6px';
  if (fam.radiusLg !== expectedRadius) fail(`${file}: radiusLg=${fam.radiusLg}, ожидалось ${expectedRadius}`);
  if (!fam.material || !['surface', 'texture', 'edge', 'corner'].every((key) => fam.material[key])) fail(`${file}: отсутствует паспорт материальных свойств`);

  for (const mode of MODES) {
    const m = fam.modes?.[mode];
    if (!m) { fail(`${file}: нет режима ${mode}`); continue; }
    profiles++;
    const t = m.tokens;
    const need = [...REQUIRED, fam.accentPrimaryToken, `${fam.accentPrimaryToken}-hover`, `${fam.accentPrimaryToken}-active`, fam.accentSecondaryToken, '--material-texture', '--material-detail', '--material-radius', '--material-border-style', '--material-detail-style'];
    for (const key of need) {
      if (!(key in t)) { fail(`${id}/${mode}: нет токена ${key}`); continue; }
      if (key === '--material-texture') { if (!/(?:repeating-linear|repeating-radial)-gradient\\(/.test(t[key])) fail(`${id}/${mode}: некорректная материальная текстура`); }
      else if (key === '--material-radius') { if (!/^\\d+(?:\\.\\d+)?px$/.test(t[key]) || Number.parseFloat(t[key]) > 8) fail(`${id}/${mode}: радиус материального слоя должен быть от 0 до 8px`); }
      else if (key === '--material-border-style' || key === '--material-detail-style') { if (!['solid', 'double', 'dashed', 'dotted'].includes(t[key])) fail(`${id}/${mode}: недопустимый стиль кромки ${t[key]}`); }
      else if (!HEX.test(t[key]) && !RGBA.test(t[key])) fail(`${id}/${mode}: значение ${key}=${t[key]} не является цветом #RRGGBB или rgba()`);
    }
    if (m.colorScheme !== mode) fail(`${id}/${mode}: color-scheme=${m.colorScheme}`);
    // Запрет чистых белого и чёрного в фонах
    for (const key of ['--bg-canvas', '--bg-surface', '--bg-elevated']) {
      if (/^#(FFFFFF|000000)$/i.test(t[key])) fail(`${id}/${mode}: ${key} не должен быть чистым белым или чёрным`);
    }
    // Смысловой оттенок статусов
    const ref = core.statusReference[mode];
    for (const [name, base] of [['success', ref.success], ['warning', ref.warning], ['danger', ref.danger]]) {
      const value = t[`--status-${name}`];
      if (HEX.test(value) && hueDistance(value, base) > 15) fail(`${id}/${mode}: --status-${name}=${value} уходит от опорного оттенка ${base} более чем на 15°`);
    }
    if (t['--status-warning'].toUpperCase() !== ref.warning.toUpperCase()) fail(`${id}/${mode}: --status-warning должен совпадать с эталоном ${ref.warning}`);
  }
}

/* ---------- 1.1. Семантические роли диаграмм ---------- */
if (!core.chartSeries?.light || !core.chartSeries?.dark || !Array.isArray(core.chartLineStyles) || !Array.isArray(core.chartMarkers)) {
  fail('tokens/core.json: не задана палитра и графические различители диаграмм');
} else {
  for (const mode of MODES) {
    const colors = core.chartSeries[mode];
    if (colors.length !== 8 || new Set(colors.map((v) => v.toUpperCase())).size !== 8) fail(`tokens/core.json: палитра диаграмм ${mode} должна содержать 8 различных цветов`);
    for (const color of colors) {
      if (!HEX.test(color)) { fail(`tokens/core.json: цвет диаграммы ${color} не является HEX`); continue; }
      for (const id of FAMILIES) {
        const surface = json('tokens', 'families', `${id}.json`).modes[mode].tokens['--bg-surface'];
        const ratio = contrastPairs({ '--text-primary': color, '--bg-surface': surface }, { '--on-accent': color, '--accent-fill': surface }).textPrimary;
        if (ratio < 3) fail(`tokens/core.json: цвет диаграммы ${color} имеет контраст ${ratio}:1 на ${id}/${mode}, требуется 3:1`);
      }
    }
  }
  if (core.chartLineStyles.length !== 8 || core.chartMarkers.length !== 8) fail('tokens/core.json: у 8 серий должны быть отдельные стили линий и маркеры');
}

/* ---------- 2. Контраст ---------- */
const THRESHOLDS = [
  ['textPrimary', 7, 'основной текст на поверхности'],
  ['textSecondary', 4.5, 'вторичный текст на поверхности'],
  ['textSecondaryElevated', 4.5, 'вторичный текст на приподнятой поверхности'],
  ['onAccent', 7, 'текст кнопки на заливке акцента'],
  ['accentText', 4.5, 'акцентный текст на поверхности'],
  ['success', 4.5, 'статус «успех»'],
  ['warning', 4.5, 'статус «предупреждение»'],
  ['danger', 4.5, 'статус «ошибка»']
];

const rows = [];
let knownDeviations = 0;
for (const id of FAMILIES) {
  const fam = json('tokens', 'families', `${id}.json`);
  for (const mode of MODES) {
    const t = fam.modes[mode].tokens;
    const derived = deriveTokens(mode, t, t[fam.accentPrimaryToken]);
    const c = contrastPairs(t, derived);
    rows.push({ id, mode, c });
    for (const [key, min, label] of THRESHOLDS) {
      if (c[key] >= min) continue;
      const known = exceptions.find((e) => e.family === id && e.mode === mode && e.pair === key);
      const message = `${id}/${mode}: ${label} ${c[key].toFixed(2)}:1 при пороге ${min}:1`;
      if (known && c[key] >= 4.5) { knownDeviations++; warn(`${message} (зафиксированное расхождение эталона; AA выполняется)`); }
      else fail(message);
    }
  }
}

/* ---------- 3. CSS ---------- */
const SPACING = new Set([0, 1, 2, 4, 8, 12, 16, 20, 24, 32, 48]);
const cssFiles = ['assets/css/theme.css', 'assets/css/style.css'];

function stripComments(css) { return css.replace(/\/\*[\s\S]*?\*\//g, ''); }

for (const file of cssFiles) {
  const css = stripComments(text(file));
  const lines = css.split('\n');
  const at = (i) => `${file}:${i + 1}`;
  lines.forEach((line, i) => {
    if (/backdrop-filter|filter\s*:\s*blur|drop-shadow|text-shadow/.test(line)) fail(`${at(i)}: размытие и свечение запрещены`);
    if (/(?<!repeating-)(linear|radial|conic)-gradient\(/.test(line)) fail(`${at(i)}: градиенты запрещены (допустимы только repeating-linear-gradient и repeating-radial-gradient для материальных текстур)`);
    if (/@import|url\(\s*['"]?https?:/.test(line)) fail(`${at(i)}: внешние ресурсы в CSS запрещены`);
    if (/transition[^:]*:/.test(line) && /\b(ease|ease-in|ease-out|ease-in-out|linear)\b/.test(line.replace('ease-mechanical', ''))) fail(`${at(i)}: переходы используют только var(--ease-mechanical)`);

    const radius = line.match(/border-radius\s*:\s*([^;]+);/);
    if (radius && !/var\(/.test(radius[1]) && !/^0(px)?$/.test(radius[1].trim()) && radius[1].trim() !== '50%') {
      const nums = [...radius[1].matchAll(/(\d+(?:\.\d+)?)px/g)].map((n) => Number(n[1]));
      if (nums.some((n) => n > 8) || /%|9999/.test(radius[1])) fail(`${at(i)}: радиус ${radius[1].trim()} превышает 8px`);
    }

    const shadow = line.match(/box-shadow\s*:\s*([^;]+);/);
    if (shadow) {
      const value = shadow[1].trim();
      if (!/^var\(--(shadow|specular-inset)\)$/.test(value) && value !== 'none') {
        const m = value.match(/^(?:inset\s+)?(-?\d+)(?:px)?\s+(-?\d+)(?:px)?\s+(\d+)(?:px)?/);
        if (!m || Number(m[3]) !== 0) fail(`${at(i)}: тень с размытием допустима только через var(--shadow) у перекрывающих слоёв`);
      }
    }

    for (const decl of line.matchAll(/(?:^|[;{\s])(padding|margin|gap|row-gap|column-gap)(?:-[a-z]+)?\s*:\s*([^;}]+)/g)) {
      if (/calc\(|var\(/.test(decl[2])) continue;
      for (const n of decl[2].matchAll(/(-?\d+(?:\.\d+)?)px/g)) {
        if (!SPACING.has(Math.abs(Number(n[1])))) fail(`${at(i)}: значение ${n[1]}px вне шкалы 2/4/8/12/16/20/24/32/48 (${decl[0].trim()})`);
      }
    }
  });
}

const themeCss = text('assets/css/theme.css');
for (const [needle, label] of [
  [':focus-visible', 'контур :focus-visible'],
  ['prefers-reduced-motion', 'медиазапрос prefers-reduced-motion'],
  ['::selection', 'правило ::selection'],
  ['tabular-nums', 'табличные цифры'],
  ['cubic-bezier(0.2, 0, 0, 1)', 'кривая плавности cubic-bezier(0.2, 0, 0, 1)'],
  ['--radius-lg: 6px', 'радиус 6px для семейств с компактной геометрией'],
  ['--material-texture', 'материальные текстуры'],
  ['--space-8: 48px', 'генерируемая шкала отступов'],
  ['--control-height-lg: 36px', 'шкала высоты контролов'],
  ['--font-size-display: 22px', 'типографическая шкала']
]) if (!themeCss.includes(needle)) fail(`assets/css/theme.css: нет «${label}»`);

if (/(?:^|\n)\s*--(?:bg|text|border|accent|status)-[\w-]+\s*:/.test(stripComments(text('assets/css/style.css')))) {
  fail('assets/css/style.css: файл не должен переопределять визуальные токены');
}

/* ---------- Вывод ---------- */
const fmt = (v) => v.toFixed(2).padStart(5);
console.log('Контраст по профилям (отношение яркостей WCAG):');
console.log('профиль               текст  вторичн. кнопка  акцент.  успех  предупр. ошибка');
for (const { id, mode, c } of rows) {
  console.log(`${(id + '/' + mode).padEnd(20)} ${fmt(c.textPrimary)}  ${fmt(c.textSecondary)}    ${fmt(c.onAccent)}   ${fmt(c.accentText)}   ${fmt(c.success)}   ${fmt(c.warning)}   ${fmt(c.danger)}`);
}
console.log('');
for (const w of warnings) console.warn(`[Предупреждение] ${w}`);
for (const e of errors) console.error(`[Ошибка] ${e}`);
console.log(`Профилей проверено: ${profiles}. Ошибок: ${errors.length}. Зафиксированных расхождений: ${knownDeviations}.`);
process.exit(errors.length ? 1 : 0);
