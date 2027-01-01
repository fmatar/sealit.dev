---
title: CLI Reference (Under the Hood)
description: Complete 26-command engine reference for sealit check, the 4-level adoption ladder, agent skills, and CI pipelines (v0.4.0).
---

> **Start simple:** Run `npx --yes @sealit/cli check` (or `uses: fmatar/sealit-action@v1` in GitHub Actions) with zero setup, or adopt incrementally via `npx --yes @sealit/cli init --level agent|drift|proof` (and step up anytime with `sealit upgrade --level <0..3>`). Drive day-to-day work from **Claude Code**, **Antigravity**, **Cursor**, **Codex**, or **Copilot** via [`/sealit-flow`](/guides/prompt-playbook/). This page documents every deterministic Sealit engine command (**v0.4.0**).

## Full Command Reference

```text
Sealit v0.4.0 — catches when your AI agent fakes its tests

Usage:
  sealit <command> [flags] [--json] [--verbose]

Quick Check (zero config):
  check [--base <ref>] [--format text|json|markdown] [--mutation auto|on|off] [--budget <seconds>] [--max-mutants <n>] [--fail-on survived|coverage|any|none]

Onboarding & Health:
  init [--level check|agent|drift|proof] [--agents antigravity,claude,cursor,codex,copilot] [--sshsig] [--ssh-key <pub>] [--hmac] [--uninstall] [--global] [--yes] [--force]
  upgrade [--create-adr] [--level check|agent|drift|proof] [--force]  Upgrade engine/level, skills & workflow
  doctor [--fix]                                        Verify Node >=22, config, hooks, key & skills
  config check                                          Validate .agent/sealit-config.json
  hooks install                                         Install/chain Git hooks
  protect [branches...] [--approvals <n>] [--strict] [--no-admins]  Configure GitHub branch protection & hooks
  ci-workflow [--provider github|gitlab] [--force]      Generate/upgrade GitHub Actions or GitLab CI gate
  skill-audit                                           Audit canonical skills in .agent/skills/

Branch & Alignment:
  begin [--issue <id>] [--title "<desc>"] [--type <feat|fix|hotfix|chore|docs|refactor>] [--branch <name>] [--base <branch>] [--checkout] [--worktree <dir>]
  fork-pr <pr-number> [--remote <name>] [--branch <name>] [--provider github|gitlab] [--checkout]  Import fork PR into same-repo session
  status                                                Show active session, diff mode & gate readiness
  drift [--base <branch>] [--ticket <id>]               Verify spec, dependency, contract & layer rule alignment
  adr <create|list|decide|index> [flags]                Manage Architecture Decision Records in docs/adr/

Verification & Merge Receipt:
  test [--affected-only]                                Run configured or diff-affected unit tests
  coverage                                              Measure diff line coverage against threshold
  mutation [--full] [--force] [--no-cache]              Run diff-scoped or full mutation check
  exemption <add|list> [--mutant <id> --file <p> --reason "<why>"]
  gate [--no-cache] [--force-mutation] [--online]       Single verification gate -> writes lastGate record
  review <plan|record|pr-body> [--verdict <approve|request-changes>] [--reviewer <id>] [--notes "<txt>"] [--commit] [--pr <n>]
  pr-body [--base <branch>]                             Generate PR summary, measured proof & merge danger
  receipt [--docs-only] [--commit]                      Sign HEAD + treeSha + specHash merge receipt
  verify [--sha <sha>] [--branch <name>] [--chain-only] Verify audit history & signed merge receipt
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
