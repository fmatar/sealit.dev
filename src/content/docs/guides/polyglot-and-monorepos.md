---
title: Polyglot & Monorepos
description: Automatic stack detection, coverage & mutation parsers across JS/TS, Python, Go, Rust, and Java, plus workspace monorepo discovery.
---

Sealit is written in zero-dependency Node.js, while its verification engine natively parses coverage and mutation reports across **5 major ecosystems** and **workspace monorepos**.

## Supported Languages & Parsers

| Language | Auto-Detected Commands | Coverage Format | Mutation Parser |
| :--- | :--- | :--- | :--- |
| **JavaScript / TypeScript** | `npm` / `pnpm` / `yarn` / `bun`, `node --test`, Vitest, Jest, c8 | LCOV (`coverage/lcov.info`) | StrykerJS JSON (`reports/mutation/mutation.json`) |
| **Python** | `pytest`, `pytest --cov --cov-report=xml:coverage/coverage.xml` | Cobertura XML (`coverage/coverage.xml`) | `mutmut` |
| **Go** | `go test -coverprofile=coverage/cover.out ./...` | Go `coverprofile` (`coverage/cover.out`) | `go-mutesting` |
| **Rust** | `cargo clippy`, `cargo test`, `cargo llvm-cov --lcov` | LCOV (`coverage/lcov.info`) | `cargo-mutants` |
| **Java (Maven / Gradle)** | `mvn test`, `./gradlew test`, JaCoCo | JaCoCo XML (`jacoco.xml` / `jacocoTestReport.xml`) | PIT (`mutations.xml`) |

`sealit init` and `sealit upgrade` also automatically provision stack-appropriate `.gitignore` rules (`node_modules/`, `__pycache__/`, `.pytest_cache/`, `.coverage`, `target/`, `.gradle/`, `build/`) so coverage and build outputs never dirty your working tree before sealing a receipt.

## Workspace Monorepo Auto-Discovery

When you run `sealit init`, Sealit automatically inspects your repository root for workspace definitions and generates a separate module entry for every member:

- **JavaScript / TypeScript**: `package.json` `workspaces` (array or `{ packages: [...] }`) and `pnpm-workspace.yaml` — inheriting the root lockfile's package manager (`pnpm`, `yarn`, `bun`, or `npm`).
- **Rust**: `Cargo.toml` `[workspace]` `members = [...]` (scoped strictly to the `[workspace]` table).
- **Go**: `go.work` both `use ( ... )` blocks and single-line `use ./svc` directives.

### Safety & Naming Guarantees
- **Unique module names**: Colliding folder basenames (such as `apps/web` and `packages/web`) automatically receive distinct names (`web` and `packages-web`).
- **Symlink & traversal safety**: Workspace expansion uses `lstatSync` (skipping symlinked member directories), ignores `!negated` and `..` patterns, and bounds glob depth and fanout.
- **Diff-scoped execution**: During `sealit gate`, only modules with modified files in the current branch diff execute their test, coverage, and mutation steps — keeping large monorepos fast.

## Unimported 0% File Enforcement

Many coverage tools silently omit newly added files that were never imported by any test. Sealit cross-checks every changed source file in the Git diff against the parsed coverage report and scores any omitted file at **0%** — so an agent can never inflate diff coverage by leaving new files untested.
