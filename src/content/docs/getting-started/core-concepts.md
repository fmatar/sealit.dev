---
title: Core Concepts
description: Understand Sealit's four constitutional invariants, single-path docs-only vs code gates, and the PR sealing lifecycle.
---

Sealit separates software delivery into two distinct concerns: **Alignment** (are we building the right thing within architectural boundaries?) and **Proof** (did this exact commit pass measured tests, coverage, mutation, and review?).

## The 4 Constitutional Invariants

### Invariant 1 — Protected-Branch Git Flow & Session Isolation
Direct commits, merges, or pushes to `main`, `master`, or `develop` are blocked by local Git hooks and CI. Every commit requires an active session in `.agent/.sealit-session.json` matching the current branch (started via `sealit begin --checkout` or `--worktree`). Feature/fix/chore PRs target `develop` (or `main` on trunk-only repos); releases to `main` originate exclusively from `develop`.

### Invariant 2 — Single-Path Measured Gate
There is exactly one verification entry point: `sealit gate`.
- **`docs-only` mode**: If every changed file is documentation/Markdown, the gate verifies spec/ADR alignment and secret scanning without wasting minutes on full build/mutation runs.
- **`code` mode**: Runs spec/ADR drift, concentric architecture ring checks, diff secret scanning, lint, build, unit tests, diff line coverage, and diff-scoped mutation testing on changed hunks.

The result is stamped into `.agent/.sealit-session.json` bound to `headSha`, `baseSha`, and `treeSha`. Changing a single byte of code invalidates the gate stamp.

### Invariant 3 — Spec, Dependency & Architecture Alignment
Mutations to governance-sensitive paths trigger `sealit drift`:
- `PRODUCT.md`, `docs/PRD.md`, `docs/SRS.md`, `docs/specs/*.md`
- CI workflows, `.agent/scripts/*`, and optional layer-boundary policies
- Dependency manifests (`package.json`, `Cargo.toml`, `go.mod`, `pyproject.toml`, etc.)
- Schemas and OpenAPI contracts (`*.schema.json`, `openapi.yaml`)

Drifted branches fail `sealit gate` until a human creates and cryptographically signs an ADR (`sealit adr create` → `sealit adr decide --status approve`, signed via OpenSSH `sealit-adr` namespace or `HMAC-SHA256` so an agent cannot forge approval by editing `status: accepted` in Markdown). ADR IDs use collision-free `ADR-YYYYMMDD-<hex6>` identifiers so parallel branches never collide.

### Invariant 4 — Shell-Free Execution
Every command configured in `.agent/sealit-config.json` is parsed into an argument vector and executed via `child_process.execFileSync` with `shell: false`. Shell metacharacters (`;`, `&&`, `|`, `` ` ``, `$()`) are rejected at config validation time.

## The 5-Stage Pull Request Lifecycle

1. **Isolate** (`sealit begin --checkout` or `--worktree <dir>`) — Opens a tracked session on a fresh branch.
2. **Align** (`sealit drift` / `sealit adr`) — Ensures spec, dependency, contract, and ring changes are backed by an accepted ADR.
3. **Measure** (`sealit gate`) — Evaluates diff coverage, diff mutation, lint, build, rings, and secrets on changed hunks.
4. **Review & Seal** (`sealit review plan` → `sealit review record --verdict approve --commit`) — Audits Spec Fidelity and Architecture/Security, then writes a signed `SSHSIG` or `HMAC-SHA256` receipt into `docs/audit/records/YYYY/MM/<id>.json` (or legacy `docs/AUDIT_CHAIN.jsonl`).
5. **Verify in CI** (`sealit guard verify`) — Extracts `.agent/scripts` and `.agent/allowed_signers` from `origin/<base>` and validates the receipt **before** installing dependencies or executing PR code.
