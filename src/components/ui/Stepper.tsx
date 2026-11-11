import { Minus, Plus } from "lucide-react-native";
import { View } from "react-native";

import { formatIDR } from "@/utils/currency";

import { AppText } from "./AppText";
import { IconButton } from "./IconButton";

export type StepperProps = {
  value: number;
  step: number;
  min: number;
  max: number;
  onChange: (cents: number) => void;
  className?: string;
};

export function Stepper({
  value,
  step,
  min,
  max,
  onChange,
  className,
}: StepperProps) {
  const canDecrease = value - step >= min;
  const canIncrease = value + step <= max;

  return (
    <View
      className={["flex-row items-center gap-3", className]
        .filter(Boolean)
        .join(" ")}
    >
      <IconButton
        icon={Minus}
        tone="neutral"
        size="sm"
        disabled={!canDecrease}
        accessibilityLabel="Kurangi"
        onPress={() => onChange(value - step)}
      />
      <AppText variant="label" tabular className="min-w-28 text-center">
        {formatIDR(value)}
      </AppText>
      <IconButton
        icon={Plus}
        tone="neutral"
        size="sm"
        disabled={!canIncrease}
        accessibilityLabel="Tambah"
        onPress={() => onChange(value + step)}
      />
    </View>
  );
}
