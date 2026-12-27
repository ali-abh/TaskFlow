"use client";

import { useState, useRef, useEffect, useId, useCallback } from "react";
import { createPortal } from "react-dom";

export interface SelectOption {
  value: string;
  label: string;
  color?: string;
  dot?: string;
}

interface SelectProps {
  options: SelectOption[];
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  className?: string;
}

const CLOSE_EVENT = "taskflow-select-close";

export default function Select({
  options,
  value,
  onChange,
  placeholder = "Select…",
  className = "",
}: SelectProps) {
  const [open, setOpen] = useState(false);
  const [pos, setPos] = useState({ top: 0, left: 0, width: 0 });
  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const id = useId();
  const selected = options.find((o) => o.value === value);

  const updatePosition = useCallback(() => {
    const el = triggerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const menuHeight = Math.min(options.length * 40 + 8, 240);
    const spaceBelow = window.innerHeight - rect.bottom;
    const openUpward = spaceBelow < menuHeight && rect.top > menuHeight;

    setPos({
      top: openUpward ? rect.top - menuHeight - 4 : rect.bottom + 4,
      left: rect.left,
      width: Math.max(rect.width, 140),
    });
  }, [options.length]);

  // Close when another Select opens
  useEffect(() => {
    const onCloseOthers = (e: Event) => {
      if ((e as CustomEvent).detail !== id) setOpen(false);
    };
    window.addEventListener(CLOSE_EVENT, onCloseOthers);
    return () => window.removeEventListener(CLOSE_EVENT, onCloseOthers);
  }, [id]);

  // Outside click + scroll/resize reposition
  useEffect(() => {
    if (!open) return;

    const onPointerDown = (e: MouseEvent | TouchEvent) => {
      const target = e.target as Node;
      if (
        triggerRef.current?.contains(target) ||
        menuRef.current?.contains(target)
      ) {
        return;
      }
      setOpen(false);
    };

    const onReposition = () => updatePosition();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };

    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("touchstart", onPointerDown);
    window.addEventListener("scroll", onReposition, true);
    window.addEventListener("resize", onReposition);
    document.addEventListener("keydown", onKey);

    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("touchstart", onPointerDown);
      window.removeEventListener("scroll", onReposition, true);
      window.removeEventListener("resize", onReposition);
      document.removeEventListener("keydown", onKey);
    };
  }, [open, updatePosition]);

  const toggle = () => {
    if (!open) {
      window.dispatchEvent(new CustomEvent(CLOSE_EVENT, { detail: id }));
      updatePosition();
      setOpen(true);
    } else {
      setOpen(false);
    }
  };

  const menu =
    open &&
    typeof document !== "undefined" &&
    createPortal(
      <div
        ref={menuRef}
        role="listbox"
        style={{
          position: "fixed",
          top: pos.top,
          left: pos.left,
          width: pos.width,
          zIndex: 9999,
          background: "var(--bg-card)",
          border: "1px solid var(--border)",
          borderRadius: "0.75rem",
          boxShadow: "0 10px 40px -10px rgba(0,0,0,0.35)",
          overflow: "hidden",
          padding: "4px 0",
          maxHeight: 240,
          overflowY: "auto",
          animation: "menuIn 0.12s ease-out",
        }}
      >
        {options.map((o) => (
          <div
            key={o.value}
            role="option"
            aria-selected={o.value === value}
            onClick={() => {
              onChange(o.value);
              setOpen(false);
            }}
            style={{
              padding: "10px 14px",
              fontSize: "0.875rem",
              cursor: "pointer",
              display: "flex",
              alignItems: "center",
              gap: 8,
              color: o.value === value ? "var(--accent)" : "var(--text)",
              fontWeight: o.value === value ? 600 : 400,
              background:
                o.value === value
                  ? "color-mix(in srgb, var(--accent) 12%, transparent)"
                  : "transparent",
            }}
            onMouseEnter={(e) => {
              if (o.value !== value) {
                (e.currentTarget as HTMLElement).style.background =
                  "color-mix(in srgb, var(--accent) 8%, transparent)";
              }
            }}
            onMouseLeave={(e) => {
              if (o.value !== value) {
                (e.currentTarget as HTMLElement).style.background = "transparent";
              }
            }}
          >
            {o.dot && (
              <span
                style={{
                  width: 8,
                  height: 8,
                  borderRadius: "50%",
                  background: o.dot,
                  flexShrink: 0,
                }}
              />
            )}
            {o.label}
          </div>
        ))}
      </div>,
      document.body
    );

  return (
    <div className={`relative ${className}`}>
      <button
        ref={triggerRef}
        type="button"
        className="select-trigger"
        onClick={toggle}
        aria-expanded={open}
        aria-haspopup="listbox"
      >
        <span className="flex items-center gap-2 truncate">
          {selected?.dot && (
            <span
              className="w-2 h-2 rounded-full shrink-0"
              style={{ background: selected.dot }}
            />
          )}
          {selected ? (
            selected.label
          ) : (
            <span style={{ color: "var(--text-subtle)" }}>{placeholder}</span>
          )}
        </span>
        <svg
          className={`w-4 h-4 shrink-0 transition-transform duration-200 ${open ? "rotate-180" : ""}`}
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
          strokeWidth={2}
        >
          <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
        </svg>
      </button>
      {menu}
    </div>
  );
}
