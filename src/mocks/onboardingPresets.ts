import type { ObligationPreset } from "./types.ts";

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
