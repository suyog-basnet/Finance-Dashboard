import { createContext, useContext, useEffect, useState, ReactNode } from "react";

type Theme = "light" | "dark";
const THEME_STORAGE_KEY = "theme";

interface ThemeContextValue {
  theme: Theme;
  toggleTheme: () => void;
  useSystemTheme: () => void;
}

const ThemeContext = createContext<ThemeContextValue>({
  theme: "light",
  toggleTheme: () => {},
  useSystemTheme: () => {},
});

export const useTheme = () => useContext(ThemeContext);

/**
 * Dark mode defaults to the OS/browser preference (prefers-color-scheme)
 * and keeps following it live if the system theme changes, for as long as
 * the user hasn't manually toggled the switch. Once they do, that explicit
 * choice is remembered in localStorage and overrides the system setting.
 */
export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setTheme] = useState<Theme>("light");

  useEffect(() => {
    const mediaQuery = window.matchMedia("(prefers-color-scheme: dark)");
    const stored = window.localStorage.getItem(THEME_STORAGE_KEY) as Theme | null;

    const applyTheme = (value: Theme) => {
      setTheme(value);
      document.documentElement.classList.toggle("dark", value === "dark");
    };

    applyTheme(stored ?? (mediaQuery.matches ? "dark" : "light"));

    const handleSystemChange = (e: MediaQueryListEvent) => {
      const override = window.localStorage.getItem(THEME_STORAGE_KEY);
      if (!override) applyTheme(e.matches ? "dark" : "light");
    };

    mediaQuery.addEventListener("change", handleSystemChange);
    return () => mediaQuery.removeEventListener("change", handleSystemChange);
  }, []);

  const toggleTheme = () => {
    setTheme((prev) => {
      const next = prev === "light" ? "dark" : "light";
      document.documentElement.classList.toggle("dark", next === "dark");
      window.localStorage.setItem(THEME_STORAGE_KEY, next);
      return next;
    });
  };

  const useSystemTheme = () => {
    window.localStorage.removeItem(THEME_STORAGE_KEY);
    const systemDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
    setTheme(systemDark ? "dark" : "light");
    document.documentElement.classList.toggle("dark", systemDark);
  };

  return (
    <ThemeContext.Provider value={{ theme, toggleTheme, useSystemTheme }}>{children}</ThemeContext.Provider>
  );
}
