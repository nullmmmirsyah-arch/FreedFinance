import type { LucideIcon } from "lucide-react-native";
import { Pressable, type PressableProps } from "react-native";

import { useThemeColors } from "@/hooks/useThemeColors";

const TONES = {
  sage: {
    container: "bg-primary-container dark:bg-primary-container-dark",
    icon: "primary",
  },
  accent: {
    container: "bg-accent-container dark:bg-accent-container-dark",
    icon: "accentForeground",
  },
  neutral: {
    container:
      "bg-surface dark:bg-surface-dark border border-border dark:border-border-dark",
    icon: "foreground",
  },
} as const;

const SIZES = {
  md: { container: "h-11 w-11", icon: 20 },
  sm: { container: "h-9 w-9", icon: 16 },
} as const;

export type IconButtonTone = keyof typeof TONES;
export type IconButtonSize = keyof typeof SIZES;

export type IconButtonProps = Omit<PressableProps, "children" | "disabled"> & {
  icon: LucideIcon;
  tone?: IconButtonTone;
  size?: IconButtonSize;
  disabled?: boolean;
  accessibilityLabel: string;
};

export function IconButton({
  icon: Icon,
  tone = "sage",
  size = "md",
  disabled = false,
  className,
  accessibilityLabel,
  ...rest
}: IconButtonProps) {
  const colors = useThemeColors();
  const classes = [
    "items-center justify-center rounded-full",
    TONES[tone].container,
    SIZES[size].container,
    disabled ? "opacity-50" : null,
    className,
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      disabled={disabled}
      className={classes}
      {...rest}
    >
      <Icon
        color={colors[TONES[tone].icon]}
        size={SIZES[size].icon}
        strokeWidth={SIZES[size].icon >= 20 ? 2 : 2.4}
      />
    </Pressable>
  );
}
