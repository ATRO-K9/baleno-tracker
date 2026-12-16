// A car counts as removed only after this many checks in a row without it:
// ikman's own count moves by one or two between requests.
export const MISSES_TO_REMOVE = 3;
const DAY = 864e5;

export function parsePage(html) {
  const at = html.indexOf('window.initialData');
  if (at < 0) throw new Error('No ad data in the page (blocked, or ikman changed the page)');
  const json = html.slice(html.indexOf('{', at), html.indexOf('</script>', at)).trim().replace(/;$/, '');
  const data = JSON.parse(json).serp.ads.data;
  return {
    ads: [...data.ads, ...(data.topAds || [])],
    pages: Math.ceil(data.paginationData.total / data.paginationData.pageSize),
  };
}

export function toCar(ad) {
  const price = Number((/^Rs\s*([\d,]+)/.exec(ad.price || '') || [])[1]?.replace(/,/g, '')) || null;
  const km = Number((/([\d,]+)\s*km/i.exec(ad.details || '') || [])[1]?.replace(/,/g, ''));
  return {
    id: ad.id,
    title: ad.title,
    slug: ad.slug,
    year: Number((/\b(19|20)\d{2}\b/.exec(ad.title) || [])[0]) || null,
    km: Number.isFinite(km) ? km : null,
    town: ad.location || '',
    shop: ad.shopName || '',
    photo: ad.images?.ids?.[0] || null,
    // The first 8 characters of an ikman ad id are the time it was created.
    posted: new Date(parseInt(ad.id.slice(0, 8), 16) * 1000).toISOString(),
    price,
  };
}

export function merge(old, found, now) {
  if (!found.length) throw new Error('No Baleno ads found, keeping the old data');
  const cars = new Map(old.cars.map(c => [c.id, { ...c, prices: [...c.prices] }]));
  const seen = new Set();
  for (const { price, ...info } of found) {
    seen.add(info.id);
    const car = cars.get(info.id) || { firstSeen: now, prices: [] };
    Object.assign(car, info, { lastSeen: now, misses: 0, removedAt: null });
    if (price && car.prices.at(-1)?.p !== price) car.prices.push({ t: now, p: price });
    cars.set(info.id, car);
  }
  for (const car of cars.values()) {
    if (seen.has(car.id) || car.removedAt) continue;
    car.misses++;
    if (car.misses >= MISSES_TO_REMOVE) car.removedAt = car.lastSeen;
  }
  const list = [...cars.values()];
  const prices = list.filter(c => !c.removedAt).map(c => c.prices.at(-1)?.p).filter(Boolean);
  const check = {
    t: now,
    n: list.filter(c => !c.removedAt).length,
    avg: prices.length ? Math.round(prices.reduce((a, b) => a + b, 0) / prices.length) : null,
    min: prices.length ? Math.min(...prices) : null,
  };
  return { updatedAt: now, cars: list, checks: thin([...old.checks, check], now) };
}

// Keep every check for 30 days, then one per day, so the file stays small.
function thin(checks, now) {
  const days = new Set();
  return checks.filter(c => {
    if (new Date(now) - new Date(c.t) < 30 * DAY) return true;
    const day = c.t.slice(0, 10);
    return !days.has(day) && days.add(day);
  });
}
