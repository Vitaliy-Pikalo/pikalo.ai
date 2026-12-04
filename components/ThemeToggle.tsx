"use client";

import { useEffect, useSyncExternalStore } from "react";

const KEY = "pikalo:appearance";
const subscribe = (notify: () => void) => {
  const media =
    typeof window.matchMedia === "function"
      ? window.matchMedia("(prefers-color-scheme: dark)")
      : null;
  window.addEventListener("pikalo:appearance", notify);
  media?.addEventListener("change", notify);
  return () => {
    window.removeEventListener("pikalo:appearance", notify);
    media?.removeEventListener("change", notify);
  };
};
const snapshot = () => {
  try {
    const stored = localStorage.getItem(KEY);
    if (stored === "light" || stored === "dark") return stored;
  } catch {}
  return window.matchMedia?.("(prefers-color-scheme: dark)").matches ? "dark" : "light";
};
export default function ThemeToggle() {
  const theme = useSyncExternalStore(subscribe, snapshot, () => "light");
  useEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);
  return (
    <button
      type="button"
      aria-label={`Use ${theme === "dark" ? "light" : "dark"} appearance`}
      title={`Use ${theme === "dark" ? "light" : "dark"} appearance`}
      className="ml-auto flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-line text-slate hover:bg-stamp-soft hover:text-ink md:ml-0"
      onClick={() => {
        const next = theme === "dark" ? "light" : "dark";
        try {
          localStorage.setItem(KEY, next);
        } catch {
          document.documentElement.dataset.theme = next;
        }
        window.dispatchEvent(new Event("pikalo:appearance"));
      }}
    >
      <svg
        aria-hidden="true"
        viewBox="0 0 24 24"
        fill="none"
        className="h-4 w-4"
        stroke="currentColor"
        strokeWidth="1.6"
      >
        {theme === "dark" ? (
          <>
            <circle cx="12" cy="12" r="4" />
            <path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.4 1.4m11.2 11.2L19 19M5 19l1.4-1.4M17.6 6.4 19 5" />
          </>
        ) : (
          <path d="M20 14.1A8.5 8.5 0 0 1 9.9 4a8.5 8.5 0 1 0 10.1 10.1Z" />
        )}
      </svg>
    </button>
  );
}
