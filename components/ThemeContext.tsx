import React, { createContext, useContext, useState } from 'react';

export const Colors = {
  dark: {
    background: '#0D1B2A',
    card: '#1B2838',
    text: '#FFFFFF',
    textSecondary: '#A8B8C8',
    tint: '#2196F3',
    icon: '#FFFFFF',
    border: '#2A3F55',
    danger: '#E57373',
    success: '#81C784',
  },
  light: {
    background: '#F0F4F8',
    card: '#FFFFFF',
    text: '#0D1B2A',
    textSecondary: '#5A6B7D',
    tint: '#1565C0',
    icon: '#0D1B2A',
    border: '#D0DCE8',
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
  const [theme, setTheme] = useState<'dark' | 'light'>('dark');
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
