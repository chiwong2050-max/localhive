'use client';

/**
 * Placeholder language switcher.
 *
 * LocalHive currently ships in English only, so this renders nothing. Real
 * translations and a working switcher will be added later. The `current` prop
 * is accepted so existing callers keep compiling.
 */
export function LanguageSwitcher({ current = 'en' }: { current?: string }) {
  void current;
  return null;
}
