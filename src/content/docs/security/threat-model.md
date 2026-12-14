---
title: Threat Model & Trust Boundaries
description: Security architecture, attacker models, and cryptographic defenses enforced by Sealit across local workstations and CI pipelines.
---

Sealit is engineered around a strict, explicit threat model: **assume PR diffs, branch scripts, and AI agent claims are untrusted until verified against the protected base branch.**

## What Sealit Defends Against

### 1. Untrusted PR Script & Verifier Tampering
- **Attack**: A PR modifies `.agent/scripts/sealit-engine.mjs`, `.agent/sealit-config.json`, or `package.json` `postinstall` scripts to bypass verification or steal CI secrets.
- **Defense**: Both GitHub Actions and GitLab CI extract `.agent/scripts` from **`origin/<base>`** via `git archive` and execute `guard verify` **before** running `npm ci`, `pip install`, `cargo`, or any PR code. Fork PRs/MRs are rejected before checkout or secret access.

### 2. CI Secret Exfiltration
- **Attack**: Untrusted PR unit tests read `process.env.SEALIT_RECEIPT_KEY` during the CI gate job and leak it or use it to forge receipts.
- **Defense**:
  - In **hardened `SSHSIG` mode**, CI needs **zero signing secrets** — only the public `.agent/allowed_signers` file committed on the base branch.
  - In **standard `HMAC-SHA256` mode**, `SEALIT_RECEIPT_KEY` is passed *only* to the pre-install verification step and explicitly scrubbed (`unset` + non-secret dummy override) before dependency installation or test execution.

### 3. Receipt Replay, Evil Merges & Cross-Branch Spoofing
- **Attack**: Replaying an old valid receipt onto a new branch, smuggling unreviewed files into a 2-parent merge commit, issuing a `docs-only` receipt against a fake `--base` branch, or replaying a receipt archived behind an `EPOCH_CHECKPOINT`.
- **Defense**:
  - Receipts bind `headSha`, `treeSha`, `branch`, `baseBranch`, `specHash`, `adrHashes`, and measured scores.
  - `verifyGateReceipt` checks for receipt signature replays across both the active ledger and recursively across all verified `EPOCH_CHECKPOINT` archive hops.
  - 2-parent merges are checked with a clean 3-way merge tree comparison to reject evil merges.

### 4. HMAC Downgrade & PR-Injected Signer Keys
- **Attack**: A PR removes `.agent/allowed_signers` to downgrade verification to HMAC, or injects its own SSH public key into `.agent/allowed_signers`.
- **Defense**: The verifier always loads `.agent/allowed_signers` from `origin/<base>` (`trustAnchorCommit`). Bootstrap from PR-branch `allowed_signers` is permitted **only** on a brand-new repository with zero prior receipts, no HMAC key, and no `EPOCH_CHECKPOINT`.

### 5. Shell Injection & Symlink Escapes
- **Attack**: Injecting shell metacharacters into `.agent/sealit-config.json` commands, or planting symlinks at `.agent/allowed_signers`, `docs/AUDIT_CHAIN.jsonl`, `.agent/skills/*`, or Stryker incremental caches to overwrite files outside the repo.
- **Defense**:
  - **Shell-free execution (Invariant 4)**: All configured commands run via `execFileSync` argument arrays with `shell: false`.
  - Path confinement (`resolveInsideRepo`, `assertNoSymlinkAncestors`, `lstatSync` symlink refusal) guards every file write, installer target, archive hop, and mutation cache path.

### 6. Accidental Secret Leaks & Case-Variant Bypass
- **Attack**: Committing `.env`, `.agent/.receipt-key`, case variants (`.Env`, `.agent/.Receipt-Key` on macOS/Windows), NUL-padded binary-disguised text files, or API keys/tokens in diffs.
- **Defense**: `scanDiffSecrets` inspects commit/worktree diffs with literal pathspecs, detects binary-disguised text files, blocks secret filenames case-insensitively, and scans added hunks for private keys, cloud credentials, tokens, and `SEALIT_RECEIPT_KEY` assignments.

## Honest Scope Boundaries

- **Standard `HMAC-SHA256` mode**: Because `.agent/.receipt-key` lives on the developer workstation, HMAC mode protects against accidental agent shortcuts, stale claims, and CI tampering — **not** a malicious local process intentionally reading `.agent/.receipt-key`. Use **`SSHSIG` mode** with a TouchID / FIDO2-SK / passphrase-protected SSH key for untrusted-agent threat models.
- **Zero runtime dependencies**: Minimizes supply-chain surface area; all 16 runtime scripts live directly under `.agent/scripts/` (`<= 850` LOC each) for full line-by-line auditability.
