import { AlertTriangle, CheckCircle2 } from "lucide-react-native";
import type { ReactNode } from "react";
import { View } from "react-native";

import { useThemeColors } from "@/hooks/useThemeColors";

import { AppText } from "./AppText";

const TONES = {
  success: {
    container:
      "bg-success-container dark:bg-success-container-dark border border-primary-sage/30 dark:border-primary-sage-dark/30",
    tone: "success",
    icon: "success",
  },
  warning: {
    container:
      "bg-warning-container dark:bg-warning-container-dark border border-warning/30 dark:border-warning-dark/30",
    tone: "warning",
    icon: "warning",
  },
} as const;

export type StatusBannerTone = keyof typeof TONES;

export type StatusBannerProps = {
  tone?: StatusBannerTone;
  children: ReactNode;
  className?: string;
};

export function StatusBanner({
  tone = "success",
  children,
  className,
}: StatusBannerProps) {
  const colors = useThemeColors();
  const config = TONES[tone];
  const Icon = tone === "success" ? CheckCircle2 : AlertTriangle;

  const classes = [
    "flex-row items-start gap-2 rounded-xl px-4 py-3",
    config.container,
    className,
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <View accessibilityRole="alert" className={classes}>
      <Icon color={colors[config.icon]} size={18} strokeWidth={2.2} />
      <AppText variant="caption" tone={config.tone} className="flex-1">
        {children}
      </AppText>
    </View>
  );
}
