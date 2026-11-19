import { AlertTriangle, CheckCircle2, Info, X } from "lucide-react-native";
import type { ReactNode } from "react";
import { Pressable, View } from "react-native";

import { useThemeColors } from "@/hooks/useThemeColors";

import { AppText } from "./AppText";

const TONES = {
  success: {
    container:
      "bg-success-container dark:bg-success-container-dark border border-primary-sage/30 dark:border-primary-sage-dark/30",
    tone: "success",
    icon: "success",
    Icon: CheckCircle2,
  },
  warning: {
    container:
      "bg-warning-container dark:bg-warning-container-dark border border-warning/30 dark:border-warning-dark/30",
    tone: "warning",
    icon: "warning",
    Icon: AlertTriangle,
  },
  info: {
    container:
      "bg-primary-container dark:bg-primary-container-dark border border-primary-sage/30 dark:border-primary-sage-dark/30",
    tone: "primary",
    icon: "primary",
    Icon: Info,
  },
} as const;

export type StatusBannerTone = keyof typeof TONES;

export type StatusBannerProps = {
  tone?: StatusBannerTone;
  title?: string;
  children: ReactNode;
  className?: string;
  /** Bila diisi, banner menampilkan tombol tutup. */
  onDismiss?: () => void;
};

export function StatusBanner({
  tone = "success",
  title,
  children,
  className,
  onDismiss,
}: StatusBannerProps) {
  const colors = useThemeColors();
  const config = TONES[tone];
  const Icon = config.Icon;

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
      <View className="flex-1 gap-0.5">
        {title ? (
          <AppText variant="label" tone={config.tone}>
            {title}
          </AppText>
        ) : null}
        <AppText variant="caption" tone={config.tone}>
          {children}
        </AppText>
      </View>
      {onDismiss ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Tutup pesan"
          className="p-2"
          hitSlop={8}
          onPress={onDismiss}
        >
          <X color={colors[config.icon]} size={16} strokeWidth={2.4} />
        </Pressable>
      ) : null}
    </View>
  );
}
