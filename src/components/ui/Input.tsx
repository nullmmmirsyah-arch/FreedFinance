import type { LucideIcon } from "lucide-react-native";
import type { ReactNode } from "react";
import { TextInput, View, type TextInputProps } from "react-native";

import { useThemeColors } from "@/hooks/useThemeColors";
import { formatIDRInput, parseIDRToCents } from "@/utils/currency";

import { AppText } from "./AppText";

type SharedProps = Omit<TextInputProps, "value" | "onChangeText"> & {
  label?: string;
  hint?: string;
  error?: string;
  leadingIcon?: LucideIcon;
};

export type TextInputFieldProps = SharedProps & {
  variant?: "text";
  value: string;
  onChangeText: (text: string) => void;
};

export type AmountInputFieldProps = SharedProps & {
  variant: "amount";
  value: number;
  onValueChange: (cents: number) => void;
};

export type InputProps = TextInputFieldProps | AmountInputFieldProps;

const INPUT_CLASSES =
  "flex-1 font-nunito text-base text-foreground dark:text-foreground-dark";

type FieldProps = {
  label?: string;
  hint?: string;
  error?: string;
  leadingIcon?: LucideIcon;
  className?: string;
  children: ReactNode;
};

function Field({
  label,
  hint,
  error,
  leadingIcon: LeadingIcon,
  className,
  children,
}: FieldProps) {
  const colors = useThemeColors();
  const hasError = Boolean(error);
  const message = error ?? hint;
  const containerClasses = [
    "flex-row items-center gap-2 rounded-xl border bg-surface-elevated px-4 py-3 dark:bg-surface-elevated-dark",
    hasError
      ? "border-danger dark:border-danger-dark"
      : "border-border dark:border-border-dark",
    className,
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <View className="gap-1.5">
      {label ? <AppText variant="label">{label}</AppText> : null}
      <View className={containerClasses}>
        {LeadingIcon ? (
          <LeadingIcon color={colors.muted} size={18} strokeWidth={2.2} />
        ) : null}
        {children}
      </View>
      {message ? (
        <AppText variant="caption" tone={hasError ? "warning" : "muted"}>
          {message}
        </AppText>
      ) : null}
    </View>
  );
}

function TextField({
  label,
  hint,
  error,
  leadingIcon,
  className,
  variant: _variant,
  ...rest
}: TextInputFieldProps) {
  const colors = useThemeColors();

  return (
    <Field
      label={label}
      hint={hint}
      error={error}
      leadingIcon={leadingIcon}
      className={className}
    >
      <TextInput
        className={INPUT_CLASSES}
        placeholderTextColor={colors.muted}
        {...rest}
      />
    </Field>
  );
}

function AmountField({
  label,
  hint,
  error,
  leadingIcon,
  className,
  variant: _variant,
  value,
  onValueChange,
  ...rest
}: AmountInputFieldProps) {
  const colors = useThemeColors();

  return (
    <Field
      label={label}
      hint={hint}
      error={error}
      leadingIcon={leadingIcon}
      className={className}
    >
      <TextInput
        className={`${INPUT_CLASSES} tabular-nums`}
        keyboardType="number-pad"
        value={formatIDRInput(value)}
        onChangeText={(text) => onValueChange(parseIDRToCents(text))}
        placeholderTextColor={colors.muted}
        {...rest}
      />
    </Field>
  );
}

export function Input(props: InputProps) {
  return props.variant === "amount" ? (
    <AmountField {...props} />
  ) : (
    <TextField {...props} />
  );
}
