import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const SITE_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SYNC_SCRIPT = path.join(SITE_DIR, 'scripts', 'sync-from-kernel.mjs');

describe('sync-from-kernel generator', () => {
  it('generates v0.4.0 CLI reference, config fields, skills, specs, changelog, and llms.txt into SEALIT_SITE_ROOT', async () => {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'sealit-dev-sync-'));
    const kernelDir = path.join(tmp, 'kernel');
    const siteDir = path.join(tmp, 'site');
    try {
      fs.mkdirSync(path.join(kernelDir, '.agent', 'scripts'), { recursive: true });
      fs.mkdirSync(path.join(kernelDir, '.agent', 'schemas'), { recursive: true });
      fs.mkdirSync(path.join(kernelDir, '.agent', 'skills', 'sealit'), { recursive: true });
      fs.mkdirSync(path.join(kernelDir, 'docs', 'specs'), { recursive: true });
      fs.mkdirSync(path.join(siteDir, 'src', 'content', 'docs'), { recursive: true });

      fs.writeFileSync(path.join(kernelDir, 'package.json'), JSON.stringify({ version: '0.4.0' }), 'utf8');
      fs.writeFileSync(path.join(kernelDir, '.agent', 'scripts', 'sealit-engine.mjs'), 'console.log("sealit check --help");\n', 'utf8');
      fs.writeFileSync(path.join(kernelDir, '.agent', 'schemas', 'sealit-config.schema.json'), JSON.stringify({ title: 'Sealit Config Schema' }), 'utf8');
      fs.writeFileSync(path.join(kernelDir, '.agent', 'skills', 'sealit', 'SKILL.md'), '---\ndescription: "CLI router"\n---\n# Sealit\nBody\n', 'utf8');
      fs.writeFileSync(path.join(kernelDir, 'docs', 'specs', 'cap-04-gate.md'), '# CAP-04 Gate\nSpec body\n', 'utf8');
      fs.writeFileSync(path.join(kernelDir, 'PRODUCT.md'), '# Product\nSee `docs/specs/cap-04-gate.md`.\n', 'utf8');
      fs.writeFileSync(path.join(kernelDir, 'CHANGELOG.md'), '# Changelog\n## [0.4.0]\n- Added 4-level adoption ladder\n', 'utf8');

      const prevKernel = process.env.SEALIT_KERNEL_DIR;
      const prevSite = process.env.SEALIT_SITE_ROOT;
      process.env.SEALIT_KERNEL_DIR = kernelDir;
      process.env.SEALIT_SITE_ROOT = siteDir;
      try {
        await import(`${pathToFileURL(SYNC_SCRIPT).href}?t=${Date.now()}`);
      } finally {
        if (prevKernel === undefined) delete process.env.SEALIT_KERNEL_DIR; else process.env.SEALIT_KERNEL_DIR = prevKernel;
        if (prevSite === undefined) delete process.env.SEALIT_SITE_ROOT; else process.env.SEALIT_SITE_ROOT = prevSite;
      }

      const cliDoc = fs.readFileSync(path.join(siteDir, 'src', 'content', 'docs', 'reference', 'cli.md'), 'utf8');
      assert.match(cliDoc, /Complete 26-command engine reference/);
      assert.match(cliDoc, /Start simple:/);
      assert.match(cliDoc, /v0\.4\.0/);

      const cfgDoc = fs.readFileSync(path.join(siteDir, 'src', 'content', 'docs', 'reference', 'configuration.md'), 'utf8');
      assert.match(cfgDoc, /`level`/);
      assert.match(cfgDoc, /`branching`/);
      assert.match(cfgDoc, /`receipts\.storage`/);
      assert.match(cfgDoc, /`receipts\.requireForDocsOnly`/);

      const llmsTxt = fs.readFileSync(path.join(siteDir, 'public', 'llms.txt'), 'utf8');
      assert.match(llmsTxt, /Catches when your AI coding agent fakes its tests/);
      assert.match(llmsTxt, /30-second zero-config setup/);
      assert.match(llmsTxt, /All 26 commands/);
    } finally {
      fs.rmSync(tmp, { recursive: true, force: true });
    }
  });
});
