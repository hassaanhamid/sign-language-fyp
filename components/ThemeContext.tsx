/**
 * Light/dark theme colors and toggle.
 * useTheme() is used across screens for consistent styling.
 */
import React, { createContext, useContext, useState } from 'react';

export const Colors = {
  dark: {
    background: '#0D1B2A',
    card: '#1B2838',
    header: '#152536',
    text: '#FFFFFF',
    textSecondary: '#A8B8C8',
    tint: '#2196F3',
    icon: '#FFFFFF',
    border: '#2A3F55',
    danger: '#E57373',
    success: '#81C784',
  },
  light: {
    background: '#F4F8FC',
    card: '#FFFFFF',
    header: '#FFFFFF',
    text: '#0B2D5C',
    textSecondary: '#5A6B7D',
    tint: '#1565C0',
    icon: '#0B2D5C',
    border: '#C5D5E8',
    danger: '#C62828',
    success: '#2E7D32',
  },
};

type ThemeContextType = {
  theme: 'dark' | 'light';
  colors: (typeof Colors)['dark'];
  toggleTheme: () => void;
};

const ThemeContext = createContext<ThemeContextType>({
  theme: 'dark',
  colors: Colors.dark,
  toggleTheme: () => {},
});

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [theme, setTheme] = useState<'dark' | 'light'>('light');
  const toggleTheme = () =>
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  const colors = Colors[theme];
  return (
    <ThemeContext.Provider value={{ theme, colors, toggleTheme }}>
      {children}
    </ThemeContext.Provider>
  );
}

export const useTheme = () => useContext(ThemeContext);
