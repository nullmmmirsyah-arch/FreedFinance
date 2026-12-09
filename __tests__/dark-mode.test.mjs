import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";

const COMPONENTS = join(process.cwd(), "src", "components", "ui");

function read(name) {
  return readFileSync(join(COMPONENTS, name), "utf8");
}

test("soft highlight borders keep a dark partner", () => {
  const offenders = ["Card.tsx", "StatusBanner.tsx"].filter((file) => {
    const source = read(file);
    const classes = [...source.matchAll(/'([^']*)'/g)].map((match) => match[1]);

    return classes.some(
      (value) =>
        /border-(primary-sage|warning)\/30/.test(value) &&
        !value.includes("dark:"),
    );
  });

  assert.deepEqual(offenders, []);
});

test("pill labels never wrap inside the shape", () => {
  for (const file of ["Chip.tsx", "Badge.tsx"]) {
    assert.match(
      read(file),
      /numberOfLines=\{1\}/,
      `${file} needs numberOfLines`,
    );
  }
});

test("bottom navigation labels never wrap", () => {
  assert.match(read("BottomNavBar.tsx"), /numberOfLines=\{1\}/);
});
