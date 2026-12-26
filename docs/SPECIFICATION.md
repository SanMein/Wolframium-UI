# ТЕХНИЧЕСКОЕ ЗАДАНИЕ
## Дизайн-система визуального оформления «Wolframium UI»
**Статус:** Нормативный эталон

**Область применения:** Веб-приложения, десктопные программы, информационные панели, аналитические терминалы, научные и инженерные утилиты, корпоративные системы и интерфейсы управления.

## 1. НАЗНАЧЕНИЕ И ОБЩИЕ ПРИНЦИПЫ
1.1. Дизайн-система **«Wolframium UI»** задаёт единый визуальный язык, основанный на эстетике приборостроения, механической обработки металла и технической документации.

1.2. Система обеспечивает высокую информационную плотность, чёткую иерархию и визуальную стабильность без опоры на декоративные эффекты.

1.3. Основные принципы:
- **Отказ от декоративности.** Запрещены мягкие размытые тени на статичных блоках, имитация хромированных или металлических градиентов, размытие фона (`backdrop-filter`), неоновое свечение (`glow`) и пружинящая (инерционная) кинематика.
- **Разделение слоёв.** Визуальная иерархия формируется за счёт ступенчатого изменения светлоты нейтральных поверхностей (`--bg-canvas` → `--bg-surface` → `--bg-elevated`) и разделительных линий толщиной `1px`.
- **Информационная плотность.** Компоновка выполняется по плотной инженерной сетке с минимизацией пустых декоративных полей.
- **Цветовой баланс (пропорция 85 / 10 / 5):**
    - `85%` площади экрана — базовые нейтральные поверхности;
    - `10%` площади экрана — структурные разделители `1px`, приборные элементы и вторичный акцент;
    - не более `5%` площади экрана — главный акцент семейства; превышение лимита запрещено.

1.4. Система построена на семи материальных семействах (`wolframium`, `uranium`, `aurum`, `argentum`, `cuprum`, `titanium`, `graphite`), каждое из которых поддерживается в светлом (`light`) и тёмном (`dark`) режимах — всего **14 цветовых профилей**. Химическая выразительность и предметные акценты (категории элементов, частицы, индикаторы и состояния) развиваются поверх этих профилей через семантические токены, а не через хаотичное размножение однотипных тем.

## 2. ЕДИНЫЙ КОНСТРУКТИВНЫЙ КАРКАС
### 2.1. Геометрия, скругления и фаски
Геометрия интерфейса воспроизводит механическую обработку и приборостроение: строгие ортогональные оси, сдержанные скругления или скошенные углы (фаски `45°`).
- Использование `border-radius` выше `8px` запрещено.
- Капсульные формы (`border-radius: 9999px` и аналоги) запрещены; исключение — индикаторные точки статуса диаметром `6–8px`.

|**Токен**|**Значение в эталоне**|**Назначение**|
|---|---|---|
|`--radius-none`|`0px`|Таблицы данных, полноширинные панели, разделители|
|`--radius-xs`|`2px`|Индикаторы, прогресс-бары, теги, чекбоксы, бейджи, полосы прогресса изотопов|
|`--radius-sm`|`4px`|Кнопки, поля ввода, пункты списков, табы, ячейки (`--radius-control`)|
|`--radius-md`|`6px`|Карточки, контейнеры виджетов, блоки кода (`--radius-card`)|
|`--radius-lg`|`8px` (в профилях `aurum`, `argentum`, `cuprum`, `titanium`, `graphite` зафиксировано на `6px`; `wolframium` и `uranium` используют `8px`)|Модальные окна, всплывающие панели, крупные секции (`--radius`)|

**Скошенные углы (фаска `45°`):** для акцентных контейнеров допускается замена скругления на прямой срез угла через `clip-path`:
- Малая фаска (`4px`): `clip-path: polygon(4px 0, 100% 0, 100% calc(100% - 4px), calc(100% - 4px) 100%, 0 100%, 0 4px);`
- Средняя фаска (`8px`): `clip-path: polygon(8px 0, 100% 0, 100% calc(100% - 8px), calc(100% - 8px) 100%, 0 100%, 0 8px);`

### 2.2. Светотеневая модель, границы, фокус и выделение
- **Стандартная граница:** `1px solid var(--border-subtle)` (алиас `var(--line)`), усиленная — `1px solid var(--border-strong)` (алиас `var(--line-strong)`).
- **Световой блик кромки:** `var(--specular-inset)` (`inset 0 1px 0 var(--specular-top)`) на базе `--specular-top`.
- **Тени перекрывающих слоёв:** `var(--shadow)` применяется **исключительно** к overlays (modal, dropdown, tooltip, popover); на статичных блоках и в потоке документа тени запрещены. Значение формируется через `color-mix()` с учётом режима (`light` / `dark`) и тонкой рамки `1px solid var(--border-subtle)`.
- **Фокус клавиатуры (`:focus-visible`):** чёткий контур `outline: 2px solid var(--focus)` (`--focus: var(--text-primary)`) с отступом `2px` без размытого свечения; для полей ввода дополнительно допускается акцент нижней границы цветом `--accent`.
- **Выделение текста (`::selection`):** полупрозрачная заливка `color-mix(in srgb, var(--accent) 30%, var(--panel))` с текстом `var(--text)`. Поведение обязательно для всех редактируемых элементов и полей ввода; на оболочке интерфейса допускается отключение через `user-select: none`.

