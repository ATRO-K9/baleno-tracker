// A car counts as removed only after this many checks in a row without it:
// ikman's own count moves by one or two between requests.
export const MISSES_TO_REMOVE = 3;
const DAY = 864e5;
const CONDITIONS = ['Used', 'Reconditioned', 'Brand New', 'Import'];
const KEEP_REMOVED = 180 * DAY;

export function parsePage(html) {
  const at = html.indexOf('window.initialData');
  if (at < 0) throw new Error('No ad data in the page (blocked, or ikman changed the page)');
  const json = html.slice(html.indexOf('{', at), html.indexOf('</script>', at)).trim().replace(/;$/, '');
  const data = JSON.parse(json).serp?.ads?.data;
  if (!data?.paginationData) throw new Error('The page has no ad list');
  const { total, pageSize, activePage } = data.paginationData;
  return {
    ads: [...data.ads, ...(data.topAds || [])],
    total,
    page: activePage,
    pages: Math.ceil(total / pageSize),
    brands: data.filters?.dynamic?.find(f => f.key === 'brand')?.values || [],
  };
}

export function toCar(ad) {
  const price = Number((/^Rs\s*([\d,]+)/.exec(ad.price || '') || [])[1]?.replace(/,/g, '')) || null;
  const km = Number((/([\d,]+)\s*km/i.exec(ad.details || '') || [])[1]?.replace(/,/g, ''));
  // Details look like "56,000 km | Hatchback | Used". The body type is sometimes missing.
  const parts = (ad.details || '').split('|').map(x => x.trim()).filter(x => x && !/\d\s*km$/i.test(x));
  const condition = parts.find(x => CONDITIONS.includes(x)) || '';
  return {
    id: ad.id,
    title: ad.title,
    slug: ad.slug,
    year: Number((/\b(19|20)\d{2}\s*$/.exec(ad.title) || /\b(19|20)\d{2}\b/.exec(ad.title) || [])[0]) || null,
    km: Number.isFinite(km) ? km : null,
    town: ad.location || '',
    body: parts.find(x => x !== condition) || '',
    condition,
    shop: ad.shopName || '',
    photo: ad.images?.ids?.[0] || null,
    // The first 8 characters of an ikman ad id are the time it was created.
    posted: new Date(parseInt(ad.id.slice(0, 8), 16) * 1000).toISOString(),
    price,
  };
}

// ikman titles are "Brand Model Edition Year". The longest model name that fits wins,
// so "Land Cruiser Prado" is not counted as "Land Cruiser".
export function findModel(title, brand, models) {
  const text = title.toLowerCase();
  const start = brand.toLowerCase() + ' ';
  if (!text.startsWith(start)) return null;
  const rest = text.slice(start.length) + ' ';
  const brandWords = start.split(' ');
  // ikman drops a repeated brand word: "Range Rover Evoque" is titled "Land Rover Range Evoque".
  const names = models.flatMap(m => {
    const full = m.label.toLowerCase();
    const short = full.split(' ').filter(w => !brandWords.includes(w)).join(' ');
    return [full, short].filter(Boolean).map(text => ({ m, text }));
  });
  return names
    .filter(n => rest.startsWith(n.text + ' '))
    .sort((x, y) => y.text.length - x.text.length)[0]?.m || null;
}

// Some sellers type Rs 1,234 or only the down payment. Such a price is marked odd and left
// out of the averages: under Rs 100,000, or far from cars of the same model within 3 years.
export function markOdd(cars, mixed = false) {
  const live = cars.filter(c => !c.removed && c.prices.length);
  for (const c of live) {
    const p = c.prices.at(-1).p;
    const peers = mixed ? [] : live.filter(o => o !== c && Math.abs(o.year - c.year) <= 3).map(o => o.prices.at(-1).p).sort((a, b) => a - b);
    const mid = peers.length >= 3 ? peers[peers.length >> 1] : null;
    if (p < 1e5 || (mid && (p < mid * 0.4 || p > mid * 5))) c.odd = true; else delete c.odd;
  }
}

// found: the cars of this model in this check. elsewhere: ids seen under another model
// of the brand (the seller corrected the ad), which are moved, not removed.
export function merge(old, found, now, elsewhere = new Set(), mixed = false) {
  const cars = new Map(old.cars.map(c => [c.id, { ...c, prices: [...c.prices] }]));
  const seen = new Set();
  for (const { price, ...info } of found) {
    seen.add(info.id);
    const car = cars.get(info.id) || { prices: [] };
    Object.assign(car, info);
    delete car.misses; delete car.lastSeen; delete car.removed;
    if (price && car.prices.at(-1)?.p !== price) car.prices.push({ t: now, p: price });
    cars.set(info.id, car);
  }
  for (const car of cars.values()) {
    if (seen.has(car.id)) continue;
    if (elsewhere.has(car.id)) { cars.delete(car.id); continue; }
    if (car.removed) {
      if (new Date(now) - new Date(car.lastSeen) > KEEP_REMOVED) cars.delete(car.id);
      continue;
    }
    if (!car.misses) { car.misses = 0; car.lastSeen = old.t || now; }
    if (++car.misses >= MISSES_TO_REMOVE) car.removed = true;
  }
  const list = [...cars.values()];
  markOdd(list, mixed);
  return { cars: list, checks: addCheck(old.checks, { t: now, ...stats(list) }) };
}

export function stats(cars) {
  const live = cars.filter(c => !c.removed);
  const prices = live.filter(c => !c.odd).map(c => c.prices.at(-1)?.p).filter(Boolean);
  return {
    n: live.length,
    avg: prices.length ? Math.round(prices.reduce((a, b) => a + b, 0) / prices.length) : null,
    min: prices.length ? Math.min(...prices) : null,
  };
}

// Save a check only when a number changed, or once a day, so the files stay small.
function addCheck(checks, check) {
  const last = checks.at(-1);
  const same = last && last.n === check.n && last.avg === check.avg && last.min === check.min;
  return same && new Date(check.t) - new Date(last.t) < DAY ? checks : [...checks, check];
}

export function priceDrops(cars, now) {
  const week = new Date(now) - 7 * DAY;
  return cars.filter(c => !c.removed && c.prices.some((q, i) => i && q.p < c.prices[i - 1].p && new Date(q.t) > week)).length;
}
