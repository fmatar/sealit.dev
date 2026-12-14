---
title: GitLab CI & Self-Hosted Git
description: Generate a hardened .gitlab-ci.yml pipeline with fork-MR guards, trusted base-branch verification, and script-level secret scrubbing.
---

Sealit is Git-host agnostic. It automatically detects target and source branch environment variables across **GitHub Actions**, **GitLab CI**, **Bitbucket Pipelines**, and **Azure DevOps**.

## Generate a Hardened `.gitlab-ci.yml`

```bash
npx @sealit/cli ci-workflow --provider gitlab
```

This writes a two-stage `.gitlab-ci.yml` (`verify` → `gate`) designed specifically for GitLab's security model:

### Stage 1: `sealit-verify` (Pre-Install)
- Rejects fork merge requests (`CI_MERGE_REQUEST_SOURCE_PROJECT_ID != CI_PROJECT_ID`).
- Fetches the target branch (`origin/$CI_MERGE_REQUEST_TARGET_BRANCH_NAME`) and `develop` with `GIT_DEPTH: "0"`.
- Enforces `develop → main` branch flow when `origin/develop` exists.
- Extracts `.agent/scripts` from `origin/$CI_MERGE_REQUEST_TARGET_BRANCH_NAME` via `git archive` — refusing verification if the engine is missing on the target branch.
- Runs `node "$ENGINE_BIN" guard verify --sha "$MR_SHA" --branch "$CI_MERGE_REQUEST_SOURCE_BRANCH_NAME"` **before** installing any package dependencies.

### Stage 2: `sealit-gate` (Isolated Execution)
- **Script-level secret scrubbing**: Because GitLab Project/Group CI/CD variables override job-level `variables:`, the very first lines of `script:` execute:
  ```bash
  unset SEALIT_RECEIPT_KEY SDLC_RECEIPT_KEY
  export SEALIT_RECEIPT_KEY="ci-dummy" SDLC_RECEIPT_KEY="ci-dummy"
  ```
  This guarantees untrusted MR code or test runners cannot exfiltrate your HMAC signing secret.
- Re-checks the fork MR guard and extracts the trusted engine from the target branch before running `config check`, `verify --chain-only`, `skill-audit`, and `gate --no-cache`.

## Choosing Signing Mode on GitLab

- **Recommended (`SSHSIG`)**: Commit `.agent/allowed_signers` on your protected branches (`develop`/`main`). No GitLab CI/CD secret variable is needed at all.
- **Standard (`HMAC-SHA256`)**: Store `.agent/.receipt-key` as a **Masked** and **Protected** CI/CD variable named `SEALIT_RECEIPT_KEY` in **Settings → CI/CD → Variables**.

## Bitbucket Pipelines & Other CI Hosts

On any CI runner with Node `>= 22` and Git `>= 2.38`, follow the same three-step verification pattern **before** dependency installation:

```bash
git fetch origin "+refs/heads/$TARGET_BRANCH:refs/remotes/origin/$TARGET_BRANCH"
TRUSTED_DIR="$(mktemp -d)" && trap 'rm -rf "$TRUSTED_DIR"' EXIT
git archive "origin/$TARGET_BRANCH" .agent/scripts | tar -x -C "$TRUSTED_DIR"
node "$TRUSTED_DIR/.agent/scripts/sealit-engine.mjs" guard verify --sha "$PR_HEAD_SHA" --branch "$SOURCE_BRANCH"
```
