---
title: Scaling the Audit Ledger
description: Handle concurrent PRs cleanly with the 3-way Git merge driver, audit reindex, and tamper-proof EPOCH_CHECKPOINT archiving.
---

Every signed Stage 7 receipt and accepted ADR is appended to `docs/AUDIT_CHAIN.jsonl` as a SHA-256 hash-linked JSONL record. As your team scales to parallel pull requests and thousands of merges, Sealit provides three built-in tools to keep the ledger conflict-free and compact without breaking cryptographic continuity.

## 1. Concurrent PRs: 3-Way Git Merge Driver

When two feature branches both append a receipt to `docs/AUDIT_CHAIN.jsonl`, standard Git line merges report a conflict because both records reference the same `previousHash`.

Sealit ships a deterministic 3-way merge driver (`sealit audit merge-driver <base> <ours> <theirs>`) that:
- Verifies neither side truncated or rewrote common ancestor history.
- Preserves the target branch prefix strictly and re-links appended records onto the updated chain head.
- Keeps every receipt signature intact (signatures sign the receipt payload, not the outer chain hash).

Register it once in `.gitattributes` and `.git/config`:

```text
# .gitattributes
docs/AUDIT_CHAIN.jsonl merge=sealit-audit
```

```bash
git config merge.sealit-audit.name "Sealit hash-chain audit ledger merge driver"
git config merge.sealit-audit.driver "node .agent/scripts/sealit-engine.mjs audit merge-driver %O %A %B"
```

## 2. Rebasing a Feature Branch: `audit reindex`

If `develop` advanced after you sealed your branch, rebase or merge `develop` and re-link your branch-local audit records cleanly:

```bash
# Dry-run preview
npx @sealit/cli audit reindex --base develop

# Apply re-linked chain
npx @sealit/cli audit reindex --base develop --write
```

`audit reindex` refuses to run if either the base branch or your local ledger truncated merge-base history.

## 3. Archiving Long Ledgers: `audit checkpoint`

After hundreds or thousands of PRs, compact `docs/AUDIT_CHAIN.jsonl` into a tamper-proof archive while keeping recent records active:

```bash
# Preview archiving everything except the most recent 50 records
npx @sealit/cli audit checkpoint --keep 50

# Write docs/audit-archive/AUDIT_CHAIN-<timestamp>-<hash>.jsonl and link via EPOCH_CHECKPOINT
npx @sealit/cli audit checkpoint --keep 50 --write
```

### How Continuity & Replay Defense Work Across Checkpoints

1. Record `0` of the compacted `docs/AUDIT_CHAIN.jsonl` becomes an `EPOCH_CHECKPOINT` genesis record storing:
   - `archivedFile` (strictly under `docs/audit-archive/*.jsonl`)
   - `archivedRecordsCount` & `archivedGateReceiptsCount`
   - `archivedRootHash` (final chain head of the archived epoch)
   - `archivedChainSha256` (exact SHA-256 digest of the archived file bytes)
2. During `sealit verify`, Sealit reads the archive directly from the **Git commit object** (never falling back to untracked disk files), validates its SHA-256 digest, chain head, record count, receipt count, and retained record timestamps.
3. **Replay protection stays intact**: `verifyGateReceipt` recursively walks verified `EPOCH_CHECKPOINT` archive hops (depth-bounded, cycle-safe, fail-closed) so an attacker can never replay an archived receipt onto a new branch.
4. **No `--keep 0` bootstrap bypass**: Even if you checkpoint with `--keep 0`, Sealit recognizes the `EPOCH_CHECKPOINT` genesis record and refuses PR-injected `.agent/allowed_signers` bootstrap.
