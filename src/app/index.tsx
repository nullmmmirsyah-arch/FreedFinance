import { Text, View } from "react-native";

export default function Index() {
  return (
    <View className="flex-1 items-center justify-center gap-2 bg-amber-50 px-6 dark:bg-[#33261c]">
      <Text className="text-2xl font-bold text-amber-900 dark:text-amber-100">
        Freed Finance
      </Text>
      <Text className="text-center text-base text-stone-600 dark:text-stone-300">
        App that help you free from headache of finance
      </Text>
    </View>
  );
}
