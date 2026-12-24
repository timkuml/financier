## About this fork

This is a personal fork of [financier-io/financier](https://github.com/financier-io/financier), the web-based, offline-first budgeting app. I adapted it for my own use: it runs on ordinary web hosting and syncs through a small PHP + MySQL script instead of the financier.io backend. All credit for the app itself goes to the original project.

**Built with AI assistance.** The changes in this fork were developed together with Claude (Anthropic), then reviewed and tested by me. It is a personal project, not a supported release.

### What's different

- **Self-hosting on plain web space**: the static build runs on Apache, no Node server needed. A GitHub Action deploys it.
- **Own sync server**: a small PHP + MySQL script syncs all budgets between devices, works offline and catches up later. Optional end-to-end encryption in the browser, also for backup files. Setup guide (German): `public/sync/SYNC-EINRICHTUNG.md`.
- **Better organization**: nameable flag colors, up to two flags per transaction (shown as one split flag), custom account groups, a budget view grouped by account, and hiding categories instead of deleting them.
- **Months side by side**: show one to six (or more) months at once, picked in a compact header that is the same on desktop and phone.
- **Filter and search** for transactions, plus math in amount fields (e.g. `12.50+3*2`).
- **Screenshot import**: reads bookings from screenshots of a banking app with text recognition that runs locally in the browser. Rules assign categories. Pending card payments count right away and are matched once the bank has booked them.
- **Goals**: save up for a category by a date or for upcoming bookings, with the monthly rate worked out and one button to fill all goals.
- **Planned bookings** that repeat, including daily costs that book themselves.
- **Undo and redo** for changes in a budget, several steps back.
- **Lock per budget** with a code or password, optionally opened with Face ID or Touch ID.
- **iPhone layout**: transactions as compact cards with swipe actions, editing in a popup, number keypad with calculator keys.
- **Dark mode**, a settings page, and an in-app changelog (German) that also shows and loads new versions.

Fork-specific code lives mostly in `src/scripts/fork/` to keep merging upstream changes easy. Everything below is the original README.

---

<h1 align="center">financier</h1>

<p align="center">
  <a href="https://github.com/financier-io/financier">⚙ Github</a> —
  <a href="https://app.financier.io">💰 Production app</a> —
  <a href="https://staging.financier.io">Staging app</a> —
  <a href="https://staging.financier.io/docs">📗 Staging Docs</a> —
  <a href="https://trello.com/b/bXcFuXrm">📢 Trello</a> —
  <a href="https://financier.io">🕸 Website</a> —
  <a href="https://github.com/orgs/financier-io/packages?repo_name=financier">🐳 Docker</a>
</p>

> A web-based, offline-first app. Built with Angular 1 and PouchDB.

### Develop

```sh
pnpm
pnpm start
```

### Test

```sh
pnpm test
# or continuous: `pnpm test-watch`
```

### Build (for production)

```sh
pnpm build
```

### Run locally

```sh
pnpm build
pnpm run docs # generate jsdoc documentation
node ./api
```

### Docs

Local docs would be `http://localhost:8080/docs`.

Generate with `pnpm run docs`.
