// Which of the bookings read from screenshots are new?
// Pure functions without Angular, see matching.spec.js.

import { similar } from "./bankScreenshot.js";

// A booking entered by hand often has the day of the purchase, the bank
// books it up to this many days later.
const EARLIER_DAYS = 5;

const DAY = 24 * 60 * 60 * 1000;
const time = (day) => Date.parse(`${day}T00:00:00Z`);

const same = (a, b) =>
  a.date === b.date && a.cents === b.cents && similar(a.text, b.text);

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
 * Compares with the transactions of the account. Every transaction can
 * cover only one booking, so identical twins are told apart by their number.
 *
 * @param {Array} rows - { date, cents, text }
 * @param {Array} existing - { date, cents, importText }, importText = text
 *   of the screenshot if the transaction was imported
 * @returns {{fresh: Array, known: Array}} fresh rows get `maybeKnown` when a
 *   transaction entered by hand a few days earlier has the same amount.
 */
export function splitKnown(rows, existing) {
  const free = [...existing];
  const known = [];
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

  // 1. imported before, 2. entered by hand on the same day.
  take(
    (row, e) =>
      e.importText && e.date === row.date && similar(e.importText, row.text),
  );
  take((row, e) => !e.importText && e.date === row.date);

  // 3. entered by hand a few days earlier: could be the same, but is not
  // certain. Imported anyway, but marked.
  fresh.forEach((row) => {
    const index = free.findIndex((e) => {
      const days = (time(row.date) - time(e.date)) / DAY;
      return (
        !e.importText &&
        e.cents === row.cents &&
        days > 0 &&
        days <= EARLIER_DAYS
      );
    });
    row.maybeKnown = index !== -1;
    if (index !== -1) {
      free.splice(index, 1);
    }
  });

  return { fresh, known };
}
