import test from 'node:test';
import assert from 'node:assert/strict';
import { merge, toCar, parsePage, findModel, stats, priceDrops, markOdd } from './lib.mjs';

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
