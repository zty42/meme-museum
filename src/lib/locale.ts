import type { Locale } from './memes';

export function readLocale(params: URLSearchParams): Locale {
  const lang = params.get('lang');
  if (lang === 'zh' || lang === 'en') return lang;
  try {
    if (localStorage.getItem('meme-lang') === 'zh') return 'zh';
  } catch {}
  return 'en';
}

// Keep default English URLs clean, but carry an explicit override across pages.
export function localeSearch(lang: Locale, params: URLSearchParams): string {
  return lang === 'zh' || params.has('lang') ? `?lang=${lang}` : '';
}
