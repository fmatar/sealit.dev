#!/usr/bin/env node
/**
 * Sync canonical kernel artifacts (brand assets, JSON schema, CLI --help,
 * 6 canonical skills, CAP-01..06 specs, CHANGELOG, and llms.txt) from the
 * fmatar/sealit repository into this Astro Starlight site.
 *
 * Resolution order for kernel root:
 *   1. SEALIT_KERNEL_DIR env var
 *   2. ./.kernel (CI checkout path)
 *   3. ../sealit (local sibling checkout)
 */
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const SITE_ROOT = path.resolve(process.env.SEALIT_SITE_ROOT || path.join(path.dirname(fileURLToPath(import.meta.url)), '..'));
const IF_AVAILABLE = process.argv.includes('--if-available');

function resolveKernelDir() {
  const candidates = [
    process.env.SEALIT_KERNEL_DIR,
    path.join(SITE_ROOT, '.kernel'),
    path.resolve(SITE_ROOT, '..', 'sealit'),
  ].filter(Boolean);
  for (const dir of candidates) {
    if (fs.existsSync(path.join(dir, '.agent', 'scripts', 'sealit-engine.mjs'))) {
      return path.resolve(dir);
    }
  }
  return null;
}

function writeFile(relPath, content) {
  const abs = path.join(SITE_ROOT, relPath);
  fs.mkdirSync(path.dirname(abs), { recursive: true });
  fs.writeFileSync(abs, content, 'utf8');
}

function copyAsset(kernelDir, fromRel, toRel) {
  const src = path.join(kernelDir, fromRel);
  if (!fs.existsSync(src)) return;
  const dst = path.join(SITE_ROOT, toRel);
  fs.mkdirSync(path.dirname(dst), { recursive: true });
  fs.copyFileSync(src, dst);
}