### 2.3. Модульная сетка и размеры
- **Базовый модуль:** `4px` (допускается шаг `2px` для микроэлементов и `1px` для линий/разделителей).
- **Шкала отступов:** `4px`, `8px`, `12px`, `16px`, `20px`, `24px`, `32px`, `48px`.
- **Высота интерактивных контролов:** `SM` — `28px`, `MD` — `32px`, `LG` — `36px`.
- **Плотность таблиц:** высота строки данных — `32–36px`, горизонтальный отступ в ячейке — `12px`.

### 2.4. Типографика и табличные числа
- **Гарнитуры:**
    - `--font-ui`: `"Segoe UI Variable Text", "Segoe UI Variable", "Segoe UI", Inter, system-ui, -apple-system, sans-serif`
    - `--font-display`: `"Segoe UI Variable Display", "Segoe UI Variable", "Segoe UI", system-ui, sans-serif`
    - `--font-data`: `"JetBrains Mono", "Cascadia Code", Consolas, ui-monospace, monospace`
- **Табличные цифры:** для всех числовых показателей, таблиц, счётчиков, формул, единиц измерения и списков изотопов обязательно свойство `font-variant-numeric: tabular-nums;`.

|**Уровень**|**Размер**|**Начертание**|**Интерлиньяж**|**Трекинг**|**Применение**|
|---|---|---|---|---|---|
|**Display / H1**|`22px`|`600`|`1.25`|`-0.01em`|Заголовок экрана / модуля|
|**Heading / H2**|`16px`|`600`|`1.30`|`0`|Заголовок панели / секции|
|**Subheading / H3**|`14px`|`600`|`1.35`|`0`|Заголовок карточки / группы|
|**Body**|`13px`|`400`|`1.45`|`0`|Основной текст и значения|
|**Label / Table Head**|`11px`|`600`|`1.20`|`+0.04em`|Заголовки колонок, метки (`UPPERCASE`)|
|**Code / Metric**|`12px`|`400` / `500`|`1.40`|`0`|Коды, формулы, логи, метрики|

### 2.5. Базовые компоненты
- **Кнопка первичного действия (`.primary-button`):** фон `--accent-fill`, текст `--on-accent`, начертание `600`, граница `1px solid transparent`, скругление `4px` (`--radius-control`), без трансформаций при наведении.
- **Кнопка вторичного действия (`.secondary-button`):** фон `--panel`, текст `--text`, граница `1px solid var(--line-strong)`, при наведении — фон `--panel-2`, скругление `4px`.
- **Поле ввода / поиска:** фон `--panel-2`, граница с усиленной нижней кромкой; при фокусе нижняя граница окрашивается в `--accent` с акцентом `box-shadow: 0 1px 0 0 var(--accent)`.
- **Навигация / вкладки:** активный пункт выделяется фоном `--panel-2`, текстом `--text` и вертикальным маркером `3px × 16px` цвета `--accent` по левому краю (или нижней полосой `2px` для горизонтальных вкладок).
- **Таблицы (Data Grid):** контейнер с границей `1px solid var(--line)` и скруглением `4px`; шапка — `--panel-2` с нижней границей усиленного цвета; строки — `--panel` с разделителями `1px` и подсветкой `--bg-hover`.

### 2.6. Кинематика и доступность движения
- **Функция плавности:** `--ease-mechanical: cubic-bezier(0.2, 0, 0, 1)`.
- **Длительности:** `--duration-fast: 110ms` (`hover`, `active`, `focus`), `--duration-normal: 160ms` (вкладки, выпадающие списки), `--duration-slow: 180ms` (модальные окна, смена экранов).
- **Уменьшение движения:** при активной настройке `prefers-reduced-motion: reduce` длительности переходов и анимаций сводятся к минимуму (`0.01ms`), плавная прокрутка отключается (`scroll-behavior: auto !important`).

## 3. МАТЕРИАЛЬНЫЕ СЕМЕЙСТВА ТЕМ И СЕМАНТИЧЕСКИЕ ТОКЕНЫ
Управление профилями выполняется через корневые атрибуты `data-theme-family` (`wolframium` | `uranium` | `aurum` | `argentum` | `cuprum` | `titanium` | `graphite`) и `data-theme` (`light` | `dark`). **Оба атрибута обязательны.** Если `data-theme` не задан, применяется профиль `wolframium` `dark` (см. § 4). Каждое семейство задаёт базовые поверхности, границы, тексты и собственные материальные акценты, которые затем приводятся к общим токенам `--accent-primary` и `--accent-secondary`.

### 3.1. Семейство `Wolframium` (базовый эталон)
- **Референс:** тугоплавкий вольфрам — матовый графит, техническая бумага, нить накала.
- **Особенность:** высокая визуальная плотность, непрозрачные поверхности, оранжевый акцент (`--accent-wolframium` / `--accent-alloy`).

|**Токен**|**Light**|**Dark**|
|---|---|---|
|`--bg-canvas` / `--bg-surface` / `--bg-elevated`|`#ECEEEF` / `#F7F8F9` / `#E3E6E9`|`#121417` / `#1A1D22` / `#23272E`|
|`--bg-hover` / `--bg-active`|`#DCE0E4` / `#D3D8DE`|`#2B3038` / `#323842`|
|`--border-subtle` / `--border-strong`|`#CFD4DA` / `#AEB6C0`|`#313742` / `#454D5B`|
|`--specular-top`|`rgba(255, 255, 255, 0.70)`|`rgba(255, 255, 255, 0.06)`|
|`--text-primary` / `--text-secondary` / `--text-disabled`|`#181B20` / `#565E69` / `#8F98A3`|`#E7EBF0` / `#939CA8` / `#5A626E`|
|`--accent-wolframium` (primary)|`#C85A17` (hover `#B04D12`, active `#99410E`)|`#F08A3C` (hover `#F59B56`, active `#DC7628`)|
|`--accent-alloy` (secondary)|`#3B668C`|`#6EA0CC`|

