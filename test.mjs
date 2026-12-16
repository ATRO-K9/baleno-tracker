import test from 'node:test';
import assert from 'node:assert/strict';
import { merge, toCar, parsePage, findModel, stats, priceDrops, markOdd } from './lib.mjs';
import { fairPrices, resale } from './build.mjs';
import { pick, verdict, readBudget, firstOffer, costOf3Years, moneyBuys, monthlyFor, loanFor, leaseLimit, leaseOf, readMonthly, whyNone, filterCars } from './site/advice.js';
import { seatsOf, seatsFit, allSeatKeys } from './site/seats.js';

const empty = { cars: [], checks: [] };
const T = h => new Date(Date.UTC(2026, 11, 16, h)).toISOString();
const car = (id, price) => ({ id, title: 'Suzuki Baleno 2016', price });
// Runs checks one after another, like the hourly job does.
const run = (...lists) => lists.reduce((d, l, i) => ({ ...merge(d, l, T(i + 1)), t: T(i + 1) }), empty);

test('reads price, year, km and posted time from an ad', () => {
  const c = toCar({ id: '6b223766887cdb0051d839ed', title: 'Suzuki Baleno 2019', price: 'Rs 7,150,000', details: '108,400 km | Hatchback | Used', location: 'Colombo' });
  assert.equal(c.price, 7150000); assert.equal(c.year, 2019); assert.equal(c.km, 108400);
  assert.equal(c.body, 'Hatchback'); assert.equal(c.condition, 'Used');
  assert.equal(c.posted.slice(0, 10), '2026-12-16');
});
test('the year is the last number, and a missing price is null', () => {
  const c = toCar({ id: '6b223766', title: 'Peugeot 2008 2021', price: 'Negotiable' });
  assert.equal(c.year, 2021); assert.equal(c.price, null);
});
test('the longest model name wins', () => {
  const m = ['Land Cruiser', 'Land Cruiser Prado', 'Yaris'].map(label => ({ label }));
  assert.equal(findModel('Toyota Land Cruiser Prado TX 2018', 'Toyota', m).label, 'Land Cruiser Prado');
  assert.equal(findModel('Toyota Land Cruiser 2018', 'Toyota', m).label, 'Land Cruiser');
  assert.equal(findModel('Toyota Yarissimo 2018', 'Toyota', m), null);
});
test('saves a price only when it changes', () => {
  const d = run([car('a', 1e6)], [car('a', 1e6)], [car('a', 9e5)]);
  assert.deepEqual(d.cars[0].prices, [{ t: T(1), p: 1e6 }, { t: T(3), p: 9e5 }]);
  assert.equal(d.checks.length, 2); assert.equal(priceDrops(d.cars, T(3)), 1);
});
test('removed only after 3 misses in a row, and can come back', () => {
  const both = [car('a', 1e6), car('b', 2e6)], b = [car('b', 2e6)];
  assert.ok(!run(both, b, b).cars[0].removed);
  const d = run(both, b, b, b);
  assert.equal(d.cars[0].removed, true); assert.equal(d.cars[0].lastSeen, T(1)); assert.equal(stats(d.cars).avg, 2e6);
  assert.ok(!run(both, b, b, b, both).cars[0].removed);
  assert.ok(!run(both, b, b, both, b).cars[0].removed);
});
test('a car moved to another model is not shown as removed', () => {
  assert.equal(merge(run([car('a', 1e6)]), [], T(2), new Set(['a'])).cars.length, 0);
});
test('a blocked page is an error, so old data stays', () => {
  assert.throws(() => parsePage('<html>Access denied</html>'));
});
test('Range Rover models are found when ikman drops the second "Rover"', () => {
  const m = ['Range Rover', 'Range Rover Evoque', 'Defender'].map(label => ({ label }));
  assert.equal(findModel('Land Rover Range Evoque Dynamic 2018', 'Land Rover', m).label, 'Range Rover Evoque');
  assert.equal(findModel('Land Rover Range Autobiography 2018', 'Land Rover', m).label, 'Range Rover');
});
test('fake prices are marked, old cheap cars are not', () => {
  const c = (year, p) => ({ year, prices: [{ p }] });
  const cars = [c(2020, 8e6), c(2021, 9e6), c(2021, 85e5), c(2020, 5e5), c(1985, 4e5), c(2020, 1234)];
  markOdd(cars);
  assert.deepEqual(cars.map(x => !!x.odd), [false, false, false, true, false, true]);
});

