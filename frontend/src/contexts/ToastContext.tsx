"use client";

import React, { createContext, useContext, useState, useCallback, useEffect } from "react";
import { createPortal } from "react-dom";

type ToastType = "error" | "success" | "info";

interface Toast {
  id: number;
  type: ToastType;
  title: string;
  message?: string;
  details?: string[];
}

interface ToastContextType {
  showError: (title: string, message?: string, details?: string[]) => void;
  showSuccess: (title: string, message?: string) => void;
  showInfo: (title: string, message?: string) => void;
}

const ToastContext = createContext<ToastContextType | undefined>(undefined);

let nextId = 1;

function extractDetails(data: unknown): string[] {
  if (!data || typeof data !== "object") return [];
  const obj = data as Record<string, unknown>;

  // Our API shape: { error: { message, details } }
  const err = obj.error as Record<string, unknown> | undefined;
  if (err?.details && typeof err.details === "object") {
    const details = err.details as Record<string, unknown>;
    const lines: string[] = [];
    for (const [key, val] of Object.entries(details)) {
      if (Array.isArray(val)) {
        val.forEach((v) => lines.push(`${key}: ${String(v)}`));
      } else if (typeof val === "string") {
        lines.push(`${key}: ${val}`);
      }
    }
    return lines;
  }

  // Flat DRF-style field errors
  const lines: string[] = [];
  for (const [key, val] of Object.entries(obj)) {
    if (key === "success" || key === "error") continue;
    if (Array.isArray(val)) {
      val.forEach((v) => lines.push(key === "non_field_errors" || key === "detail" ? String(v) : `${key}: ${String(v)}`));
    } else if (typeof val === "string") {
      lines.push(key === "detail" ? val : `${key}: ${val}`);
    }
  }
  return lines;
}

/** Parse Axios / fetch error into title + message + detail lines */
export function parseApiError(err: unknown): { title: string; message?: string; details?: string[] } {
  const ax = err as {
    response?: { status?: number; data?: Record<string, unknown> };
    message?: string;
  };

  if (!ax.response) {
    return {
      title: "Network error",
      message: "Could not reach the server. Check that the API is running.",
    };
  }

  const data = ax.response.data || {};
  const errorObj = data.error as Record<string, unknown> | undefined;
  const title =
    (errorObj?.message as string) ||
    (typeof data.detail === "string" ? data.detail : null) ||
    (ax.response.status === 400 ? "Validation error" : null) ||
    (ax.response.status === 401 ? "Authentication failed" : null) ||
    (ax.response.status === 403 ? "Permission denied" : null) ||
    (ax.response.status === 404 ? "Not found" : null) ||
    "Something went wrong";

  const details = extractDetails(data);
  const message =
    details.length === 0
      ? (errorObj?.message as string) || (typeof data.detail === "string" ? data.detail : undefined)
      : undefined;

  return { title, message, details: details.length ? details : undefined };
}

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [mounted, setMounted] = useState(false);

  useEffect(() => setMounted(true), []);

  const remove = useCallback((id: number) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const push = useCallback((type: ToastType, title: string, message?: string, details?: string[]) => {
    const id = nextId++;
    setToasts((prev) => [...prev, { id, type, title, message, details }]);
    const ms = type === "error" ? 8000 : 4000;
    setTimeout(() => remove(id), ms);
  }, [remove]);

  const showError = useCallback(
    (title: string, message?: string, details?: string[]) => push("error", title, message, details),
    [push]
  );
  const showSuccess = useCallback(
    (title: string, message?: string) => push("success", title, message),
    [push]
  );
  const showInfo = useCallback(
    (title: string, message?: string) => push("info", title, message),
    [push]
  );

  const colors: Record<ToastType, { bg: string; border: string; icon: string }> = {
    error: { bg: "color-mix(in srgb, #ef4444 12%, var(--bg-card))", border: "#ef4444", icon: "#ef4444" },
    success: { bg: "color-mix(in srgb, #10b981 12%, var(--bg-card))", border: "#10b981", icon: "#10b981" },
    info: { bg: "color-mix(in srgb, var(--accent) 12%, var(--bg-card))", border: "var(--accent)", icon: "var(--accent)" },
  };

  return (
    <ToastContext.Provider value={{ showError, showSuccess, showInfo }}>
      {children}
      {mounted &&
        createPortal(
          <div
            style={{
              position: "fixed",
              top: 16,
              right: 16,
              zIndex: 10000,
              display: "flex",
              flexDirection: "column",
              gap: 10,
              maxWidth: 400,
              width: "calc(100vw - 32px)",
            }}
          >
            {toasts.map((t) => {
              const c = colors[t.type];
              return (
                <div
                  key={t.id}
                  role="alert"
                  style={{
                    background: c.bg,
                    border: `1px solid ${c.border}`,
                    borderRadius: 14,
                    padding: "14px 16px",
                    boxShadow: "0 12px 40px -12px rgba(0,0,0,0.35)",
                    color: "var(--text)",
                    animation: "toastIn 0.25s ease-out",
                  }}
                >
                  <div style={{ display: "flex", alignItems: "flex-start", gap: 10 }}>
                    <span style={{ color: c.icon, fontSize: 18, lineHeight: 1, marginTop: 1 }}>
                      {t.type === "error" ? "⚠" : t.type === "success" ? "✓" : "ℹ"}
                    </span>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <p style={{ fontWeight: 600, fontSize: 14, margin: 0 }}>{t.title}</p>
                      {t.message && (
                        <p style={{ fontSize: 13, margin: "4px 0 0", color: "var(--text-muted)" }}>{t.message}</p>
                      )}
                      {t.details && t.details.length > 0 && (
                        <ul style={{ margin: "8px 0 0", paddingLeft: 16, fontSize: 12, color: "var(--text-muted)" }}>
                          {t.details.map((d, i) => (
                            <li key={i} style={{ marginBottom: 2 }}>{d}</li>
                          ))}
                        </ul>
                      )}
                    </div>
                    <button
                      onClick={() => remove(t.id)}
                      style={{
                        background: "none",
                        border: "none",
                        cursor: "pointer",
                        color: "var(--text-subtle)",
                        padding: 0,
                        fontSize: 16,
                        lineHeight: 1,
                      }}
                      aria-label="Dismiss"
                    >
                      ×
                    </button>
                  </div>
                </div>
              );
            })}
          </div>,
          document.body
        )}
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error("useToast must be used within ToastProvider");
  return ctx;
}