### 3.2. Семейство `Uranium`
- **Референс:** урановое стекло, сланцевый корпус прибора, люминофорная индикация.
- **Особенность:** допускается приборная градуировка (штрихи `1px` с шагом `4px` или `8px`), акценты `--accent-uranium` и `--accent-isotope`.

|**Токен**|**Light**|**Dark**|
|---|---|---|
|`--bg-canvas` / `--bg-surface` / `--bg-elevated`|`#ECEFE9` / `#F5F7F3` / `#E1E6DD`|`#0D110E` / `#141915` / `#1D241E`|
|`--bg-hover` / `--bg-active`|`#D7DDD2` / `#CCD4C6`|`#252E27` / `#2E3930`|
|`--border-subtle` / `--border-strong`|`#C7D0C1` / `#A7B49F`|`#2A352C` / `#3F4F42`|
|`--specular-top`|`rgba(255, 255, 250, 0.75)`|`rgba(118, 224, 92, 0.08)`|
|`--text-primary` / `--text-secondary` / `--text-disabled`|`#161B17` / `#505C52` / `#88948A`|`#E6ECE7` / `#8E9E91` / `#556157`|
|`--accent-uranium` (primary)|`#2F7A3E` (hover `#256331`, active `#1C4D26`)|`#6CE058` (hover `#85EB73`, active `#54C441`)|
|`--accent-isotope` (secondary)|`#3B6E68`|`#4DB8A8`|

### 3.3. Семейство `Aurum`
- **Референс:** тонкое напыление золота на матовый обсидиан и технический фарфор.
- **Особенность:** двойные прецизионные рамки и гексагональные маркеры, акценты `--accent-aurum` и `--accent-bronze`.

|**Токен**|**Light**|**Dark**|
|---|---|---|
|`--bg-canvas` / `--bg-surface` / `--bg-elevated`|`#EFECE6` / `#F8F6F2` / `#E6E2DA`|`#11100E` / `#181613` / `#211E1A`|
|`--bg-hover` / `--bg-active`|`#DED9CF` / `#D4CEC2`|`#292520` / `#322D27`|
|`--border-subtle` / `--border-strong`|`#D1CCC0` / `#B5AE9E`|`#2F2B24` / `#464035`|
|`--specular-top`|`rgba(255, 253, 248, 0.75)`|`rgba(212, 175, 55, 0.10)`|
|`--text-primary` / `--text-secondary` / `--text-disabled`|`#1A1815` / `#5C574E` / `#948E82`|`#EDEAE4` / `#9A9386` / `#5E5950`|
|`--accent-aurum` (primary)|`#9A7424` (hover `#82611C`, active `#6B4F15`)|`#D4AF37` (hover `#E0BE4B`, active `#BD9A28`)|
|`--accent-bronze` (secondary)|`#6E5D44`|`#A69274`|

### 3.4. Семейство `Argentum`
- **Референс:** сатиновое серебро и тёмный зеркальный металл.
- **Особенность:** контрастная монохромная логика в первичных действиях и выраженный блик кромки, акценты `--accent-argentum` и `--accent-ice`.

|**Токен**|**Light**|**Dark**|
|---|---|---|
|`--bg-canvas` / `--bg-surface` / `--bg-elevated`|`#ECEEF0` / `#F7F8F9` / `#E4E7EA`|`#101113` / `#17191C` / `#202328`|
|`--bg-hover` / `--bg-active`|`#DCE0E5` / `#D2D7DD`|`#282C32` / `#31363E`|
|`--border-subtle` / `--border-strong`|`#CED3D9` / `#AEB5BE`|`#2E333B` / `#464D58`|
|`--specular-top`|`rgba(255, 255, 255, 0.85)`|`rgba(240, 244, 248, 0.14)`|
|`--text-primary` / `--text-secondary` / `--text-disabled`|`#141619` / `#525862` / `#8D949E`|`#F0F2F5` / `#969EA9` / `#585F69`|
|`--accent-argentum` (primary)|`#2B3038` (hover `#1B1F24`, active `#101216`)|`#D8DEE6` (hover `#EBF0F5`, active `#BFC7D1`)|
|`--accent-ice` (secondary)|`#426A8C`|`#7AA8CC`|

### 3.5. Семейство `Cuprum`
- **Референс:** медные дорожки на текстолите и оксидная патина.
- **Особенность:** приоритет фасок `45°` и контактных узлов (`via`-маркеров) в схемах и графиках, акценты `--accent-cuprum` и `--accent-patina`.

|**Токен**|**Light**|**Dark**|
|---|---|---|
|`--bg-canvas` / `--bg-surface` / `--bg-elevated`|`#EFECE5` / `#F7F5F0` / `#E6E1D8`|`#12100E` / `#191614` / `#231F1C`|
|`--bg-hover` / `--bg-active`|`#DDD7CC` / `#D3CCC0`|`#2C2723` / `#36302B`|
|`--border-subtle` / `--border-strong`|`#D1C9BC` / `#B5AA9A`|`#332D28` / `#4A423B`|
|`--specular-top`|`rgba(255, 252, 246, 0.75)`|`rgba(224, 122, 79, 0.10)`|
|`--text-primary` / `--text-secondary` / `--text-disabled`|`#1C1815` / `#5E554D` / `#968C82`|`#EFECE8` / `#9E9389` / `#615952`|
|`--accent-cuprum` (primary)|`#B5542D` (hover `#9C4522`, active `#82371A`)|`#E48A64` (hover `#EB9A78`, active `#CE754F`)|
|`--accent-patina` (secondary)|`#267368`|`#45B5A2`|

