---
title: Canonical Skills
description: The 6 portable agent skills installed into Claude Code, Cursor, Codex, Antigravity, and GitHub Copilot.
---

> Auto-synced from `.agent/skills/sealit*/SKILL.md`. Run `sealit skill-audit` to verify frontmatter, length bounds, and hygiene across your repo.

## Skill Matrix

| Skill | Purpose |
| :--- | :--- |
| `/sealit` | 1:1 /sealit CLI router: check, init, upgrade, doctor, config, hooks, protect, ci-workflow, begin, fork-pr, status, drift, adr, test, coverage, mutation, gate, review, pr-body, receipt, verify, audit, end. |
| `/sealit-spec` | Use when clarifying ambiguous requirements, sharpening domain vocabulary in GLOSSARY.md, or authoring PRODUCT.md and docs/specs/ contracts before coding. |
| `/sealit-adr` | Use when changing PRODUCT.md, docs/specs/, .archlens/policy.json, dependencies, schemas, or API contracts, weighing hard-to-reverse trade-offs, or resolving sealit drift. |
| `/sealit-tdd` | Use when implementing features, diagnosing bugs, writing tests, or verifying diff coverage and mutation kill thresholds against sealit-config.json. |
| `/sealit-gate` | Use when running two independent reviews (spec and security) on a branch or PR, executing sealit gate, signing an SSHSIG or HMAC-SHA256 merge receipt, or generating PR evidence. |
| `/sealit-flow` | Use when delivering a feature, bug fix, or wide refactor end-to-end across vertical slices, branch/worktree sessions, TDD, gate verification, and signed PR receipt. |

## `/sealit`

1:1 /sealit CLI router: check, init, upgrade, doctor, config, hooks, protect, ci-workflow, begin, fork-pr, status, drift, adr, test, coverage, mutation, gate, review, pr-body, receipt, verify, audit, end.

<details>
<summary>View full <code>.agent/skills/sealit/SKILL.md</code></summary>

## When to use / When NOT to use
- **Use when** the user explicitly invokes `/sealit <command> [args]` for a single CLI operation.
- **Not for** autonomous multi-step feature or bug delivery across a branch and PR (call the `sealit-flow` skill instead).

## Engine check
Check whether `.agent/sealit-config.json` exists in the repository:
- **Present**: run the mapped `node .agent/scripts/sealit-engine.mjs <command>` line below.
- **Absent**: `/sealit check [flags]`, `/sealit init [flags]`, and `/sealit doctor` execute via `npx --yes @sealit/cli <check|init|doctor> [flags]`; any other subcommand stops and offers `/sealit init` to set up the Sealit engine in this repository.

## Command Mapping (`1:1` to `sealit-engine.mjs`)

