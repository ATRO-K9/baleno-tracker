// Run: node build.mjs -> works out fair prices and resale from the saved prices and
// writes site/data/finder.json. That file is made fresh every time, so it is not in git.
import fs from 'node:fs';
import { pathToFileURL } from 'node:url';
import { median, round } from './site/advice.js';

const priceOf = c => c.prices.at(-1)?.p;
const words = (title, name) => new Set(title.toLowerCase().replace(name.toLowerCase(), '').replace(/\b(19|20)\d\d\b/g, '').split(/[^a-z0-9]+/).filter(Boolean));

// Fair price = what similar cars ask: same model, within 2 years. Closer year, closer km
// and the same edition count more. Needs at least 5 similar cars.
export function fairPrices(cars, name) {
  const list = cars.filter(c => c.year && c.km != null).map(c => ({ c, w: words(c.title, name) }));
  const out = new Map();
  for (const a of list) {
    const near = list.filter(b => b !== a && Math.abs(b.c.year - a.c.year) <= 2);
    if (near.length < 5) continue;
    let sum = 0, total = 0;
    for (const b of near) {
      const all = new Set([...a.w, ...b.w]).size, same = [...a.w].filter(x => b.w.has(x)).length;
      const weight = Math.exp(-Math.abs(b.c.year - a.c.year) * 1.2 - Math.abs(b.c.km - a.c.km) / 40000 + 2 * (all ? same / all : 1));
      total += weight; sum += weight * Math.log(priceOf(b.c));
    }
    out.set(a.c.id, round(Math.exp(sum / total)));
  }
  return out;
}

// Yearly loss = how much less each older model year asks today (last 15 years).
// Returns null for the loss when the years do not show a clear pattern.
export function resale(cars, thisYear) {
  const by = {};
  for (const c of cars) if (c.year && c.year >= thisYear - 15) (by[c.year] ??= []).push(priceOf(c));
  const years = Object.entries(by).map(([y, p]) => [Number(y), median(p), p.length]).sort((a, b) => b[0] - a[0]);
  const n = years.reduce((s, y) => s + y[2], 0);
  if (n < 12 || years.filter(y => y[2] >= 2).length < 3) return { loss: null, years };
  const pts = years.map(([y, p, k]) => ({ x: thisYear - y, y: Math.log(p), w: Math.min(k, 10) }));
  const sum = f => pts.reduce((s, p) => s + p.w * f(p), 0), w = sum(() => 1);
  const mx = sum(p => p.x) / w, my = sum(p => p.y) / w;
  const sxx = sum(p => (p.x - mx) ** 2), sxy = sum(p => (p.x - mx) * (p.y - my)), syy = sum(p => (p.y - my) ** 2);
  const loss = 1 - Math.exp(sxy / sxx), fit = sxy ** 2 / sxx / syy;
  return { loss: fit >= 0.7 && loss >= 0.005 ? Math.round(loss * 1000) / 1000 : null, years };
}

export function build(dir) {
  const index = JSON.parse(fs.readFileSync(new URL('index.json', dir), 'utf8')).models;
  const models = [], cars = [];
  for (const m of index) {
    const mixed = m.key.endsWith('-other-models'), name = `${m.brand} ${m.model}`;
    const live = JSON.parse(fs.readFileSync(new URL(`m/${m.key}.json`, dir), 'utf8')).cars.filter(c => !c.removed && !c.odd && c.prices.length);
    const fair = mixed ? new Map() : fairPrices(live, name);
    const { loss, years } = mixed ? { loss: null, years: [] } : resale(live, new Date().getFullYear());
    models.push({ key: m.key, brand: m.brand, name, loss, years });
    for (const c of live) {
      const kms = mixed ? [] : live.filter(o => o !== c && o.km != null && Math.abs(o.year - c.year) <= 1).map(o => o.km);
      const first = c.prices[0].p;
      cars.push([models.length - 1, c.id, c.title, c.year, c.km, priceOf(c), fair.get(c.id) || 0, kms.length >= 5 ? median(kms) : 0, c.town, c.body || '', c.condition || '', c.posted.slice(0, 10), Math.max(0, first - priceOf(c))]);
    }
  }
  return { models, cars };
}

if (import.meta.url === pathToFileURL(process.argv[1] || '').href) {
  const dir = new URL('./site/data/', import.meta.url), d = build(dir);
  fs.writeFileSync(new URL('finder.json', dir), JSON.stringify(d));
  const errors = d.cars.filter(c => c[6]).map(c => Math.abs(c[5] / c[6] - 1));
  console.log(`${d.cars.length} cars, ${errors.length} with a fair price (half are within ${(median(errors) * 100).toFixed(1)}%), ${d.models.filter(m => m.loss != null).length} models with resale`);
}
