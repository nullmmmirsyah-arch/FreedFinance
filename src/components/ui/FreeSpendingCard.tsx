import { View } from "react-native";

import { formatIDR } from "@/utils/currency";

import { AppText } from "./AppText";
import { Badge } from "./Badge";
import { Card } from "./Card";

export type FreeSpendingStatus = "safe" | "warning";

export type FreeSpendingCardProps = {
  amount: number;
  status?: FreeSpendingStatus;
  statusLabel?: string;
  className?: string;
};

export function FreeSpendingCard({
  amount,
  status = "safe",
  statusLabel = "Aman untuk dipakai",
  className,
}: FreeSpendingCardProps) {
  return (
    <Card variant="highlight" className={className}>
      <View className="gap-3">
        <View className="flex-row items-center justify-between gap-2">
          <AppText variant="label">Uang Bebas Pakai</AppText>
          <Badge tone={status === "warning" ? "danger" : "safe"}>
            {statusLabel}
          </Badge>
        </View>
        <AppText variant="heading" tabular>
          {formatIDR(amount)}
        </AppText>
      </View>
    </Card>
  );
}
