---
title: AI Agents & 6 Canonical Skills
description: Configure Claude Code, Cursor, Codex, Antigravity, and GitHub Copilot with Sealit's 6 portable workflow skills.
---

Sealit installs a canonical suite of **6 portable skills** under `.agent/skills/` and mirrors them into each coding agent's native discovery path with zero duplication.

## Supported Agents

| Agent | Skill Location | Rules / Guard File |
| :--- | :--- | :--- |
| **Claude Code** | `.claude/skills/sealit*` | `CLAUDE.md` + `.claude/settings.json` (allowlist & `.env`/`.receipt-key` deny rules) |
| **Cursor** | `.cursor/skills/sealit*` | `.cursor/rules/sealit.mdc` |
| **Codex** | `.codex/skills/sealit*` | `AGENTS.md` |
| **Antigravity** | `.agent/skills/sealit*` | `AGENTS.md` |
| **GitHub Copilot** | `.github/skills/sealit*` | `.github/copilot-instructions.md` |

Install for specific agents or all of them:

```bash
# Project-local installation
npx @sealit/cli init --agents claude,cursor,codex

# Or install globally into your home directory (~/.sealit)
npx @sealit/cli init --global --agents claude,antigravity
```

## The 6 Canonical Skills

| Slash Command | When to Use It |
| :--- | :--- |
| `/sealit` | Direct 1:1 CLI router for any of the 22 subcommands (`doctor`, `status`, `drift`, `audit`, `verify`, etc.). |
| `/sealit-spec` | Clarify ambiguous requirements, update `GLOSSARY.md`, and author `PRODUCT.md` or `docs/specs/` before writing code. |
| `/sealit-adr` | Resolve `sealit drift` by drafting an ADR and walking through human approval (`adr decide --status approve`). |
| `/sealit-tdd` | Strict Red → Green → Refactor loop with diff coverage and diff mutation measurement. |
| `/sealit-gate` | Dispatch 2-axis cold reviewers (Spec Fidelity + Architecture/Security), run `sealit gate`, and sign the Stage 7 receipt. |
| `/sealit-flow` | Full end-to-end delivery orchestrator (`begin → align → tdd → gate → receipt → end`). |

## Example Prompts

```text
/sealit-flow Add token-bucket rate limiting to POST /api/login

/sealit-spec Define retry, backoff, and dead-letter rules for webhook delivery

/sealit-tdd Fix timezone boundary bug in monthly billing rollover

/sealit-gate
```

## Skill Hygiene Auditing

Run `sealit skill-audit` (also executed automatically in CI) to enforce:
- Valid YAML frontmatter (`name` matches directory, non-empty `description`)
- Concise skill length (`<= 160` lines) so skills don't bloat agent context windows
- No unpinned `npx` commands or broken relative cross-skill links
- Consistent `agents/openai.yaml` metadata across all 6 canonical skills

See the full text of all 6 skills in [Canonical Skills Reference](/reference/skills/).
