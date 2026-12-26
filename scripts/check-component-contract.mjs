#!/usr/bin/env node
// Проверка формального API 0.4.0 и соответствия демонстрационных площадок контракту.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (file) => fs.readFileSync(path.join(ROOT, file), 'utf8');
const errors = [];
const fail = (message) => errors.push(message);

const contract = JSON.parse(read('components/contract.json'));
if (contract.version !== '0.4.0') fail('версия контракта должна быть 0.4.0');
const groups = Object.fromEntries(contract.categories.map((group) => [group.id, group.entries]));
const basic = groups.components ?? [];
const patterns = groups.patterns ?? [];
if (basic.length !== 16) fail(`базовых компонентов: ${basic.length}, ожидалось 16`);
if (patterns.length !== 15) fail(`композиционных паттернов: ${patterns.length}, ожидалось 15`);

const all = [...basic, ...patterns];
const ids = all.map((item) => item.id);
if (new Set(ids).size !== ids.length) fail('идентификаторы компонентов и паттернов должны быть уникальны');
for (const item of all) {
  for (const field of ['id', 'name', 'purpose']) if (!item[field]) fail(`${item.id ?? 'unknown'}: отсутствует ${field}`);
  for (const field of ['variants', 'sizes', 'states', 'api', 'keyboard']) {
    if (!Array.isArray(item[field]) || item[field].length === 0) fail(`${item.id}: отсутствует или пуст ${field}`);
  }
}
const markdown = read('docs/COMPONENT-API.md');
for (const group of ['Базовые компоненты', 'Композиционные паттерны', 'Правила пиктограмм', 'Проверка масштабирования']) {
  if (!markdown.includes(group)) fail(`документация API: нет раздела «${group}»`);
}

for (const file of ['index.html', 'components.html']) {
  const html = read(file);
  for (const id of ids) if (!html.includes(`data-component="${id}"`)) fail(`${file}: отсутствует демонстрация ${id}`);
  const count = (html.match(/data-component="/g) ?? []).length;
  if (count !== all.length) fail(`${file}: демонстраций ${count}, ожидается ${all.length}`);
  for (const state of ['loading', 'empty', 'error', 'disabled']) {
    if (!html.includes(`data-component-state="${state}"`)) fail(`${file}: отсутствует состояние ${state}`);
  }
  if (!html.includes('id="component-states"')) fail(`${file}: нет раздела примеров состояний`);
}
const pages = ['index.html', 'components.html'];
for (const file of pages) {
  const html = read(file);
  if (!html.includes('value="titanium"') || !html.includes('value="graphite"')) fail(`${file}: переключатель не содержит Titanium и Graphite`);
}
const spec = read('tokens/core.json');
const core = JSON.parse(spec);
for (const key of ['spacingScale', 'controlHeights', 'density', 'typography', 'chartSeries', 'chartLineStyles', 'chartMarkers']) {
  if (!core[key]) fail(`tokens/core.json: не задана шкала ${key}`);
}
for (const mode of ['light', 'dark']) {
  if (core.chartSeries?.[mode]?.length !== 8) fail(`tokens/core.json: палитра ${mode} должна содержать 8 серий`);
}

if (errors.length) {
  for (const error of errors) console.error(`[Ошибка] ${error}`);
  console.error(`Контракт компонентов не пройден. Ошибок: ${errors.length}.`);
  process.exit(1);
}
console.log(`Контракт компонентов: ${basic.length} базовых, ${patterns.length} паттернов, ${ids.length} уникальных идентификаторов. Документация и примеры состояний синхронизированы.`);
