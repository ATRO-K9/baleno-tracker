// Run: node track.mjs  -> reads every Baleno ad on ikman.lk and updates site/data.json
import fs from 'node:fs';
import { parsePage, toCar, merge } from './lib.mjs';

const URL_BASE = 'https://ikman.lk/en/ads/sri-lanka/cars/suzuki/baleno?tree.brand=suzuki_suzuki-baleno';
const FILE = new URL('./site/data.json', import.meta.url);
const sleep = ms => new Promise(r => setTimeout(r, ms));

async function getPage(n) {
  for (let attempt = 1; ; attempt++) {
    try {
      const res = await fetch(n === 1 ? URL_BASE : `${URL_BASE}&page=${n}`, {
        headers: { 'user-agent': 'Mozilla/5.0 (compatible; baleno-tracker; hourly)' },
        signal: AbortSignal.timeout(30000),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return parsePage(await res.text());
    } catch (e) {
      if (attempt >= 4) throw new Error(`Page ${n}: ${e.message}`);
      await sleep(5000 * attempt);
    }
  }
}

const found = new Map();
for (let n = 1, pages = 1; n <= pages; n++) {
  const page = await getPage(n);
  pages = Math.min(page.pages, 20);
  for (const ad of page.ads) if (/baleno/i.test(`${ad.title} ${ad.slug}`)) found.set(ad.id, toCar(ad));
  if (n < pages) await sleep(1500);
}

const old = fs.existsSync(FILE) ? JSON.parse(fs.readFileSync(FILE, 'utf8')) : { cars: [], checks: [] };
const next = merge(old, [...found.values()], new Date().toISOString());
fs.writeFileSync(FILE, JSON.stringify(next, null, 1));
console.log(`Read ${found.size} ads. For sale: ${next.checks.at(-1).n}. Average: Rs ${next.checks.at(-1).avg?.toLocaleString('en')}`);
