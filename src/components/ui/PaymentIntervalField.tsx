import { useState } from "react";
import { View } from "react-native";

import {
  parseIntervalCount,
  sanitizeIntervalInput,
} from "@/utils/intervalInput";
import type { Cents, ObligationUnit } from "../../../convex/lib/money";
import { formatIDR } from "@/utils/currency";

import { AppText } from "./AppText";
import { Chip } from "./Chip";
import { Input } from "./Input";

const UNIT_OPTIONS: readonly { value: ObligationUnit; label: string }[] = [
  { value: "week", label: "Pekan" },
  { value: "month", label: "Bulan" },
  { value: "year", label: "Tahun" },
];

export type PaymentIntervalFieldProps = {
  unit: ObligationUnit;
  count: number;
  monthlyEquivalentCents: Cents;
  onChange: (unit: ObligationUnit, count: number) => void;
  className?: string;
};

export function PaymentIntervalField({
  unit,
  count,
  monthlyEquivalentCents,
  onChange,
  className,
}: PaymentIntervalFieldProps) {
  // `text` adalah draft yang bisa berisi input belum valid ("0", "13").
  // `syncedCount` menandai nilai count terakhir yang sudah tercermin di draft,
  // sehingga perubahan dari luar (mis. anggota lain) bisa diselaraskan saat
  // render tanpa menimpa ketikan yang sedang berlangsung.
  const [text, setText] = useState(String(count));
  const [syncedCount, setSyncedCount] = useState(count);

  if (count !== syncedCount) {
    setSyncedCount(count);
    setText(String(count));
  }

  function handleChangeText(next: string): void {
    const digits = sanitizeIntervalInput(next);
    setText(digits);

    const parsed = parseIntervalCount(digits);

    if (parsed !== null) {
      setSyncedCount(parsed);
      onChange(unit, parsed);
    }
  }

  function handleUnitChange(nextUnit: ObligationUnit): void {
    setText(String(count));
    onChange(nextUnit, count);
  }

  return (
    <View className={["gap-3", className].filter(Boolean).join(" ")}>
      <View className="gap-2">
        <AppText variant="label">Ritme pembayaran</AppText>

        <Input
          keyboardType="number-pad"
          value={text}
          onChangeText={handleChangeText}
          error={
            parseIntervalCount(text) === null ? "Isi angka 1–12" : undefined
          }
        />

        <View className="flex-row flex-wrap gap-2">
          {UNIT_OPTIONS.map((option) => (
            <Chip
              key={option.value}
              tone="subtle"
              selected={option.value === unit}
              onPress={() => handleUnitChange(option.value)}
            >
              {option.label}
            </Chip>
          ))}
        </View>
      </View>

      <AppText variant="caption" tone="muted" tabular>
        ≈ {formatIDR(monthlyEquivalentCents)} / bulan
      </AppText>
    </View>
  );
}