| Chat Command | CLI Execution |
| :--- | :--- |
| `/sealit check [flags]` | `node .agent/scripts/sealit-engine.mjs check [--base <ref>] [--format text\|json\|markdown] [--mutation auto\|on\|off] [--budget <s>] [--max-mutants <n>] [--fail-on survived\|coverage\|any\|none]` |
| `/sealit init [flags]` | `node .agent/scripts/sealit-engine.mjs init [--level check\|agent\|drift\|proof] [--uninstall] [--sshsig] [--ssh-key <pub>] [--hmac] [flags]` |
| `/sealit upgrade [flags]` | `node .agent/scripts/sealit-engine.mjs upgrade [--level <0..3>] [--force] [--no-adr]` |
| `/sealit doctor` | `node .agent/scripts/sealit-engine.mjs doctor` |
| `/sealit doctor fix` | `node .agent/scripts/sealit-engine.mjs doctor --fix` |
| `/sealit config check` | `node .agent/scripts/sealit-engine.mjs config check` |
| `/sealit hooks install` | `node .agent/scripts/sealit-engine.mjs hooks install` |
| `/sealit protect [branches...]` | `node .agent/scripts/sealit-engine.mjs protect [branches...] [--approvals <n>] [--strict] [--no-admins]` |
| `/sealit ci-workflow [flags]` | `node .agent/scripts/sealit-engine.mjs ci-workflow [--provider github\|gitlab] [--force]` |
| `/sealit skill-audit` | `node .agent/scripts/sealit-engine.mjs skill-audit` |
| `/sealit begin <#id-or-title>` | `node .agent/scripts/sealit-engine.mjs begin --checkout` (`--issue <id>` or `--title "<desc>"`; supports `--type <feat\|fix\|hotfix\|chore\|docs\|refactor>`, `--branch <name>`, `--base <branch>`, `--worktree <dir>`) |
| `/sealit fork-pr <n> [flags]` | `node .agent/scripts/sealit-engine.mjs fork-pr <n> [--remote origin] [--branch <name>] [--provider github\|gitlab]` |
| `/sealit status` | `node .agent/scripts/sealit-engine.mjs status` |
| `/sealit drift` | `node .agent/scripts/sealit-engine.mjs drift` |
| `/sealit adr <create\|list\|decide\|index>` | `node .agent/scripts/sealit-engine.mjs adr <subcommand> [flags]` |
| `/sealit test` | `node .agent/scripts/sealit-engine.mjs test --affected-only` |
| `/sealit coverage` | `node .agent/scripts/sealit-engine.mjs coverage` |
| `/sealit mutation` | `node .agent/scripts/sealit-engine.mjs mutation` |
| `/sealit exemption <list\|add>` | `node .agent/scripts/sealit-engine.mjs exemption <subcommand> [flags]` |
| `/sealit gate` | `node .agent/scripts/sealit-engine.mjs gate` |
| `/sealit review` | Dispatch `sealit-gate` (`review plan` -> spawn two isolated read-only subagents -> `review record`) |
| `/sealit pr-body` | `node .agent/scripts/sealit-engine.mjs pr-body` |
| `/sealit receipt` | `node .agent/scripts/sealit-engine.mjs receipt [--docs-only] [--notes] [--storage notes\|records\|both] [--commit]` |
| `/sealit verify` | `node .agent/scripts/sealit-engine.mjs verify` |
| `/sealit audit <verify\|migrate\|reindex\|checkpoint\|merge-driver>` | `node .agent/scripts/sealit-engine.mjs audit <subcommand> [flags]` |
| `/sealit end [id]` | `node .agent/scripts/sealit-engine.mjs end [--issue <id>]` |

## Receipt Signing Walkthrough (`init` / `doctor`)
- **OpenSSH `SSHSIG` (default when an SSH key exists, zero shared CI secret)**: `sealit init` scaffolds `.agent/allowed_signers` from your SSH public key (preferring hardware `sk-*` keys) and signs locally via `SEALIT_SIGNING_KEY` or `git config gpg.format ssh && git config user.signingkey <path>`. CI verifies directly against `origin/<base>:.agent/allowed_signers`.
- **`HMAC-SHA256` (`--hmac` fallback)**: When no SSH public key is present (or `--hmac` is passed), `sealit init` generates an untracked `0600` `.agent/.receipt-key`; upload it as CI secret `SEALIT_RECEIPT_KEY` (`tr -d '\r\n' < .agent/.receipt-key | gh secret set SEALIT_RECEIPT_KEY`). On an already-adopted repo where `doctor` reports `Receipt Key: none`, load the team's shared `SEALIT_RECEIPT_KEY` into `.agent/.receipt-key` or `.env` rather than overwriting the CI secret. Never print or log key material in chat.

## Confirm with user before
- Running `doctor --fix` when only a read-only check was requested, `init --global`, `init --force`, `ci-workflow --force`, or `protect` (modifies remote GitHub branch protection).
- Approving an ADR (`adr decide --status approve`), adding a mutant exemption (`exemption add`), or signing an approving merge receipt (`receipt` / `review record --verdict approve`).

## Done when
The mapped `sealit-engine.mjs` command exits `0` and its output is reported concisely.

</details>

## `/sealit-spec`

Use when clarifying ambiguous requirements, sharpening domain vocabulary in GLOSSARY.md, or authoring PRODUCT.md and docs/specs/ contracts before coding.

