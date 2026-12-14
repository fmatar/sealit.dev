# sealit.dev

Official documentation and landing site for [Sealit](https://github.com/fmatar/sealit) — built with **Astro Starlight** and deployed to **GitHub Pages** (`https://sealit.dev`).

## Local Development

```bash
npm install
npm run sync   # Pulls CLI --help, JSON Schema, 6 skills, CAP-01..06 specs, CHANGELOG, demo.svg, and llms.txt from ../sealit
npm run dev    # http://localhost:4321
```

## Production Build

```bash
npm run build  # Syncs (if ../sealit or .kernel is present) and builds static output to dist/
npm run preview
```

## Automated Sync & GitHub Pages Deployment

1. Create GitHub repository `fmatar/sealit.dev` and push `main`.
2. In **Settings → Pages**, set **Source** to **GitHub Actions** and configure custom domain **`sealit.dev`** (`public/CNAME` is already included).
3. On every push to `main` (or `repository_dispatch` `sealit-release` event from `fmatar/sealit`), `.github/workflows/deploy.yml` checks out `fmatar/sealit`, refreshes all synced docs & `/llms-full.txt`, builds `dist/`, and publishes to GitHub Pages.
