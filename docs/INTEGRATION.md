# Интеграция Wolframium UI

## 1. Подключение CSS

Дистрибутивный файл содержит цветовые профили, базовые визуальные токены и CSS-классы компонентов. Он не требует JavaScript-фреймворка или сборщика.

```html
<html lang="en" data-theme-family="titanium" data-theme="dark">
  <head>
    <link rel="stylesheet" href="https://sanmein.github.io/Wolframium-UI/dist/wolframium-ui.css">
  </head>
```

Атрибуты `data-theme-family` и `data-theme` задаются на корневом элементе документа. Допустимые значения:

- Семейства: `wolframium`, `uranium`, `aurum`, `argentum`, `cuprum`, `titanium`, `graphite`.
- Режимы: `light`, `dark`.

CSS-only подключение не требует контроллера темы. При смене профиля достаточно изменить два атрибута на элементе `html`.

## 2. Базовые классы

```html
<section class="panel">
  <h2>System status</h2>
  <p class="is-secondary">All services are available.</p>
  <button class="primary-button" type="button">Apply</button>
  <button class="secondary-button" type="button">Cancel</button>
</section>
```

Основные классы:

| Класс | Назначение |
|---|---|
| `.panel`, `.panel-raised` | Поверхности и контейнеры |
| `.primary-button`, `.secondary-button` | Кнопки действий |
| `.tool-input`, `.tool-select` | Поля ввода и выбора |
| `.tabs`, `.tab` | Горизонтальные вкладки |
| `.badge`, `.status-dot` | Метки и индикаторы состояния |
| `.table-wrap`, `.data-table` | Табличные данные |
| `.code-block` | Блок исходного кода |
| `.material-preview` | Образец материальной фактуры |

Классы задают визуальное оформление. Поведение компонентов, валидацию данных, маршрутизацию и бизнес-логику реализует подключающее приложение.

## 3. Контроллер темы

Для сохранения выбора, чтения параметров URL и программного переключения подключите контроллер:

```html
<script src="https://sanmein.github.io/Wolframium-UI/assets/js/theme.js" defer></script>
```

Контроллер предоставляет глобальный объект `WolframiumTheme`:

```js
WolframiumTheme.get();
// { family: "titanium", mode: "dark" }

WolframiumTheme.apply("graphite", "light");
WolframiumTheme.getShareUrl();
WolframiumTheme.getStylesheetUrl();
```

Методы:

- `get()` — текущие семейство и режим.
- `apply(family, mode, save = true)` — применить профиль; при `save = true` сохранить выбор в `localStorage`.
- `getShareUrl(family, mode, base)` — сформировать ссылку с параметрами `theme-family` и `theme`.
- `getStylesheetUrl()` — получить адрес дистрибутивного CSS-файла.
- `label()` — получить латинское название семейства и подпись режима.

При наличии параметров URL они имеют приоритет над сохранённым выбором. Событие `wolframium:theme-change` содержит выбранные `family` и `mode` в поле `detail`.

Для стандартного селектора используйте элемент `select#family-select` с вариантами, где `value` совпадает с идентификатором семейства. Кнопка `#mode-toggle` переключает светлый и тёмный режимы.

## 4. Ссылки на профили

Профиль можно передать обычной ссылкой:

```text
https://example.com/?theme-family=uranium&theme=dark
```

При загрузке контроллер применит указанные параметры. Это позволяет делиться конфигурацией без отдельного файла темы.

## 5. Политика безопасности и PWA

При использовании CDN добавьте домен `sanmein.github.io` в разрешённые источники `style-src` и, если подключён контроллер, `script-src` вашей CSP.

Контроллер обновляет PWA-манифест только у ссылки с атрибутом `data-wolframium-manifest`. Собственный манифест подключающего приложения не изменяется.

## 6. Обновление

Дистрибутивный CSS обновляется вместе с релизом проекта. Для фиксации версии можно использовать URL с параметром версии:

`https://sanmein.github.io/Wolframium-UI/dist/wolframium-ui.css?v=0.4.1`

Проект распространяется по лицензии MIT.