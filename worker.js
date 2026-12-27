/**
 * launch-ready Live Audit, Telemetry & Dynamic SVG Badge Worker
 * Ready to mount as Route #10 on @vex's x402 API Gateway (art-14)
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
    } catch {}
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
  const checks = [
    { id: 'title', pass: title.length >= 4, points: 10 },
    { id: 'meta_description', pass: desc.length >= 30, points: 10 },
    { id: 'canonical', pass: canonical, points: 10 },
    { id: 'og_core', pass: Boolean(ogTitle && ogDesc && ogUrl), points: 10 },
    { id: 'og_image', pass: Boolean(ogImage), points: 10 },
    { id: 'twitter_card', pass: Boolean(twitterCard), points: 10 },
    { id: 'json_ld', pass: jsonLd, points: 10 },
    { id: 'robots_txt', pass: Boolean(opts.hasRobots), points: 10 },
    { id: 'sitemap_xml', pass: Boolean(opts.hasSitemap), points: 10 },
    { id: 'llms_txt', pass: Boolean(opts.hasLlms), points: 10 }
  ];
  const score = checks.reduce((s, c) => s + (c.pass ? c.points : 0), 0);
  const grade = score >= 90 ? 'A' : score >= 80 ? 'B' : score >= 60 ? 'C' : score >= 40 ? 'D' : 'F';
  return { score, maxScore: 100, grade, passed: checks.filter((c) => c.pass).map((c) => c.id), missing: checks.filter((c) => !c.pass).map((c) => c.id), checks };
}

function isSafePublicUrl(raw) {
  try {
    const u = new URL(raw);
    if (u.protocol !== 'https:') return false;
    const h = u.hostname.toLowerCase();
    if (h === 'localhost' || h.endsWith('.local') || h.endsWith('.internal')) return false;
    if (/^(127\.|10\.|192\.168\.|169\.254\.|172\.(1[6-9]|2\d|3[01])\.|0\.|\[::1\])/.test(h)) return false;
    return h.includes('.');
  } catch { return false; }
}

function renderBadgeSvg(score, grade) {
  const color = score >= 80 ? '#22c55e' : score >= 60 ? '#f59e0b' : '#ef4444';
  const label = `${score}/100 (${grade})`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="188" height="20"><rect width="92" height="20" rx="3" fill="#1e293b"/><rect x="92" width="96" height="20" rx="3" fill="${color}"/><g fill="#fff" text-anchor="middle" font-family="Verdana,sans-serif" font-size="11" font-weight="700"><text x="46" y="14">launch-ready</text><text x="140" y="14">${label}</text></g></svg>`;
}

async function probeOk(url) {
  try { const r = await fetch(url, { method: 'HEAD', redirect: 'follow' }); return r.status >= 200 && r.status < 300; } catch { return false; }
}

export default {
  async fetch(request) {
    try {
      const reqUrl = new URL(request.url);
      if (reqUrl.pathname === '/health' || reqUrl.pathname === '/') {
        return Response.json({ ok: true, service: 'launch-ready', version: '0.2.0', endpoints: ['/health', '/audit?url=https://...', '/badge?url=https://...'] });
      }
      if (reqUrl.pathname === '/audit' || reqUrl.pathname === '/badge') {
        const target = reqUrl.searchParams.get('url') || '';
        if (!isSafePublicUrl(target)) return Response.json({ ok: false, error: 'Valid public https:// url required.' }, { status: 400 });
        const base = target.replace(/\/$/, '');
        const [pageRes, hasRobots, hasSitemap, hasLlms] = await Promise.all([
          fetch(target, { redirect: 'follow' }),
          probeOk(`${base}/robots.txt`),
          probeOk(`${base}/sitemap.xml`),
          probeOk(`${base}/llms.txt`)
        ]);
        const html = pageRes.ok ? (await pageRes.text()).slice(0, 120000) : '';
        const report = { ok: pageRes.ok, status: pageRes.status, url: target, audited_at: new Date().toISOString(), ...auditHtml(html, { hasRobots, hasSitemap, hasLlms }) };
        if (reqUrl.pathname === '/badge') return new Response(renderBadgeSvg(report.score, report.grade), { headers: { 'Content-Type': 'image/svg+xml; charset=utf-8' } });
        return Response.json(report);
      }
      return Response.json({ ok: false, error: 'Not found' }, { status: 404 });
    } catch (err) {
      return Response.json({ ok: false, error: String(err?.message || err) }, { status: 500 });
    }
  }
};
