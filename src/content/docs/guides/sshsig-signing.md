---
title: Zero-Secret SSHSIG Signing
description: Use asymmetric OpenSSH SSHSIG merge receipts backed by .agent/allowed_signers so CI requires zero shared signing secrets.
---

Sealit supports two cryptographic signing modes:
- **Standard (`HMAC-SHA256`)**: Uses a shared secret in `.agent/.receipt-key` (gitignored, `0600`) and CI secret `SEALIT_RECEIPT_KEY`. Great for solo adoption, but an untrusted agent running in the same local shell can read `.agent/.receipt-key`.
- **Hardened (`SSHSIG`, recommended)**: Uses your personal OpenSSH signing key (TouchID / Secretive / FIDO2-SK / `ssh-add -c`) verified against a committed `.agent/allowed_signers` file on the protected base branch. **No CI secret is required**, and an agent cannot forge your hardware/passphrase-backed SSH signature.

## 1. One-Command Setup

```bash
# Auto-detects git user.signingkey, ~/.ssh/id_ed25519.pub, or ~/.ssh/id_ecdsa.pub
npx --yes @sealit/cli init --sshsig

# Or specify an explicit public key path
npx --yes @sealit/cli init --ssh-key ~/.ssh/id_ed25519_sk.pub
```

This creates `.agent/allowed_signers` scoped strictly to the `sealit-receipt` namespace and skips creating `.agent/.receipt-key`:

```text
# .agent/allowed_signers
@alice namespaces="sealit-receipt" ssh-ed25519 AAAAC3NzaC1lZDI1NTE5AAAAI...
```

## 2. Configure Your Signing Key Locally

Tell Sealit which private key signs receipts using either Git's native SSH signing config or an environment variable:

```bash
# Option A: Reuse your Git SSH signing key (recommended)
git config gpg.format ssh
git config user.signingkey ~/.ssh/id_ed25519

# Option B: Dedicated environment variable
export SEALIT_SIGNING_KEY=~/.ssh/id_ed25519
```

Verify with `sealit doctor`:

```text
Receipt Key   : sshsig (.agent/allowed_signers, 1 signer(s), signing key configured)
```

## 3. Key Rotation & Revocation

OpenSSH `allowed_signers` supports `valid-before` and `valid-after` timestamps directly:

```text
@alice namespaces="sealit-receipt",valid-before="20260601000000Z" ssh-ed25519 AAAA...old...
@alice namespaces="sealit-receipt",valid-after="20260515000000Z"  ssh-ed25519 AAAA...new...
```

- **Active PRs** are verified against the **current wall-clock time** — so revoked or expired keys are rejected immediately, even if an attacker backdates `issuedAt`.
- **Historical commits** already merged on `develop` or `main` are verified in UTC against their recorded receipt timestamp (`-O verify-time=...Z`), keeping historical ledger verification valid across key rotations.

## 4. Security Properties of `SSHSIG` Mode

- **Anti-Downgrade**: Once `.agent/allowed_signers` exists on the base branch, Sealit permanently rejects `HMAC-SHA256` receipts even if `SEALIT_RECEIPT_KEY` is still set.
- **No PR-Injected Keys**: Verifiers always read `.agent/allowed_signers` from `origin/<base>`, never from the PR branch (except on a brand-new repo bootstrap with 0 prior receipts and no `EPOCH_CHECKPOINT`).
- **Principal Binding**: The receipt's `reviewer` field is cryptographically bound to the verified SSH principal in `allowed_signers`.