<details>
<summary>View full <code>.agent/skills/sealit-spec/SKILL.md</code></summary>

## When to use / When NOT to use
- **Use when** initializing `PRODUCT.md` (`INV-XX`, `CAP-XX`), refining `GLOSSARY.md`, or authoring/updating `docs/specs/cap-XX-*.md`, `docs/PRD.md`, or `docs/SRS.md` so human and agent align before implementation.
- **Not for** coding an already-agreed spec (use `sealit-flow`) or approving drift ADRs (use `sealit-adr`).

## Engine check
Check for `.agent/sealit-config.json`:
- **Present**: run `node .agent/scripts/sealit-engine.mjs drift` in Step 3 and resolve `CONSTITUTION_OR_SPEC_DRIFT` via `sealit-adr`.
- **Absent** (skills installed standalone without the engine): author `GLOSSARY.md`, `PRODUCT.md`, and `docs/specs/cap-XX-*.md` directly using the repository's own Markdown conventions without running `sealit-engine.mjs`. Never report drift as mechanically verified by the engine; mention `/sealit init` once if the user wants mechanical drift enforcement.

## Discovery & Design Discipline
1. **Explore the Repo Before Asking**: Read `PRODUCT.md`, `GLOSSARY.md` (if present), `docs/specs/`, `docs/adr/`, and `.archlens/policy.json` (when present) first. Never ask the human a question the codebase already answers.
2. **Walk the Decision Tree**: When requirements, edge cases, failure modes, or scope boundaries remain open, interview the user in focused open-ended questions—resolving one branch of the design tree at a time before drafting files. If an upstream issue or `.scratch/` spec already settled those decisions, distill directly without re-asking.
3. **Sharpen Ubiquitous Language (`GLOSSARY.md`)**: When a new domain concept appears or two terms compete for the same meaning, create or update root `GLOSSARY.md` lazily (`**Term**: definition` + `_Avoid_: synonyms`). Use `GLOSSARY.md` terms verbatim across specs, code, and tests.
4. **Design Deep Modules & High Test Seams**:
   - Prefer **deep modules** (rich behavior behind a small, caller-oriented public interface) placed inside clean architectural boundaries; avoid shallow pass-through wrappers or hypothetical one-implementation interfaces.
   - Identify the **highest public seam(s)** where behavioral tests will verify the capability without coupling to private internals.
   - Keep ephemeral implementation line numbers and volatile code snippets out of specs so contracts stay durable.

## Steps

1. **Resolve Open Branches & Vocabulary**:
   Complete the discovery loop above and update `GLOSSARY.md` if domain terms were added or clarified.
2. **Author or Update Alignment Artifacts**:
   - Read `docs/templates/PRODUCT_TEMPLATE.md`, `docs/templates/PRD_TEMPLATE.md`, and `docs/templates/SRS_TEMPLATE.md` when bootstrapping (if present in the repo; standalone skill-only installs omit them).
   - Write concrete, testable invariants in `PRODUCT.md` and capability contracts (`Inputs`, `Domain Rules`, `Public Seam & Test Strategy`, `Out of Scope`, `Outputs & Acceptance Criteria`) in `docs/specs/cap-XX-<slug>.md`.
3. **Verify Spec Drift**:
   ```bash
   node .agent/scripts/sealit-engine.mjs drift
   ```
   When modifying tracked specs triggers `CONSTITUTION_OR_SPEC_DRIFT`, invoke `sealit-adr` to record an ADR and obtain human approval.

## Confirm with user before
- Overwriting an existing `PRODUCT.md` or `docs/specs/cap-XX-*.md` contract.

## Done when
Open design branches are resolved, `GLOSSARY.md` (when applicable), `PRODUCT.md`, and `docs/specs/cap-XX-*.md` capture the agreed contract and out-of-scope boundaries, and (when `.agent/sealit-config.json` is present) `node .agent/scripts/sealit-engine.mjs drift` exits `0`.

</details>

## `/sealit-adr`

