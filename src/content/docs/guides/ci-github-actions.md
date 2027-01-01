---
title: GitHub Actions CI
description: Start with one-line zero-config PR checks via fmatar/sealit-action@v1, or generate pre-install receipt verification with sealit ci-workflow.
---

## Level 0 — Zero-Config PR Check (`fmatar/sealit-action@v1`)

If you want changed-line coverage and mutation checks on every pull request **without** adding `.agent/sealit-config.json`, hooks, or signing keys to your repository, drop [`fmatar/sealit-action`](https://github.com/fmatar/sealit-action) into `.github/workflows/sealit-check.yml`:

```yaml
name: Sealit Check
on: [pull_request]

permissions:
  contents: read
  pull-requests: write

jobs:
  check:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
        with:
          fetch-depth: 0
      - uses: fmatar/sealit-action@v1
        with:
          fail-on: survived # or: none (sticky PR comment only)
```

- Updates **one sticky PR comment** in place (never spams duplicate comments) and writes `$GITHUB_STEP_SUMMARY`.
- Exposes `mutation-score`, `coverage-pct`, `survived-count`, and `verdict` step outputs.
- Scrubs `GITHUB_TOKEN` from child test processes and falls back cleanly to `$GITHUB_STEP_SUMMARY` on read-only external fork PRs.

---

## Level 3 — Pre-Install Signed Receipt Verification (`sealit-quality-gate.yml`)

`sealit init` (and `sealit ci-workflow --provider github`) generates `.github/workflows/sealit-quality-gate.yml` hardened against PR tampering, fork spoofing, and secret exfiltration.

## Security-First Step Ordering

Every pull request runs in this exact sequence:

1. **Block Unverified Fork PRs** — Rejects fork PRs (`head.repo.full_name != github.repository`) before checkout or secrets are touched, printing the exact maintainer import command (`sealit fork-pr <number>`).
2. **Checkout (`fetch-depth: 0`, `persist-credentials: false`, 40-char commit-SHA pinned)** — Full Git history for merge-base and audit verification without leaving tokens in `.git/config`; every Sealit-generated GitHub Action (`actions/checkout`, `actions/setup-node`, `actions/cache/*`, and polyglot setup actions) is pinned to a 40-character commit SHA.
3. **Enforce Branch Flow Policy** — When `origin/develop` exists, PRs targeting `main`/`master` must originate exclusively from same-repo `develop`.
4. **Verify Signed Stage 7 Gate Receipt & ADR Signatures (Pre-Install)** — Extracts `.agent/scripts` from `origin/$BASE_REF` via `git archive` into a temporary directory, fetches `+refs/notes/sealit:refs/notes/sealit`, and runs `guard verify` (validating off-tree `refs/notes/sealit` or committed `docs/audit/records/` Stage 7 receipts, ADR decision signatures, and receipt-free `docs-only` bypass eligibility) **before** `npm ci`, Python/Go/Rust installs, or any PR code executes.
5. **Install Dependencies & Restore Content-Tree Gate + Stryker Caches** — Runs only *after* pre-install verification succeeds, scrubbing untrusted working-tree cache files (`rm -rf .agent/.cache/gate-cache.json reports/stryker*-incremental.json`) before restoring trusted `main`/`develop` caches and replacing `SEALIT_RECEIPT_KEY` with a non-secret dummy value.
6. **Measured Quality Gate (`sealit gate`, `p50 < 3 min` on warm content-tree cache)** — Runs `config check`, `verify --chain-only`, `skill-audit`, and `sealit gate`, reusing `.agent/.cache/gate-cache.json` only when `(KERNEL_DIGEST, modulePath, nodeMajor, checkType, modulePolicy, baseTreeSha, treeSha)` matches bit-for-bit (and failing closed if `.agent/.cache/gate-cache.json` is git-tracked or symlinked).

## Generate, Upgrade & Protect Branches

```bash
# Refresh vendored kernel, skills, hooks & SHA-pinned workflow (preserves sealit-config.json + drafts ADR)
npx @sealit/cli upgrade

# Or regenerate .github/workflows/sealit-quality-gate.yml directly
npx @sealit/cli ci-workflow --provider github --force

# Configure GitHub branch protection rules (defaults strict: false so parallel PRs don't force O(N^2) re-gates; pass --strict to require up-to-date branches)
npx @sealit/cli protect develop main --approvals 1
```

## Reviewing & Sealing External Fork Pull Requests (`sealit fork-pr`)

Because external forks do not hold maintainer SSH keys (or CI secrets), fork PRs are imported into a governed same-repo branch for review, gating, and sealing:

```bash
# Fetches refs/pull/42/head into local branch fork/pr-42 and starts a tracked session
npx @sealit/cli fork-pr 42

# Review the code, run the measured gate, and seal with your maintainer key
npx @sealit/cli gate --no-cache
npx @sealit/cli review record --verdict approve --reviewer "@maintainer" --commit
```

## Multi-Language Toolchain Auto-Detection

`sealit ci-workflow` inspects your lockfiles and `.agent/sealit-config.json` modules to emit the right setup steps automatically:
- **Node.js**: `npm ci`, `pnpm install --frozen-lockfile`, `yarn install --frozen-lockfile`, or `oven-sh/setup-bun` + `bun install --frozen-lockfile`
- **Python**: `actions/setup-python` + `pip install -e .` / `requirements.txt`
- **Go**: `actions/setup-go`
- **Rust**: `dtolnay/rust-toolchain` with `llvm-tools-preview` + `cargo-llvm-cov`
- **Java**: `actions/setup-java` (Maven / Gradle)
- **StrykerJS**: Tamper-safe incremental cache restore/save strictly *after* receipt verification

## Customizing Runners & Check Names

Set `ci.runsOn` and `ci.checkName` in `.agent/sealit-config.json` and regenerate with `sealit ci-workflow --force`:

```json
{
  "ci": {
    "runsOn": "ubuntu-24.04",
    "checkName": "Sealit Quality Gate"
  }
}
```
