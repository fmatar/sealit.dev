---
title: Receipt & Ledger Format
description: Exact JSONL hash-chain structure, Stage 7 receipt payload fields, EPOCH_CHECKPOINT schema, and multi-topology verification rules.
---

Sealit stores all governance and merge proofs in `docs/AUDIT_CHAIN.jsonl` — one canonical JSON object per line, linked by SHA-256 hashes from `GENESIS_HASH` (`64` zeros).

## Outer Hash-Chain Envelope

Every line in `docs/AUDIT_CHAIN.jsonl` has this exact structure:

```json
{
  "index": 142,
  "timestamp": "2026-12-14T01:42:43.252Z",
  "event": "STAGE_7_GATE_RECEIPT_SIGNED",
  "metadata": { "...": "..." },
  "previousHash": "a1b2c3...64-hex-chars...",
  "currentHash": "d4e5f6...64-hex-chars..."
}
```

`currentHash` is `SHA-256(JSON.stringify({ index, timestamp, event, metadata, previousHash }))`. Any deletion, reordering, or byte modification breaks `sealit verify --chain-only` immediately.

## Stage 7 Gate Receipt Payload (`metadata`)

When `event` is `"STAGE_7_GATE_RECEIPT_SIGNED"`, `metadata` contains the signed receipt payload plus `signature`:

| Field | Type | Description |
| :--- | :--- | :--- |
| `receiptId` | `string` | Deterministic ID (`GATE-RECEIPT-#<issue>-<head8>`) |
| `version` | `string` | Receipt schema version (`"0.1.0"`) |
| `issueId` | `string \| number` | Issue or local ticket ID (`L-25` or `180`) |
| `branch` | `string` | Source branch bound to this receipt |
| `baseBranch` | `string \| null` | Target base branch measured against |
| `headSha` | `string` | 40-char Git commit SHA verified by `sealit gate` |
| `treeSha` | `string` | Content tree hash (excluding `docs/AUDIT_CHAIN.jsonl`) enabling squash-merge verification |
| `mode` | `"code" \| "docs-only"` | Verification path taken by `sealit gate` |
| `specHash` | `string \| null` | SHA-256 digest of `PRODUCT.md` + `docs/specs/*` at verification time |
| `adrHashes` | `string \| null` | SHA-256 digest of accepted ADRs in `docs/adr/` |
| `diffCoveragePct` | `number \| null` | Measured diff line coverage percentage |
| `mutationPct` | `number \| null` | Measured diff mutation kill score percentage |
| `mutationStatus` | `string` | `measured`, `diff-no-mutated-sources`, `diff-zero-mutants`, `docs-only`, or `not-configured` |
| `peerReviewApproved` | `boolean` | Must be `true` for code merges |
| `reviewer` | `string` | Verified SSH principal (in `SSHSIG` mode) or recorded reviewer handle |
| `driftPassed` / `archPassed` | `boolean` | Confirmed spec/ADR drift & ring checks passed |
| `issuedAt` | `string` | ISO-8601 UTC timestamp |
| `signature` | `object` | `{ alg: "SSHSIG", principal, namespace: "sealit-receipt", value }` or `{ alg: "HMAC-SHA256", keyId, value }` |

## `EPOCH_CHECKPOINT` Record (`index: 0`)

Created by `sealit audit checkpoint --keep <n> --write`:

```json
{
  "index": 0,
  "timestamp": "2026-12-14T02:00:00.000Z",
  "event": "EPOCH_CHECKPOINT",
  "metadata": {
    "archivedFile": "docs/audit-archive/AUDIT_CHAIN-20261214-020000-a1b2c3d4.jsonl",
    "archivedRecordsCount": 93,
    "archivedGateReceiptsCount": 48,
    "archivedRootHash": "a1b2c3d4...",
    "archivedChainSha256": "9f8e7d6c..."
  },
  "previousHash": "0000000000000000000000000000000000000000000000000000000000000000",
  "currentHash": "778899aa..."
}
```

## Multi-Topology Verification

`sealit verify` verifies receipts cleanly across all Git merge strategies:
- **Exact `HEAD` or post-receipt audit-only commits**: Matches `headSha` directly when only `docs/AUDIT_CHAIN.jsonl` was committed after sealing.
- **Squash merges**: Recomputes `computeContentTreeSha` (excluding `docs/AUDIT_CHAIN.jsonl`) and matches `treeSha` while enforcing replay defense.
- **2-parent `--no-ff` merges**: Verifies the merge commit's second parent carries the sealed receipt AND performs a clean 3-way tree check (`git merge-tree`) to reject "evil merges" that smuggle unreviewed changes into the merge commit itself.