### 3.6. Семейство `Titanium`

- **Референс:** матовый авиационный титан, направленная шлифовка и фрезерованные кромки.
- **Особенность:** холодный сине-стальной акцент, малоконтрастная линейная текстура под углом 118° и короткие фаски. Текстура применяется к поверхностям и образцам материала; она не размещается поверх текста и интерактивных меток.
- **Акценты:** `--accent-titanium` и `--accent-alloy-titanium`; детали материала задаются `--material-texture` и `--material-detail`.

|Токен|Light|Dark|
|---|---|---|
|`--bg-canvas` / `--bg-surface` / `--bg-elevated`|`#EDF1F3` / `#F7F9FA` / `#E5EBEE`|`#11171B` / `#182127` / `#202B33`|
|`--text-primary` / `--text-secondary`|`#172026` / `#52636C`|`#E8EEF1` / `#A0B1BA`|
|`--accent-titanium`|`#24556B`|`#82B4C7`|

### 3.7. Семейство `Graphite`

- **Референс:** чертёжная бумага, графитовый стержень и регистрационная разметка.
- **Особенность:** спокойная графитово-оливковая палитра, сетка 14px низкой контрастности, пунктирные разделители и небольшие регистрационные метки. Сетка не должна снижать читаемость основного текста.
- **Акценты:** `--accent-graphite` и `--accent-mineral`; детали материала задаются `--material-texture` и `--material-detail`.

|Токен|Light|Dark|
|---|---|---|
|`--bg-canvas` / `--bg-surface` / `--bg-elevated`|`#F1F0EA` / `#FAF9F4` / `#EAE8DE`|`#161716` / `#1D1F1D` / `#282A27`|
|`--text-primary` / `--text-secondary`|`#25251F` / `#626257`|`#ECECE5` / `#AAA99A`|
|`--accent-graphite`|`#5C4F31`|`#D0C08C`|

### 3.8. Материальная геометрия и текстуры

Каждое семейство задаёт собственные материальные параметры в обоих режимах. Они не меняют семантику компонентов и не должны снижать читаемость содержимого.

| Семейство | Поверхность и текстура | Геометрия и кромка |
|---|---|---|
| `Wolframium` | Матовый сплав, мелкая ортогональная сетка нитей | Прямые углы, без скругления материального слоя |
| `Uranium` | Приборный сланец, малоконтрастные концентрические кольца | Скругление до 8px |
| `Aurum` | Матовый обсидиан, диагональное золочение и тонкие полосы | Точная двойная рамка |
| `Argentum` | Сатиновая поверхность, горизонтальная шлифовка | Двойная полированная граница |
| `Cuprum` | Медь с патиной, перекрёстная шлифовка | Дополнительная пунктирная кромка |
| `Titanium` | Матовый титан, направленная шлифовка | Фрезерованная фаска |
| `Graphite` | Техническая бумага, чертёжная сетка | Пунктирная граница и регистрационные детали |

Материальные параметры задаются токенами `--material-texture`, `--material-detail`, `--material-radius`, `--material-border-style` и `--material-detail-style`. Допустимы малоконтрастные повторяющиеся линейные и радиальные текстуры. Материальная фактура применяется к поверхностям и карточкам, но не должна накладываться на текстовые блоки с плотным содержимым.

### 3.9. Статусные и химико-предметные токены
- **Базовые статусы:**
    - Light: `--status-success: #2E7D4F`, `--status-warning: #8F5F0C`, `--status-danger: #BA3434`.
    - Dark: `--status-success: #4CC38A`, `--status-warning: #E5B54F`, `--status-danger: #F26D6D`.

  > Примечание: в light-режиме `--status-warning` затемнён до `#8F5F0C`, чтобы обеспечить контраст ≥ 4.5:1 на `--bg-surface` (`#F7F8F9`–`#F8F6F2`) при использовании токена в качестве цвета текста или индикатора. Значения `--status-success` и `--status-danger` в light уже проходят порог и оставлены без изменений. Локальные оттенки в пределах семейства допускаются только при сохранении порога контрастности.

- **Предметные токены (для научных и химических интерфейсов):** производные цвета частиц и категорий элементов строятся через `color-mix()` от базовых акцентов, статусов и нейтралей, чтобы сохранять гармонию любого выбранного профиля. Нормативные рецепты:

```css
--proton:   color-mix(in srgb, var(--status-danger) 70%, var(--accent-primary));
--neutron:  color-mix(in srgb, var(--text-secondary) 60%, var(--bg-elevated));
--electron: color-mix(in srgb, var(--accent-secondary) 70%, var(--bg-elevated));
```

  Категориальные `--cat-*` (например, `--cat-alkali`, `--cat-halogen`, `--cat-noble`) задаются циклическим смешением `--accent-primary`, `--accent-secondary` и статусных токенов с весами от `55%` до `75%` к `--panel`; конкретные соответствия фиксируются в манифесте тем (`theme-manifest.json`) и проверяются на различимость при дальтонизме.

## 4. ЭТАЛОННЫЙ БАЗОВЫЙ СЛОЙ CSS
Ниже приведён нормативный каркас переменных и базовых правил, опирающийся на ключи `data-theme-family` (`wolframium`, `uranium`, `aurum`, `argentum`, `cuprum`) и `data-theme` (`light`, `dark`). Профиль по умолчанию — `wolframium` `dark`.

