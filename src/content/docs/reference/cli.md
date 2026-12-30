---
title: CLI Reference (Under the Hood)
description: Complete 24-command engine reference invoked automatically by Sealit's 6 agent skills and CI pipelines (v0.2.0).
---

> **Day-to-day tip:** Most engineers never run these commands manually — run `npx --yes @sealit/cli init` once, then drive everything from **Claude Code**, **Antigravity**, **Cursor**, **Codex**, or **Copilot** via [`/sealit-flow`](/guides/prompt-playbook/). This page documents the deterministic engine commands your agent's skills and CI pipelines invoke under the hood (**v0.2.0**).

## Full Command Reference

```text
Sealit Alignment + Proof Kernel v0.2.0

Usage:
  sealit <command> [flags] [--json] [--verbose]

Onboarding & Health:
  init [--agents antigravity,claude,cursor,codex,copilot] [--sshsig] [--ssh-key <pub>] [--hmac] [--global] [--yes] [--force]
  upgrade [--create-adr] [--force]                      Upgrade vendored kernel, skills & workflow and draft ADR
  doctor [--fix]                                        Verify Node >=22, config, hooks, key & skills
  config check                                          Validate .agent/sealit-config.json
  hooks install                                         Install/chain 4-layer Git hooks
  protect [branches...] [--approvals <n>] [--strict] [--no-admins]  Configure GitHub branch protection & hooks
  ci-workflow [--provider github|gitlab] [--force]      Generate/upgrade GitHub Actions or GitLab CI gate
  skill-audit                                           Audit canonical skills in .agent/skills/

Branch & Alignment:
  begin [--issue <id>] [--title "<desc>"] [--type <feat|fix|hotfix|chore|docs|refactor>] [--branch <name>] [--base <branch>] [--checkout] [--worktree <dir>]
  fork-pr <pr-number> [--remote <name>] [--branch <name>] [--provider github|gitlab] [--checkout]  Import fork PR into same-repo session
  status                                                Show active session, diff mode & gate readiness
  drift [--base <branch>] [--ticket <id>]               Verify spec, dependency, contract & ring alignment
  adr <create|list|decide|index> [flags]                Manage Architecture Decision Records in docs/adr/

Verification & Cryptographic Receipt:
  test [--affected-only]                                Run configured or diff-affected unit tests
  coverage                                              Measure diff line coverage against threshold
  mutation [--full] [--force] [--no-cache]              Run diff-scoped or full mutation check
  exemption <add|list> [--mutant <id> --file <p> --reason "<why>"]
  gate [--no-cache] [--force-mutation] [--online]       Single verification path -> writes lastGate record
  review <plan|record|pr-body> [--verdict <approve|request-changes>] [--reviewer <id>] [--notes "<txt>"] [--commit] [--pr <n>]
  pr-body [--base <branch>]                             Generate PR summary, measured proof & merge danger
  receipt [--docs-only] [--commit]                      Sign HEAD + treeSha + specHash Stage 7 receipt
  verify [--sha <sha>] [--branch <name>] [--chain-only] Verify audit records & signed merge receipt
  audit <verify|reindex|checkpoint|migrate|merge-driver> [--base <branch>] [--keep <n>] [--write]  Manage audit store
  end [--issue <id>]                                    Close active session after merge
```

## Exit Codes

| Exit Code | Meaning |
| :--- | :--- |
| `0` | Command succeeded / gate passed / receipt verified |
| `1` | Verification failure (drift uncovered, coverage or mutation below threshold, invalid/forged receipt, architecture violation, secret leak) |
| `2` | Invalid CLI usage, unknown flag, or malformed flag value |

## Global Flags

| Flag | Description |
| :--- | :--- |
| `--json` | Emit structured JSON on stdout (ideal for scripts and AI agent tool wrappers) |
| `--verbose` | Stream full underlying lint, test, coverage, and mutation tool output |
| `--help`, `-h` | Print command usage |
| `--version`, `-v` | Print installed `@sealit/cli` version |

## Environment Variables

| Variable | Purpose |
| :--- | :--- |
| `SEALIT_SIGNING_KEY` | Path to personal SSH private key for asymmetric `SSHSIG` receipt signing |
| `SEALIT_RECEIPT_KEY` | Shared `HMAC-SHA256` receipt key (standard mode; set as masked CI secret) |
| `SEALIT_SHARD_CONCURRENCY` | Max parallel Stryker mutation shards (defaults to bounded CPU share; set `1` for sequential execution) |
