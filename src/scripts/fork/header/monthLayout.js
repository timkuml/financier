// How many months fit into the budget view, and with how many columns each.
// Pure functions, used by months.js.

export const COLUMNS = ["budget", "outflow", "balance"];

// Narrowest month with three, two and one column (px). One column has to hold
// an amount like "-1.688,20 €".
const THREE_COLUMNS = 205;
const TWO_COLUMNS = 140;
const ONE_COLUMN = 68;

// Width of a month when the months do not fill the window.
const WIDEST_MONTH = 260;
const GAP = 5; // between two months

const MOST_MONTHS = 12;
const COUNTS = [1, 2, 3, 4, 6];
const PHONE_COUNTS = [1, 2, 3];

/**
 * @param {number} width - width of the whole budget table
 * @param {number} labelWidth - width of the column with the categories
 * @param {number|null} choice - wanted number of months, null = automatic
 * @returns {{count: number, max: number, columns: number}}
 */
export function monthLayout(width, labelWidth, choice) {
  const room = Math.max(width - labelWidth, 0);
  const max = Math.min(Math.max(Math.floor(room / ONE_COLUMN), 1), MOST_MONTHS);
  // The upstream rule (directives/flexMonths.js): all three columns, at most
  // five months.
  const auto = Math.min(Math.max(Math.floor((width - 175) / 260), 1), 5);
  const count = Math.min(choice || auto, max);
  const each = room / count;

  let columns = 1;
  if (count === 1 || each >= THREE_COLUMNS) {
    columns = 3;
  } else if (each >= TWO_COLUMNS) {
    columns = 2;
  }

  return { count, max, columns };
}

/** Widest the rows of the table may get with that many months (px). */
export function widestTable(count, labelWidth) {
  return labelWidth + count * WIDEST_MONTH + (count - 1) * GAP;
}

/**
 * The columns to show. With two, the budget always stays, since that is where
 * the amounts are typed in.
 */
export function visibleColumns(columns, wanted) {
  if (columns === 3) {
    return COLUMNS;
  }
  if (columns === 2) {
    return ["budget", wanted === "outflow" ? "outflow" : "balance"];
  }
  return [wanted];
}

/** The numbers to pick from; a range drawn in the year adds its own. */
export function countOptions(phone, choice) {
  const list = phone ? PHONE_COUNTS : COUNTS;
  return !choice || list.includes(choice)
    ? list
    : [...list, choice].sort((a, b) => a - b);
}

/** Months between two dates, both included, the earlier one first. */
export function monthRange(a, b) {
  const number = (d) => d.getFullYear() * 12 + d.getMonth();
  const start = number(a) <= number(b) ? a : b;
  return { start, count: Math.abs(number(a) - number(b)) + 1 };
}
