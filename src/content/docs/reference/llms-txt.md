---
title: AI Agent Docs (llms.txt)
description: Machine-readable llms.txt and llms-full.txt endpoints served directly from sealit.dev for coding agents and MCP tools.
---

`sealit.dev` publishes raw, zero-HTML Markdown endpoints at the site root so AI coding agents, RAG pipelines, and IDE assistants can load Sealit's documentation without scraping HTML:

| Endpoint | Contents |
| :--- | :--- |
| [`https://sealit.dev/llms.txt`](/llms.txt) | Concise index of every guide, reference, spec, and CLI overview |
| [`https://sealit.dev/llms-full.txt`](/llms-full.txt) | Complete concatenated Markdown of the entire `sealit.dev` documentation suite |
| [`https://sealit.dev/schemas/sealit-config.schema.json`](/schemas/sealit-config.schema.json) | Live JSON Schema for `.agent/sealit-config.json` |

## Using with Coding Agents

Point Claude Code, Cursor, Codex, or Antigravity at the index or full manual:

```text
Read https://sealit.dev/llms.txt and configure this repository with Sealit SSHSIG signing and GitLab CI.
```

Both `/llms.txt` and `/llms-full.txt` are regenerated automatically from the `fmatar/sealit` kernel on every release build, so agent-facing docs never fall out of sync with the CLI.
