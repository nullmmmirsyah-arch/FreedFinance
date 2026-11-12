import { ArrowLeft, Leaf, UserRound } from "lucide-react-native";
import { View } from "react-native";

import { AppText } from "./AppText";
import { IconButton } from "./IconButton";
import { IconTile } from "./IconTile";

export type AppHeaderProps = {
  title: string;
  onBack?: () => void;
  backLabel?: string;
  className?: string;
};

export function AppHeader({
  title,
  onBack,
  backLabel = "Kembali",
  className,
}: AppHeaderProps) {
  const classes = ["flex-row items-center gap-3", className]
    .filter(Boolean)
    .join(" ");

  return (
    <View className={classes}>
      {onBack ? (
        <IconButton
          icon={ArrowLeft}
          tone="neutral"
          accessibilityLabel={backLabel}
          onPress={onBack}
        />
      ) : null}
      <IconTile icon={Leaf} tone="sage" size="md" />
      <AppText variant="title" className="flex-1" numberOfLines={1}>
        {title}
      </AppText>
      <IconTile icon={UserRound} tone="accent" size="md" />
    </View>
  );
}
