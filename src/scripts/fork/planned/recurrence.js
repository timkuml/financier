// Dates of planned bookings, without Angular. Days are texts
// ("2026-12-31"), so they compare alphabetically and know no time zone.
//
// A plan has: date (next due day), day (day of the month it is meant for,
// e.g. 31), repeat (REPEATS), until (last possible day or null).
//
// A daily one books itself: `date` is its first day and stays. The days up to
// today are transactions (bookedGroups), the later ones appear once per month
// with their number (openPart, groups).

const MONTHS = { month: 1, bimonth: 2, quarter: 3, year: 12 };

export const REPEATS = ["none", "day", "month", "bimonth", "quarter", "year"];

export const isDaily = (plan) => !!plan && plan.repeat === "day";

// Comes in every month: nothing to be saved for in the months before.
export const isSteady = (plan) =>
  !!plan && (plan.repeat === "day" || plan.repeat === "month");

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

export const addDays = (day, count) => {
  const date = toDate(day);
  date.setDate(date.getDate() + count);
  return toDay(date);
};

/**
 * The due day after `date`; null if there is none.
 * The 31st becomes the last day of a shorter month, then the 31st again.
 */
export function nextDay({ date, day, repeat, until }) {
  if (repeat === "day") {
    const next = addDays(date, 1);
    return until && next > until ? null : next;
  }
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

/**
 * What is booked together next: one day, or the open days of a month for a
 * daily one, due at the end of the month.
 * @returns {{first: string, date: string, count: number}}
 */
export function nextGroup(plan) {
  const first = plan.date;
  if (!isDaily(plan)) {
    return { first, date: first, count: 1 };
  }
  const end = monthEnd(first);
  const date = plan.until && plan.until < end ? plan.until : end;
  return date < first
    ? { first, date: first, count: 1 }
    : { first, date, count: dayDistance(first, date) + 1 };
}

/** All groups due up to and including `end`. */
export function groups(plan, end) {
  const list = [];
  let { date } = plan;
  while (date) {
    const group = nextGroup({ ...plan, date });
    if (group.date > end) {
      break;
    }
    list.push(group);
    date = nextDay({ ...plan, date: group.date });
  }
  return list;
}

/** A daily one that has begun, so it has transactions. */
export const isRunning = (plan, now = today()) =>
  isDaily(plan) && plan.date <= now;

/** The plan without the days that are booked; null if none is left. */
export function openPart(plan, now = today()) {
  if (!isRunning(plan, now)) {
    return plan;
  }
  const date = addDays(now, 1);
  return plan.until && plan.until < date ? null : { ...plan, date };
}

/**
 * The transactions of a daily one up to today: one per month, or one per day
 * with `single`. Depends on nothing but the plan and the day, so every device
 * gets the same.
 * @returns {Array<{first: string, date: string, count: number}>}
 */
export function bookedGroups(plan, now = today()) {
  if (!isRunning(plan, now)) {
    return [];
  }
  const until = plan.until && plan.until < now ? plan.until : now;
  const list = until < plan.date ? [] : groups({ ...plan, until }, until);
  return plan.single
    ? list.flatMap(({ first, count }) =>
        Array.from({ length: count }, (_, i) => {
          const date = addDays(first, i);
          return { first: date, date, count: 1 };
        }),
      )
    : list;
}
