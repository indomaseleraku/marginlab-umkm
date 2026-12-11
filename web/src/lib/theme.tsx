"use client";

import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import { STORAGE_KEYS } from "./storage-keys";

export type ThemeMode = "light" | "dark";

interface ThemeContextValue {
  theme: ThemeMode;
  setTheme: (next: ThemeMode) => void;
  toggleTheme: () => void;
}

const ThemeContext = createContext<ThemeContextValue>({
  theme: "light",
  setTheme: () => {},
  toggleTheme: () => {},
});

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [theme, setThemeState] = useState<ThemeMode>("light");

  const applyDom = useCallback((mode: ThemeMode) => {
    const root = document.documentElement;
    root.dataset.theme = mode;
    root.classList.toggle("dark", mode === "dark");
    const meta = document.querySelector('meta[name="color-scheme"]');
    if (meta) meta.setAttribute("content", mode);
  }, []);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.THEME);
      const initial: ThemeMode = saved === "dark" ? "dark" : "light";
      setThemeState(initial);
      applyDom(initial);
    } catch {
      applyDom("light");
    }

    const onStorage = (ev: StorageEvent) => {
      if (ev.key === STORAGE_KEYS.THEME && (ev.newValue === "dark" || ev.newValue === "light")) {
        setThemeState(ev.newValue);
        applyDom(ev.newValue);
      }
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, [applyDom]);

  const setTheme = useCallback(
    (next: ThemeMode) => {
      setThemeState(next);
      applyDom(next);
      try {
        localStorage.setItem(STORAGE_KEYS.THEME, next);
      } catch {
        // ignore storage quota
      }
    },
    [applyDom]
  );

  const toggleTheme = useCallback(() => {
    setTheme(theme === "dark" ? "light" : "dark");
  }, [theme, setTheme]);

  return (
    <ThemeContext.Provider value={{ theme, setTheme, toggleTheme }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme(): ThemeContextValue {
  return useContext(ThemeContext);
}
