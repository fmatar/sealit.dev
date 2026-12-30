import { defineConfig } from 'astro/config';
import starlight from '@astrojs/starlight';

export default defineConfig({
  site: 'https://sealit.dev',
  integrations: [
    starlight({
      title: 'sealit',
      description:
        'Alignment and Proof Kernel for AI Coding Agents — Spec/ADR drift guard, diff coverage & mutation gate, and cryptographic SSHSIG / HMAC-SHA256 merge receipts.',
      logo: {
        light: './src/assets/logo-light.svg',
        dark: './src/assets/logo-dark.svg',
        replacesTitle: true,
      },
      favicon: '/favicon.svg',
      social: [
        { icon: 'github', label: 'GitHub', href: 'https://github.com/fmatar/sealit' },
      ],
      editLink: {
        baseUrl: 'https://github.com/fmatar/sealit.dev/edit/main/',
      },
      customCss: ['./src/styles/sealit.css'],
      components: {
        Header: './src/components/SealitHeader.astro',
        Footer: './src/components/SealitFooter.astro',
      },
      head: [
        {
          tag: 'link',
          attrs: { rel: 'preconnect', href: 'https://fonts.googleapis.com' },
        },
        {
          tag: 'link',
          attrs: { rel: 'preconnect', href: 'https://fonts.gstatic.com', crossorigin: true },
        },
        {
          tag: 'link',
          attrs: {
            rel: 'stylesheet',
            href: 'https://fonts.googleapis.com/css2?family=IBM+Plex+Sans:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500;600&family=Space+Grotesk:wght@500;600;700&display=swap',
          },
        },
        {
          tag: 'meta',
          attrs: { name: 'theme-color', content: '#DC2626' },
        },
      ],
      sidebar: [
        {
          label: 'Getting Started',
          items: [
            { label: 'Why Sealit?', slug: 'getting-started/why-sealit' },
            { label: 'Quickstart (60s)', slug: 'getting-started/quickstart' },
            { label: 'Core Concepts', slug: 'getting-started/core-concepts' },
          ],
        },
        {
          label: 'Guides',
          items: [
            { label: 'Prompt Playbook (Daily Flow)', slug: 'guides/prompt-playbook' },
            { label: 'AI Agents & 6 Skills', slug: 'guides/ai-agents-and-skills' },
            { label: 'Zero-Secret SSHSIG Signing', slug: 'guides/sshsig-signing' },
            { label: 'GitHub Actions CI', slug: 'guides/ci-github-actions' },
            { label: 'GitLab CI & Self-Hosted Git', slug: 'guides/ci-gitlab' },
            { label: 'Polyglot & Monorepos', slug: 'guides/polyglot-and-monorepos' },
            { label: 'Layer Boundary Checks (Optional)', slug: 'guides/clean-architecture-rings' },
            { label: 'Mutation Testing & Exemptions', slug: 'guides/mutation-testing' },
            { label: 'Scaling the Audit Ledger', slug: 'guides/scaling-audit-ledger' },
          ],
        },
        {
          label: 'Optional Integrations',
          items: [
            { label: 'Archlens Companion (Optional)', slug: 'integrations/archlens' },
          ],
        },
        {
          label: 'Reference',
          items: [
            { label: 'CLI Reference (Under the Hood)', slug: 'reference/cli' },
            { label: 'Configuration Schema', slug: 'reference/configuration' },
            { label: 'Canonical Skills', slug: 'reference/skills' },
            { label: 'Receipt & Ledger Format', slug: 'reference/receipt-and-ledger' },
          ],
        },
        {
          label: 'Security & Architecture',
          items: [
            { label: 'Threat Model & Trust Boundaries', slug: 'security/threat-model' },
            { label: 'Capability Specs (CAP-01 – CAP-06)', slug: 'security/specifications' },
            { label: 'Changelog', slug: 'security/changelog' },
          ],
        },
      ],
    }),
  ],
});
