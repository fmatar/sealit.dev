---
title: Mutation Testing & Exemptions
description: Diff-scoped Stryker mutation testing, bounded parallel shards, tamper-safe CI caching, and human-audited mutant exemptions.
---

Line coverage proves code *executed*; mutation testing proves your assertions actually *catch bugs*. Sealit makes mutation testing practical on every PR by scoping mutants strictly to your changed Git hunks and parallelizing across shards.

## Diff-Scoped & Parallel Stryker Shards

When a module configures StrykerJS (`"mutation": "./node_modules/.bin/stryker run"`):

1. **Hunk-level scoping**: Sealit parses `git diff` hunks and passes exact `file.mjs:start-end` targets to Stryker so only lines you actually changed are mutated.
2. **Bounded parallel shards**: When multiple source files change and each maps cleanly 1:1 to a unit test suite, Sealit splits them into isolated shards running concurrently (`SEALIT_SHARD_CONCURRENCY`, bounded by CPU count):
   - Each shard gets its own `.stryker-tmp/shard-N-<stem>` sandbox and `.stryker-tmp` is added to every shard's `ignorePatterns` so sibling sandboxes never collide.
   - Each shard writes a per-module incremental cache (`reports/stryker-<stem>-incremental.json`) and its own JSON report, then merges results and enforces the threshold.
3. **Fail-closed protections**:
   - **No unmutated source smuggling**: Adding a new source file outside Stryker's `mutate` scope fails immediately with `diff-unmutated-sources`.
   - **No disable-directive smuggling**: Adding `// Stryker disable ...` comments in a PR diff fails the gate automatically.
   - **No stale or symlinked cache poisoning**: Symlinked or git-tracked incremental cache files are refused.

```bash
# Run diff-scoped mutation manually
npx @sealit/cli mutation

# Override parallel shard concurrency (set 1 for sequential)
SEALIT_SHARD_CONCURRENCY=2 npx @sealit/cli gate --no-cache

# Run full-repository mutation baseline
npx @sealit/cli mutation --full
```

## Audited Equivalent-Mutant Exemptions

Occasionally a surviving mutant is genuinely equivalent (no observable behavior changes). Rather than lowering your threshold or adding `// Stryker disable`, record a **stable mutant-identity exemption** bound to the file and mutant fingerprint:

```bash
# Inspect surviving mutants, then record an audited exemption
npx @sealit/cli exemption add \
  --mutant "<stable-mutant-id>" \
  --file "src/parser.mjs" \
  --reason "Equivalent boundary check: input is pre-validated to >= 0"

# List active exemptions
npx @sealit/cli exemption list
```

Exemptions are stored in `.agent/sealit-config.json` (which triggers `INV-03` drift review) and verified by mutant fingerprint — so an exemption from Run A can never silently waive a different surviving mutant in Run B.
