// SEO basics guard for data.twistor.co. Run: node --test tests/seo.test.mjs
// Prepared by Twistor Holdings LLC
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (p) => readFileSync(join(root, p), 'utf8');
const SITE = 'https://data.twistor.co/';
const locs = [...read('sitemap.xml').matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
const fileFor = (url) => {
  const p = url.slice(SITE.length);
  return p === '' || p.endsWith('/') ? `${p}index.html` : p;
};

test('robots.txt allows crawling and names the sitemap', () => {
  const robots = read('robots.txt');
  assert.match(robots, /User-agent: \*/);
  assert.doesNotMatch(robots, /^Disallow: \/\s*$/m);
  assert.match(robots, /Sitemap: https:\/\/data\.twistor\.co\/sitemap\.xml/);
});

test('sitemap has unique absolute URLs', () => {
  assert.ok(locs.length > 0);
  assert.equal(new Set(locs).size, locs.length);
  for (const loc of locs) assert.ok(loc.startsWith(SITE), loc);
});

for (const loc of locs) {
  test(`${loc} exists, is indexable, and has canonical, og and one h1`, () => {
    const f = fileFor(loc);
    assert.ok(existsSync(join(root, f)), `${f} missing`);
    const page = read(f);
    assert.doesNotMatch(page, /name="robots" content="[^"]*noindex/);
    assert.ok(page.includes(`<link rel="canonical" href="${loc}">`), 'canonical missing or wrong');
    assert.ok(page.includes(`<meta property="og:url" content="${loc}">`), 'og:url missing or wrong');
    assert.match(page, /<meta name="description" content="[^"]+"/);
    assert.equal((page.match(/<h1[\s>]/g) || []).length, 1);
  });
}

test('internal and error pages stay out of the index', () => {
  for (const f of ['404.html', 'geo/app/oauth-callback.html', 'docs/tw728/project-route-dom.html']) {
    assert.match(read(f), /name="robots" content="[^"]*noindex/, f);
  }
});
