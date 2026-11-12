function assertCents(cents: number): void {
  if (!Number.isInteger(cents)) {
    throw new RangeError("Money must be an integer number of cents.");
  }
}

function groupThousands(value: number): string {
  return value.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ".");
}

export function formatIDR(cents: number): string {
  assertCents(cents);

  const sign = cents < 0 ? "-" : "";
  const rupiah = Math.trunc(Math.abs(cents) / 100);

  return `${sign}Rp ${groupThousands(rupiah)}`;
}

export function formatIDRInput(cents: number): string {
  return formatIDR(cents);
}

function formatCompactUnit(tenths: number, unit: "rb" | "jt"): string {
  const whole = Math.trunc(tenths / 10);
  const fraction = tenths % 10;

  return fraction === 0
    ? `${groupThousands(whole)}${unit}`
    : `${groupThousands(whole)},${fraction}${unit}`;
}

export function formatIDRCompact(cents: number): string {
  assertCents(cents);

  const sign = cents < 0 ? "-" : "";
  const rupiah = Math.trunc(Math.abs(cents) / 100);

  if (rupiah < 1_000) {
    return `${sign}Rp ${groupThousands(rupiah)}`;
  }

  if (rupiah < 1_000_000) {
    return `${sign}Rp ${formatCompactUnit(Math.trunc(rupiah / 100), "rb")}`;
  }

  return `${sign}Rp ${formatCompactUnit(Math.trunc(rupiah / 100_000), "jt")}`;
}

export function parseIDRToCents(input: string): number {
  const digits = input.replace(/\D/g, "");

  if (digits === "") {
    return 0;
  }

  return Number.parseInt(digits, 10) * 100;
}
