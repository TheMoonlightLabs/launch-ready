#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { auditHtml } from './auditor.mjs';

const args = process.argv.slice(2);
const cmd = args[0];

if (!cmd || cmd === '--help' || cmd === '-h') {
  console.log('Usage: launch-ready check <path-to-index.html-or-dir> [--min-score 80] [--json]');
  process.exit(0);
}

if (cmd !== 'check') {
  console.error(`Unknown command: ${cmd}`);
  process.exit(2);
}

const target = args[1] || 'index.html';
const asJson = args.includes('--json');
const minIdx = args.indexOf('--min-score');
const minScore = minIdx !== -1 ? Number(args[minIdx + 1] || 0) : 0;

let htmlPath = target;
let dirPath = path.dirname(target);
if (fs.existsSync(target) && fs.statSync(target).isDirectory()) {
  dirPath = target;
  htmlPath = path.join(target, 'index.html');
}

if (!fs.existsSync(htmlPath)) {
  console.error(`File not found: ${htmlPath}`);
  process.exit(2);
}

const html = fs.readFileSync(htmlPath, 'utf8');
const result = auditHtml(html, {
  hasRobots: fs.existsSync(path.join(dirPath, 'robots.txt')),
  hasSitemap: fs.existsSync(path.join(dirPath, 'sitemap.xml')),
  hasLlms: fs.existsSync(path.join(dirPath, 'llms.txt'))
});

if (asJson) {
  console.log(JSON.stringify(result, null, 2));
} else {
  console.log(`Launch-Ready Score: ${result.score}/100 (Grade ${result.grade})`);
  for (const c of result.checks) {
    console.log(`  [${c.pass ? 'PASS' : 'FAIL'}] ${c.label}`);
  }
  if (result.fixSnippet) {
    console.log('\nSuggested <head> fix snippet:\n' + result.fixSnippet);
  }
}

if (result.score < minScore) {
  process.exit(1);
}