```css
:root {
  --radius-none: 0px;
  --radius-xs: 2px;
  --radius-sm: 4px;
  --radius-md: 6px;
  --radius-lg: 8px;

  --ease-mechanical: cubic-bezier(0.2, 0, 0, 1);
  --duration-fast: 110ms;
  --duration-normal: 160ms;
  --duration-slow: 180ms;

  --font-ui: "Segoe UI Variable Text", "Segoe UI Variable", "Segoe UI", Inter, system-ui, -apple-system, sans-serif;
  --font-data: "JetBrains Mono", "Cascadia Code", Consolas, ui-monospace, monospace;
  --font-display: "Segoe UI Variable Display", "Segoe UI Variable", "Segoe UI", system-ui, sans-serif;
}

/* Профиль по умолчанию: wolframium dark (при отсутствии атрибутов) */
:root,
:root[data-theme-family="wolframium"][data-theme="dark"] {
  color-scheme: dark;
  --bg-canvas: #121417;
  --bg-surface: #1A1D22;
  --bg-elevated: #23272E;
  --bg-hover: #2B3038;
  --bg-active: #323842;
  --border-subtle: #313742;
  --border-strong: #454D5B;
  --specular-top: rgba(255, 255, 255, 0.06);
  --text-primary: #E7EBF0;
  --text-secondary: #939CA8;
  --text-disabled: #5A626E;
  --status-success: #4CC38A;
  --status-warning: #E5B54F;
  --status-danger: #F26D6D;
  --accent-wolframium: #F08A3C;
  --accent-wolframium-hover: #F59B56;
  --accent-wolframium-active: #DC7628;
  --accent-alloy: #6EA0CC;
}

/* Wolframium (light) */
:root[data-theme-family="wolframium"][data-theme="light"] {
  color-scheme: light;
  --bg-canvas: #ECEEEF;
  --bg-surface: #F7F8F9;
  --bg-elevated: #E3E6E9;
  --bg-hover: #DCE0E4;
  --bg-active: #D3D8DE;
  --border-subtle: #CFD4DA;
  --border-strong: #AEB6C0;
  --specular-top: rgba(255, 255, 255, 0.70);
  --text-primary: #181B20;
  --text-secondary: #565E69;
  --text-disabled: #8F98A3;
  --status-success: #2E7D4F;
  --status-warning: #8F5F0C;
  --status-danger: #BA3434;
  --accent-wolframium: #C85A17;
  --accent-wolframium-hover: #B04D12;
  --accent-wolframium-active: #99410E;
  --accent-alloy: #3B668C;
}

/* Uranium */
:root[data-theme-family="uranium"][data-theme="light"] {
  color-scheme: light;
  --bg-canvas: #ECEFE9;
  --bg-surface: #F5F7F3;
  --bg-elevated: #E1E6DD;
  --bg-hover: #D7DDD2;
  --bg-active: #CCD4C6;
  --border-subtle: #C7D0C1;
  --border-strong: #A7B49F;
  --specular-top: rgba(255, 255, 250, 0.75);
  --text-primary: #161B17;
  --text-secondary: #505C52;
  --text-disabled: #88948A;
  --status-success: #2B754A;
  --status-warning: #8F5F0C;
  --status-danger: #BA3434;
  --accent-uranium: #2F7A3E;
  --accent-uranium-hover: #256331;
  --accent-uranium-active: #1C4D26;
  --accent-isotope: #3B6E68;
}

:root[data-theme-family="uranium"][data-theme="dark"] {
  color-scheme: dark;
  --bg-canvas: #0D110E;
  --bg-surface: #141915;
  --bg-elevated: #1D241E;
  --bg-hover: #252E27;
  --bg-active: #2E3930;
  --border-subtle: #2A352C;
  --border-strong: #3F4F42;
  --specular-top: rgba(118, 224, 92, 0.08);
  --text-primary: #E6ECE7;
  --text-secondary: #8E9E91;
  --text-disabled: #556157;
  --status-success: #4CC38A;
  --status-warning: #E5B54F;
  --status-danger: #F26D6D;
  --accent-uranium: #6CE058;
  --accent-uranium-hover: #85EB73;
  --accent-uranium-active: #54C441;
  --accent-isotope: #4DB8A8;
}

/* Aurum */
:root[data-theme-family="aurum"][data-theme="light"] {
  color-scheme: light;
  --bg-canvas: #EFECE6;
  --bg-surface: #F8F6F2;
  --bg-elevated: #E6E2DA;
  --bg-hover: #DED9CF;
  --bg-active: #D4CEC2;
  --border-subtle: #D1CCC0;
  --border-strong: #B5AE9E;
  --specular-top: rgba(255, 253, 248, 0.75);
  --text-primary: #1A1815;
  --text-secondary: #5C574E;
  --text-disabled: #948E82;
  --status-success: #2D754A;
  --status-warning: #8F5F0C;
  --status-danger: #B83535;
  --accent-aurum: #9A7424;
  --accent-aurum-hover: #82611C;
  --accent-aurum-active: #6B4F15;
  --accent-bronze: #6E5D44;
}

:root[data-theme-family="aurum"][data-theme="dark"] {
  color-scheme: dark;
  --bg-canvas: #11100E;
  --bg-surface: #181613;
  --bg-elevated: #211E1A;
  --bg-hover: #292520;
  --bg-active: #322D27;
  --border-subtle: #2F2B24;
  --border-strong: #464035;
  --specular-top: rgba(212, 175, 55, 0.10);
  --text-primary: #EDEAE4;
  --text-secondary: #9A9386;
  --text-disabled: #5E5950;
  --status-success: #4CC38A;
  --status-warning: #E5B54F;
  --status-danger: #F26D6D;
  --accent-aurum: #D4AF37;
  --accent-aurum-hover: #E0BE4B;
  --accent-aurum-active: #BD9A28;
  --accent-bronze: #A69274;
}

/* Argentum */
:root[data-theme-family="argentum"][data-theme="light"] {
  color-scheme: light;
  --bg-canvas: #ECEEF0;
  --bg-surface: #F7F8F9;
  --bg-elevated: #E4E7EA;
  --bg-hover: #DCE0E5;
  --bg-active: #D2D7DD;
  --border-subtle: #CED3D9;
  --border-strong: #AEB5BE;
  --specular-top: rgba(255, 255, 255, 0.85);
  --text-primary: #141619;
  --text-secondary: #525862;
  --text-disabled: #8D949E;
  --status-success: #28754B;
  --status-warning: #8F5F0C;
  --status-danger: #BA3434;
  --accent-argentum: #2B3038;
  --accent-argentum-hover: #1B1F24;
  --accent-argentum-active: #101216;
  --accent-ice: #426A8C;
}

:root[data-theme-family="argentum"][data-theme="dark"] {
  color-scheme: dark;
  --bg-canvas: #101113;
  --bg-surface: #17191C;
  --bg-elevated: #202328;
  --bg-hover: #282C32;
  --bg-active: #31363E;
  --border-subtle: #2E333B;
  --border-strong: #464D58;
  --specular-top: rgba(240, 244, 248, 0.14);
  --text-primary: #F0F2F5;
  --text-secondary: #969EA9;
  --text-disabled: #585F69;
  --status-success: #4CC38A;
  --status-warning: #E5B54F;
  --status-danger: #F26D6D;
  --accent-argentum: #D8DEE6;
  --accent-argentum-hover: #EBF0F5;
  --accent-argentum-active: #BFC7D1;
  --accent-ice: #7AA8CC;
}

/* Cuprum */
:root[data-theme-family="cuprum"][data-theme="light"] {
  color-scheme: light;
  --bg-canvas: #EFECE5;
  --bg-surface: #F7F5F0;
  --bg-elevated: #E6E1D8;
  --bg-hover: #DDD7CC;
  --bg-active: #D3CCC0;
  --border-subtle: #D1C9BC;
  --border-strong: #B5AA9A;
  --specular-top: rgba(255, 252, 246, 0.75);
  --text-primary: #1C1815;
  --text-secondary: #5E554D;
  --text-disabled: #968C82;
  --status-success: #2B754A;
  --status-warning: #8F5F0C;
  --status-danger: #BA3434;
  --accent-cuprum: #B5542D;
  --accent-cuprum-hover: #9C4522;
  --accent-cuprum-active: #82371A;
  --accent-patina: #267368;
}

:root[data-theme-family="cuprum"][data-theme="dark"] {
  color-scheme: dark;
  --bg-canvas: #12100E;
  --bg-surface: #191614;
  --bg-elevated: #231F1C;
  --bg-hover: #2C2723;
  --bg-active: #36302B;
  --border-subtle: #332D28;
  --border-strong: #4A423B;
  --specular-top: rgba(224, 122, 79, 0.10);
  --text-primary: #EFECE8;
  --text-secondary: #9E9389;
  --text-disabled: #615952;
  --status-success: #4CC38A;
  --status-warning: #E5B54F;
  --status-danger: #F26D6D;
  --accent-cuprum: #E48A64;
  --accent-cuprum-hover: #EB9A78;
  --accent-cuprum-active: #CE754F;
  --accent-patina: #45B5A2;
}

/* Фиксация максимального радиуса на уровне семейства (независимо от режима) */
:root[data-theme-family="uranium"],
:root[data-theme-family="aurum"],
:root[data-theme-family="argentum"],
:root[data-theme-family="cuprum"] {
  --radius-lg: 6px;
}

:root[data-theme-family="wolframium"] {
  --accent-primary: var(--accent-wolframium);
  --accent-secondary: var(--accent-alloy);
}
:root[data-theme-family="uranium"] {
  --accent-primary: var(--accent-uranium);
  --accent-secondary: var(--accent-isotope);
}
:root[data-theme-family="aurum"] {
  --accent-primary: var(--accent-aurum);
  --accent-secondary: var(--accent-bronze);
}
:root[data-theme-family="argentum"] {
  --accent-primary: var(--accent-argentum);
  --accent-secondary: var(--accent-ice);
}
:root[data-theme-family="cuprum"] {
  --accent-primary: var(--accent-cuprum);
  --accent-secondary: var(--accent-patina);
}

:root {
  --bg: var(--bg-canvas);
  --panel: var(--bg-surface);
  --panel-2: var(--bg-elevated);
  --panel-3: color-mix(in srgb, var(--bg-elevated) 66%, var(--bg-hover));
  --line: var(--border-subtle);
  --line-strong: var(--border-strong);
  --text: var(--text-primary);
  --soft: var(--text-secondary);
  --muted: var(--text-secondary);
  --disabled: var(--text-disabled);
  --accent: var(--accent-primary);
  --accent-2: var(--accent-secondary);
  --success: var(--status-success);
  --warning: var(--status-warning);
  --danger: var(--status-danger);
  --focus: var(--text-primary);
  --radius: var(--radius-lg);
  --radius-card: var(--radius-md);
  --radius-control: var(--radius-sm);
  --radius-chip: var(--radius-xs);
  --specular-inset: inset 0 1px 0 var(--specular-top);
}

:root[data-theme="light"] {
  --on-accent: #FFFFFF;
  --accent-fill: color-mix(in srgb, var(--accent) 65%, var(--text-primary));
  --accent-fill-hover: color-mix(in srgb, var(--accent-fill) 84%, var(--text-primary));
  --accent-fill-pressed: color-mix(in srgb, var(--accent-fill) 72%, var(--text-primary));
  --accent-text: color-mix(in srgb, var(--accent) 88%, var(--text-primary));
  --accent-text-hover: color-mix(in srgb, var(--accent) 74%, var(--text-primary));
  --shadow: 0 4px 12px color-mix(in srgb, var(--text-primary) 10%, transparent), 0 0 0 1px var(--border-subtle);
  --scrim: color-mix(in srgb, var(--text-primary) 38%, transparent);
}

:root[data-theme="dark"] {
  --on-accent: var(--bg-canvas);
  --accent-fill: color-mix(in srgb, var(--accent) 92%, var(--text-primary));
  --accent-fill-hover: color-mix(in srgb, var(--accent) 100%, var(--text-primary));
  --accent-fill-pressed: color-mix(in srgb, var(--accent) 82%, var(--bg-canvas));
  --accent-text: var(--accent);
  --accent-text-hover: color-mix(in srgb, var(--accent) 82%, var(--text-primary));
  --shadow: 0 8px 24px color-mix(in srgb, var(--bg-canvas) 62%, transparent), 0 0 0 1px var(--border-subtle);
  --scrim: color-mix(in srgb, var(--bg-canvas) 72%, transparent);
}

::selection {
  background: color-mix(in srgb, var(--accent) 30%, var(--panel));
  color: var(--text);
}

:focus-visible {
  outline: 2px solid var(--focus);
  outline-offset: 2px;
}

*, *::before, *::after {
  transition-timing-function: var(--ease-mechanical);
  animation-timing-function: var(--ease-mechanical);
}

@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after {
    transition-duration: .01ms !important;
    animation-duration: .01ms !important;
    animation-iteration-count: 1 !important;
  }
  html {
    scroll-behavior: auto !important;
  }
}
```

