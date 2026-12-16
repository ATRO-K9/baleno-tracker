// node track.mjs all     -> reads every car on ikman.lk, brand by brand
// node track.mjs all land-rover -> the same, one brand only
// node track.mjs hourly  -> reads only the models in HOURLY
import fs from 'node:fs';
import { parsePage, toCar, findModel, merge, stats, priceDrops } from './lib.mjs';

const SITE = 'https://ikman.lk/en/ads/sri-lanka/cars';
const HOURLY = [{ key: 'suzuki-baleno', label: 'Baleno', brand: 'suzuki', brandLabel: 'Suzuki', path: '/suzuki/baleno?tree.brand=suzuki_suzuki-baleno' }];
const WAIT = 1000;
const DIR = new URL('./site/data/', import.meta.url);
const sleep = ms => new Promise(r => setTimeout(r, ms));
const read = (name, empty) => { const f = new URL(name, DIR); return fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8')) : empty; };
// One car per line, so a price change is a one line change in git.
const write = (name, d, list) => fs.writeFileSync(new URL(name, DIR),
  JSON.stringify({ ...d, [list]: 0 }).replace(`"${list}":0`, () => `"${list}":[\n${d[list].map(x => JSON.stringify(x)).join(',\n')}\n]`) + '\n');

async function getPage(path, n) {
  const url = SITE + path + (n === 1 ? '' : (path.includes('?') ? '&' : '?') + 'page=' + n);
  for (let attempt = 1; ; attempt++) {
    await sleep(WAIT);
    try {
      const res = await fetch(url, {
        headers: { 'user-agent': 'Mozilla/5.0 (compatible; baleno-tracker)' },
        signal: AbortSignal.timeout(30000),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return parsePage(await res.text());
    } catch (e) {
      if (attempt >= 4) throw new Error(`${url}: ${e.message}`);
      await sleep(5000 * attempt);
    }
  }
}

// Reads every page of a brand or model. Throws unless nearly all ads were found,
// so a half-read list never marks cars as removed.
async function readAll(path, label) {
  const ads = new Map();
  const first = await getPage(path, 1);
  for (let n = 1, page = first; ; page = await getPage(path, n)) {
    if (page.page !== n) break;
    for (const ad of page.ads) if (ad.title.toLowerCase().startsWith(label.toLowerCase() + ' ')) ads.set(ad.id, ad);
    if (++n > page.pages) break;
  }
  if (ads.size < first.total * 0.9) throw new Error(`${label}: only ${ads.size} of ${first.total} ads found`);
  return { ads: [...ads.values()], first };
}

const now = new Date().toISOString();
const index = read('index.json', { models: [] });
const byKey = new Map(index.models.map(m => [m.key, m]));

function save(model, ads, every, elsewhere) {
  const file = `m/${model.key}.json`;
  const was = byKey.get(model.key);
  const next = merge({ ...read(file, { cars: [], checks: [] }), t: was?.t }, ads.map(toCar), now, elsewhere, model.key.endsWith('-other-models'));
  write(file, next, 'cars');
  byKey.set(model.key, { key: model.key, brand: model.brandLabel, model: model.label, every, since: was?.since || next.checks[0].t, t: now, ...stats(next.cars), drops: priceDrops(next.cars, now) });
}

async function hourly() {
  for (const m of HOURLY) {
    const { ads } = await readAll(m.path, `${m.brandLabel} ${m.label}`);
    if (!ads.length) throw new Error(`${m.key}: no ads found, keeping the old data`);
    save(m, ads, 1);
    console.log(`${m.key}: ${ads.length} ads`);
  }
}

async function all() {
  const { brands, total } = await getPage('', 1);
  if (!brands.length) throw new Error('No brand list on ikman');
  let ok = 0, cars = 0, failsInARow = 0;
  for (const b of brands.filter(b => b.count > 0 && b.key !== 'other' && (!process.argv[3] || b.key === process.argv[3]))) {
    try {
      const { ads, first } = await readAll('/' + b.key, b.label);
      if (!ads.length) throw new Error(`${b.label}: no ads found`);
      const models = (first.brands.find(x => x.key === b.key)?.children || []).filter(m => m.label && !/^other/i.test(m.label));
      const groups = new Map();
      for (const ad of ads) {
        const m = findModel(ad.title, b.label, models) || { key: `${b.key}-other-models`, label: 'Other models' };
        if (!groups.has(m.key)) groups.set(m.key, { model: { ...m, brandLabel: b.label }, ads: [] });
        groups.get(m.key).ads.push(ad);
      }
      const ids = new Set(ads.map(a => a.id));
      // Models we already track that have no cars left today must be checked too.
      for (const m of byKey.values()) if (m.brand === b.label && !groups.has(m.key)) groups.set(m.key, { model: { key: m.key, label: m.model, brandLabel: b.label }, ads: [] });
      for (const { model, ads } of groups.values()) if (!HOURLY.some(h => h.key === model.key)) save(model, ads, 6, ids);
      ok++; cars += ads.length; failsInARow = 0;
      console.log(`${b.label}: ${ads.length} of ${first.total} ads, ${groups.size} models, ${groups.get(`${b.key}-other-models`)?.ads.length || 0} without a model`);
    } catch (e) {
      console.log(`::warning::${e.message}. Old data kept.`);
      if (++failsInARow >= 4) { console.log('::warning::ikman seems to be blocking, stopping early'); break; }
    }
  }
  console.log(`Read ${cars} of ${total} cars, ${ok} brands`);
  if (!ok) throw new Error('No brand could be read');
}

await (process.argv[2] === 'all' ? all() : hourly());
write('index.json', { models: [...byKey.values()].sort((a, b) => a.key.localeCompare(b.key)) }, 'models');
