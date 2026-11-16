import type {
  Cents,
  Obligation,
  ObligationUnit,
  OnboardingDraft,
} from "./types.ts";

export const MIN_INTERVAL_COUNT = 1;
export const MAX_INTERVAL_COUNT = 12;

// Konvensi setahun: 52 pekan, 12 bulan, 1 tahun.
const PAYMENTS_PER_YEAR: Record<ObligationUnit, number> = {
  week: 52,
  month: 12,
  year: 1,
};

const INTERVAL_NOUNS: Record<ObligationUnit, string> = {
  week: "pekan",
  month: "bln",
  year: "tahun",
};

function assertCents(cents: number): void {
  if (!Number.isInteger(cents)) {
    throw new RangeError("Money must be an integer number of cents.");
  }
}

function assertRhythm(obligation: Obligation): void {
  assertCents(obligation.amountCents);

  if (obligation.amountCents < 0) {
    throw new RangeError("Nominal kewajiban tidak boleh negatif.");
  }

  assertInterval(obligation.intervalUnit, obligation.intervalCount);
}

export function assertInterval(unit: ObligationUnit, count: number): void {
  if (!Object.hasOwn(PAYMENTS_PER_YEAR, unit)) {
    throw new RangeError("Satuan ritme pembayaran tidak dikenal.");
  }

  if (
    !Number.isInteger(count) ||
    count < MIN_INTERVAL_COUNT ||
    count > MAX_INTERVAL_COUNT
  ) {
    throw new RangeError(
      `Interval ritme harus bilangan bulat ${MIN_INTERVAL_COUNT}-${MAX_INTERVAL_COUNT}.`,
    );
  }
}

/**
 * Ekuivalen bulanan dari nominal per pembayaran.
 * Dibulatkan ke atas supaya kewajiban tidak pernah ditaksir terlalu rendah.
 */
export function monthlyEquivalentCents(obligation: Obligation): Cents {
  assertRhythm(obligation);

  return Math.ceil(
    (obligation.amountCents * PAYMENTS_PER_YEAR[obligation.intervalUnit]) /
      (12 * obligation.intervalCount),
  );
}

export function formatIntervalShort(
  unit: ObligationUnit,
  count: number,
): string {
  assertInterval(unit, count);

  const noun = INTERVAL_NOUNS[unit];

  return count === 1 ? noun : `${count} ${noun}`;
}

/**
 * Membaca angka interval yang diketik pengguna.
 * `null` berarti isian tidak sah (kosong, 0, > 12, atau bukan bilangan utuh).
 */
export function parseIntervalCount(text: string): number | null {
  const trimmed = text.trim();

  if (!/^\d{1,2}$/.test(trimmed)) {
    return null;
  }

  const count = Number.parseInt(trimmed, 10);

  return count >= MIN_INTERVAL_COUNT && count <= MAX_INTERVAL_COUNT
    ? count
    : null;
}

export function sumObligations(obligations: Obligation[]): Cents {
  return obligations.reduce(
    (total, obligation) => total + monthlyEquivalentCents(obligation),
    0,
  );
}

export function calculateFreeSpending(draft: OnboardingDraft): Cents {
  assertCents(draft.incomeCents);
  assertCents(draft.savingsCents);
  return (
    draft.incomeCents - sumObligations(draft.obligations) - draft.savingsCents
  );
}
