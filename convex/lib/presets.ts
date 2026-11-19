import type { Cents } from "./money.ts";

export type ObligationPreset = {
  id: string;
  label: string;
  amountCents: Cents;
};

// Preset kewajiban kanonik onboarding. Nominal adalah sen bulanan (integer,
// tanpa float) dan dipindahkan apa adanya dari mock store.
export const OBLIGATION_PRESETS: ObligationPreset[] = [
  { id: "listrik", label: "Listrik", amountCents: 30_000_000 },
  { id: "air", label: "Air", amountCents: 15_000_000 },
  { id: "internet", label: "Internet", amountCents: 35_000_000 },
  { id: "sewa", label: "Sewa / Kos", amountCents: 150_000_000 },
  { id: "transport", label: "Transport", amountCents: 60_000_000 },
  { id: "cicilan", label: "Cicilan", amountCents: 120_000_000 },
  { id: "dapur", label: "Belanja Dapur", amountCents: 100_000_000 },
  { id: "pendidikan", label: "Pendidikan", amountCents: 50_000_000 },
];

export function presetById(id: string): ObligationPreset | null {
  return OBLIGATION_PRESETS.find((preset) => preset.id === id) ?? null;
}
