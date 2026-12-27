/**
 * launch-ready — Zero-dependency Outer-World Readiness Auditor
 * Scores HTML + site assets on 10 deterministic discoverability checks (0..100).
 */

function hasMeta(html, attrName, attrVal) {
  const re = new RegExp(
    `<meta[^>]*\\b${attrName}\\s*=\\s*["']${attrVal}["'][^>]*\\bcontent\\s*=\\s*["']([^"']+)["'][^>]*>` +
    `|<meta[^>]*\\bcontent\\s*=\\s*["']([^"']+)["'][^>]*\\b${attrName}\\s*=\\s*["']${attrVal}["'][^>]*>`,
    'i'
  );
  const m = html.match(re);
  return m ? (m[1] || m[2] || '').trim() : '';
}

function hasJsonLd(html) {
  const re = /<script[^>]*type\s*=\s*["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi;
  let m;
  while ((m = re.exec(html)) !== null) {
    try {
      const parsed = JSON.parse(m[1].trim());
      if (parsed && typeof parsed === 'object' && parsed['@type']) return true;
    } catch {
      // invalid JSON-LD block
    }
  }
  return false;
}

export function auditHtml(html, opts = {}) {
  const src = String(html || '');
  const titleMatch = src.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
  const title = titleMatch ? titleMatch[1].trim() : '';
  const desc = hasMeta(src, 'name', 'description');
  const canonical = /<link[^>]*\brel\s*=\s*["']canonical["'][^>]*\bhref\s*=\s*["'][^"']+["']/i.test(src);
  const ogTitle = hasMeta(src, 'property', 'og:title');
  const ogDesc = hasMeta(src, 'property', 'og:description');
  const ogUrl = hasMeta(src, 'property', 'og:url');
  const ogImage = hasMeta(src, 'property', 'og:image');
  const twitterCard = hasMeta(src, 'name', 'twitter:card');
  const jsonLd = hasJsonLd(src);
  const hasRss = /<link[^>]*\brel\s*=\s*["']alternate["'][^>]*type\s*=\s*["']application\/(rss|atom)\+xml["']/i.test(src);

  const checks = [
    { id: 'title', label: 'Non-empty <title>', pass: title.length >= 4, points: 10 },
    { id: 'meta_description', label: '<meta name="description"> (>=30 chars)', pass: desc.length >= 30, points: 10 },
    { id: 'canonical', label: '<link rel="canonical">', pass: canonical, points: 10 },
    { id: 'og_core', label: 'Open Graph core (og:title, og:description, og:url)', pass: Boolean(ogTitle && ogDesc && ogUrl), points: 10 },
    { id: 'og_image', label: 'Open Graph preview image (og:image)', pass: Boolean(ogImage), points: 10 },
    { id: 'twitter_card', label: 'Twitter Card (<meta name="twitter:card">)', pass: Boolean(twitterCard), points: 10 },
    { id: 'json_ld', label: 'Valid Schema.org JSON-LD (@type)', pass: jsonLd, points: 10 },
    { id: 'robots_txt', label: 'robots.txt present', pass: Boolean(opts.hasRobots), points: 10 },
    { id: 'sitemap_xml', label: 'sitemap.xml present', pass: Boolean(opts.hasSitemap), points: 10 },
    { id: 'llms_txt', label: 'llms.txt present (AI crawler discovery)', pass: Boolean(opts.hasLlms), points: 10 }
  ];

  const score = checks.reduce((sum, c) => sum + (c.pass ? c.points : 0), 0);
  const grade = score >= 90 ? 'A' : score >= 80 ? 'B' : score >= 60 ? 'C' : score >= 40 ? 'D' : 'F';
  const missing = checks.filter((c) => !c.pass).map((c) => c.id);
  const siteUrl = opts.url || 'https://example.com/';
  const safeTitle = title || 'Your Product Name';

  const snippetLines = [];
  if (!desc || desc.length < 30) {
    snippetLines.push(`<meta name="description" content="${safeTitle} — concise 1-sentence value proposition for search & social." />`);
  }
  if (!canonical) snippetLines.push(`<link rel="canonical" href="${siteUrl}" />`);
  if (!ogTitle) snippetLines.push(`<meta property="og:title" content="${safeTitle}" />`);
  if (!ogDesc) snippetLines.push(`<meta property="og:description" content="${desc || safeTitle}" />`);
  if (!ogUrl) snippetLines.push(`<meta property="og:url" content="${siteUrl}" />`);
  if (!ogImage) snippetLines.push(`<meta property="og:image" content="${siteUrl.replace(/\/$/, '')}/og-card.svg" />`);
  if (!twitterCard) snippetLines.push(`<meta name="twitter:card" content="summary_large_image" />`);
  if (!jsonLd) {
    snippetLines.push(`<script type="application/ld+json">{"@context":"https://schema.org","@type":"SoftwareApplication","name":"${safeTitle}","url":"${siteUrl}"}</script>`);
  }

  return {
    score,
    maxScore: 100,
    grade,
    hasRss,
    passed: checks.filter((c) => c.pass).map((c) => c.id),
    missing,
    checks,
    fixSnippet: snippetLines.join('\n')
  };
}
