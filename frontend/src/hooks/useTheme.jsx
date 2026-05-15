// =====================================================
// Nova Digital — hooks/useTheme.js
// Hook dark/light mode — persistance localStorage
// =====================================================

import { useState, useEffect, createContext, useContext } from "react";

const ThemeContext = createContext(null);

export function ThemeProvider({ children }) {
  const [theme, setTheme] = useState(() => {
    // 1. Lire depuis localStorage (préférence sauvegardée)
    const saved = localStorage.getItem("nova_admin_theme");
    if (saved === "dark" || saved === "light") return saved;
    // 2. Préférence système
    return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
  });

  useEffect(() => {
    localStorage.setItem("nova_admin_theme", theme);
    // Appliquer la classe sur <html> pour les utilitaires Tailwind dark:
    document.documentElement.classList.toggle("dark", theme === "dark");
  }, [theme]);

  const toggleTheme = (next) => setTheme(next ?? (theme === "dark" ? "light" : "dark"));

  return (
    <ThemeContext.Provider value={{ theme, toggleTheme }}>
      {children}
    </ThemeContext.Provider>
  );
}

export const useTheme = () => {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error("useTheme doit être utilisé dans <ThemeProvider>");
  return ctx;
};

