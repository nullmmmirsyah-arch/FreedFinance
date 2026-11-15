import type { LucideIcon } from "lucide-react-native";
import type { ReactNode } from "react";
import {
  ActivityIndicator,
  Pressable,
  type PressableProps,
} from "react-native";

import { useThemeColors } from "@/hooks/useThemeColors";

import { AppText, type AppTextTone } from "./AppText";

const VARIANTS = {
  primary: {
    container: "bg-primary dark:bg-primary-dark",
    text: "onPrimary",
  },
  secondary: {
    container:
      "bg-transparent border border-primary dark:border-primary-dark",
    text: "primary",
  },
  ghost: {
    container: "bg-transparent",
    text: "default",
  },
  surface: {
    container:
      "bg-surface-elevated border border-border dark:bg-surface-elevated-dark dark:border-border-dark",
    text: "default",
  },
  danger: {
    container: "bg-danger dark:bg-danger-dark",
    text: "onPrimary",
  },
} as const satisfies Record<
  string,
  { container: string; text: AppTextTone }
>;

const SIZES = {
  md: "px-5 py-3 rounded-xl",
  sm: "px-3 py-2 rounded-lg",
} as const;

export type ButtonVariant = keyof typeof VARIANTS;
export type ButtonSize = keyof typeof SIZES;

export type ButtonProps = Omit<PressableProps, "children" | "disabled"> & {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  disabled?: boolean;
  fullWidth?: boolean;
  iconLeft?: LucideIcon;
  iconRight?: LucideIcon;
  /** Rendered before the label for non-Lucide marks (e.g. a brand glyph). */
  leading?: ReactNode;
  children: string;
};

export function Button({
  variant = "primary",
  size = "md",
  loading = false,
  disabled = false,
  fullWidth = false,
  iconLeft: IconLeft,
  iconRight: IconRight,
  leading,
  className,
  children,
  ...rest
}: ButtonProps) {
  const colors = useThemeColors();
  const isDisabled = disabled || loading;
  const isFilled = variant === "primary" || variant === "danger";
  const contentColor = isFilled
    ? colors.primaryForeground
    : variant === "secondary"
      ? colors.primary
      : colors.foreground;

  const classes = [
    "flex-row items-center justify-center gap-2",
    VARIANTS[variant].container,
    SIZES[size],
    fullWidth ? "w-full" : null,
    isDisabled ? "opacity-50" : null,
    className,
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <Pressable
      accessibilityRole="button"
      disabled={isDisabled}
      className={classes}
      {...rest}
    >
      {loading ? (
        <ActivityIndicator color={contentColor} />
      ) : (
        <>
          {leading}
          {IconLeft ? (
            <IconLeft color={contentColor} size={18} strokeWidth={2.2} />
          ) : null}
          <AppText variant="label" tone={VARIANTS[variant].text}>
            {children}
          </AppText>
          {IconRight ? (
            <IconRight color={contentColor} size={18} strokeWidth={2.2} />
          ) : null}
        </>
      )}
    </Pressable>
  );
}
