export const tokens = {
  colors: {
    background: "#0f0f14",
    surface: "#15151c",
    surfaceStrong: "#1a1a22",
    border: "rgba(255, 255, 255, 0.08)",
    borderStrong: "rgba(255, 255, 255, 0.14)",
    textPrimary: "#fafafa",
    textSecondary: "#a1a1aa",
    textMuted: "#71717a",
    brand: "#ec5b13",
    brandSoft: "rgba(236, 91, 19, 0.12)",
    success: "#2ecc71",
    successSoft: "rgba(46, 204, 113, 0.12)",
    warning: "#f59e0b",
    danger: "#f87171",
  },
  radius: {
    sm: "0.375rem",
    md: "0.5rem",
    lg: "0.75rem",
    pill: "9999px",
  },
  font: {
    sans: "var(--font-sans), sans-serif",
    mono: "var(--font-mono), monospace",
  },
  tracking: {
    eyebrow: "0.08em",
  },
} as const;

export type DesignTokens = typeof tokens;
