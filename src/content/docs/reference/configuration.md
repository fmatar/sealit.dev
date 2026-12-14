---
title: Configuration Schema
description: Schema-validated .agent/sealit-config.json reference synced directly from sealit-config.schema.json.
---

> Canonical JSON Schema URL: [`https://sealit.dev/schemas/sealit-config.schema.json`](/schemas/sealit-config.schema.json)

Sealit reads `.agent/sealit-config.json` at repository root and validates it strictly against its JSON Schema before executing any gate step (`sealit config check`).

## Top-Level Fields

| Field | Type | Required | Description |
| :--- | :--- | :---: | :--- |
| `$schema` | `string` | No | Points to `./schemas/sealit-config.schema.json` or `https://sealit.dev/schemas/sealit-config.schema.json` for editor validation |
| `version` | `string` | **Yes** | Configuration schema version (currently `"0.1.0"`) |
| `ci.runsOn` | `string | string[]` | No | GitHub Actions runner label(s) used by `sealit ci-workflow` (default `"ubuntu-latest"`) |
| `ci.checkName` | `string` | No | Required status check name enforced by `sealit protect` |
| `archlens.enabled` | `boolean` | No | Enable concentric Clean Architecture ring validation (default `true`) |
| `archlens.policyPath` | `string` | No | Path to ring policy JSON (default `".archlens/policy.json"`) |
| `modules` | `Module[]` | **Yes** | One or more repository modules (auto-discovered for monorepos by `sealit init`) |
| `exemptions` | `Exemption[]` | No | Human-audited equivalent-mutant exemptions (`{ id, file, reason, addedAt }`) |

## Module Object (`modules[]`)

| Field | Type | Required | Description |
| :--- | :--- | :---: | :--- |
| `name` | `string` | **Yes** | Unique module identifier (e.g. `"root"`, `"api"`, `"crates-core"`) |
| `path` | `string` | **Yes** | Relative directory inside the repository (`"."` for single-package repos) |
| `language` | `string` | No | `javascript`, `typescript`, `python`, `go`, `rust`, `java`, or custom |
| `commands.lint` | `string | string[] | null` | No | Shell-free lint command (executed via `execFileSync`, `INV-04`) |
| `commands.build` | `string | string[] | null` | No | Shell-free build command |
| `commands.test` | `string | string[] | null` | No | Shell-free unit test command |
| `commands.coverage` | `string | string[] | null` | No | Shell-free coverage command producing LCOV, Cobertura, JaCoCo, or Go `coverprofile` |
| `commands.coverageFile` | `string | null` | No | Path to coverage report relative to `module.path` |
| `commands.mutation` | `string | string[] | null` | No | Diff-scoped mutation command (Stryker, PIT, mutmut, cargo-mutants, go-mutesting) |
| `thresholds.diffCoverage` | `number | null` | No | Minimum diff line coverage percentage (`0`–`100`, default `85`) |
| `thresholds.mutationScore` | `number | null` | No | Minimum diff mutation kill score percentage (`0`–`100`, default `80`) |

## Example `.agent/sealit-config.json`

```json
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
```

## Raw JSON Schema

<details>
<summary>Inspect full <code>Sealit Alignment + Proof Kernel Configuration (v0.1.0)</code></summary>

```json
{
  "$schema": "https://json-schema.org/draft/2020-12/schema",
  "$id": "https://sealit.dev/schemas/sealit-config.schema.json",
  "title": "Sealit Alignment + Proof Kernel Configuration (v0.1.0)",
  "description": "Repository configuration for sealit modules, test/coverage/mutation commands, thresholds, CI checks, Archlens ring policy, and audited mutant exemptions.",
  "type": "object",
  "required": ["version", "modules"],
  "properties": {
    "$schema": { "type": "string" },
    "version": {
      "type": "string",
      "minLength": 1,
      "pattern": "\\S"
    },
    "ci": {
      "type": "object",
      "properties": {
        "runsOn": {
          "oneOf": [
            { "type": "string", "minLength": 1, "pattern": "^[^\\u0000-\\u001f\\u007f]*\\S[^\\u0000-\\u001f\\u007f]*$" },
            {
              "type": "array",
              "minItems": 1,
              "items": { "type": "string", "minLength": 1, "pattern": "^[^\\u0000-\\u001f\\u007f]*\\S[^\\u0000-\\u001f\\u007f]*$" }
            }
          ]
        },
        "checkName": {
          "type": "string",
          "minLength": 1,
          "pattern": "^[^\\r\\n]*\\S[^\\r\\n]*$"
        }
      },
      "additionalProperties": false
    },
    "archlens": {
      "type": "object",
      "properties": {
        "enabled": { "type": "boolean" },
        "policyPath": { "type": "string", "minLength": 1 }
      },
      "additionalProperties": false
    },
    "modules": {
      "type": "array",
      "minItems": 1,
      "items": {
        "type": "object",
        "required": ["name", "path", "commands"],
        "properties": {
          "name": { "type": "string", "minLength": 1, "pattern": "\\S" },
          "path": { "type": "string", "minLength": 1, "pattern": "\\S" },
          "language": { "type": "string", "minLength": 1, "pattern": "\\S" },
          "stack": { "type": "string", "deprecated": true },
          "commands": {
            "type": "object",
            "properties": {
              "lint": { "$ref": "#/$defs/commandSpec" },
              "build": { "$ref": "#/$defs/commandSpec" },
              "test": { "$ref": "#/$defs/commandSpec" },
              "coverage": { "$ref": "#/$defs/commandSpec" },
              "coverageFile": { "type": ["string", "null"] },
              "mutation": { "$ref": "#/$defs/commandSpec" }
            },
            "additionalProperties": false
          },
          "thresholds": {
            "type": "object",
            "properties": {
              "diffCoverage": { "type": ["number", "null"], "minimum": 0, "maximum": 100 },
              "mutationScore": { "type": ["number", "null"], "minimum": 0, "maximum": 100 }
            },
            "additionalProperties": false
          }
        },
        "additionalProperties": false
      }
    },
    "exemptions": {
      "type": "array",
      "items": {
        "type": "object",
        "required": ["id", "file", "reason"],
        "properties": {
          "id": { "type": "string", "minLength": 1 },
          "file": { "type": "string", "minLength": 1 },
          "reason": { "type": "string", "minLength": 5, "pattern": "\\S" },
          "addedAt": { "type": "string" }
        },
        "additionalProperties": false
      }
    },
    "gates": { "type": "object", "deprecated": true },
    "testing": { "type": "object", "deprecated": true },
    "lanes": { "type": "object", "deprecated": true },
    "projectManagement": { "type": "object", "deprecated": true },
    "profile": { "type": "string", "deprecated": true },
    "generatedAt": { "type": "string", "deprecated": true }
  },
  "$defs": {
    "commandSpec": {
      "oneOf": [
        { "type": "null" },
        { "type": "string", "minLength": 1, "pattern": "\\S" },
        { "type": "array", "minItems": 1, "items": { "type": "string", "minLength": 1, "pattern": "\\S" } }
      ]
    }
  },
  "additionalProperties": false
}
```

</details>