const full = (id, year, km, p, title = `Honda Fit ${year}`) => ({ id, year, km, title, prices: [{ p }] });
test('fair price comes from similar cars and not from the car itself', () => {
  const cars = [1, 2, 3, 4, 5].map(i => full('c' + i, 2018, 60000, 8e6)).concat(full('cheap', 2018, 60000, 6e6));
  const fair = fairPrices(cars, 'Honda Fit');
  assert.equal(fair.get('cheap'), 8e6); assert.ok(fair.get('c1') < 8e6);
  assert.equal(fairPrices(cars.slice(0, 5), 'Honda Fit').size, 0);
});
test('resale finds a 10% yearly loss, and says nothing when there is no pattern', () => {
  const cars = []; for (let y = 2016; y <= 2025; y++) for (let i = 0; i < 2; i++) cars.push(full(y + '' + i, y, 1, 1e7 * 0.9 ** (2026 - y)));
  assert.equal(resale(cars, 2026).loss, 0.1);
  assert.equal(resale(cars.map((c, i) => full(c.id, c.year, 1, i % 4 < 2 ? 5e6 : 9e6)), 2026).loss, null);
  assert.equal(resale(cars.slice(0, 4), 2026).loss, null);
});
test('budget can be rupees or lakhs', () => {
  assert.equal(readBudget('7,500,000'), 75e5); assert.equal(readBudget('75'), 75e5); assert.equal(readBudget('75 lakhs'), 75e5); assert.equal(readBudget(''), null);
});
test('picks prefer good resale, and skip suspicious, over budget and import cars', () => {
  const c = (key, price, fair, loss, more) => ({ key, name: key, price, fair, loss, km: 5e4, kmTypical: 5e4, condition: 'Used', ...more });
  const cars = [c('keeps', 7e6, 7e6, 0.03), c('drops', 7e6, 7e6, 0.12), c('fake', 6e6, 9e6, 0.03), c('over', 9e6, 9e6, 0.01), c('import', 7e6, 7e6, 0.01, { condition: 'Import' }), c('unknown', 7e6, 7e6, null)];
  assert.deepEqual(pick(cars, { budget: 75e5 }).map(x => x.key), ['keeps', 'drops', 'unknown']);
  assert.equal(verdict(cars[2]), 'suspicious');
  assert.equal(pick([1, 2, 3].map(() => cars[0]), { budget: 75e5 }).length, 1);
  assert.equal(moneyBuys([1, 2, 3].map(() => cars[0]), { budget: 75e5 })[0].n, 3);
});
test('first offer and the 3 year cost', () => {
  assert.equal(firstOffer({ price: 8e6, fair: 7e6 }), 6650000);
  assert.equal(costOf3Years({ price: 1e7, fair: 1e7 }, 0.1), 271e4);
  assert.equal(costOf3Years({ price: 9e6, fair: 1e7 }, 0), -5e5); // only half of the discount counts
});
test('monthly instalment matches the standard loan formula', () => {
  assert.equal(Math.round(monthlyFor(4e6, 15, 5)), 95160);
  assert.equal(Math.round(loanFor(monthlyFor(4e6, 15, 5), 15, 5)), 4e6);
  assert.equal(monthlyFor(6e5, 0, 5), 1e4);
});
test('lease limits: 60% for a used car, 40% for others', () => {
  const l = { down: 3e6, monthly: 1e6, years: 5, rate: 15 };
  assert.deepEqual(leaseLimit(l, 0.6), { price: 75e5, by: 'down' });
  assert.equal(Math.round(leaseLimit(l, 0.4).price), 5e6);
  assert.equal(leaseLimit({ ...l, monthly: 5e4 }, 0.6).by, 'monthly');
  assert.equal(leaseOf({ price: 75e5, condition: 'Used' }, l).allowed, true);
  assert.equal(leaseOf({ price: 75e5, condition: 'Reconditioned' }, l).allowed, false);
  const c = (key, condition) => ({ key, name: key, price: 7e6, fair: 7e6, loss: 0.03, km: 1, condition });
  assert.deepEqual(pick([c('a', 'Used'), c('b', 'Brand New')], { lease: l }).map(x => x.key), ['a']);
});
test('monthly amount can be typed short', () => {
  assert.equal(readMonthly('85'), 85000); assert.equal(readMonthly('100,000'), 1e5); assert.equal(readMonthly('1.2 lakhs'), 12e4);
});
test('seats: kei cars have 4, small cars are tight for 5, and unknown never matches', () => {
  assert.equal(seatsFit(seatsOf('suzuki-wagonr-fx', 2018), 5), false);
  assert.equal(seatsFit(seatsOf('toyota-vitz', 2018), 5), false);
  assert.equal(seatsFit(seatsOf('suzuki-baleno', 2016), 5), true);
  assert.equal(seatsFit(seatsOf('honda-civic', 1999), 5), false);
  assert.equal(seatsFit(seatsOf('honda-civic', 2017), 5), true);
  assert.equal(seatsFit(seatsOf('toyota-land-cruiser-prado', 2018), 7), true);
  assert.equal(seatsFit(seatsOf('no-such-model', 2018), 4), false);
  const keys = allSeatKeys(); assert.equal(new Set(keys).size, keys.length, 'a model is listed twice');
});
test('a brand or model choice, and the reason when nothing fits', () => {
  const c = (id, key, price, more) => ({ id, key, brand: key.split('-')[0], name: key, price, fair: price, loss: 0.03, km: 5e4 + price / 1e3, condition: 'Used', town: 'Colombo', ...more });
  const cars = [c(1, 'toyota-prado', 2e7), c(2, 'toyota-vitz', 6e6), c(3, 'toyota-vitz', 62e5), c(4, 'honda-fit', 6e6)];
  assert.equal(pick(cars, { budget: 75e5, model: 'toyota-vitz' }).length, 2);
  assert.equal(filterCars(cars, { budget: 75e5, brand: 'toyota' }).length, 2);
  assert.equal(whyNone(cars, { budget: 75e5, model: 'toyota-prado' }).cheapest.price, 2e7);
  assert.deepEqual(whyNone(cars, { budget: 75e5, model: 'honda-fit', town: 'Galle' }), { cheapest: null, relax: [{ what: 'town', n: 1 }] });
});
