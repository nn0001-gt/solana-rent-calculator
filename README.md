# solana-rent-calculator

Compute Solana **rent-exempt minimums** offline — no RPC call, no `solana` CLI.

```bash
node rent.js 165                 # an SPL token account
#   0.00203928 SOL  (2039280 lamports)

node rent.js 269440 --program    # a 269 KB program deploy
#   program account   0.00114144 SOL
#   program data      1.87619328 SOL
#   total             1.87733472 SOL

node rent.js                     # reference table
```

## The formula

```
lamports = (128 + size) * 3480 * 2
```

- `128` — `ACCOUNT_STORAGE_OVERHEAD`, charged for the account's own metadata
- `3480` — `LAMPORTS_PER_BYTE_YEAR`
- `2` — `EXEMPTION_THRESHOLD`, the years of rent held to become exempt

## Two things that catch people out

**A zero-length account is not free.** The 128-byte overhead is always charged, so an empty
account still costs 0.00089088 SOL.

**A program deploy pays rent on two accounts, not one.** The bytecode lives in a ProgramData
account, but there is also a 36-byte program account. Budgeting only the bytecode under-counts —
which is exactly how you end up with a deploy that runs out of funds partway through. `--program`
reports both.

**Rent is not a fee.** It stays in the account and is recoverable by closing it (`solana program
close` for programs). A 400 KB program locks up ~2.8 SOL; it does not spend it.

## Why offline

`solana rent <bytes>` needs a reachable cluster. This is a pure function of size, so budgeting a
deploy — or writing a test that asserts an expected cost — should not depend on the network being
up or on which cluster you happen to be pointed at.

## Accuracy

The tests pin the output against three sizes read off `solana rent` directly, rather than against
the formula they are testing. If Solana's rent parameters ever change, those assertions fail rather
than silently agreeing with a stale constant.

```bash
npm test
```

## License

MIT
