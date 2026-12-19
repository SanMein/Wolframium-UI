// Цветовая арифметика для проверки контраста (WCAG 2.x) и расчёта производных токенов.
// Смешивание color-mix(in srgb, A p%, B) выполняется покомпонентно в гамма-кодированном sRGB,
// как это делает браузер для непрозрачных цветов.

export function parseHex(hex) {
  const h = String(hex).trim().replace('#', '');
  if (!/^[0-9a-f]{6}$/i.test(h)) throw new Error(`Ожидался цвет #RRGGBB, получено: ${hex}`);
  return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16));
}

export function toHex(rgb) {
  return '#' + rgb.map((v) => Math.round(Math.min(255, Math.max(0, v))).toString(16).padStart(2, '0')).join('').toUpperCase();
}

export function mix(hexA, percentA, hexB) {
  const a = parseHex(hexA);
  const b = parseHex(hexB);
  const p = percentA / 100;
  return toHex(a.map((v, i) => v * p + b[i] * (1 - p)));
}

function channel(v) {
  const s = v / 255;
  return s <= 0.04045 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
}

export function luminance(hex) {
  const [r, g, b] = parseHex(hex).map(channel);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function contrast(hexA, hexB) {
  const la = luminance(hexA);
  const lb = luminance(hexB);
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}

// Производные токены эталонного слоя (раздел 4 спецификации оформления).
export function deriveTokens(mode, t, accent) {
  if (mode === 'light') {
    const fill = mix(accent, 65, t['--text-primary']);
    return {
      '--on-accent': '#FFFFFF',
      '--accent-fill': fill,
      '--accent-fill-hover': mix(fill, 84, t['--text-primary']),
      '--accent-fill-pressed': mix(fill, 72, t['--text-primary']),
      '--accent-text': mix(accent, 88, t['--text-primary'])
    };
  }
  return {
    '--on-accent': t['--bg-canvas'],
    '--accent-fill': mix(accent, 92, t['--text-primary']),
    '--accent-fill-hover': mix(accent, 100, t['--text-primary']),
    '--accent-fill-pressed': mix(accent, 82, t['--bg-canvas']),
    '--accent-text': accent
  };
}

export function round2(n) {
  return Math.round(n * 100) / 100;
}

// Набор контрастных пар для одного профиля.
export function contrastPairs(t, derived) {
  return {
    textPrimary: round2(contrast(t['--text-primary'], t['--bg-surface'])),
    textSecondary: round2(contrast(t['--text-secondary'], t['--bg-surface'])),
    textSecondaryElevated: round2(contrast(t['--text-secondary'], t['--bg-elevated'])),
    onAccent: round2(contrast(derived['--on-accent'], derived['--accent-fill'])),
    accentText: round2(contrast(derived['--accent-text'], t['--bg-surface'])),
    success: round2(contrast(t['--status-success'], t['--bg-surface'])),
    warning: round2(contrast(t['--status-warning'], t['--bg-surface'])),
    danger: round2(contrast(t['--status-danger'], t['--bg-surface']))
  };
}

// Оттенок в градусах (0–360) для проверки смысловой стабильности статусных цветов.
export function hue(hex) {
  const [r, g, b] = parseHex(hex).map((v) => v / 255);
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const d = max - min;
  if (d === 0) return 0;
  let h;
  if (max === r) h = ((g - b) / d) % 6;
  else if (max === g) h = (b - r) / d + 2;
  else h = (r - g) / d + 4;
  return (h * 60 + 360) % 360;
}

export function hueDistance(a, b) {
  const d = Math.abs(hue(a) - hue(b));
  return Math.min(d, 360 - d);
}
