import test from "node:test";
import assert from "node:assert/strict";
import { pythonItem } from "../resources/assessment-policy";

// Independently calculated semantic regression cases, not a held-out expert
// calibration set. These cannot enable grading for other topics or policies.
const cases = [
  ["values and types", 0, false, "2"],
  ["values and types", 0, true, "4"],
  ["values and types", 34, false, "8"],
  ["values and types", 34, true, "14"],
  ["control flow", 8, false, "6"],
  ["control flow", 8, true, "3"],
  ["control flow", 104, false, "36"],
  ["control flow", 104, true, "8"],
  ["collections", 1, false, "3"],
  ["collections", 1, true, "3"],
  ["collections", 34, false, "3"],
  ["collections", 34, true, "8"],
  ["functions", 8, false, "6"],
  ["functions", 8, true, "4"],
  ["functions", 104, false, "14"],
  ["functions", 104, true, "9"],
] as const;

test("basic Python policy matches independent normal/remedial semantic cases", () => {
  for (const [subtopic, seed, remedial, expected] of cases) {
    const item = pythonItem(subtopic, seed, remedial);
    assert.equal(
      item.options[item.correct],
      expected,
      `${subtopic}, seed=${seed}, remedial=${remedial}`,
    );
    assert.equal(new Set(item.options).size, 3);
    assert(item.options.filter((o) => o === expected).length === 1);
    assert.equal(item.generator, "python-symbolic-v1");
  }
  assert.throws(() => pythonItem("frameworks", 1, false), /Outside basic/);
});