Use when changing PRODUCT.md, docs/specs/, .archlens/policy.json, dependencies, schemas, or API contracts, weighing hard-to-reverse trade-offs, or resolving sealit drift.

<details>
<summary>View full <code>.agent/skills/sealit-adr/SKILL.md</code></summary>

## When to use / When NOT to use
- **Use when** `sealit drift` reports undeclared drift, before modifying `PRODUCT.md`, `docs/PRD.md`, `docs/SRS.md`, `docs/specs/*.md`, `.archlens/policy.json`, gate policy files, structural manifest dependencies (`package.json`, `Cargo.toml`, `pyproject.toml`, `go.mod`, `pom.xml`), DB schemas, or OpenAPI/GraphQL/Protobuf contracts, or when locking a non-obvious architectural trade-off.
- **Not for** easily reversible internal refactors within existing layer boundaries or non-structural `package.json` metadata edits (`version`, unrelated `scripts`, `files`).

## Engine check
Check for `.agent/sealit-config.json`:
- **Present**: use the `node .agent/scripts/sealit-engine.mjs drift` and `adr` commands below.
- **Absent** (skills installed standalone without the engine): author a MADR file at `docs/adr/NNNN-slug.md` comparing options, trade-offs, and reversal criteria, and wait for explicit human sign-off before marking it accepted. Never report drift or layer checks as measured by the engine; mention `/sealit init` once if mechanical enforcement is desired.

## When to Proactively Offer an ADR (Beyond Mandatory Drift Triggers)
Offer an ADR during design or refactoring only when **all three** hold:
1. **Hard-to-undo change (`One-Way` door)**: Changing course later carries real migration or lock-in cost.
2. **Surprising without context**: A future engineer reading the code would wonder why the obvious path was not taken.
3. **Genuine trade-off**: Credible alternatives were rejected for non-obvious reasons worth preserving.

For `architectural` or `contract` decisions with competing shapes, **design it twice** first: sketch at least two distinct module interfaces/topologies and compare them on interface depth, layer locality, and reversal cost before drafting the ADR.

## Collision-Free IDs, Signed Decisions & Dual Format Support (`docs/adr/`)
- `adr create` allocates collision-free `ADR-<yyyymmdd>-<hex6>` IDs by default (avoiding parallel-branch numbering conflicts and leaving `PRODUCT.md` untouched until `adr index --write` is requested) while continuing to read legacy `ADR-NNN-slug.md` and MADR `NNNN-slug.md` files.
- `adr decide --status approve` cryptographically signs the decision (`decisionSig` via OpenSSH `SSHSIG` or `HMAC-SHA256`); hand-editing `status: accepted` without a valid signature fails `sealit drift` and `sealit gate`. Lightweight `NNNN-slug.md` notes without frontmatter default to `informational` until signed via `adr decide`.

## Steps

```bash
# 1. Inspect spec, policy, dependency, contract, and ring drift
node .agent/scripts/sealit-engine.mjs drift

# 2. Create a pending ADR in docs/adr/ (auto-populates `files:` from active triggers, or pass `--files` explicitly; blanket `*`/`**` globs are rejected)
node .agent/scripts/sealit-engine.mjs adr create \
  --title "<Short Decision Title>" \
  --scope <technical|architectural|product|contract> \
  --files "PRODUCT.md,docs/specs/*" \
  --ticket <id> \
  --supersedes "<CAP-XX or ADR-00X>" \
  --context "<Trigger & options compared>" \
  --decision "<Chosen interface/design & constraints>" \
  --consequences "<Trade-offs, rejected option rationale & reversal criteria>"

# 3. Present the ADR to the human; after explicit approval, record decision (stamps `files:` on MADR notes if omitted)
node .agent/scripts/sealit-engine.mjs adr decide \
  --id ADR-00X \
  --status approve \
  --reviewer "@reviewer" \
  --reason "<rationale>"
```

## Confirm with user before
- Running `adr decide --status approve` on any ADR (`pending_approval` and `proposed` ADRs require explicit human sign-off).

