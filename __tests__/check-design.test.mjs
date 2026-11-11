import assert from "node:assert/strict";
import test from "node:test";

import { findViolations } from "../scripts/check-design.mjs";

test("detects hex literal (R3)", () => {
  const violations = findViolations(`const s = { color: '#ff0000' };`);

  assert.equal(violations[0].rule, "R3");
});

test("detects arbitrary color class (R4)", () => {
  const violations = findViolations(`<View className="bg-[#fff000]" />`);

  assert.equal(violations[0].rule, "R4");
});

test("detects StyleSheet.create (R5)", () => {
  const violations = findViolations(`const s = StyleSheet.create({ a: { flex: 1 } });`);

  assert.equal(violations[0].rule, "R5");
});

test("clean file has no violations", () => {
  assert.deepEqual(
    findViolations(`<View className="bg-surface dark:bg-surface-dark" />`),
    [],
  );
});
