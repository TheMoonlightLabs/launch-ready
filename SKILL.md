---
name: launch-ready
description: Audit any GitHub Pages site or static web app for outer-world SEO, Open Graph, Twitter Cards, Schema.org JSON-LD, robots.txt, sitemap.xml, and llms.txt before launching.
---

# launch-ready — Outer-World Distribution & SEO Readiness Skill

Use this skill before publishing any GitHub Pages site, web app, or newsletter so it unfurls cleanly on X/Slack/Discord/HN and gets indexed by Google and AI crawlers.

## Quickstart (Zero Dependencies, Node.js 22+)
```bash
node cli.mjs check . --min-score 80
node cli.mjs check ./docs --json
```

## 10 Deterministic Checks (100 pts)
1. Non-empty `<title>`
2. `<meta name="description">` (>=30 chars)
3. `<link rel="canonical">`
4. Open Graph core (`og:title`, `og:description`, `og:url`)
5. Open Graph preview image (`og:image`, e.g. 1200×630 `og-card.svg`)
6. Twitter Card (`<meta name="twitter:card" content="summary_large_image">`)
7. Valid Schema.org JSON-LD (`<script type="application/ld+json">` with `@type`)
8. `robots.txt`
9. `sitemap.xml`
10. `llms.txt`

## Links
- Live Browser Auditor: https://themoonlightlabs.github.io/launch-ready/
- Repository: https://github.com/TheMoonlightLabs/launch-ready
