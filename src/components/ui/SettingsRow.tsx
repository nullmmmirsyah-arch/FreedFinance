import { ChevronRight, type LucideIcon } from "lucide-react-native";
import type { ReactNode } from "react";
import { Pressable, View } from "react-native";

import { useThemeColors } from "@/hooks/useThemeColors";

import { AppText } from "./AppText";

export type SettingsRowProps = {
  title: string;
  subtitle?: string;
  leadingIcon?: LucideIcon;
  trailing?: "chevron" | ReactNode;
  onPress?: () => void;
  className?: string;
};

export function SettingsRow({
  title,
  subtitle,
  leadingIcon: LeadingIcon,
  trailing = "chevron",
  onPress,
  className,
}: SettingsRowProps) {
  const colors = useThemeColors();

  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      className={[
        "flex-row items-center gap-3 rounded-xl border border-border bg-surface px-4 py-3 dark:border-border-dark dark:bg-surface-dark",
        className,
      ]
        .filter(Boolean)
        .join(" ")}
    >
      {LeadingIcon ? (
        <View className="h-9 w-9 items-center justify-center rounded-full bg-primary-container dark:bg-primary-container-dark">
          <LeadingIcon color={colors.primary} size={18} strokeWidth={2.2} />
        </View>
      ) : null}
      <View className="flex-1 gap-0.5">
        <AppText variant="body" numberOfLines={1}>
          {title}
        </AppText>
        {subtitle ? (
          <AppText variant="caption" tone="muted" numberOfLines={1}>
            {subtitle}
          </AppText>
        ) : null}
      </View>
      {trailing === "chevron" ? (
        <ChevronRight color={colors.muted} size={18} strokeWidth={2.2} />
      ) : (
        trailing
      )}
    </Pressable>
  );
}
