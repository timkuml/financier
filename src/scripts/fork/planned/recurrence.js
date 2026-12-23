// Dates of planned bookings, without Angular. Days are texts
// ("2026-12-31"), so they compare alphabetically and know no time zone.
//
// A plan has: date (next due day), day (day of the month it is meant for,
// e.g. 31), repeat ("none" | "month" | "quarter" | "year"), until (last
// possible day or null).

const MONTHS = { month: 1, quarter: 3, year: 12 };

export const REPEATS = ["none", "month", "quarter", "year"];

const two = (n) => String(n).padStart(2, "0");

export const toDay = (date) =>
  `${date.getFullYear()}-${two(date.getMonth() + 1)}-${two(date.getDate())}`;

export const toDate = (day) => {
  const [y, m, d] = day.split("-").map(Number);
  return new Date(y, m - 1, d);
};

export const today = () => toDay(new Date());

// Number of a month, to calculate with: "2026-12-05" -> 24323
export const monthNumber = (day) => {
  const [y, m] = day.split("-").map(Number);
  return y * 12 + m - 1;
};

export const monthStart = (number) =>
  `${Math.floor(number / 12)}-${two((number % 12) + 1)}-01`;

const lastDay = (number) =>
  new Date(Math.floor(number / 12), (number % 12) + 1, 0).getDate();

export const monthEnd = (day) => {
  const number = monthNumber(day);
  return `${monthStart(number).slice(0, 8)}${two(lastDay(number))}`;
};

export const dayDistance = (a, b) =>
  Math.round(
    (Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / 86400000,
  );

/**
 * The due day after `date`; null if there is none.
 * The 31st becomes the last day of a shorter month, then the 31st again.
 */
export function nextDay({ date, day, repeat, until }) {
  const step = MONTHS[repeat];
  if (!step) {
    return null;
  }
  const number = monthNumber(date) + step;
  const wanted = day || Number(date.slice(8));
  const next = `${monthStart(number).slice(0, 8)}${two(
    Math.min(wanted, lastDay(number)),
  )}`;
  return until && next > until ? null : next;
}

/** All due days from the next one up to and including `end`. */
export function dueDays(plan, end) {
  const days = [];
  let { date } = plan;
  while (date && date <= end) {
    days.push(date);
    date = nextDay({ ...plan, date });
  }
  return days;
}