---
## 5. КОНТРОЛЬНЫЙ ПРОТОКОЛ ВЕРИФИКАЦИИ
Перед сдачей интерфейса проверка выполняется по всем **14 профилям** (`7 семейств × 2 режима`):
1. Значения `#FFFFFF` и `#000000` не используются в качестве фонов контейнеров.
2. Значения `border-radius` не превышают `8px` (`6px` для `uranium`, `aurum`, `argentum`, `cuprum`, `titanium`, `graphite` — независимо от режима), капсульные скругления отсутствуют (кроме разрешённых точек статуса), фаски и гексагоны соответствуют заданным шаблонам.
3. Смежные блоки разных уровней вложенности разделены границами `1px`, световой блик кромки соблюдён. Тени `var(--shadow)` применяются только к overlays; на статичных блоках размытие отсутствует.
4. Суммарная площадь заливки главным акцентом не превышает `5%` видимой области экрана; размытые свечения (`glow`) и металлические градиенты отсутствуют.
5. Для числовых колонок, счётчиков, формул и показателей включено свойство `font-variant-numeric: tabular-nums`.
6. Контраст текста к подложке соответствует WCAG 2.2 Level AA (`>= 4.5:1` для обычного текста, `>= 7:1` для `--text-primary` и кнопок первичного действия). Отдельно проверяются `--status-warning`, `--status-success`, `--status-danger` как цвета текста на `--bg-surface` в обоих режимах.
7. Переходы используют кривую `cubic-bezier(0.2, 0, 0, 1)` и корректно реагируют на `prefers-reduced-motion: reduce` (включая отключение плавной прокрутки).
## 6. КАТАЛОГ ИНТЕРФЕЙСНЫХ КОМПОНЕНТОВ

