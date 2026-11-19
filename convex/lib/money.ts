export type Cents = number;

export type ObligationUnit = "week" | "month" | "year";

export type Rhythm = {
  amountCents: Cents;
  intervalUnit: ObligationUnit;
  intervalCount: number;
};

// Batas penyimpanan: nilai uang di database tidak boleh melebihi 10^12 sen.
export const MAX_CENTS = 1_000_000_000_000;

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

export function assertCents(cents: number): void {
  if (!Number.isInteger(cents)) {
    throw new RangeError("Money must be an integer number of cents.");
  }

  if (Math.abs(cents) > MAX_CENTS) {
    throw new RangeError(
      `Money exceeds the supported storage bound of ${MAX_CENTS} cents.`,
    );
  }
}

export function assertNonNegativeCents(cents: number): void {
  if (cents < 0) {
    throw new RangeError("Nominal tidak boleh negatif.");
  }

  assertCents(cents);
}

/**
 * Validasi ritme untuk rumus. Tidak memakai batas `MAX_CENTS` karena
 * `monthlyEquivalentCents` murni aritmetika atas isian pengguna — nominal
 * besar tetap harus dihitung eksak (lihat test "very large amounts").
 */
function assertRhythm(rhythm: Rhythm): void {
  if (!Number.isInteger(rhythm.amountCents)) {
    throw new RangeError("Money must be an integer number of cents.");
  }

  if (rhythm.amountCents < 0) {
    throw new RangeError("Nominal kewajiban tidak boleh negatif.");
  }

  assertInterval(rhythm.intervalUnit, rhythm.intervalCount);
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
export function monthlyEquivalentCents(rhythm: Rhythm): Cents {
  assertRhythm(rhythm);

  // Aritmetika integer murni: pembagian float bisa membulatkan 1 sen ke bawah
  // pada nominal sangat besar, padahal ekuivalen tidak boleh ditaksir rendah.
  const numerator =
    BigInt(rhythm.amountCents) * BigInt(PAYMENTS_PER_YEAR[rhythm.intervalUnit]);
  const denominator = BigInt(12 * rhythm.intervalCount);
  const whole = numerator / denominator;
  const remainder = numerator % denominator;

  return Number(
    remainder === BigInt(0) ? whole : whole + BigInt(1),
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

export function sumObligations(rhythms: Rhythm[]): Cents {
  return rhythms.reduce(
    (total, rhythm) => total + monthlyEquivalentCents(rhythm),
    0,
  );
}

export function calculateFreeSpending(input: {
  incomeCents: Cents;
  savingsCents: Cents;
  obligations: Rhythm[];
}): Cents {
  assertCents(input.incomeCents);
  assertCents(input.savingsCents);
  return (
    input.incomeCents - sumObligations(input.obligations) - input.savingsCents
  );
}
