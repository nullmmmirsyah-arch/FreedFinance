import { View } from "react-native";

import { AppText } from "./AppText";

export type DividerProps = {
  label?: string;
  className?: string;
};

export function Divider({ label, className }: DividerProps) {
  return (
    <View
      className={["flex-row items-center gap-3", className]
        .filter(Boolean)
        .join(" ")}
    >
      <View className="h-px flex-1 bg-border dark:bg-border-dark" />
      {label ? (
        <AppText variant="caption" tone="muted">
          {label}
        </AppText>
      ) : null}
      <View className="h-px flex-1 bg-border dark:bg-border-dark" />
    </View>
  );
}
