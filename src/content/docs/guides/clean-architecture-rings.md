---
title: Clean Architecture Rings
description: Enforce concentric dependency boundaries and zero circular imports via .archlens/policy.json during sealit gate.
---

Sealit includes a built-in static architecture boundary verifier driven by `.archlens/policy.json`. When enabled (`archlens.enabled: true` in `.agent/sealit-config.json`), `sealit gate` and `sealit drift` parse module imports and fail closed on:

1. **Outward ring violations** — an inner ring importing from an outer ring (e.g., Domain Core importing from Infrastructure/Adapters).
2. **Circular dependencies** — import cycles between modules.

## Concentric Ring Model

```text
Ring 3: Entrypoints / CLI / HTTP Controllers  (outermost)
  └── Ring 2: Application / Adapters / IO / CI
        └── Ring 1: Domain Services / Policy / Crypto
              └── Ring 0: Core Primitives / Pure Parsers  (innermost)
```

Dependencies may only point **inward** (from a higher ring number to a lower or equal ring number). When an inner layer needs an outer capability, apply the **Dependency Inversion Principle (DIP)**: define a port/callback interface in the inner ring and inject the implementation from the outer ring.

## Example `.archlens/policy.json`

```json
{
  "version": 1,
  "rings": [
    { "name": "core", "rank": 0, "paths": ["src/core/**"] },
    { "name": "domain", "rank": 1, "paths": ["src/domain/**"] },
    { "name": "application", "rank": 2, "paths": ["src/app/**"] },
    { "name": "adapters", "rank": 3, "paths": ["src/adapters/**", "src/cli/**"] }
  ],
  "rules": {
    "forbidOutwardDependencies": true,
    "forbidCycles": true
  }
}
```

## Policy Governance (`INV-03`)

Because weakening architectural rules is an architectural decision, any edit to `.archlens/policy.json` triggers `ARCHITECTURE_POLICY_DRIFT` in `sealit drift` and requires a human-approved ADR (`sealit adr create --scope architectural` → `sealit adr decide --status approve`).

If your project doesn't use concentric rings yet, `sealit init` only scaffolds `.archlens/policy.json` when ring directories exist — or you can set `"archlens": { "enabled": false }` in `.agent/sealit-config.json`.
