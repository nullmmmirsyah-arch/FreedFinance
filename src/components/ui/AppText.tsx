import { Text, type TextProps } from "react-native";

const VARIANTS = {
  display: "font-nunito-bold text-[32px] leading-[40px]",
  heading: "font-nunito-semibold text-2xl leading-8",
  title: "font-nunito-bold text-lg leading-6",
  body: "font-nunito text-base leading-6",
  label: "font-nunito-semibold text-sm leading-5",
  caption: "font-nunito-medium text-[13px] leading-[18px]",
} as const;

const TONES = {
  default: "text-foreground dark:text-foreground-dark",
  muted: "text-muted dark:text-muted-dark",
  primary: "text-primary dark:text-primary-dark",
  success: "text-success dark:text-success-dark",
  warning: "text-warning dark:text-warning-dark",
  onPrimary:
    "text-primary-foreground dark:text-primary-foreground-dark",
  accent: "text-accent-foreground dark:text-accent-foreground-dark",
} as const;

export type AppTextVariant = keyof typeof VARIANTS;
export type AppTextTone = keyof typeof TONES;

export type AppTextProps = TextProps & {
  variant?: AppTextVariant;
  tone?: AppTextTone;
  tabular?: boolean;
};

export function AppText({
  variant = "body",
  tone = "default",
  tabular = false,
  className,
  ...rest
}: AppTextProps) {
  const classes = [
    VARIANTS[variant],
    TONES[tone],
    tabular ? "tabular-nums" : null,
    className,
  ]
    .filter(Boolean)
    .join(" ");

  return <Text {...rest} className={classes} />;
}
