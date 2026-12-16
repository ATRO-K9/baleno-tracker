import test from 'node:test';
import assert from 'node:assert/strict';
import { merge, toCar, parsePage } from './lib.mjs';

const empty = { cars: [], checks: [] };
const T = h => new Date(Date.UTC(2026, 11, 16, h)).toISOString();
const car = (id, price) => ({ id, title: 'Suzuki Baleno 2016', price });

test('reads price, year, km and posted time from an ad', () => {
  const c = toCar({ id: '6b223766887cdb0051d839ed', title: 'Suzuki Baleno 2019', price: 'Rs 7,150,000', details: '108,400 km | Hatchback | Used', location: 'Colombo' });
  assert.equal(c.price, 7150000); assert.equal(c.year, 2019); assert.equal(c.km, 108400);
  assert.equal(c.posted.slice(0, 10), '2026-12-16');
});
test('an ad without a price gives null, not 0', () => {
  assert.equal(toCar({ id: '6b223766', title: 'Baleno', price: 'Negotiable' }).price, null);
});
test('saves a price only when it changes', () => {
  let d = merge(empty, [car('a', 100)], T(1));
  d = merge(d, [car('a', 100)], T(2));
  d = merge(d, [car('a', 90)], T(3));
  assert.deepEqual(d.cars[0].prices, [{ t: T(1), p: 100 }, { t: T(3), p: 90 }]);
});
test('removed only after 3 misses in a row, and can come back', () => {
  let d = merge(empty, [car('a', 100), car('b', 200)], T(1));
  d = merge(d, [car('b', 200)], T(2)); d = merge(d, [car('b', 200)], T(3));
  assert.equal(d.cars[0].removedAt, null);
  d = merge(d, [car('b', 200)], T(4));
  assert.equal(d.cars[0].removedAt, T(1)); assert.equal(d.checks.at(-1).avg, 200);
  d = merge(d, [car('a', 100), car('b', 200)], T(5));
  assert.equal(d.cars[0].removedAt, null);
});
test('an empty or blocked page is an error, so old data stays', () => {
  assert.throws(() => merge(empty, [], T(1)));
  assert.throws(() => parsePage('<html>Access denied</html>'));
});
