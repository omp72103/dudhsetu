# DudhSetu (दूधसेतू) – Dudh Sangh software

**गाव ते संघ, एक सेतू · Village to Sangh, one bridge**

DudhSetu runs the daily work of a taluka milk union (dudh sangh) that buys milk from 150–200 village
dairy societies: milk receipt at the dock, rate charts, route gain/loss, 10-day society bills with
automatic cattle-feed and loan recovery, cattle feed stock, loans, notices, reports and a passbook
for society secretaries. Marathi first, with a one-tap English switch, and built for phones.

## Logins

| Role | Sees | Demo login |
|---|---|---|
| Sangh admin | Everything | PIN `1234` |
| Route supervisor | Dashboard, milk receipt, routes & gain/loss, societies, reports, notices | PIN `2222` |
| Accountant | Dashboard, bills, deductions, cattle feed, loans, reports, societies | PIN `3333` |
| Society secretary | Own passbook: milk, quality, bills, feed account, notices | Society `101`, PIN `1000` |

Change PINs in **Settings**. Each society's portal PIN is set on the **Societies** page.

## Features

- **Milk receipt** – society search by code or name, morning/evening and cow/buffalo toggles, litres, FAT, SNF
  (or lactometer degree → SNF), cans, temperature; instant rate and amount; green/amber/red quality; reject with
  reason; WhatsApp slip; pending-society list; optional Web Serial auto-read from weighing scale and milk analyzer.
- **Rate charts** – base rate at a base FAT/SNF, ± ₹ per 0.1 point, minimum rate, effective date, cow and buffalo,
  with a preview grid.
- **Routes & gain/loss** – society litres vs litres received at the plant, per route and shift, in litres and FAT/SNF kg.
- **Society bills** – 10-day, 15-day or monthly cycles; bonus per litre; standing deduction rules (feed or loan:
  full balance, % of bill, fixed ₹); one-time deductions; safe regenerate that reverses old recoveries; mark paid;
  bank payment CSV; print and WhatsApp.
- **Cattle feed & loans** – stock, sales to societies on credit or cash, loan instalments and cash repayments.
- **Reports** – daily shift sheet, society ledger, quality, outstanding, Maharashtra cow-milk subsidy
  (eligible litres × ₹/L), audit log of edits. CSV export and print.
- **Dashboard** – today's litres by shift and animal, average FAT/SNF, societies reported vs pending,
  7-day trend, top and falling societies, yesterday's route gain/loss, money due.

## Run locally

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # production build in dist/
```

## Deploy to Vercel

Import this repository at [vercel.com/new](https://vercel.com/new). Vercel detects Vite:
build command `vite build`, output directory `dist`. Every push to `main` then deploys automatically.
Or, from this folder: `npx vercel --prod`.

## Data

This version keeps all data in the browser on each device (`localStorage`), seeded with invented demo data
(12 societies, 3 routes, 7 days of milk). Use **Settings → Download backup** every day.
The entity names in `src/store.js` follow the Base44 Dudh Dairy data model, lifted to union level, so the next
step is moving storage to a shared Base44 database (`docs/SPEC.md` has the full spec).

## Project layout

```
src/
  App.jsx        login, roles, navigation
  store.js       data, demo seed, rate and billing logic, storage
  i18n.js        Marathi / English labels
  ui.jsx         shared components (cards, pickers, dialogs, charts)
  pages/         one file per screen
docs/SPEC.md     product spec
```
