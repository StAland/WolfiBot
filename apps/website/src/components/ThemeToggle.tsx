
"use client";

import { useTheme } from "./ThemeProvider";
import { Sun, Contrast } from "lucide-react";

export default function ThemeToggle() {
  const { theme, setTheme } = useTheme();

  const isHighContrast = theme === "high-contrast";

  return (
    <button
      type="button"
      onClick={() =>
        setTheme(isHighContrast ? "standard" : "high-contrast")
      }
      aria-label={
        isHighContrast
          ? "Standard-Farbschema aktivieren"
          : "Farbschema mit hohem Kontrast aktivieren"
      }
      aria-pressed={isHighContrast}
      className="flex items-center gap-2 rounded-xl border border-border bg-surface px-3 py-2.5 text-sm font-semibold text-foreground transition hover:bg-surface-elevated focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
    >
      {isHighContrast ? (
        <Contrast size={18} />
      ) : (
        <Sun size={18} />
      )}

      <span className="hidden sm:inline">
        {isHighContrast ? "Hoher Kontrast" : "Standard"}
      </span>
    </button>
  );
}
