import { Pressable, Text, View } from "react-native";

export type SegmentedOption = {
  value: string;
  label: string;
};

export type SegmentedControlProps = {
  options: readonly SegmentedOption[];
  value: string;
  onChange: (value: string) => void;
  className?: string;
};

export function SegmentedControl({
  options,
  value,
  onChange,
  className,
}: SegmentedControlProps) {
  return (
    <View
      className={[
        "flex-row rounded-full bg-surface p-1 dark:bg-surface-dark",
        className,
      ]
        .filter(Boolean)
        .join(" ")}
    >
      {options.map((option) => {
        const isSelected = option.value === value;

        return (
          <Pressable
            key={option.value}
            accessibilityRole="button"
            accessibilityState={{ selected: isSelected }}
            onPress={() => onChange(option.value)}
            className={[
              "flex-1 items-center rounded-full px-4 py-2",
              isSelected ? "bg-primary dark:bg-primary-dark" : null,
            ]
              .filter(Boolean)
              .join(" ")}
          >
            <Text
              className={[
                "font-nunito-semibold text-sm",
                isSelected
                  ? "text-primary-foreground dark:text-primary-foreground-dark"
                  : "text-muted dark:text-muted-dark",
              ]
                .filter(Boolean)
                .join(" ")}
            >
              {option.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}
