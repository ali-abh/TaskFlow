"use client";

import React, { createContext, useContext, useEffect, useState } from "react";

export type ThemeMode = "light" | "dark";
export type AccentColor = "blue" | "violet" | "emerald" | "rose" | "amber";

interface ThemeContextType {
  mode: ThemeMode;
  accent: AccentColor;
  toggleMode: () => void;
  setAccent: (c: AccentColor) => void;
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

const ACCENT_MAP: Record<AccentColor, { primary: string; hover: string; soft: string; ring: string }> = {
  blue:    { primary: "#2563eb", hover: "#1d4ed8", soft: "#dbeafe", ring: "#3b82f6" },
  violet:  { primary: "#7c3aed", hover: "#6d28d9", soft: "#ede9fe", ring: "#8b5cf6" },
  emerald: { primary: "#059669", hover: "#047857", soft: "#d1fae5", ring: "#10b981" },
  rose:    { primary: "#e11d48", hover: "#be123c", soft: "#ffe4e6", ring: "#f43f5e" },
  amber:   { primary: "#d97706", hover: "#b45309", soft: "#fef3c7", ring: "#f59e0b" },
};

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [mode, setMode] = useState<ThemeMode>("light");
  const [accent, setAccentState] = useState<AccentColor>("blue");
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    const savedMode = localStorage.getItem("tf-mode") as ThemeMode | null;
    const savedAccent = localStorage.getItem("tf-accent") as AccentColor | null;
    if (savedMode) setMode(savedMode);
    else if (window.matchMedia("(prefers-color-scheme: dark)").matches) setMode("dark");
    if (savedAccent) setAccentState(savedAccent);
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!mounted) return;
    const root = document.documentElement;
    root.classList.toggle("dark", mode === "dark");
    localStorage.setItem("tf-mode", mode);

    const a = ACCENT_MAP[accent];
    root.style.setProperty("--accent", a.primary);
    root.style.setProperty("--accent-hover", a.hover);
    root.style.setProperty("--accent-soft", a.soft);
    root.style.setProperty("--accent-ring", a.ring);
    localStorage.setItem("tf-accent", accent);
  }, [mode, accent, mounted]);

  const toggleMode = () => setMode((m) => (m === "light" ? "dark" : "light"));
  const setAccent = (c: AccentColor) => setAccentState(c);

  return (
    <ThemeContext.Provider value={{ mode, accent, toggleMode, setAccent }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error("useTheme must be used within ThemeProvider");
  return ctx;
}

export { ACCENT_MAP };
