import { Check, type LucideIcon } from "lucide-react-native";
import type { ReactNode } from "react";
import { Pressable, Text, View, type PressableProps } from "react-native";

import { useThemeColors } from "@/hooks/useThemeColors";

const TONES = {
  solid: {
    selected: {
      container:
        "bg-primary dark:bg-primary-dark border-primary dark:border-primary-dark",
      text: "text-primary-foreground dark:text-primary-foreground-dark",
      icon: "primaryForeground",
    },
    unselected: {
      container: "bg-transparent border-border dark:border-border-dark",
      text: "text-foreground dark:text-foreground-dark",
      icon: "foreground",
    },
  },
  subtle: {
    selected: {
      container:
        "bg-primary-container dark:bg-primary-container-dark border-transparent",
      text: "text-primary dark:text-primary-dark",
      icon: "primary",
    },
    unselected: {
      container: "bg-surface dark:bg-surface-dark border-transparent",
      text: "text-muted dark:text-muted-dark",
      icon: "muted",
    },
  },
} as const;

const CONTAINER_BASE = "max-w-full shrink rounded-full px-4 py-2 border";
const TEXT_BASE = "font-nunito-semibold text-sm";

export type ChipTone = keyof typeof TONES;

export type ChipProps = Omit<PressableProps, "children" | "disabled"> & {
  selected?: boolean;
  tone?: ChipTone;
  disabled?: boolean;
  icon?: LucideIcon;
  meta?: string;
  count?: number;
  showCheck?: boolean;
  children: ReactNode;
};

export function Chip({
  selected = false,
  tone = "solid",
  disabled = false,
  icon: Icon,
  meta,
  count,
  showCheck = false,
  className,
  children,
  ...rest
}: ChipProps) {
  const colors = useThemeColors();
  const state = selected ? "selected" : "unselected";
  const config = TONES[tone][state];
  const containerClasses = [
    CONTAINER_BASE,
    config.container,
    disabled ? "opacity-50" : null,
    className,
  ]
    .filter(Boolean)
    .join(" ");
  const textClasses = [TEXT_BASE, config.text].filter(Boolean).join(" ");

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected, disabled }}
      disabled={disabled}
      className={containerClasses}
      {...rest}
    >
      <View className="flex-row items-center gap-1.5">
        {Icon ? (
          <Icon color={colors[config.icon]} size={16} strokeWidth={2.4} />
        ) : null}
        <Text className={[textClasses, "shrink"].join(" ")} numberOfLines={1}>
          {children}
        </Text>
        {meta ? (
          <Text
            className={[textClasses, "tabular-nums text-xs"].join(" ")}
            numberOfLines={1}
          >
            {meta}
          </Text>
        ) : null}
        {count !== undefined && count > 1 ? (
          <Text
            className={[textClasses, "tabular-nums text-xs"].join(" ")}
            numberOfLines={1}
          >
            ×{count}
          </Text>
        ) : null}
        {showCheck && selected ? (
          <Check color={colors[config.icon]} size={14} strokeWidth={2.6} />
        ) : null}
      </View>
    </Pressable>
  );
}
