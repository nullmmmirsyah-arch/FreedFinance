import assert from "node:assert/strict";
import { mkdtempSync, mkdirSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";

import { checkProject, findViolations } from "../scripts/check-design.mjs";

test("detects hex literal (R3)", () => {
  const violations = findViolations(`const s = { color: '#ff0000' };`);

  assert.equal(violations[0].rule, "R3");
});

test("detects arbitrary color class (R4)", () => {
  const violations = findViolations(`<View className="bg-[#fff000]" />`);

  assert.equal(violations[0].rule, "R4");
});

test("detects StyleSheet.create (R5)", () => {
  const violations = findViolations(
    `const s = StyleSheet.create({ a: { flex: 1 } });`,
  );

  assert.equal(violations[0].rule, "R5");
});

test("clean file has no violations", () => {
  assert.deepEqual(
    findViolations(`<View className="bg-surface dark:bg-surface-dark" />`),
    [],
  );
});

function checkDesignColors() {
  return `@theme {
  --color-background: #ffffff;
  --color-background-dark: #0f172a;
  --color-primary: #48714f;
  --color-primary-dark: #6ee7b7;
}
`;
}

function checkThemeColors({ quote = '"', overrides = {}, extra = "" } = {}) {
  const q = quote;
  const entry = (key, light, dark) =>
    `${key}: { light: ${q}${light}${q}, dark: ${q}${dark}${q} },`;
  const values = {
    background: ["#FFFFFF", "#0F172A"],
    primary: ["#48714F", "#6EE7B7"],
    ...overrides,
  };

  const body = Object.entries(values)
    .map(([key, [light, dark]]) => `  ${entry(key, light, dark)}`)
    .join("\n");

  return `export const colors = {\n${body}\n${extra}} as const;\n`;
}

function makeProject({ css, theme }) {
  const root = mkdtempSync(join(tmpdir(), "ff-design-guard-"));
  writeFileSync(join(root, "global.css"), css);
  mkdirSync(join(root, "src", "constants"), { recursive: true });
  writeFileSync(join(root, "src", "constants", "theme.ts"), theme);

  return root;
}

test("clean project with double quotes has no violations", () => {
  const root = makeProject({
    css: checkDesignColors(),
    theme: checkThemeColors(),
  });

  assert.deepEqual(checkProject(root), []);
});

test("clean project with single quotes has no violations", () => {
  const root = makeProject({
    css: checkDesignColors(),
    theme: checkThemeColors({ quote: "'" }),
  });

  assert.deepEqual(checkProject(root), []);
});

test("detects drifted light hex in theme.ts (R1)", () => {
  const root = makeProject({
    css: checkDesignColors(),
    theme: checkThemeColors({
      overrides: { background: ["#000000", "#0F172A"] },
    }),
  });

  const rules = checkProject(root).map((violation) => violation.rule);

  assert.ok(rules.includes("R1"));
});

test("detects swapped light and dark values (R1)", () => {
  const root = makeProject({
    css: checkDesignColors(),
    theme: checkThemeColors({
      overrides: { primary: ["#6EE7B7", "#48714F"] },
    }),
  });

  const rules = checkProject(root).map((violation) => violation.rule);

  assert.ok(rules.includes("R1"));
});

test("detects token missing from global.css (R2)", () => {
  const root = makeProject({
    css: checkDesignColors(),
    theme: checkThemeColors({
      overrides: { muted: ["#5B6B82", "#94A3B8"] },
    }),
  });

  const violations = checkProject(root);

  assert.ok(
    violations.some((v) => v.rule === "R2" && v.message.includes("muted")),
  );
});

test("detects token missing from theme.ts (R2)", () => {
  const noAccent = `@theme {
  --color-background: #ffffff;
  --color-background-dark: #0f172a;
  --color-primary: #48714f;
  --color-primary-dark: #6ee7b7;
  --color-accent: #fff6e0;
  --color-accent-dark: #fde68a;
}
`;
  const root = makeProject({ css: noAccent, theme: checkThemeColors() });

  const violations = checkProject(root);

  assert.ok(
    violations.some((v) => v.rule === "R2" && v.message.includes("accent")),
  );
});
