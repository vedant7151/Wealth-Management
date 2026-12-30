import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { fetchThemePreference, saveThemePreference } from '../lib/api';
import { ThemeContext, type Theme } from './ThemeContext';

type GetToken = () => Promise<string | null>;

function getInitialTheme(): Theme {
  if (typeof document !== 'undefined') {
    const attr = document.documentElement.getAttribute('data-theme');
    if (attr === 'light' || attr === 'dark') return attr;
  }
  if (typeof window !== 'undefined' && window.matchMedia('(prefers-color-scheme: dark)').matches) {
    return 'dark';
  }
  return 'light';
}

interface ThemeProviderProps {
  children: ReactNode;
  getToken?: GetToken;
  /** When false (e.g. Clerk signed-out gate), skips reading/writing the DB. */
  persist?: boolean;
}

export function ThemeProvider({ children, getToken, persist = true }: ThemeProviderProps) {
  const [theme, setTheme] = useState<Theme>(getInitialTheme);
  const getTokenRef = useRef(getToken);

  useEffect(() => {
    getTokenRef.current = getToken;
  }, [getToken]);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
  }, [theme]);

  useEffect(() => {
    if (!persist) return;
    let cancelled = false;
    fetchThemePreference(getTokenRef.current).then((saved) => {
      if (!cancelled && saved) setTheme(saved);
    });
    return () => {
      cancelled = true;
    };
  }, [persist]);

  const toggleTheme = useCallback(() => {
    setTheme((current) => {
      const next: Theme = current === 'light' ? 'dark' : 'light';
      if (persist) void saveThemePreference(next, getTokenRef.current);
      return next;
    });
  }, [persist]);

  return <ThemeContext.Provider value={{ theme, toggleTheme }}>{children}</ThemeContext.Provider>;
}
