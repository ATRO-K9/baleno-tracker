# Car Price Tracker

Follows every car for sale on ikman.lk and keeps the price history.
Site: https://atro-k9.github.io/baleno-tracker/

- All cars are read every 6 hours, brand by brand. Suzuki Baleno is read every hour.
- `track.mjs` reads the ads, `lib.mjs` holds the rules, `site/` is the website and its data.
- To read another model every hour, add it to `HOURLY` in `track.mjs`.
- `build.mjs` works out fair prices and resale. `site/advice.js` holds the rules for picks and offers.
- `.github/workflows/track.yml` runs the checks and publishes the site.
- cron-job.org starts the checks with a GitHub token (Actions permission only). When the token expires, make a new one and put it in both jobs.

Run on a PC: `node track.mjs hourly` or `node track.mjs all`. Tests: `node --test test.mjs`.
Not connected to ikman.lk. No phone numbers are saved.
