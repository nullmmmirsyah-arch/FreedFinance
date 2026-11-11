import type { LucideIcon } from "lucide-react-native";
import { Pressable, View } from "react-native";

import { useThemeColors } from "@/hooks/useThemeColors";

import { AppText } from "./AppText";

export type BottomNavItem = {
  key: string;
  label: string;
  icon: LucideIcon;
};

export type BottomNavBarProps = {
  items: readonly BottomNavItem[];
  activeKey: string;
  onChange: (key: string) => void;
  className?: string;
};

export function BottomNavBar({
  items,
  activeKey,
  onChange,
  className,
}: BottomNavBarProps) {
  const colors = useThemeColors();

  return (
    <View
      className={[
        "flex-row items-center justify-between rounded-full border border-border bg-surface-elevated px-3 py-2 dark:border-border-dark dark:bg-surface-elevated-dark",
        className,
      ]
        .filter(Boolean)
        .join(" ")}
    >
      {items.map((item) => {
        const isActive = item.key === activeKey;
        const Icon = item.icon;

        return (
          <Pressable
            key={item.key}
            accessibilityRole="tab"
            accessibilityState={{ selected: isActive }}
            onPress={() => onChange(item.key)}
            className="shrink items-center gap-1 px-3"
          >
            <View
              className={[
                "h-8 w-8 items-center justify-center rounded-full",
                isActive
                  ? "bg-primary-container dark:bg-primary-container-dark"
                  : null,
              ]
                .filter(Boolean)
                .join(" ")}
            >
              <Icon
                color={isActive ? colors.primary : colors.muted}
                size={20}
                strokeWidth={2.2}
              />
            </View>
            <AppText
              variant="caption"
              tone={isActive ? "primary" : "muted"}
              numberOfLines={1}
            >
              {item.label}
            </AppText>
          </Pressable>
        );
      })}
    </View>
  );
}