### 6.1. Область применения

Компоненты являются самостоятельными визуальными и функциональными паттернами. Они не задают архитектуру приложения, операционную среду или обязательный способ размещения. Один и тот же компонент может использоваться в веб-приложении, десктопной программе, панели мониторинга, документации или интерфейсе прибора.

Каждый интерактивный компонент должен иметь определённое назначение, доступное имя, понятные состояния, семантическую роль и поведение с клавиатуры. Состояние элемента не передаётся только цветом.

### 6.2. Навигация

| Компонент | Назначение |
|---|---|
| `Sidebar` | Боковая навигация по разделам или рабочим областям |
| `Toolbar` | Группировка связанных действий |
| `Breadcrumbs` | Отображение положения материала в иерархии |
| `Tabs` | Переключение между связанными представлениями |

### 6.3. Рабочие области и компоновка

| Компонент | Назначение |
|---|---|
| `Window` | Ограниченная область содержимого внутри приложения |
| `Titlebar` | Заголовок и контекстные действия контейнера |
| `Taskbar` | Паттерн переключения между открытыми модулями |
| `Snap Layout` | Предустановленные варианты размещения панелей |

Эти названия описывают локальные паттерны интерфейса. Они не означают, что Wolframium UI предоставляет оконный менеджер, диспетчер процессов, рабочий стол или системную панель операционной системы.

### 6.4. Управляющие элементы и представление данных

| Группа | Компоненты |
|---|---|
| Управление | `Button`, `Toggle`, `Slider`, `Select` |
| Данные | `Data Grid`, `Tree View`, `Property Inspector`, `Parameter Panel` |
| Состояния | `Progress`, `Status`, `Notification` |
| Перекрывающие элементы | `Context Menu`, `Tooltip`, `Dialog` |
| Инструменты данных | `Search`, `Filter`, `Sort`, `Pagination` |
| Инженерные паттерны | `Chart`, `Measurement Scale`, `Technical Indicator`, `Schematic`, `Monitoring Dashboard` |

### 6.5. Требования к поведению

