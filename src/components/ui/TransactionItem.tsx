import type { LucideIcon } from "lucide-react-native";
import { View } from "react-native";

import { useThemeColors } from "@/hooks/useThemeColors";
import { formatIDR } from "@/utils/currency";

import { AppText } from "./AppText";

export type TransactionTone = "expense" | "income";

export type TransactionItemProps = {
  title: string;
  date: string;
  amount: number;
  tone?: TransactionTone;
  icon: LucideIcon;
  className?: string;
};

export function TransactionItem({
  title,
  date,
  amount,
  tone = "expense",
  icon: Icon,
  className,
}: TransactionItemProps) {
  const colors = useThemeColors();
  const isIncome = tone === "income";

  return (
    <View
      className={[
        "flex-row items-center gap-3 rounded-2xl border border-border bg-surface-elevated px-4 py-3 dark:border-border-dark dark:bg-surface-dark",
        className,
      ]
        .filter(Boolean)
        .join(" ")}
    >
      <View className="h-10 w-10 items-center justify-center rounded-full bg-accent-container dark:bg-accent-container-dark">
        <Icon color={colors.accentForeground} size={18} strokeWidth={2.2} />
      </View>
      <View className="flex-1 gap-0.5">
        <AppText variant="title" numberOfLines={1}>
          {title}
        </AppText>
        <AppText variant="caption" tone="muted">
          {date}
        </AppText>
      </View>
      <AppText
        variant="label"
        tabular
        tone={isIncome ? "success" : "default"}
      >
        {formatIDR(isIncome ? amount : -amount)}
      </AppText>
    </View>
  );
}
