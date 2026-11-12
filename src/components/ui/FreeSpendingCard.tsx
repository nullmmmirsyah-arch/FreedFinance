import type { LucideIcon } from "lucide-react-native";
import type { ReactNode } from "react";
import { View } from "react-native";

import { formatIDR } from "@/utils/currency";

import { AppText } from "./AppText";
import { Badge } from "./Badge";
import { Card } from "./Card";
import { IconTile } from "./IconTile";

export type FreeSpendingStatus = "safe" | "warning" | "neutral";

export type FreeSpendingCardProps = {
  amount: number;
  status?: FreeSpendingStatus;
  label?: string;
  statusLabel?: string;
  caption?: string;
  icon?: LucideIcon;
  footer?: ReactNode;
  className?: string;
};

export function FreeSpendingCard({
  amount,
  status = "safe",
  label = "Uang Bebas Pakai",
  statusLabel = "Aman untuk dipakai",
  caption,
  icon,
  footer,
  className,
}: FreeSpendingCardProps) {
  return (
    <Card variant="highlight" className={className}>
      <View className="gap-3">
        <View className="flex-row items-center justify-between gap-2">
          <View className="flex-row items-center gap-2">
            {icon ? <IconTile icon={icon} tone="sage" size="sm" /> : null}
            <AppText variant="label">{label}</AppText>
          </View>
          <Badge
            tone={
              status === "warning"
                ? "danger"
                : status === "neutral"
                  ? "neutral"
                  : "safe"
            }
          >
            {statusLabel}
          </Badge>
        </View>
        <AppText
          variant="heading"
          tabular
          tone={status === "warning" ? "warning" : "default"}
        >
          {formatIDR(amount)}
        </AppText>
        {caption ? (
          <AppText variant="caption" tone="muted">
            {caption}
          </AppText>
        ) : null}
        {footer}
      </View>
    </Card>
  );
}
