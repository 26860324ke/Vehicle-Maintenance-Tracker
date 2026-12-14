/**
 * Theme colour handling: the chosen colour drives buttons, highlights,
 * progress bars, the in-app logo and the browser-tab icon.
 * Orange is deliberately not offered: it is reserved for things that are due.
 */

export type ThemeId = 'teal' | 'blue' | 'indigo' | 'purple' | 'pink' | 'green' | 'graphite';

export interface ThemeOption {
  id: ThemeId;
  name: { en: string; 'zh-TW': string };
  hex: string;
}

// Every colour keeps white text above 4.5:1 contrast.
export const THEMES: ThemeOption[] = [
  { id: 'teal', name: { en: 'Teal', 'zh-TW': '青綠' }, hex: '#0F766E' },
  { id: 'blue', name: { en: 'Blue', 'zh-TW': '藍色' }, hex: '#2563EB' },
  { id: 'indigo', name: { en: 'Indigo', 'zh-TW': '靛藍' }, hex: '#4F46E5' },
  { id: 'purple', name: { en: 'Purple', 'zh-TW': '紫色' }, hex: '#7C3AED' },
  { id: 'pink', name: { en: 'Pink', 'zh-TW': '桃紅' }, hex: '#BE185D' },
  { id: 'green', name: { en: 'Green', 'zh-TW': '綠色' }, hex: '#15803D' },
  { id: 'graphite', name: { en: 'Graphite', 'zh-TW': '石墨' }, hex: '#334155' },
];

export const DEFAULT_THEME: ThemeId = 'teal';
export const THEME_STORAGE_KEY = 'drivecare_theme';

export function getTheme(id: string | null | undefined): ThemeOption {
  return THEMES.find((t) => t.id === id) || THEMES[0];
}

/** SVG markup of the logo (progress ring with a tick) on a coloured tile. */
export function logoSvg(hex: string): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48"><rect width="48" height="48" rx="12" fill="${hex}"/><g fill="none" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"><circle cx="24" cy="24" r="14" stroke="rgba(255,255,255,.35)"/><path d="M24 10a14 14 0 1 1-13.3 18.3" stroke="#fff"/><path d="M18 24l4.5 4.5 8-8.5" stroke="#fff"/></g></svg>`;
}

/** Apply a theme to the page: CSS variables, browser-tab icon and the browser UI colour. */
export function applyTheme(id: string | null | undefined): void {
  if (typeof document === 'undefined') return;
  const theme = getTheme(id);
  document.documentElement.style.setProperty('--brand', theme.hex);

  const href = `data:image/svg+xml,${encodeURIComponent(logoSvg(theme.hex))}`;
  let icon = document.querySelector<HTMLLinkElement>('link[rel="icon"]');
  if (!icon) {
    icon = document.createElement('link');
    icon.rel = 'icon';
    document.head.appendChild(icon);
  }
  icon.type = 'image/svg+xml';
  icon.href = href;

  let meta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
  if (!meta) {
    meta = document.createElement('meta');
    meta.name = 'theme-color';
    document.head.appendChild(meta);
  }
  meta.content = theme.hex;
}
