---
title: GitHub Actions CI
description: Pre-install receipt verification, trusted base-branch engine extraction, branch protection, and tamper-safe Stryker caching on GitHub Actions.
---

`sealit init` (and `sealit ci-workflow --provider github`) generates `.github/workflows/sealit-quality-gate.yml` hardened against PR tampering, fork spoofing, and secret exfiltration.

## Security-First Step Ordering

Every pull request runs in this exact sequence:

1. **Block Unverified Fork PRs** — Rejects fork PRs (`head.repo.full_name != github.repository`) before checkout or secrets are touched.
2. **Checkout (`fetch-depth: 0`, `persist-credentials: false`)** — Full Git history for merge-base and hash-chain verification without leaving tokens in `.git/config`.
3. **Enforce Branch Flow Policy (`INV-01`)** — When `origin/develop` exists, PRs targeting `main`/`master` must originate exclusively from same-repo `develop`.
4. **Verify Signed Stage 7 Gate Receipt (Pre-Install)** — Extracts `.agent/scripts` from `origin/$BASE_REF` via `git archive` into a temporary directory and runs `guard verify` **before** `npm ci`, Python/Go/Rust installs, or any PR code executes.
5. **Install Dependencies & Restore Stryker Cache** — Runs only *after* the receipt is verified, with `SEALIT_RECEIPT_KEY` scrubbed to a non-secret dummy value so PR tests cannot read the real signing key.
6. **Measured Quality Gate (`sealit gate --no-cache`)** — Runs `config check`, `verify --chain-only`, `skill-audit`, and the full measured gate using the base branch's trusted engine.

## Generate or Upgrade the Workflow

```bash
# Generate or upgrade .github/workflows/sealit-quality-gate.yml
npx @sealit/cli ci-workflow --provider github --force

# Configure GitHub branch protection rules automatically (requires gh CLI)
npx @sealit/cli protect develop main --approvals 1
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
