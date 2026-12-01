import React from 'react';
import { useTheme } from '../../contexts/ThemeContext';

const ThemeToggle: React.FC = () => {
  const { theme, toggleTheme } = useTheme();

  return (
    <button type="button" aria-pressed={theme === 'dark'} onClick={toggleTheme}>
      Dark theme
    </button>
  );
};

export default ThemeToggle;
