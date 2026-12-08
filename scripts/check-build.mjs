import { readdirSync, readFileSync, statSync } from 'node:fs';

const fail = (msg) => {
  console.error('FAIL: ' + msg);
  process.exit(1);
};

const files = readdirSync('dist');
const extra = files.filter((f) => f !== 'index.html');
if (extra.length > 0) fail('dist/ contains extra files: ' + extra.join(', '));
if (!files.includes('index.html')) fail('dist/index.html missing');

const html = readFileSync('dist/index.html', 'utf8');
if (/<script\b[^>]*\bsrc\s*=/i.test(html)) fail('external <script src=> found');
for (const m of html.matchAll(/<link\b[^>]*>/gi)) {
  const h = m[0].match(/\bhref\s*=\s*["']?([^"'\s>]*)/i);
  if (h && !h[1].startsWith('data:')) fail('external <link href=> found: ' + h[1].slice(0, 80));
}

const size = statSync('dist/index.html').size;
if (size >= 1_000_000) fail('dist/index.html is ' + size + ' bytes (limit 1,000,000)');

console.log('OK dist/index.html ' + (size / 1000).toFixed(1) + ' KB');
