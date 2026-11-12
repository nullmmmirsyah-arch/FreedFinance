import { View } from "react-native";

import { AppText } from "./AppText";
import { ProgressBar, type ProgressBarTone } from "./ProgressBar";

export type StepProgressProps = {
  step: number;
  total: number;
  tone?: ProgressBarTone;
  className?: string;
};

export function StepProgress({
  step,
  total,
  tone = "safe",
  className,
}: StepProgressProps) {
  const safeTotal = Math.max(1, total);
  const safeStep = Math.min(safeTotal, Math.max(1, Math.trunc(step)));
  const percent = Math.round((safeStep / safeTotal) * 100);

  return (
    <View className={["gap-2", className].filter(Boolean).join(" ")}>
      <View className="flex-row items-center justify-between gap-2">
        <View className="flex-row items-center gap-2">
          <View className="h-2 w-2 rounded-full bg-primary dark:bg-primary-dark" />
          <AppText variant="caption" tone="muted">
            Langkah {safeStep} dari {safeTotal}
          </AppText>
        </View>
        <AppText variant="caption" tone="primary" tabular>
          {percent}% Selesai
        </AppText>
      </View>
      <ProgressBar value={percent} tone={tone} />
    </View>
  );
}
