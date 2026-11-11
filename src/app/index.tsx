import { Text, View } from "react-native";

export default function Index() {
  return (
    <View className="flex-1 items-center justify-center gap-2 bg-background px-6 dark:bg-background-dark">
      <Text className="text-2xl font-nunito-bold text-foreground dark:text-foreground-dark">
        Freed Finance
      </Text>
      <Text className="text-center text-base font-nunito text-muted dark:text-muted-dark">
        App that help you free from headache of finance
      </Text>
    </View>
  );
}
