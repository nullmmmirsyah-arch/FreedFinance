import type { ReactNode } from "react";
import { ScrollView, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

export type ScreenProps = {
  children: ReactNode;
  scroll?: boolean;
  className?: string;
};

export function Screen({ children, scroll = true, className }: ScreenProps) {
  const classes = [
    "flex-1 bg-background dark:bg-background-dark",
    className,
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <SafeAreaView style={{ flex: 1 }} edges={["top", "bottom"]}>
      <View className={classes}>
        {scroll ? (
          <ScrollView contentContainerClassName="gap-6 p-5">
            {children}
          </ScrollView>
        ) : (
          children
        )}
      </View>
    </SafeAreaView>
  );
}