function parseFrontmatter(raw) {
  const m = raw.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/);
  if (!m) return { meta: {}, body: raw };
  const meta = {};
  for (const line of m[1].split(/\r?\n/)) {
    const kv = line.match(/^([A-Za-z0-9_-]+):\s*(.*)$/);
    if (kv) meta[kv[1]] = kv[2].replace(/^["']|["']$/g, '').trim();
  }
  return { meta, body: m[2].trim() };
}

function stripLeadingH1(md) {
  return md.replace(/^#\s+[^\r\n]+\r?\n+/, '').trim();
}

function renderCliReference(kernelDir, version) {
  const enginePath = path.join(kernelDir, '.agent', 'scripts', 'sealit-engine.mjs');
  const helpOutput = execFileSync(process.execPath, [enginePath, '--help'], {
    cwd: kernelDir,
    encoding: 'utf8',
  }).trim();

  return `---
title: CLI Reference (Under the Hood)
description: Complete 26-command engine reference for sealit check, the 4-level adoption ladder, agent skills, and CI pipelines (v${version}).
---

> **Start simple:** Run \`npx --yes @sealit/cli check\` (or \`uses: fmatar/sealit-action@v1\` in GitHub Actions) with zero setup, or adopt incrementally via \`npx --yes @sealit/cli init --level agent|drift|proof\` (and step up anytime with \`sealit upgrade --level <0..3>\`). Drive day-to-day work from **Claude Code**, **Antigravity**, **Cursor**, **Codex**, or **Copilot** via [\`/sealit-flow\`](/guides/prompt-playbook/). This page documents every deterministic Sealit engine command (**v${version}**).

## Full Command Reference

\`\`\`text
${helpOutput}
\`\`\`

## Exit Codes

| Exit Code | Meaning |
| :--- | :--- |
| \`0\` | Command succeeded / gate passed / receipt verified |
| \`1\` | Verification failure (drift uncovered, coverage or mutation below threshold, invalid/forged receipt, architecture violation, secret leak) |
| \`2\` | Invalid CLI usage, unknown flag, or malformed flag value |

## Global Flags

| Flag | Description |
| :--- | :--- |
| \`--json\` | Emit structured JSON on stdout (ideal for scripts and AI agent tool wrappers) |
| \`--verbose\` | Stream full underlying lint, test, coverage, and mutation tool output |
| \`--help\`, \`-h\` | Print command usage |
| \`--version\`, \`-v\` | Print installed \`@sealit/cli\` version |

## Environment Variables

| Variable | Purpose |
| :--- | :--- |
| \`SEALIT_SIGNING_KEY\` | Path to personal SSH private key for asymmetric \`SSHSIG\` receipt signing |
| \`SEALIT_RECEIPT_KEY\` | Shared \`HMAC-SHA256\` receipt key (standard mode; set as masked CI secret) |
| \`SEALIT_SHARD_CONCURRENCY\` | Max parallel Stryker mutation shards (defaults to bounded CPU share; set \`1\` for sequential execution) |
`;
}

function renderConfigurationReference(kernelDir) {
  const schemaPath = path.join(kernelDir, '.agent', 'schemas', 'sealit-config.schema.json');
  const rawSchema = fs.readFileSync(schemaPath, 'utf8');
  const schema = JSON.parse(rawSchema);

  return `---
title: Configuration Schema
description: Schema-validated .agent/sealit-config.json reference synced directly from sealit-config.schema.json.
---

> Canonical JSON Schema URL: [\`https://sealit.dev/schemas/sealit-config.schema.json\`](/schemas/sealit-config.schema.json)

Sealit reads \`.agent/sealit-config.json\` at repository root and validates it strictly against its JSON Schema before executing any gate step (\`sealit config check\`).

## Top-Level Fields

| Field | Type | Required | Description |
| :--- | :--- | :---: | :--- |
| \`$schema\` | \`string\` | No | Points to \`./schemas/sealit-config.schema.json\` or \`https://sealit.dev/schemas/sealit-config.schema.json\` for editor validation |
| \`version\` | \`string\` | **Yes** | Configuration schema version (currently \`"0.1.0"\`) |
| \`level\` | \`0 \\| 1 \\| 2 \\| 3\` | No | Adoption ladder level (\`0=check\`, \`1=agent\`, \`2=drift\`, \`3=proof\`; omitted defaults to \`3\`; monotonic anti-downgrade floor across branch history) |
| \`branching\` | \`"trunk" \\| "gitflow"\` | No | Branch topology (\`"trunk"\` default on repos without \`develop\`; \`"gitflow"\` preserved when \`develop\` exists) |
| \`receipts.storage\` | \`"notes" \\| "records" \\| "both"\` | No | Merge receipt store (\`"notes"\` off-tree \`refs/notes/sealit\` default on new Level 3 configs; \`"records"\` fallback when omitted) |
| \`receipts.requireForDocsOnly\` | \`boolean\` | No | Require signed Stage 7 receipts for pure \`docs-only\` diffs (default \`false\` — docs-only PRs passing drift & secret scans merge without signing) |
| \`ci.runsOn\` | \`string \\| string[]\` | No | GitHub Actions runner label(s) used by \`sealit ci-workflow\` (default \`"ubuntu-latest"\`) |
| \`ci.checkName\` | \`string\` | No | Required status check name enforced by \`sealit protect\` |
| \`archlens.enabled\` | \`boolean\` | No | Enable concentric Clean Architecture ring validation (default \`true\`) |
| \`archlens.policyPath\` | \`string\` | No | Path to ring policy JSON (default \`".archlens/policy.json"\`) |
| \`modules\` | \`Module[]\` | **Yes** | One or more repository modules (auto-discovered for monorepos by \`sealit init\`) |
| \`exemptions\` | \`Exemption[]\` | No | Human-audited equivalent-mutant exemptions (\`{ id, file, reason, addedAt }\`) |

## Module Object (\`modules[]\`)

| Field | Type | Required | Description |
| :--- | :--- | :---: | :--- |
| \`name\` | \`string\` | **Yes** | Unique module identifier (e.g. \`"root"\`, \`"api"\`, \`"crates-core"\`) |
| \`path\` | \`string\` | **Yes** | Relative directory inside the repository (\`"."\` for single-package repos) |
| \`language\` | \`string\` | No | \`javascript\`, \`typescript\`, \`python\`, \`go\`, \`rust\`, \`java\`, or custom |
| \`commands.lint\` | \`string \| string[] \| null\` | No | Shell-free lint command (executed via \`execFileSync\`) |
| \`commands.build\` | \`string \| string[] \| null\` | No | Shell-free build command |
| \`commands.test\` | \`string \| string[] \| null\` | No | Shell-free unit test command |
| \`commands.coverage\` | \`string \| string[] \| null\` | No | Shell-free coverage command producing LCOV, Cobertura, JaCoCo, or Go \`coverprofile\` |
| \`commands.coverageFile\` | \`string \| null\` | No | Path to coverage report relative to \`module.path\` |
| \`commands.mutation\` | \`string \| string[] \| null\` | No | Diff-scoped mutation command (Stryker, PIT, mutmut, cargo-mutants, go-mutesting) |
| \`thresholds.diffCoverage\` | \`number \| null\` | No | Minimum diff line coverage percentage (\`0\`–\`100\`, default \`85\`) |
| \`thresholds.mutationScore\` | \`number \| null\` | No | Minimum diff mutation kill score percentage (\`0\`–\`100\`, default \`80\`) |

## Example \`.agent/sealit-config.json\`

\`\`\`json
{
  "$schema": "https://sealit.dev/schemas/sealit-config.schema.json",
  "version": "0.1.0",
  "ci": {
    "runsOn": "ubuntu-latest",
    "checkName": "Sealit Quality Gate"
  },
  "archlens": {
    "enabled": true,
    "policyPath": ".archlens/policy.json"
  },
  "modules": [
    {
      "name": "root",
      "path": ".",
      "language": "typescript",
      "commands": {
        "lint": "npm run lint",
        "build": "npm run build",
        "test": "npm test",
        "coverage": "npm run test:coverage",
        "coverageFile": "coverage/lcov.info",
        "mutation": "./node_modules/.bin/stryker run"
      },
      "thresholds": {
        "diffCoverage": 85,
        "mutationScore": 80
      }
    }
  ],
  "exemptions": []
}
\`\`\`

## Raw JSON Schema

<details>
<summary>Inspect full <code>${schema.title}</code></summary>

\`\`\`json
${rawSchema.trim()}
\`\`\`

</details>
`;
}

function renderSkillsReference(kernelDir) {
  const skillOrder = [
    'sealit',
    'sealit-spec',
    'sealit-adr',
    'sealit-tdd',
    'sealit-gate',
    'sealit-flow',
  ];
  const sections = [];
  const tableRows = [];

  for (const name of skillOrder) {
    const file = path.join(kernelDir, '.agent', 'skills', name, 'SKILL.md');
    if (!fs.existsSync(file)) continue;
    const { meta, body } = parseFrontmatter(fs.readFileSync(file, 'utf8'));
    const desc = meta.description || '';
    tableRows.push(`| \`/${name}\` | ${desc.replace(/\|/g, '\\|')} |`);
    sections.push(`## \`/${name}\`\n\n${desc}\n\n<details>\n<summary>View full <code>.agent/skills/${name}/SKILL.md</code></summary>\n\n${stripLeadingH1(body)}\n\n</details>`);
  }

  return `---
title: Canonical Skills
description: The 6 portable agent skills installed into Claude Code, Cursor, Codex, Antigravity, and GitHub Copilot.
---

> Auto-synced from \`.agent/skills/sealit*/SKILL.md\`. Run \`sealit skill-audit\` to verify frontmatter, length bounds, and hygiene across your repo.

## Skill Matrix

| Skill | Purpose |
| :--- | :--- |
${tableRows.join('\n')}

${sections.join('\n\n')}
`;
}

function syncSpecs(kernelDir) {
  const specsDir = path.join(kernelDir, 'docs', 'specs');
  const files = fs
    .readdirSync(specsDir)
    .filter((f) => f.endsWith('.md'))
    .sort();

  const indexRows = [];
  for (const file of files) {
    const raw = fs.readFileSync(path.join(specsDir, file), 'utf8');
    const titleMatch = raw.match(/^#\s+(.+)$/m);
    const title = titleMatch ? titleMatch[1].trim() : file.replace(/\.md$/, '');
    const slug = file.replace(/\.md$/, '');
    const cleanBody = stripLeadingH1(raw)
      .replace(/<!--[\s\S]*?-->/g, '')
      .trim();

    writeFile(
      `src/content/docs/security/specs/${file}`,
      `---\ntitle: ${JSON.stringify(title)}\ndescription: Canonical Sealit specification synced from docs/specs/${file}.\n---\n\n${cleanBody}\n`
    );
    indexRows.push(`- [${title}](/security/specs/${slug}/)`);
  }

  const productRaw = fs.readFileSync(path.join(kernelDir, 'PRODUCT.md'), 'utf8');
  const cleanProduct = stripLeadingH1(productRaw)
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/`docs\/specs\/(cap-[^`]+)\.md`/g, (_, s) => `[${s}](/security/specs/${s}/)`)
    .trim();

  writeFile(
    'src/content/docs/security/specifications.md',
    `---
title: Capability Specifications
description: Constitutional invariants (INV-01..04) and capability specs (CAP-01..06) synced from PRODUCT.md and docs/specs/.
---

> Auto-synced from \`PRODUCT.md\` and \`docs/specs/cap-*.md\`.

## Specification Documents

${indexRows.join('\n')}

---

${cleanProduct}
`
  );
}

