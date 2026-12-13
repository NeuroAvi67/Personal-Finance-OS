import { useEffect, useState } from 'react';
import type { ThemePreference } from '../types/finance';

const STORAGE_KEY = 'my_finance_os_theme';

export function useTheme() {
  const [preference, setPreference] = useState<ThemePreference>(() => {
    if (typeof window === 'undefined') return 'dark';
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (saved === 'dark' || saved === 'light' || saved === 'system') {
      return saved;
    }
    return 'dark';
  });

  useEffect(() => {
    const root = document.documentElement;
    const media = window.matchMedia('(prefers-color-scheme: dark)');

    const applyTheme = () => {
      const resolvedDark =
        preference === 'dark' || (preference === 'system' && media.matches);
      if (resolvedDark) {
        root.classList.add('dark');
      } else {
        root.classList.remove('dark');
      }
      const themeMeta = document.querySelector('meta[name="theme-color"]');
      if (themeMeta) {
        themeMeta.setAttribute('content', resolvedDark ? '#0B1120' : '#F8FAFC');
      }
    };

    applyTheme();
    window.localStorage.setItem(STORAGE_KEY, preference);

    media.addEventListener('change', applyTheme);
    return () => media.removeEventListener('change', applyTheme);
  }, [preference]);

  return { preference, setPreference };
}
