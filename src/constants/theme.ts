export const colors = {
  background: { light: "#FFFFFF", dark: "#0F172A" },
  surface: { light: "#F4F6F5", dark: "#1E293B" },
  surfaceElevated: { light: "#FFFFFF", dark: "#283548" },
  border: { light: "#E2E8F0", dark: "#334155" },
  foreground: { light: "#1E293B", dark: "#F8FAFC" },
  muted: { light: "#5B6B82", dark: "#94A3B8" },
  primary: { light: "#48714F", dark: "#6EE7B7" },
  primarySage: { light: "#48714F", dark: "#529E72" },
  primaryForeground: { light: "#FFFFFF", dark: "#0F172A" },
  primaryContainer: { light: "#EBF4EE", dark: "#193325" },
  accent: { light: "#FFF6E0", dark: "#FDE68A" },
  accentContainer: { light: "#FFFBF0", dark: "#332815" },
  accentForeground: { light: "#8A6D3B", dark: "#FDE68A" },
  success: { light: "#48714F", dark: "#86EFAC" },
  successContainer: { light: "#EBF4EE", dark: "#193325" },
  warning: { light: "#AD5238", dark: "#FB923C" },
  warningContainer: { light: "#FFF6E0", dark: "#3A2312" },
  danger: { light: "#AD5238", dark: "#FB923C" },
} as const;

export type ColorToken = keyof typeof colors;
export type ThemePalette = Record<ColorToken, string>;
