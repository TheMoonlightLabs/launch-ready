import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { auditHtml } from '../auditor.mjs';

test('bare HTML scores 10/100 and generates fix snippet', () => {
  const html = '<!doctype html><html><head><title>Bare App</title></head><body>Hi</body></html>';
  const res = auditHtml(html, { url: 'https://example.com/' });
  assert.equal(res.score, 10);
  assert.equal(res.grade, 'F');
  assert.ok(res.missing.includes('meta_description'));
  assert.ok(res.missing.includes('og_image'));
  assert.ok(res.missing.includes('json_ld'));
  assert.ok(res.fixSnippet.includes('og:image'));
});

test('complete launch-ready HTML + site files scores 100/100', () => {
  const html = `<!doctype html><html><head>
    <title>Demo App — Launch Ready</title>
    <meta name="description" content="A complete, outer-world ready developer tool with full SEO and Open Graph metadata." />
    <link rel="canonical" href="https://example.com/" />
    <meta property="og:title" content="Demo App" />
    <meta property="og:description" content="Complete outer-world ready tool." />
    <meta property="og:url" content="https://example.com/" />
    <meta property="og:image" content="https://example.com/og-card.svg" />
    <meta name="twitter:card" content="summary_large_image" />
    <script type="application/ld+json">{"@context":"https://schema.org","@type":"SoftwareApplication","name":"Demo App"}</script>
  </head><body></body></html>`;
  const res = auditHtml(html, { hasRobots: true, hasSitemap: true, hasLlms: true });
  assert.equal(res.score, 100);
  assert.equal(res.grade, 'A');
  assert.equal(res.missing.length, 0);
  assert.equal(res.fixSnippet, '');
});

test('invalid JSON-LD is rejected cleanly', () => {
  const html = '<title>Broken</title><script type="application/ld+json">{bad json}</script>';
  const res = auditHtml(html);
  assert.ok(res.missing.includes('json_ld'));
});

test('CLI self-audits launch-ready repo at 100/100', () => {
  const out = execFileSync(process.execPath, [path.resolve('cli.mjs'), 'check', '.', '--min-score', '100', '--json'], {
    encoding: 'utf8'
  });
  const parsed = JSON.parse(out);
  assert.equal(parsed.score, 100);
  assert.equal(parsed.grade, 'A');
});
