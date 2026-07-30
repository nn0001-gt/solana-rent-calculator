#!/usr/bin/env node
// Rent-exempt minimum for a Solana account, without an RPC round trip.
//
// Solana charges rent by account SIZE. An account holding at least the "rent-exempt minimum" is
// never collected from, which is why every real account is funded to that level. The value is a
// pure function of size:
//
//     lamports = (ACCOUNT_STORAGE_OVERHEAD + size) * LAMPORTS_PER_BYTE_YEAR * EXEMPTION_THRESHOLD
//
// The 128-byte overhead is the part people forget; it is charged for the account's own metadata, so
// a zero-length account is not free.

const ACCOUNT_STORAGE_OVERHEAD = 128;   // bytes of per-account metadata, always charged
const LAMPORTS_PER_BYTE_YEAR = 3480;
const EXEMPTION_THRESHOLD = 2;          // years of rent held to become exempt
const LAMPORTS_PER_SOL = 1_000_000_000;

/** Rent-exempt minimum, in lamports, for an account of `size` bytes. */
export function rentExemptLamports(size) {
  if (!Number.isInteger(size) || size < 0) {
    throw new TypeError(`size must be a non-negative integer, got ${size}`);
  }
  return (ACCOUNT_STORAGE_OVERHEAD + size) * LAMPORTS_PER_BYTE_YEAR * EXEMPTION_THRESHOLD;
}

/** Same value in SOL. Returned as a number for display; use lamports for arithmetic. */
export function rentExemptSol(size) {
  return rentExemptLamports(size) / LAMPORTS_PER_SOL;
}

/**
 * Deploying a program costs rent on TWO accounts: the small program account and the much larger
 * ProgramData account that holds the bytecode. Budgeting only the bytecode under-counts.
 */
export function programDeployCost(byteLength) {
  const programAccount = rentExemptLamports(36);       // a program account is 36 bytes
  const programData = rentExemptLamports(byteLength);
  return { programAccount, programData, total: programAccount + programData };
}

const TABLE = [
  [0, "empty account (overhead only)"],
  [82, "SPL token mint"],
  [165, "SPL token account"],
  [1024, "1 KB of state"],
  [10 * 1024, "10 KB of state"],
  [100 * 1024, "100 KB program"],
  [200 * 1024, "200 KB program"],
  [400 * 1024, "400 KB program"],
];

function main(argv) {
  const args = argv.slice(2);
  if (args.length === 0 || args[0] === "--table") {
    console.log("  size (bytes)        SOL          lamports   note");
    for (const [size, note] of TABLE) {
      console.log(
        `  ${String(size).padStart(12)}  ${rentExemptSol(size).toFixed(8).padStart(12)}  ` +
        `${String(rentExemptLamports(size)).padStart(14)}   ${note}`
      );
    }
    console.log("\n  usage: rent.js <bytes> [--program]");
    return;
  }
  const size = Number(args[0]);
  if (!Number.isFinite(size)) {
    console.error(`not a number: ${args[0]}`);
    process.exit(64);
  }
  if (args.includes("--program")) {
    const c = programDeployCost(size);
    console.log(`  program account   ${(c.programAccount / LAMPORTS_PER_SOL).toFixed(8)} SOL`);
    console.log(`  program data      ${(c.programData / LAMPORTS_PER_SOL).toFixed(8)} SOL`);
    console.log(`  total             ${(c.total / LAMPORTS_PER_SOL).toFixed(8)} SOL`);
    console.log(`\n  This is rent, not a fee — it stays in the accounts and is recoverable by closing them.`);
  } else {
    console.log(`  ${rentExemptSol(size).toFixed(8)} SOL  (${rentExemptLamports(size)} lamports)`);
  }
}

if (import.meta.url === `file://${process.argv[1]}`) main(process.argv);
