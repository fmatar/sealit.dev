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

### 3. Receipt Replay, Stale-Branch Squash Attacks & Evil Merges
- **Attack**: Replaying an old valid receipt onto a new branch, dropping concurrent base-branch commits during a single-parent squash merge, smuggling unreviewed files into a 2-parent merge commit, deleting or rewriting historical `docs/audit/records/**` files, or replaying an archived receipt.
- **Defense**:
  - Receipts bind `headSha`, `baseSha`, `treeSha`, `treeDelta`, `branch`, `baseBranch`, `specHash`, `adrHashes`, and measured scores.
  - Single-parent squash verification reconstructs the exact sealed tree (`baseSha` + `treeDelta` == `treeSha`) and verifies a clean 3-way blob merge against the squash parent, rejecting any squash commit that drops concurrent base-branch files.
  - Both 2-parent merges and per-record audit directories enforce append-only historical record preservation and recursive `EPOCH_CHECKPOINT` replay defense.

### 3b. Unapproved ADR Forgery by Local Agents
- **Attack**: An AI coding agent edits `status: accepted` directly in `docs/adr/ADR-*.md` (or mutates `files:` / body prose after approval) to bypass `INV-03` spec, dependency, workflow, or ring drift.
- **Defense**: `sealit adr decide --status approve` signs the canonical ADR frontmatter + body SHA-256 under the domain-separated `sealit-adr` OpenSSH namespace (or `HMAC-SHA256`), verified against the protected base branch's `.agent/allowed_signers` in `sealit drift`, `sealit gate`, and pre-install CI `guard verify`.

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

## Trust-Boundary Comparison Matrix

| Mode | CI Secret Needed | Stops Stale / Faked Test Claims | Stops PR Verifier Tampering | Stops Same-Shell Agent Self-Signing |
| :--- | :---: | :---: | :---: | :---: |
| **Advisory Rules Only (`CLAUDE.md` / `AGENTS.md`)** | None | No | No | No |
| **Fallback `HMAC-SHA256` (`sealit init --hmac`)** | `SEALIT_RECEIPT_KEY` | **Yes** | **Yes** | No (local process can read `.agent/.receipt-key`) |
| **Software `SSHSIG` (`sealit init` w/ unencrypted SSH key)** | **None (`0`)** | **Yes** | **Yes** | No (local shell can invoke unencrypted key) |
| **Hardware / TouchID `SSHSIG` (`sk-ssh-ed25519`, Secretive, `ssh-add -c`)** | **None (`0`)** | **Yes** | **Yes** | **Yes (requires physical human touch)** |

## Supply-Chain & Skill Verification

Sealit enforces the same zero-trust standards on its own published package and agent skills that it enforces on consumer repositories:

- **Zero runtime npm dependencies**: `@sealit/cli` ships as 19 auditable ESM modules under `.agent/scripts/` (`<= 850` LOC each) with an empty runtime `dependencies` graph.
- **OIDC Trusted Publishing & npm Provenance**: Production releases publish exclusively from `refs/heads/main` via GitHub OIDC Trusted Publisher (`npm publish --access public --provenance`) with zero long-lived `NPM_TOKEN` secrets.
- **40-char Commit-SHA Pinned Workflows & Lockfile-Hashed Caches**: Every generated and repository GitHub Action `uses:` directive is pinned to a full 40-character commit SHA, and Stryker incremental caches are keyed on lockfile digests (`hashFiles(...)`) and restored strictly *after* pre-install receipt verification.
- **Skill Security Audits (`0/100 SAFE`)**: All 6 canonical skills (`.agent/skills/sealit*`) are continuously verified by `sealit skill-audit` (frontmatter schema, line budgets, `npx` allowlist, cross-skill isolation) and score **`0/100` (`SAFE`)** under **NVIDIA SkillSpector**.

## Honest Scope Boundaries

- **Hardware-backed `SSHSIG` vs. unencrypted software SSH keys**: An AI agent running in your local shell can invoke an unencrypted software SSH key without human interaction. For untrusted-agent threat models, pair `SSHSIG` mode with a hardware-backed FIDO2 key (`sk-ssh-ed25519@openssh.com` / `sk-ecdsa-*`), TouchID / Secretive, or `ssh-add -c` (`sealit doctor` emits an explicit advisory when only software keys are present in `.agent/allowed_signers`).
- **Fallback `HMAC-SHA256` mode (`--hmac`)**: Because `.agent/.receipt-key` lives on the developer workstation, `--hmac` mode protects against accidental agent shortcuts, stale claims, and CI tampering — **not** a malicious local process reading `.agent/.receipt-key`.
