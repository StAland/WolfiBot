
"use client";

import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";

type Theme = "standard" | "high-contrast";

type ThemeContextType = {
  theme: Theme;
  setTheme: (theme: Theme) => void;
};

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setTheme] = useState<Theme>("standard");
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    const savedTheme = localStorage.getItem("eiswolfth-theme");

    if (savedTheme === "standard" || savedTheme === "high-contrast") {
      setTheme(savedTheme);
      document.documentElement.dataset.theme = savedTheme;
    }

    setLoaded(true);
  }, []);

  useEffect(() => {
    if (!loaded) return;

    document.documentElement.dataset.theme = theme;
    localStorage.setItem("eiswolfth-theme", theme);
  }, [theme, loaded]);

  return (
    <ThemeContext.Provider value={{ theme, setTheme }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const context = useContext(ThemeContext);

  if (!context) {
    throw new Error("useTheme muss innerhalb eines ThemeProvider verwendet werden.");
  }

  return context;
}