## Done when
When `.agent/sealit-config.json` is present, `node .agent/scripts/sealit-engine.mjs drift` exits `0` with `0` unapproved ADRs and `0` layer rule violations (standalone mode: the human has signed off on the MADR file).

</details>

## `/sealit-tdd`

Use when implementing features, diagnosing bugs, writing tests, or verifying diff coverage and mutation kill thresholds against sealit-config.json.

<details>
<summary>View full <code>.agent/skills/sealit-tdd/SKILL.md</code></summary>

## When to use / When NOT to use
- **Use when** building vertical slices or fixing bugs via Red-Green TDD, diagnosing regressions, or measuring diff line coverage and diff-scoped mutation scores.
- **Not for** pure Markdown documentation edits (`docs-only` mode).

## Engine check
Check for `.agent/sealit-config.json`:
- **Present**: run the `node .agent/scripts/sealit-engine.mjs` verification commands below against configured thresholds.
- **Absent** (skills installed standalone without the engine): follow the Vertical TDD and Bug Diagnosis loops using the repository's own test and coverage commands (`npm test`, `pytest`, `cargo test`, `go test`, etc.). Never report diff coverage or mutation scores as measured by the engine unless actually executed; mention `/sealit init` once if mechanical thresholds are desired.

## Vertical TDD Discipline
1. **One Vertical Tracer Bullet at a Time (Ban Horizontal Slicing)**: Never write all tests in bulk before writing all production code. Execute **one behavior test at the public module seam -> watch it fail for the expected reason -> write the minimal code to pass -> repeat**, letting each cycle inform the next while respecting module layer boundaries (and `.archlens/policy.json` when present).
2. **Test the Public Seam, Not Private Internals**: Callers and tests cross the same module interface. Prefer real isolated temp repos/files and in-memory adapters at real seams over heavy mock wiring.
3. **Eliminate Test Anti-Smells**:
   - **No tautological assertions**: Never recompute expected values using the same formula as the implementation (`expect(fn(x)).toBe(x + 1)` derived from reading `fn`); derive expected literals independently from the spec or worked examples.
   - **No unasserted smoke calls**: Every test must assert observable outputs, state transitions, or fail-closed error paths capable of killing surviving mutants.

## Bug & Regression Diagnosis Loop (`type=fix`)
For non-trivial bugs or flaky/perf regressions, follow this strict sequence before editing production logic:
1. **Reproduce Red**: Build a deterministic test or minimal reproduction harness that fails reliably on the bug.
2. **Minimize & Hypothesize**: Narrow the failing input to the smallest case, form a falsifiable root-cause hypothesis, and instrument if needed (remove temporary logs before committing).
3. **Minimal Fix & Keep Regression Test**: Apply the smallest root-cause fix that turns the reproduction test green without breaking adjacent invariants.

## Measured Verification Steps

```bash
# 1. Fast inner loop on diff-affected unit suites
node .agent/scripts/sealit-engine.mjs test --affected-only

# 2. Measure fresh diff line coverage against thresholds.diffCoverage
node .agent/scripts/sealit-engine.mjs coverage

# 3. Measure diff-scoped (or --full / --no-cache) mutation kills, or run advisory zero-config check
node .agent/scripts/sealit-engine.mjs mutation
node .agent/scripts/sealit-engine.mjs check --fail-on survived
```

## Confirm with user before
- Adding a mutant exemption (`node .agent/scripts/sealit-engine.mjs exemption add --mutant "<id>" --file "<path>" --reason "<why>"`). Note: new exemptions stay `pendingExemptions` until merged to the base branch.

## Done when
All unit and regression tests pass deterministically at public seams, and configured `coverage` and `mutation` thresholds in `.agent/sealit-config.json` pass cleanly.

</details>

## `/sealit-gate`

Use when running two independent reviews (spec and security) on a branch or PR, executing sealit gate, signing an SSHSIG or HMAC-SHA256 merge receipt, or generating PR evidence.

<details>
<summary>View full <code>.agent/skills/sealit-gate/SKILL.md</code></summary>

