import type { LucideIcon } from "lucide-react-native";
import { View } from "react-native";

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
  sm: { container: "h-8 w-8 rounded-lg", icon: 16, strokeWidth: 2.4 },
  md: { container: "h-10 w-10 rounded-xl", icon: 20, strokeWidth: 2.2 },
  lg: { container: "h-16 w-16 rounded-2xl", icon: 28, strokeWidth: 2 },
} as const;

export type IconTileTone = keyof typeof TONES;
export type IconTileSize = keyof typeof SIZES;

export type IconTileProps = {
  icon: LucideIcon;
  tone?: IconTileTone;
  size?: IconTileSize;
  className?: string;
};

export function IconTile({
  icon: Icon,
  tone = "sage",
  size = "md",
  className,
}: IconTileProps) {
  const colors = useThemeColors();
  const config = TONES[tone];
  const sizing = SIZES[size];
  const classes = [
    "items-center justify-center",
    config.container,
    sizing.container,
    className,
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <View className={classes}>
      <Icon
        color={colors[config.icon]}
        size={sizing.icon}
        strokeWidth={sizing.strokeWidth}
      />
    </View>
  );
}
