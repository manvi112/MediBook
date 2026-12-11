import { useCallback, useState } from 'react';
import { applyTheme, readStoredTheme } from '@/utils/theme';

export const useTheme = () => {
  const [theme, setTheme] = useState(readStoredTheme);

  const toggle = useCallback(() => {
    setTheme((current) => {
      const next = current === 'dark' ? 'light' : 'dark';
      applyTheme(next);
      return next;
    });
  }, []);

  return { theme, toggle, isDark: theme === 'dark' };
};