function syncChangelog(kernelDir) {
  const raw = fs.readFileSync(path.join(kernelDir, 'CHANGELOG.md'), 'utf8');
  const body = stripLeadingH1(raw).trim();
  writeFile(
    'src/content/docs/security/changelog.md',
    `---
title: Changelog
description: Semantic Versioning release history for @sealit/cli, synced from CHANGELOG.md.
---

${body}
`
  );
}

function buildLlmsEndpoints(version) {
  const llmsTxt = `# sealit (v${version})

> Catches when your AI coding agent fakes its tests — zero-config changed-line mutation & coverage PR check (fmatar/sealit-action@v1 and npx @sealit/cli check), scaling up to Spec/ADR drift guards and signed SSHSIG / HMAC-SHA256 merge receipts. Zero runtime dependencies.

## Getting Started

- [Why Sealit?](https://sealit.dev/getting-started/why-sealit/): The AI coding trust gap and 4-layer defense model
- [Quickstart](https://sealit.dev/getting-started/quickstart/): 30-second zero-config setup with \`fmatar/sealit-action@v1\` or \`npx @sealit/cli check\`, plus \`npx @sealit/cli init\`
- [Core Concepts](https://sealit.dev/getting-started/core-concepts/): The 4 invariants, alignment vs proof, and session lifecycle

## Guides

- [Prompt Playbook (Daily Flow)](https://sealit.dev/guides/prompt-playbook/): Drive Sealit end-to-end via prompts (\`/sealit-flow\`, \`/sealit-spec\`, \`/sealit-tdd\`, \`/sealit-adr\`, \`/sealit-gate\`) with 4 human checkpoints
- [AI Agents & 6 Skills](https://sealit.dev/guides/ai-agents-and-skills/): Claude Code, Antigravity, Cursor, Codex, GitHub Copilot setup
- [Zero-Secret SSHSIG Signing](https://sealit.dev/guides/sshsig-signing/): Asymmetric OpenSSH receipts with \`.agent/allowed_signers\`
- [GitHub Actions CI](https://sealit.dev/guides/ci-github-actions/): Trusted base-branch verification before \`npm ci\`
- [GitLab CI & Self-Hosted Git](https://sealit.dev/guides/ci-gitlab/): \`sealit ci-workflow --provider gitlab\`, fork MR guards & secret scrubbing
- [Polyglot & Monorepos](https://sealit.dev/guides/polyglot-and-monorepos/): JS/TS, Python, Go, Rust, Java + npm/pnpm/Cargo/go.work auto-discovery
- [Layer Boundary Checks (Optional)](https://sealit.dev/guides/clean-architecture-rings/): Optional built-in JS/TS ring & \`tsconfig\` path-alias checks (zero runtime dependencies)
- [Mutation Testing & Exemptions](https://sealit.dev/guides/mutation-testing/): Diff-scoped Stryker, parallel shards, and audited exemptions
- [Scaling the Audit Ledger](https://sealit.dev/guides/scaling-audit-ledger/): Conflict-free per-record \`docs/audit/records/\` store, \`audit migrate\`, and \`audit checkpoint\`

## Optional Integrations

- [Archlens Companion (Optional)](https://sealit.dev/integrations/archlens/): Optional polyglot AST layer checks, visual workbench & MCP DIP refactoring companion

## Reference & Security

- [CLI Reference](https://sealit.dev/reference/cli/): All 26 commands, flags, exit codes, and environment variables
- [Configuration Schema](https://sealit.dev/reference/configuration/): \`.agent/sealit-config.json\` + JSON Schema at https://sealit.dev/schemas/sealit-config.schema.json
- [Canonical Skills](https://sealit.dev/reference/skills/): Full text of the 6 portable agent skills
- [Receipt & Ledger Format](https://sealit.dev/reference/receipt-and-ledger/): Per-record \`v0.2.0\` files, stale-branch squash \`treeDelta\`, legacy JSONL hash chain, and signed ADR/receipt payloads
- [Threat Model & Trust Boundaries](https://sealit.dev/security/threat-model/): Security guarantees, replay defense, and anti-downgrade rules
- [Capability Specifications](https://sealit.dev/security/specifications/): CAP-01 through CAP-06 specs and ADR lineage
- [Full Single-File Manual](https://sealit.dev/llms-full.txt): Complete documentation concatenated in raw Markdown
`;
  writeFile('public/llms.txt', llmsTxt);

  // Build llms-full.txt from all markdown docs in src/content/docs
  const docsDir = path.join(SITE_ROOT, 'src', 'content', 'docs');
  const walk = (dir) => {
    if (!fs.existsSync(dir)) return [];
    const out = [];
    for (const ent of fs.readdirSync(dir, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
      const full = path.join(dir, ent.name);
      if (ent.isDirectory()) out.push(...walk(full));
      else if ((ent.name.endsWith('.md') || ent.name.endsWith('.mdx')) && ent.name !== 'index.mdx') out.push(full);
    }
    return out;
  };
  const chunks = [`# sealit — Complete Documentation (v${version})\n\nSource: https://sealit.dev\n`];
  for (const file of walk(docsDir)) {
    const rel = path.relative(docsDir, file).replace(/\\/g, '/');
    const { meta, body } = parseFrontmatter(fs.readFileSync(file, 'utf8'));
    const cleanBody = body
      .replace(/^import\s+[^\n]+\n+/gm, '')
      .replace(/<TabItem\s+label="([^"]+)">/g, '### $1\n')
      .replace(/<\/?(?:Tabs|TabItem)[^>]*>/g, '')
      .trim();
    chunks.push(`\n---\n\n# ${meta.title || rel}\nURL: https://sealit.dev/${rel.replace(/\.mdx?$/, '/')}\n\n${cleanBody}\n`);
  }
  writeFile('public/llms-full.txt', chunks.join('\n'));
}

