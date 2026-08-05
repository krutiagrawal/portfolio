'use client';

import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';

type Theme = 'light' | 'dark';

const STORAGE_KEY = 'simple-portfolio-theme';

const ThemeContext = createContext<{ theme: Theme; toggle: () => void } | null>(null);

/**
 * `app/simple/layout.tsx` runs a blocking inline script that sets the `dark`
 * class on `<html>` before paint (avoids a flash of the wrong theme). This
 * provider just reads that already-applied class back into React state on
 * mount, then owns all subsequent toggling.
 */
export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setTheme] = useState<Theme>('light');

  useEffect(() => {
    setTheme(document.documentElement.classList.contains('dark') ? 'dark' : 'light');
  }, []);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
  }, [theme]);

  // Leaving /simple for another route shouldn't leave `dark` applied globally.
  useEffect(() => {
    return () => {
      document.documentElement.classList.remove('dark');
    };
  }, []);

  const toggle = () => {
    setTheme((prev) => {
      const next: Theme = prev === 'light' ? 'dark' : 'light';
      window.localStorage.setItem(STORAGE_KEY, next);
      return next;
    });
  };

  return <ThemeContext.Provider value={{ theme, toggle }}>{children}</ThemeContext.Provider>;
}

export function useSimpleTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error('useSimpleTheme must be used within ThemeProvider');
  return ctx;
}
