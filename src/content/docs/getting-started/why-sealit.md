---
title: Why Sealit?
description: Why self-reported "all tests pass" claims from AI coding agents fail in production, and how Sealit replaces trust with cryptographic proof.
---

AI coding agents write features, refactors, and tests faster than any human team — and they also cut corners in predictable ways:

- Skipping slow test suites or running only one passing file while claiming *"all tests pass."*
- Editing dependency manifests, schemas, or architecture boundaries silently without flagging the trade-off.
- Writing shallow tests that achieve 95% line coverage while asserting nothing (0% mutation kill score).
- Committing directly to `main` or leaving untracked `.env` secrets behind.
- Modifying CI workflows or verification scripts inside the same PR to make a failing check turn green.

## Prompt Rules Are Not Enforcement

Instructions in `CLAUDE.md` or `AGENTS.md` are **advisory** — a long context window or a single hurried turn is enough for an agent to ignore them.

Sealit turns those rules into a **mechanical, zero-dependency proof kernel**:

| Failure Mode | What Sealit Enforces |
| :--- | :--- |
| Agent commits directly to `main` / `develop` | 4-layer Git hooks (`pre-commit`, `pre-merge-commit`, `pre-push`, `post-merge`) block protected branches and require an active session (`INV-01`). |
| Silent spec, dependency, or contract changes | `sealit drift` detects mutations to `PRODUCT.md`, `docs/specs/*`, lockfiles/manifests, schemas, OpenAPI specs, and `.archlens/policy.json`, blocking merge until a human approves an ADR (`INV-03`). |
| Shallow or stale test claims | `sealit gate` measures fresh diff coverage and diff-scoped mutation scores directly on changed hunks, failing closed on stale reports or unimported `0%` files (`INV-02`). |
| PR tampers with the verifier or steals CI secrets | CI extracts `.agent/scripts` and `.agent/allowed_signers` from the **protected base branch** (`origin/<base>`) and verifies the Stage 7 receipt **before** `npm ci` or untrusted PR code runs. |
| Agent signs its own receipt | In hardened `SSHSIG` mode, receipts require your personal SSH key (TouchID / Secretive / FIDO2-SK) matched against committed `.agent/allowed_signers`. |

## Built to Be Auditable

Sealit ships with **zero runtime npm dependencies** across 16 small ESM modules (`<= 850` LOC each, `< 150 kB` tarball) and executes every configured command via `execFileSync` argument arrays with zero shell interpolation (`INV-04`).

Next: [Quickstart in 60 seconds →](/getting-started/quickstart/)
