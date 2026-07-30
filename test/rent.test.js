// Checked against `solana rent <bytes>` output, so the constants are pinned to observed reality
// rather than to a formula someone remembered.
import { test } from "node:test";
import assert from "node:assert/strict";
import { rentExemptLamports, rentExemptSol, programDeployCost } from "../rent.js";

test("matches `solana rent` for three independently measured sizes", () => {
  // Each of these was read off the CLI, not derived from the formula under test.
  assert.equal(rentExemptSol(269440).toFixed(8), "1.87619328");
  assert.equal(rentExemptSol(166984).toFixed(8), "1.16309952");
  assert.equal(rentExemptSol(36).toFixed(8), "0.00114144");
});

test("the 128-byte overhead means an empty account is NOT free", () => {
  assert.equal(rentExemptLamports(0), 128 * 3480 * 2);
  assert.ok(rentExemptLamports(0) > 0);
});

test("cost is linear in size, with the overhead as a constant offset", () => {
  const a = rentExemptLamports(1000);
  const b = rentExemptLamports(2000);
  assert.equal(b - a, 1000 * 3480 * 2);
});

test("a program deploy pays rent on the program account AND the data account", () => {
  const c = programDeployCost(100_000);
  assert.equal(c.total, c.programAccount + c.programData);
  // Budgeting only the bytecode under-counts, which is the mistake this exists to prevent.
  assert.ok(c.total > c.programData);
});

test("rejects nonsense sizes rather than returning a plausible number", () => {
  assert.throws(() => rentExemptLamports(-1), TypeError);
  assert.throws(() => rentExemptLamports(1.5), TypeError);
  assert.throws(() => rentExemptLamports("100"), TypeError);
});
