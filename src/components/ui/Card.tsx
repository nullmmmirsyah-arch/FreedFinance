import type { ReactNode } from "react";
import { View, type ViewProps } from "react-native";

const VARIANTS = {
  default:
    "bg-surface dark:bg-surface-dark border border-border dark:border-border-dark rounded-2xl p-4",
  elevated:
    "bg-surface-elevated dark:bg-surface-elevated-dark border border-border dark:border-border-dark rounded-2xl p-4 shadow-sm dark:shadow-none",
  highlight:
    "bg-surface dark:bg-surface-dark border border-primary-sage/30 dark:border-primary-sage-dark/30 rounded-2xl p-4",
  accent:
    "bg-accent-container dark:bg-accent-container-dark border border-accent dark:border-accent-container-dark rounded-2xl p-4",
} as const;

export type CardVariant = keyof typeof VARIANTS;

export type CardProps = ViewProps & {
  variant?: CardVariant;
  children: ReactNode;
};

export function Card({
  variant = "default",
  className,
  children,
  ...rest
}: CardProps) {
  const classes = [VARIANTS[variant], className].filter(Boolean).join(" ");

  return (
    <View className={classes} {...rest}>
      {children}
    </View>
  );
}
