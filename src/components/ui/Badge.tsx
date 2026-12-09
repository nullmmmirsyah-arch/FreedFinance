import type { ReactNode } from "react";
import { Text, type TextProps } from "react-native";

const TONES = {
  safe: "bg-success-container dark:bg-success-container-dark text-success dark:text-success-dark",
  accent:
    "bg-accent dark:bg-accent-container-dark text-accent-foreground dark:text-accent-foreground-dark",
  neutral:
    "bg-surface dark:bg-surface-elevated-dark text-muted dark:text-muted-dark border border-border dark:border-border-dark",
  danger:
    "bg-danger dark:bg-warning-container-dark text-white dark:text-warning-dark",
  outline:
    "bg-transparent border border-border dark:border-border-dark text-foreground dark:text-foreground-dark",
} as const;

const BASE =
  "max-w-full self-start rounded-full px-3 py-1 font-nunito-semibold text-xs";

export type BadgeTone = keyof typeof TONES;

export type BadgeProps = Omit<TextProps, "children"> & {
  tone?: BadgeTone;
  children: ReactNode;
};

export function Badge({
  tone = "safe",
  className,
  children,
  ...rest
}: BadgeProps) {
  const classes = [BASE, TONES[tone], className].filter(Boolean).join(" ");

  return (
    <Text className={classes} numberOfLines={1} {...rest}>
      {children}
    </Text>
  );
}
