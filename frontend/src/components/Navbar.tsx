"use client";

import Link from "next/link";
import { useAuth } from "@/contexts/AuthContext";
import { useTheme, AccentColor } from "@/contexts/ThemeContext";
import { useRouter, usePathname } from "next/navigation";
import { useState, useRef, useEffect } from "react";

const ACCENTS: { id: AccentColor; label: string; color: string }[] = [
  { id: "blue", label: "Blue", color: "#2563eb" },
  { id: "violet", label: "Violet", color: "#7c3aed" },
  { id: "emerald", label: "Emerald", color: "#059669" },
  { id: "rose", label: "Rose", color: "#e11d48" },
  { id: "amber", label: "Amber", color: "#d97706" },
];

export default function Navbar() {
  const { user, logout } = useAuth();
  const { mode, accent, toggleMode, setAccent } = useTheme();
  const router = useRouter();
  const pathname = usePathname();
  const [themeOpen, setThemeOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setThemeOpen(false);
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  const handleLogout = () => {
    logout();
    router.push("/login");
  };

  return (
    <header
      className="sticky top-0 z-20 border-b backdrop-blur-xl"
      style={{ background: "color-mix(in srgb, var(--bg-card) 85%, transparent)", borderColor: "var(--border)" }}
    >
      <div className="max-w-5xl mx-auto px-4 h-14 flex items-center justify-between">
        <div className="flex items-center gap-6">
          <Link href="/dashboard" className="font-bold text-lg tracking-tight" style={{ color: "var(--accent)" }}>
            TaskFlow
          </Link>
          {user?.is_staff && (
            <nav className="hidden sm:flex items-center gap-1">
              <Link
                href="/dashboard"
                className="text-sm px-3 py-1.5 rounded-lg transition-colors"
                style={{
                  color: pathname === "/dashboard" ? "var(--accent)" : "var(--text-muted)",
                  background: pathname === "/dashboard" ? "color-mix(in srgb, var(--accent) 10%, transparent)" : "transparent",
                  fontWeight: pathname === "/dashboard" ? 600 : 500,
                }}
              >
                Projects
              </Link>
              <Link
                href="/admin"
                className="text-sm px-3 py-1.5 rounded-lg transition-colors"
                style={{
                  color: pathname?.startsWith("/admin") ? "var(--accent)" : "var(--text-muted)",
                  background: pathname?.startsWith("/admin") ? "color-mix(in srgb, var(--accent) 10%, transparent)" : "transparent",
                  fontWeight: pathname?.startsWith("/admin") ? 600 : 500,
                }}
              >
                Admin
              </Link>
            </nav>
          )}
        </div>

        <div className="flex items-center gap-1 sm:gap-2">
          <div ref={ref} className="relative">
            <button onClick={() => setThemeOpen((o) => !o)} className="btn-ghost !p-2" title="Theme settings">
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364 6.364l-.707-.707M6.343 6.343l-.707-.707m12.728 0l-.707.707M6.343 17.657l-.707.707M16 12a4 4 0 11-8 0 4 4 0 018 0z" />
              </svg>
            </button>
            {themeOpen && (
              <div
                className="absolute right-0 mt-2 w-52 rounded-2xl shadow-xl border p-3 z-50"
                style={{ background: "var(--bg-card)", borderColor: "var(--border)" }}
              >
                <p className="text-xs font-semibold mb-2" style={{ color: "var(--text-muted)" }}>Appearance</p>
                <button
                  onClick={toggleMode}
                  className="w-full flex items-center justify-between rounded-xl px-3 py-2 text-sm mb-3 transition-colors"
                  style={{ background: "var(--bg)", color: "var(--text)" }}
                >
                  <span>{mode === "dark" ? "Dark mode" : "Light mode"}</span>
                  <span className="text-base">{mode === "dark" ? "🌙" : "☀️"}</span>
                </button>
                <p className="text-xs font-semibold mb-2" style={{ color: "var(--text-muted)" }}>Accent color</p>
                <div className="flex gap-2 flex-wrap">
                  {ACCENTS.map((a) => (
                    <button
                      key={a.id}
                      onClick={() => setAccent(a.id)}
                      title={a.label}
                      className="w-7 h-7 rounded-full transition-transform hover:scale-110"
                      style={{
                        background: a.color,
                        outline: accent === a.id ? `2px solid ${a.color}` : "none",
                        outlineOffset: 2,
                      }}
                    />
                  ))}
                </div>
              </div>
            )}
          </div>

          {user && (
            <span className="hidden sm:inline text-sm mr-1" style={{ color: "var(--text-muted)" }}>
              {user.first_name || user.username}
              {user.is_staff && (
                <span className="ml-1.5 text-[10px] font-bold uppercase px-1.5 py-0.5 rounded"
                  style={{ background: "color-mix(in srgb, var(--accent) 15%, transparent)", color: "var(--accent)" }}>
                  staff
                </span>
              )}
            </span>
          )}
          <button onClick={handleLogout} className="btn-ghost text-sm">
            Log out
          </button>
        </div>
      </div>
    </header>
  );
}
