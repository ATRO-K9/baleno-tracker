# Suzuki Baleno Tracker

Checks every Suzuki Baleno ad on ikman.lk once an hour and keeps the price history.
Site: https://atro-k9.github.io/baleno-tracker/

- `track.mjs` reads the ads and updates `site/data.json`
- `lib.mjs` holds the rules (price changes, removed cars)
- `site/index.html` is the website
- `.github/workflows/track.yml` runs it hourly and publishes the site

Run on a PC: `node track.mjs`. Tests: `node --test test.mjs`.
Not connected to ikman.lk. No phone numbers are saved.
