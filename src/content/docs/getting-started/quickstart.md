---
title: Quickstart (60s)
description: Install Sealit, scaffold zero-secret SSHSIG signing, and seal your first pull request in under a minute.
---

Requires **Node.js `>= 22`** and **Git `>= 2.38`**.

## 1. Initialize your repository

Run one command at your repository root:

```bash
# Recommended: Asymmetric OpenSSH SSHSIG (zero shared CI secrets)
npx --yes @sealit/cli init --sshsig

# Or standard HMAC-SHA256 mode (creates gitignored .agent/.receipt-key)
npx --yes @sealit/cli init
```

What `init` automatically scaffolds:
- **Stack & monorepo config**: Detects JS/TS, Python, Go, Rust, Java (including npm/pnpm workspaces, Cargo `[workspace]`, and `go.work`) and writes `.agent/sealit-config.json`.
- **4-layer Git hooks**: Installs `pre-commit`, `pre-merge-commit`, `pre-push`, and `post-merge` (chaining cleanly with Husky or Lefthook if present).
- **CI workflow**: Scaffolds `.github/workflows/sealit-quality-gate.yml` (or run `npx @sealit/cli ci-workflow --provider gitlab` for `.gitlab-ci.yml`).
- **6 Canonical Skills**: Installs `/sealit`, `/sealit-spec`, `/sealit-adr`, `/sealit-tdd`, `/sealit-gate`, and `/sealit-flow` for your selected coding agents.
- **Receipt signing**: With `--sshsig`, scaffolds `.agent/allowed_signers` from your SSH public key (no shared secret needed in CI). With standard HMAC mode, uploads once:

```bash
# Only needed if you chose standard HMAC mode instead of --sshsig
tr -d '\r\n' < .agent/.receipt-key | gh secret set SEALIT_RECEIPT_KEY
```

## 2. Commit the initial scaffold on an onboarding branch

Never commit directly to `main` or `develop` (`INV-01`). Start a session, approve `ADR-001` for initial adoption, and verify your first gate:

```bash
npx @sealit/cli begin --title "adopt sealit" --type chore --checkout
git add -A && git commit -m "chore: scaffold sealit"

npx @sealit/cli adr create --title "Adopt sealit verification kernel" --scope architectural
npx @sealit/cli adr decide --id ADR-001 --status approve --reviewer "@you" --reason "Initial adoption"
git add docs/adr/ && git commit -m "docs(adr): approve ADR-001"

npx @sealit/cli gate
```

## 3. Seal and verify your branch

```bash
npx @sealit/cli review record --verdict approve --reviewer "@you" --notes "Initial adoption verified" --commit
npx @sealit/cli verify
```

`review record --verdict approve --commit` signs a Stage 7 receipt, appends it to `docs/AUDIT_CHAIN.jsonl`, commits the audit update, and prints a ready-to-paste PR body with measured proof.

## 4. Check repository health anytime

```bash
npx @sealit/cli doctor
```

`doctor` audits Node/Git versions, `.agent/sealit-config.json`, `.archlens/policy.json`, `.gitignore`, 4-layer hooks, CI workflow security order, receipt key permissions/signers, canonical skills, and the hash chain in `docs/AUDIT_CHAIN.jsonl`. Run `npx @sealit/cli doctor --fix` to auto-repair stale hooks, workflows, or rules.
