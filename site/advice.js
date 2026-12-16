// The advice rules. Used by the website, by build.mjs and by the tests.
// Every number comes from asking prices on ikman.lk, so these are estimates.
export const NEAR = 0.05;        // within 5% counts as a fair price (the estimate itself is about 4% off)
export const TOO_CHEAP = 0.15;   // more than 15% under the fair price is a warning, not a bargain
export const MAX_AGE = 15;       // resale is worked out from the last 15 model years only

export const median = a => { const s = [...a].sort((x, y) => x - y); return s.length ? s[s.length >> 1] : null; };
export const round = (n, step = 1e4) => Math.round(n / step) * step;

// Share below (+) or above (-) the fair price.
export const deal = c => c.fair ? (c.fair - c.price) / c.fair : null;

export function verdict(c) {
  const d = deal(c);
  if (d == null) return 'unknown';
  return d > TOO_CHEAP ? 'suspicious' : d >= NEAR ? 'below' : d > -NEAR ? 'fair' : 'above';
}

// What the car may sell for later, if the market stays like today. It starts halfway between
// the asking price and the fair price: a cheap car often has a reason we cannot see.
export const worthIn = (c, loss, years) => c.fair && loss != null ? round((c.price + c.fair) / 2 * (1 - loss) ** years) : null;
export const costOf3Years = (c, loss) => { const w = worthIn(c, loss, 3); return w == null ? null : c.price - w; };

// A first offer to try: 5% under the lower of the asking price and the fair price.
export const firstOffer = c => c.fair ? round(Math.min(c.price, c.fair) * 0.95, 25e3) : null;

// Turns finder.json into car objects.
export function unpack(d, thisYear = new Date().getFullYear()) {
  return d.cars.map(([m, id, title, year, km, price, fair, kmTypical, town, body, condition, posted, dropped]) => ({
    id, title, year, km, price, town, body, condition, posted, dropped, fair: fair || null, // On nearly new cars a small km difference means nothing, so it is ignored.
    kmTypical: kmTypical >= 20000 ? kmTypical : null,
    key: d.models[m].key, name: d.models[m].name, loss: year >= thisYear - MAX_AGE ? d.models[m].loss : null,
  }));
}

// "75" means 75 lakhs; "7,500,000" means rupees.
export function readBudget(text) {
  const n = Number(String(text).replace(/[^\d.]/g, ''));
  if (!n) return null;
  return n < 10000 ? n * 1e5 : n;
}

// ---- Leasing
// Central Bank of Sri Lanka, Directions No. 1 and No. 3 of 2026: a lease can be up to 60% of
// the value of a car registered for more than a year, and up to 40% for other private cars.
export const leaseShare = c => c.condition === 'Used' ? 0.6 : 0.4;
export const monthlyFor = (loan, rate, years) => {
  const r = rate / 1200, n = years * 12;
  return loan <= 0 ? 0 : r ? loan * r / (1 - (1 + r) ** -n) : loan / n;
};
export const loanFor = (monthly, rate, years) => {
  const r = rate / 1200, n = years * 12;
  return r ? monthly * (1 - (1 + r) ** -n) / r : monthly * n;
};
// The highest price someone can reach, and whether the down payment or the instalment stops them.
export function leaseLimit(l, share) {
  const byDown = l.down / (1 - share), byMonthly = l.down + loanFor(l.monthly, l.rate, l.years);
  return { price: Math.min(byDown, byMonthly), by: byDown < byMonthly ? 'down' : 'monthly' };
}
export function leaseOf(c, l) {
  const down = Math.min(l.down, c.price), loan = c.price - down, month = monthlyFor(loan, l.rate, l.years);
  const minDown = c.price * (1 - leaseShare(c));
  return { loan, month, minDown, allowed: down >= minDown - 1, interest: month * l.years * 12 - loan };
}
// "85" means Rs 85,000 a month; "1.2 lakhs" means Rs 120,000.
export function readMonthly(text) {
  const n = Number(String(text).replace(/[^\d.]/g, ''));
  if (!n) return null;
  return /la[kc]/i.test(text) ? n * 1e5 : n < 1000 ? n * 1000 : n;
}
const limit = (c, f) => f.lease ? leaseLimit(f.lease, leaseShare(c)).price : f.budget;

export function filterCars(cars, f) {
  return cars.filter(c => c.price <= limit(c, f)
    && (!f.body || c.body === f.body)
    && (!f.km || (c.km != null && c.km <= f.km))
    && (!f.town || c.town === f.town)
    && (f.condition ? c.condition === f.condition : c.condition !== 'Import'));
}

// Best value: the smallest share of your money lost after 3 years, with a small
// bonus for low km. Only cars with a fair price and a clear resale number can win.
export function pick(cars, f, count = 6) {
  const scored = filterCars(cars, f)
    .filter(c => c.price >= limit(c, f) * 0.7 && c.loss != null && ['below', 'fair'].includes(verdict(c)))
    .map(c => {
      const km = c.kmTypical ? Math.max(-1, Math.min(1, (c.kmTypical - c.km) / c.kmTypical)) : 0;
      return { ...c, score: costOf3Years(c, c.loss) / c.price - 0.03 * km };
    })
    .sort((a, b) => a.score - b.score);
  const used = new Set(), out = [];
  for (const c of scored) {
    if (used.has(c.key)) continue; // one per model, so people see real choices
    used.add(c.key);
    out.push(c);
    if (out.length === count) break;
  }
  return out;
}

// Which models this money usually buys: cars from 85% to 100% of the budget.
export function moneyBuys(cars, f) {
  const groups = {};
  for (const c of filterCars(cars, f)) if (c.price >= limit(c, f) * 0.85) (groups[c.key] ??= []).push(c);
  return Object.values(groups).filter(g => g.length >= 3).map(g => ({
    key: g[0].key, name: g[0].name, loss: g[0].loss, n: g.length,
    year: median(g.map(c => c.year).filter(Boolean)), km: median(g.map(c => c.km).filter(x => x != null)),
  })).sort((a, b) => b.n - a.n);
}

export const daysOnSale = (c, now = Date.now()) => Math.max(0, Math.floor((now - new Date(c.posted)) / 864e5));
