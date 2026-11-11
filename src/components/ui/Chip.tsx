import type { ReactNode } from "react";
import { Pressable, Text, type PressableProps } from "react-native";

const TONES = {
  solid: {
    selected: {
      container:
        "bg-primary dark:bg-primary-dark border-primary dark:border-primary-dark",
      text: "text-primary-foreground dark:text-primary-foreground-dark",
    },
    unselected: {
      container:
        "bg-transparent border-border dark:border-border-dark",
      text: "text-foreground dark:text-foreground-dark",
    },
  },
  subtle: {
    selected: {
      container:
        "bg-primary-container dark:bg-primary-container-dark border-transparent",
      text: "text-primary dark:text-primary-dark",
    },
    unselected: {
      container: "bg-surface dark:bg-surface-dark border-transparent",
      text: "text-muted dark:text-muted-dark",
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
  children: ReactNode;
};

export function Chip({
  selected = false,
  tone = "solid",
  disabled = false,
  className,
  children,
  ...rest
}: ChipProps) {
  const state = selected ? "selected" : "unselected";
  const containerClasses = [
    CONTAINER_BASE,
    TONES[tone][state].container,
    disabled ? "opacity-50" : null,
    className,
  ]
    .filter(Boolean)
    .join(" ");
  const textClasses = [TEXT_BASE, TONES[tone][state].text]
    .filter(Boolean)
    .join(" ");

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected, disabled }}
      disabled={disabled}
      className={containerClasses}
      {...rest}
    >
      <Text className={textClasses} numberOfLines={1}>
        {children}
      </Text>
    </Pressable>
  );
}