## When to use / When NOT to use
- **Use when** auditing a branch diff with two independent reviews (spec and security), executing `sealit gate`, signing the `HEAD`-bound merge receipt in `docs/audit/records/`, and generating structured PR proof.
- **Not for** writing initial feature slices (use `sealit-tdd` or `sealit-flow`).

## Engine check
Check for `.agent/sealit-config.json` first. Without it, **stop**: `sealit gate`, merge receipts, and `sealit verify` require the Sealit engine—never simulate or claim a passed gate or receipt without it, and offer `/sealit check` (zero-config check) or `/sealit init`.

## Why Two Independent Reviews
`sealit review plan` emits two independent subagent briefs backed by repo context pointers (`PRODUCT.md`, `docs/specs/*`, `docs/adr/*`, `GLOSSARY.md`, `CONTRIBUTING.md`, session ticket):
1. **Spec Fidelity & Peer Reviewer**: Checks missing/partial spec requirements, unrequested scope creep, and public-seam TDD quality.
2. **Architecture & Security Reviewer**: Checks layer rules (including `.archlens/policy.json` when present), fail-closed security, shell-free argv execution, documented repo standards, and deep-module vs. Fowler code-smell heuristics (`Feature Envy`, `Shotgun Surgery`, `Divergent Change`, `Primitive Obsession`, `Speculative Generality`).

Run both reviewers in parallel with fresh contexts and **keep their findings separate** so clean code style never masks a spec miss (and vice versa). Hard standard/layer/security/spec breaches are blockers; code smells are judgement calls for targeted refactoring.

## Steps

1. **Build & Dispatch the Two-Axis Review Plan**:
   ```bash
   node .agent/scripts/sealit-engine.mjs review plan --json
   ```
   - In `docs-only` mode: run `sealit gate --no-cache` and `sealit receipt --docs-only --commit`.
   - In `code` mode: spawn two isolated read-only subagents (your harness's subagent tool, e.g. Claude Code's `Task`) in parallel for `reviewPlan.reviewers`, instructing each to return `verdict: approve | request-changes`, `blockers: []`, and `notes`. If `reviewPlan.diffTruncated` is `true`, tell both subagents to inspect the omitted `modifiedFiles` directly via `git diff` before returning a verdict.

2. **Remediate Blockers & Commit Refactors Before Gating**:
   Fix every blocker (and any worthwhile smell refactors) with failing-first tests and **commit to clean `HEAD`** before running the gate, because merge receipts bind exact `headSha` and `treeSha`.

3. **Run Single-Path Gate, Sign & Commit Receipt Atomically, and Emit PR Proof**:
   ```bash
   node .agent/scripts/sealit-engine.mjs gate --no-cache

   # Atomically signs receipt, commits docs/AUDIT_CHAIN.jsonl through pre-commit,
   # runs `sealit verify`, and returns the PR proof body (`prBody`).
   # Use --commit only with --verdict approve (in SSHSIG repos, signer principal comes from .agent/allowed_signers):
   node .agent/scripts/sealit-engine.mjs review record \
     --verdict approve \
     --reviewer "@sealit-gate" \
     --peer-review "<spec_axis_notes>" \
     --arch-review "<arch_security_axis_notes>" \
     --commit
   ```
   - Repositories using per-record storage (`docs/audit/records/`) avoid concurrent PR audit conflicts; on legacy `docs/AUDIT_CHAIN.jsonl` repos, never hand-edit the JSONL (`audit reindex --base <branch> --write` only re-links local chain history before re-gating, while `audit migrate --write` transitions a migrated repo to `docs/audit/records/`).

## Confirm with user before
- Dismissing any security, architectural, or spec-fidelity blocker, or recording an approving merge receipt when required by repo policy.

## Done when
Both review axes report `0` blockers, `sealit gate --no-cache` exits `0`, a valid signed merge receipt (`GATE-RECEIPT-*`) is committed under `docs/audit/records/` (or legacy `docs/AUDIT_CHAIN.jsonl`), `sealit verify` exits `0`, and `sealit pr-body` summarizes proof and merge danger.

</details>

## `/sealit-flow`

