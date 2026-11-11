import { View } from "react-native";

const TONES = {
  safe: "bg-primary dark:bg-primary-dark",
  warning: "bg-warning dark:bg-warning-dark",
} as const;

export type ProgressBarTone = keyof typeof TONES;

export type ProgressBarProps = {
  value: number;
  tone?: ProgressBarTone;
  className?: string;
};

export function ProgressBar({
  value,
  tone = "safe",
  className,
}: ProgressBarProps) {
  const clamped = Math.min(100, Math.max(0, value));

  return (
    <View
      accessibilityRole="progressbar"
      accessibilityValue={{ min: 0, max: 100, now: clamped }}
      className={[
        "h-2.5 w-full overflow-hidden rounded-full bg-primary-container dark:bg-primary-container-dark",
        className,
      ]
        .filter(Boolean)
        .join(" ")}
    >
      <View
        className={["h-full rounded-full", TONES[tone]].join(" ")}
        style={{ width: `${clamped}%` }}
      />
    </View>
  );
}