1. **Button:** действие выражается подписью; тип действия не определяется одним только цветом.
2. **Toggle:** состояние отражается через `aria-checked` или нативный контрол; подпись остаётся доступной при любом значении.
3. **Slider:** содержит подпись, границы диапазона и текущее числовое значение; шаг соответствует измеряемой величине.
4. **Select:** имеет видимую или программную подпись; выбранное значение сохраняется, если это предусмотрено логикой продукта.
5. **Data Grid:** использует семантическую таблицу либо полноценную модель `ARIA grid`; сортировка и выделение обозначаются программно.
6. **Tree View:** поддерживает вложенность и раскрытие; выбранный объект не определяется исключительно цветом.
7. **Property Inspector / Parameter Panel:** группирует свойства по назначению; единицы измерения размещаются рядом со значением.
8. **Progress:** задаёт минимальное, максимальное и текущее значения; для неопределённого процесса применяется отдельное состояние.
9. **Status:** содержит текстовое обозначение; цвет служит дополнительным кодом.
10. **Notification:** объявляет сообщение через live-region и не требует немедленного взаимодействия.
11. **Context Menu:** появляется рядом с объектом действия, закрывается клавишей Escape и сохраняет предсказуемое управление фокусом.
12. **Tooltip:** дополняет видимую подпись, доступна при наведении и клавиатурном фокусе; не содержит обязательных инструкций.
13. **Dialog:** удерживает фокус внутри модального контекста, предоставляет понятный способ закрытия и возвращает фокус инициатору.
14. **Search / Filter / Sort / Pagination:** сохраняют контекст набора данных, сообщают число результатов и состояние пустой выборки.
15. **Chart / Measurement Scale / Technical Indicator:** содержат единицы измерения, подписи и текстовое описание критически важных данных.
16. **Schematic:** сохраняет однозначность связей и условных обозначений независимо от цветовой темы.
17. **Monitoring Dashboard:** отделяет текущие значения от порогов, предупреждений и исторических данных.

### 6.6. Реализация и совместимость

Компонентные классы библиотеки используют префикс `wui-`, чтобы не конфликтовать с классами прикладного проекта. Базовые кнопки, поля, вкладки, таблицы и диалоги используют общие классы и токены из `theme.css`.

Раздел «Компоненты» на главной странице `index.html` и отдельная страница `components.html` служат демонстрационными площадками. Их интерактивность не является зависимостью базового CSS-слоя. При переносе компонентов в другое приложение допускается повторная реализация поведения, но визуальные токены, семантика состояний и требования доступности должны сохраняться.

## 7. Дополнения версий 0.4.0–0.4.1

### 7.1. Формальный контракт
Машинно-читаемый источник API хранится в `components/contract.json`, человекочитаемая спецификация — в `docs/COMPONENT-API.md`. Контракт включает 16 базовых компонентов и 15 композиционных паттернов. Для каждого элемента указаны назначение, варианты, размеры, состояния, API и клавиатурное поведение. Базовые компоненты определяют семантические интерактивные единицы; паттерны задают композицию нескольких единиц и не переопределяют их семантику.

### 7.2. Обязательные состояния
- **Loading:** область обновления помечается `aria-busy="true"`; несвязанные элементы остаются доступными.
- **Empty:** текст объясняет отсутствие результатов и возможное действие пользователя.
- **Error:** проблема объявляется доступной семантикой и связывается с соответствующей областью или полем.
- **Disabled:** действие действительно недоступно; для нативных контролов используется атрибут `disabled`. Понижение непрозрачности без блокировки активации недостаточно.

### 7.3. Масштабирование и управление
Нормативные контрольные масштабы: 100%, 125%, 150% и 200%. Разметка перестраивается без потери текста и действий. В автоматическом визуальном сценарии ширина 720 CSS px на 1440px viewport используется как приближение области, доступной при 200% увеличении; это не заменяет отдельную ручную проверку браузерного zoom. Дополнительно проверяется узкая ширина 320px. Горизонтальная прокрутка допустима внутри специально обозначенных широких таблиц и схем, но не как обязательное поведение всей страницы.

Пиктограммы используют единый контурный стиль, размер 16px для плотных контролов и 20px для крупных действий. Декоративные изображения исключаются из дерева доступности; кнопки только с пиктограммой получают доступное имя. Единицы измерения отделяются от чисел неразрывным пробелом. Комбинированные контролы документируют навигацию стрелками, Home, End, Enter, Space и Escape в соответствии со своей семантикой.

### 7.4. Семантические роли диаграмм
В `tokens/core.json` заданы восемь ролей цвета для светлой и тёмной тем, восемь шаблонов линий и восемь форм маркеров. Цветовые роли проверяются на контраст не ниже 3:1 относительно поверхностей профилей; различение серий не зависит только от цвета.


### 7.5. Шкалы интерфейса
`tokens/core.json` является источником типографической шкалы, контрольных высот, плотности строк, отступов, геометрии, движения и графических серий. В интерфейсе следует использовать соответствующие переменные `--font-size-*`, `--control-height-*`, `--density-*`, `--space-*` вместо локального дублирования значений. Изменение базового токена распространяется на все семейства, если конкретное семейство не требует отдельной семантической роли.

### 7.6. Материальные профили и внешнее подключение

- Каждое семейство содержит уникальные текстуру, радиус материального слоя и тип кромки.
- Дистрибутивный файл `dist/wolframium-ui.css` содержит готовый слой токенов и базовых компонентов.
- Контроллер `assets/js/theme.js` предоставляет методы `get()`, `apply()`, `getShareUrl()` и `getStylesheetUrl()`.
- Названия семейств в интерфейсе, реестре и PWA-манифестах используют латинскую номенклатуру.

