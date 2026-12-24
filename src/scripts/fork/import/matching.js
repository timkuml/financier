// Which of the bookings read from screenshots are new?
// Pure functions without Angular, see matching.spec.js.

import { normalize, similar } from "./bankScreenshot.js";

// A booking entered by hand often has the day of the purchase, the bank
// books it up to this many days later.
const EARLIER_DAYS = 5;

// A pending one is booked within this time. The bank may also date it back.
const BOOKED_WITHIN = 30;
const BACKDATED = 3;

const DAY = 24 * 60 * 60 * 1000;
const time = (day) => Date.parse(`${day}T00:00:00Z`);

const daysBetween = (from, to) => (time(to) - time(from)) / DAY;

const same = (a, b) =>
  a.date === b.date && a.cents === b.cents && similar(a.text, b.text);

// Words of a text without "VISA" and numbers
const words = (text) => {
  const all = String(text || "")
    .split(/\s+/)
    .map(normalize)
    .filter((w) => /\p{L}/u.test(w));
  const own = all.filter((w) => w !== "visa");
  return own.length ? own : all;
};

/**
 * Same merchant? The bank words a booking differently while it is pending
 * ("MUSTER TICKETS NEUSTADT", later maybe "VISA MUSTER TICKETS"), so the texts
 * only have to begin alike.
 */
export function sameMerchant(a, b) {
  const x = words(a);
  const y = words(b);
  const shorter = Math.min(x.length, y.length);
  let count = 0;
  while (count < shorter && similar(x[count], y[count])) {
    count++;
  }
  const common = x.slice(0, count).join("").length;
  return common >= 4 || (count > 0 && count === shorter);
}

/**
 * Joins the bookings of several screenshots. Overlapping screenshots show
 * the same booking twice, but two identical bookings also exist for real.
 * So identical ones are counted per screenshot, and the highest count wins:
 * twice on one screenshot = two bookings, once on each of two = one.
 *
 * @param {Array<Array>} pages - bookings per screenshot
 * @returns {Array}
 */
export function mergeScreenshots(pages) {
  const merged = [];

  pages.forEach((rows) => {
    const free = [...merged];
    rows.forEach((row) => {
      const index = free.findIndex((m) => same(m, row));
      if (index === -1) {
        merged.push({ ...row });
      } else {
        // The better reading wins.
        const known = free.splice(index, 1)[0];
        if (known.uncertain && !row.uncertain) {
          Object.assign(known, row);
        }
      }
    });
  });

  return merged;
}

/**
 * Joins the pending bookings of several screenshots.
 * Screenshots of different days can show the same purchase once pending and
 * once booked. That looks like two purchases, so it gets `maybeKnown`, unless
 * one screenshot shows both.
 *
 * @param {Array<{rows: Array, pending: Array}>} pages
 * @param {string} today - "YYYY-MM-DD", becomes the date
 * @returns {Array}
 */
export function mergePending(pages, today) {
  const twin = (row) => (r) =>
    r.cents === row.cents &&
    daysBetween(r.date, today) <= EARLIER_DAYS &&
    sameMerchant(r.text, row.text);
  const shows = (page, row) =>
    page.pending.some(
      (p) => p.cents === row.cents && similar(p.text, row.text),
    );

  return mergeScreenshots(
    pages.map((p) => p.pending.map((row) => ({ ...row, date: today }))),
  ).map((row) => ({
    ...row,
    pending: true,
    maybeKnown:
      pages.some((p) => p.rows.some(twin(row))) &&
      !pages.some((p) => shows(p, row) && p.rows.some(twin(row))),
  }));
}

/**
 * Compares with the transactions of the account. Every transaction can
 * cover only one booking, so identical twins are told apart by their number.
 *
 * @param {Array} rows - { date, cents, text, pending }
 * @param {Array} existing - { date, cents, importText, pending, value },
 *   importText = text of the screenshot if the transaction was imported,
 *   pending = it was not booked by the bank then, value = its amount now
 * @returns {{fresh: Array, known: Array, settled: Array}} settled:
 *   { row, existing } = the bank has booked a pending one. Fresh rows get
 *   `maybeKnown` when a transaction entered by hand a few days earlier has
 *   the same amount, or when they could belong to a pending one.
 */
export function splitKnown(rows, existing) {
  const free = [...existing];
  const known = [];
  const settled = [];
  let fresh = [...rows];

  const take = (test) => {
    fresh = fresh.filter((row) => {
      const index = free.findIndex(
        (e) => e.cents === row.cents && test(row, e),
      );
      if (index === -1) {
        return true;
      }
      free.splice(index, 1);
      known.push(row);
      return false;
    });
  };

  // 1. imported before
  take(
    (row, e) =>
      !row.pending &&
      e.importText &&
      !e.pending &&
      e.date === row.date &&
      similar(e.importText, row.text),
  );

  // 2. pending until now, booked in the meantime. The amount may have been
  // corrected by hand.
  fresh = fresh.filter((row) => {
    const hit =
      !row.pending &&
      free
        .map((e) => ({ e, days: daysBetween(e.date, row.date) }))
        .filter(
          ({ e, days }) =>
            e.pending &&
            (e.cents === row.cents || e.value === row.cents) &&
            days >= -BACKDATED &&
            days <= BOOKED_WITHIN &&
            sameMerchant(e.importText, row.text),
        )
        .sort((a, b) => Math.abs(a.days) - Math.abs(b.days))[0];
    if (!hit) {
      return true;
    }
    free.splice(free.indexOf(hit.e), 1);
    settled.push({ row, existing: hit.e });
    return false;
  });

  // 3. still pending, 4. entered by hand on the same day
  take(
    (row, e) =>
      row.pending && e.pending && sameMerchant(e.importText, row.text),
  );
  take((row, e) => !e.importText && e.date === row.date);

  // 5. entered by hand a few days earlier: could be the same, but is not
  // certain. Imported anyway, but marked.
  fresh.forEach((row) => {
    const index = free.findIndex((e) => {
      const days = daysBetween(e.date, row.date);
      return (
        !e.importText &&
        e.cents === row.cents &&
        days > 0 &&
        days <= EARLIER_DAYS
      );
    });
    row.maybeKnown = !!row.maybeKnown || index !== -1;
    if (index !== -1) {
      free.splice(index, 1);
    }
  });

  // 6. half a match with a pending one that the screenshots do not show any
  // more: other amount (fuel, tips) or other text. Or a pending row that
  // looks like one booked lately.
  fresh.forEach((row) => {
    const index = free.findIndex((e) => {
      const days = daysBetween(e.date, row.date);
      const merchant = () => sameMerchant(e.importText, row.text);
      if (e.pending) {
        return (
          e.cents < 0 === row.cents < 0 &&
          days >= -BACKDATED &&
          days <= BOOKED_WITHIN &&
          (e.cents === row.cents || merchant())
        );
      }
      return (
        row.pending &&
        e.importText &&
        e.cents === row.cents &&
        days >= 0 &&
        days <= EARLIER_DAYS &&
        merchant()
      );
    });
    if (index !== -1) {
      row.maybeKnown = true;
      free.splice(index, 1);
    }
  });

  return { fresh, known, settled };
}