Use when delivering a feature, bug fix, or wide refactor end-to-end across vertical slices, branch/worktree sessions, TDD, gate verification, and signed PR receipt.

<details>
<summary>View full <code>.agent/skills/sealit-flow/SKILL.md</code></summary>

## When to use / When NOT to use
- **Use when** delivering a code or documentation change from branch setup (`begin`) through alignment, vertical-slice TDD, two independent reviews (spec and security), `gate`, signed merge receipt, PR, and `end`.
- **Not for** read-only status checks (`sealit check` / `status`) or standalone greenfield discovery (`sealit-spec`).

## Engine check
Check for `.agent/sealit-config.json` first. Without it, **stop**: governed branch sessions, `sealit gate`, merge receipts, and `sealit verify` require the Sealit engine—offer `/sealit init` (or use `sealit-spec` / `sealit-tdd` directly for standalone un-gated work).

## Core Invariants & Slicing Strategy
1. **Protected-Branch Git Flow**: Never commit, merge, or push directly to `main` or `develop`. Feature/fix/chore PRs target `develop` (or `main` on trunk-only repos without `develop`); PRs targeting `main` originate exclusively from `develop` when `develop` exists.
2. **Tracer-Bullet Vertical Slicing**: Break multi-part work into narrow, end-to-end vertical slices that cut cleanly across necessary layers and stay verifiable on their own. Do any enabling prefactoring first.
3. **Wide Refactors Use Expand–Contract**: When a mechanical change spans too many callers for one vertical slice, sequence as **Expand** (add new interface beside old, tests green) -> **Migrate** (move callers in bounded batches) -> **Contract** (delete old form once unused).
4. **Optional Parallel Subagent Worktrees**: For independent slices in a task graph, spawn isolated read-only or implementer subagents (your harness's subagent tool, e.g. Claude Code's `Task`) using sparse **context pointers** (`PRODUCT.md`, `docs/specs/*`, `GLOSSARY.md`, commits), each bound to its own worktree against the feature/integration branch:
   ```bash
   node .agent/scripts/sealit-engine.mjs begin --issue <slice-id> --title "<slice>" --base <feature-branch> --worktree .worktrees/<slice-id>
   ```
   Merge completed slice branches cleanly into `<feature-branch>`, remove clean worktrees via `sealit end --issue <slice-id>`, and run the full `sealit gate --no-cache` + merge receipt once on `<feature-branch>`.

## End-to-End Delivery Steps (`begin -> slice TDD -> gate -> receipt -> PR -> end`)

```bash
# 1. Start feature branch & governed session
node .agent/scripts/sealit-engine.mjs begin --issue <id> --title "<short-desc>" --type <feat|fix|chore|refactor> --checkout

# 2. Align specs/GLOSSARY.md/ADRs if needed (sealit-spec / sealit-adr) & build vertical slices via TDD (sealit-tdd)
node .agent/scripts/sealit-engine.mjs drift
node .agent/scripts/sealit-engine.mjs test --affected-only

# 3. Run two independent reviews, commit any refactors, run single gate & seal merge receipt atomically on clean HEAD (sealit-gate)
node .agent/scripts/sealit-engine.mjs gate --no-cache
# (docs-only: node .agent/scripts/sealit-engine.mjs receipt --docs-only --commit)
# (code mode: run sealit-gate review plan -> review record --verdict approve --commit)

# 4. Open PR using the returned prBody -> after merge, close session
# (Per-record docs/audit/records/ merges conflict-free; on legacy AUDIT_CHAIN.jsonl repos, audit migrate --write switches to per-record files—audit reindex alone does not avoid remote server merge conflicts)
node .agent/scripts/sealit-engine.mjs end --issue <id>
```

## Confirm with user before
- Approving an ADR (`adr decide --status approve`), recording an approving merge receipt, pushing to a remote repository, or merging a PR.

## Done when
`sealit gate --no-cache` and `sealit verify` pass on clean `HEAD`, the PR body includes measured proof and merge-danger classification (`sealit pr-body`), PR checks pass, and `sealit end --issue <id>` closes the session.

</details>
