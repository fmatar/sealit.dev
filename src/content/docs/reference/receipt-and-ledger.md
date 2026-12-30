---
title: Receipt & Ledger Format
description: Per-record docs/audit/records/ schema, v0.2.0 Stage 7 receipt fields (baseSha + treeDelta), signed ADR frontmatter, and legacy JSONL hash chain.
---

Sealit `v0.2.0+` writes governance and merge proofs as conflict-free standalone JSON files under **`docs/audit/records/YYYY/MM/<ts>-<id>.json`** (while continuing to verify legacy `docs/AUDIT_CHAIN.jsonl` hash chains and frozen `EPOCH_CHECKPOINT` archives).

## Standalone Per-Record Envelope (`docs/audit/records/YYYY/MM/*.json`)

Every per-record file has a checked `version` (`"0.2.0"`) and self-verifying `recordHash`:

```json
{
  "version": "0.2.0",
  "id": "20261229T021455Z-stage-7-gate-receipt-signed-44b90e12",
  "timestamp": "2026-12-29T02:14:55.104Z",
  "event": "STAGE_7_GATE_RECEIPT_SIGNED",
  "metadata": { "...": "..." },
  "recordHash": "d4e5f6...64-hex-chars..."
}
```

`recordHash` is `SHA-256(stableJson({ version, id, timestamp, event, metadata }))`. Modifying, deleting, symlinking, or placing unexpected files inside `docs/audit/records/` fails `sealit verify` and `sealit drift` closed.

## Stage 7 Gate Receipt Payload (`metadata`)

When `event` is `"STAGE_7_GATE_RECEIPT_SIGNED"`, `metadata` contains the signed receipt payload plus `signature`:

| Field | Type | Description |
| :--- | :--- | :--- |
| `receiptId` | `string` | Deterministic ID (`GATE-RECEIPT-<issue>-<head8>`) |
| `version` | `string` | Checked receipt schema version (`"0.2.0"`, backward-compatible with `"0.1.0"`) |
| `issueId` | `string \| number` | Issue or local ticket ID (`L-31` or `180`) |
| `branch` | `string` | Source branch bound to this receipt |
| `baseBranch` | `string \| null` | Target base branch measured against |
| `baseSha` | `string \| null` | Exact 40-char merge-base commit SHA on `baseBranch` at gate measurement time |
| `headSha` | `string` | 40-char Git commit SHA verified by `sealit gate` |
| `treeSha` | `string` | Content tree hash (excluding audit artifacts) |
| `treeDelta` | `Record<string, string \| null>` | Non-audit blob mode+OID delta from `baseSha -> headSha` (`null` for deletions), enabling stale-branch squash verification even after PR branch deletion |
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

## Cryptographically Signed ADR Frontmatter (`docs/adr/ADR-*.md`)

`sealit adr decide --id <ADR> --status approve` signs the canonical ADR header (`id`, `title`, `scope`, `status`, `ticket`, `supersedes`, `files`, `decidedBy`, `decidedAt`, `decisionReason`) plus a SHA-256 digest of the Markdown body under the domain-separated **`sealit-adr`** namespace (or `HMAC-SHA256`):

```yaml
status: accepted
decidedBy: "@alice"
decidedAt: 2026-12-29T02:01:06.341Z
decisionReason: "Approved Redis rate-limit store"
decisionAlg: SSHSIG
decisionPrincipal: "@alice"
decisionKeyId: "e5d5d6bb23fb7629"
decisionSig: "LS0tLS1CRUdJTiBTU0ggU0lHTkFUVVJFLS0tLS0K..."
```

Editing `status: accepted`, `files:`, `scope:`, or the ADR body by hand invalidates `decisionSig` and fails `sealit drift` and pre-install CI receipt verification.

## Legacy JSONL Hash Chain & `EPOCH_CHECKPOINT` (`docs/AUDIT_CHAIN.jsonl`)

Repositories initialized before `v0.2.0` (or migrated via `sealit audit migrate --write`) store hash-linked JSONL lines in `docs/AUDIT_CHAIN.jsonl`, with optional `EPOCH_CHECKPOINT` genesis records (`frozen: true` after migration to `docs/audit/records/`):

```json
{
  "version": "0.2.0",
  "index": 0,
  "timestamp": "2026-12-29T02:00:00.000Z",
  "event": "EPOCH_CHECKPOINT",
  "metadata": {
    "archivedFile": "docs/audit-archive/AUDIT_CHAIN-20261229-020000-a1b2c3d4.jsonl",
    "archivedRecordsCount": 93,
    "archivedGateReceiptsCount": 48,
    "archivedRootHash": "a1b2c3d4...",
    "archivedChainSha256": "9f8e7d6c...",
    "frozen": true
  },
  "previousHash": "0000000000000000000000000000000000000000000000000000000000000000",
  "currentHash": "778899aa..."
}
```

## Multi-Topology Verification

`sealit verify` verifies receipts cleanly across all Git merge strategies:
- **Exact `HEAD` or post-receipt audit-only commits**: Matches `headSha` directly when only audit record artifacts were committed after sealing.
- **Same-base & Stale-branch Squash merges (`1`-parent)**: Reconstructs the sealed tree from `receipt.baseSha` + `receipt.treeDelta` (verifying its hash equals `receipt.treeSha`) and validates a clean 3-way blob merge `(baseSha, squashParent, reconstructedSealedTree) == squashCommit`, working even after `develop` advances and the PR branch is deleted while blocking concurrent base-file drop attacks.
- **2-parent `--no-ff` merges**: Verifies the merge commit's second parent carries the sealed receipt AND performs a clean 3-way tree check to reject "evil merges" that smuggle unreviewed changes into the merge commit itself.