const kernelDir = resolveKernelDir();
if (!kernelDir) {
  if (IF_AVAILABLE) {
    console.log('[sync] No local kernel directory found; using committed synced docs.');
    process.exit(0);
  }
  console.error('[sync] Could not find sealit kernel repository. Set SEALIT_KERNEL_DIR or clone into ./.kernel or ../sealit.');
  process.exit(1);
}

const pkg = JSON.parse(fs.readFileSync(path.join(kernelDir, 'package.json'), 'utf8'));
const version = pkg.version || '0.1.0';

writeFile('src/generated/kernel-meta.json', `${JSON.stringify({ version }, null, 2)}\n`);
const sitePkgPath = path.join(SITE_ROOT, 'package.json');
if (fs.existsSync(sitePkgPath)) {
  const sitePkg = JSON.parse(fs.readFileSync(sitePkgPath, 'utf8'));
  if (sitePkg.version !== version) {
    sitePkg.version = version;
    fs.writeFileSync(sitePkgPath, `${JSON.stringify(sitePkg, null, 2)}\n`, 'utf8');
  }
}
const siteLockPath = path.join(SITE_ROOT, 'package-lock.json');
if (fs.existsSync(siteLockPath)) {
  const siteLock = JSON.parse(fs.readFileSync(siteLockPath, 'utf8'));
  let lockChanged = false;
  if (siteLock.version !== version) {
    siteLock.version = version;
    lockChanged = true;
  }
  if (siteLock.packages?.[''] && siteLock.packages[''].version !== version) {
    siteLock.packages[''].version = version;
    lockChanged = true;
  }
  if (lockChanged) {
    fs.writeFileSync(siteLockPath, `${JSON.stringify(siteLock, null, 2)}\n`, 'utf8');
  }
}

copyAsset(kernelDir, 'docs/logo-dark.svg', 'src/assets/logo-dark.svg');
copyAsset(kernelDir, 'docs/logo-light.svg', 'src/assets/logo-light.svg');
copyAsset(kernelDir, 'docs/icon.svg', 'public/favicon.svg');
copyAsset(kernelDir, 'docs/demo.svg', 'public/demo.svg');
copyAsset(kernelDir, '.agent/schemas/sealit-config.schema.json', 'public/schemas/sealit-config.schema.json');

writeFile('src/content/docs/reference/cli.md', renderCliReference(kernelDir, version));
writeFile('src/content/docs/reference/configuration.md', renderConfigurationReference(kernelDir));
writeFile('src/content/docs/reference/skills.md', renderSkillsReference(kernelDir));
syncSpecs(kernelDir);
syncChangelog(kernelDir);
buildLlmsEndpoints(version);

console.log(`[sync] Synced kernel v${version} from ${kernelDir} into sealit.dev.`);
