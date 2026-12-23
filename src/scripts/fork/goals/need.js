// How much a category needs in a month, without Angular. Amounts are whole
// numbers in the smallest unit of the currency (cents), money to be spent is
// positive.

import { monthNumber, monthStart } from "../planned/recurrence.js";

export const HORIZON = 12; // months, the first one included

// 0.1 + 0.2 must not round up to one cent more.
const roundUp = (value) => Math.ceil(value - 1e-6);

/**
 * Need of one month, so that every due amount is there in time when the same
 * sum is put aside every month:
 *
 *   for each month k with something due:
 *     (sum of everything up to k - already there) / months from now to k
 *   the highest of these values counts, at least 0
 *
 * @param {object} options
 * @param {string} options.month - "2026-12-01"
 * @param {Array<{date: string, amount: number}>} options.items - everything
 *   due; earlier days (overdue) count as due in this month
 * @param {number} options.carry - what the category brings into the month
 * @param {number} [options.floor] - amount that has to be there on top at any
 *   time ("Auffüllen auf")
 */
export function needOf({ month, items, carry, floor = 0 }) {
  const first = monthNumber(month);
  const due = new Array(HORIZON).fill(0);
  items.forEach(({ date, amount }) => {
    const k = Math.max(0, monthNumber(date) - first);
    if (k < HORIZON) {
      due[k] += amount;
    }
  });

  let sum = floor;
  let need = 0;
  due.forEach((amount, k) => {
    sum += amount;
    if (amount || (floor && k === 0)) {
      need = Math.max(need, roundUp((sum - carry) / (k + 1)));
    }
  });
  return need;
}

/**
 * @param {object} options
 * @param {string} options.month - "2026-12-01"
 * @param {Array} options.items - planned bookings, see needOf()
 * @param {number} options.carry
 * @param {?object} options.goal - own goal: { type, amount, date }
 *   - "month": the amount every month
 *   - "fill":  fill up to the amount
 *   - "date":  have the amount by that day
 * @returns {{need: number, planned: number, own: number}}
 */
export function needWithGoal({ month, items, carry, goal }) {
  const planned = needOf({ month, items, carry });
  let need = planned;

  if (goal && goal.type === "month") {
    need = planned + goal.amount;
  } else if (goal && goal.type === "fill") {
    need = needOf({ month, items, carry, floor: goal.amount });
  } else if (goal && goal.type === "date" && isOpen(goal, month)) {
    const months = monthNumber(goal.date) - monthNumber(month) + 1;
    const until = items.filter(
      ({ date }) => monthNumber(date) <= monthNumber(goal.date),
    );
    const before = until.reduce((sum, { amount }) => sum + amount, 0);
    // A day far away is beyond HORIZON, so it is calculated here.
    need = Math.max(
      planned,
      roundUp((before + goal.amount - carry) / months),
      needOf({
        month,
        carry,
        items: [...items, { date: goal.date, amount: goal.amount }],
      }),
    );
  }
  return { need, planned, own: need - planned };
}

/** An own goal with a day is over after its month. */
export const isOpen = (goal, month) =>
  goal.type !== "date" || monthNumber(goal.date) >= monthNumber(month);

/**
 * Need of several months in a row. An empty month before counts as if its
 * suggestion gets budgeted: the same sum all the way to the goal. An entered
 * amount counts as it is, also 0: the later months share the rest.
 *
 * @param {object} options
 * @param {number} options.first - monthNumber() of the current month
 * @param {number} options.count - how many months
 * @param {Array<{date: string, amount: number}>} options.items - planned
 * @param {?object} options.goal - see needWithGoal()
 * @param {function(number): ?object} options.real - what the budget says about
 *   a month: { rolling, balance, budget, zero, paid }; null if it isn't there
 *   yet. zero = 0 was entered.
 *   paid = planned bookings of that month that are already booked
 * @returns {Array<object>} per month also `level`: the balance if the empty
 *   months get their suggestion, before the open bookings are paid
 */
export function forecast({ first, count, items, goal, real }) {
  const list = [];
  let end = null; // assumed balance at the end of the month before
  let last = 0; // the real one

  for (let number = first; number < first + count; number++) {
    const month = monthStart(number);
    const data = real(number) || {
      rolling: Math.max(0, last),
      balance: Math.max(0, last),
      budget: 0,
      paid: 0,
    };
    const { rolling, balance, budget, zero, paid } = data;
    // Overspending only comes along if the category carries it itself.
    const carry = end === null ? rolling : end < 0 && rolling >= 0 ? 0 : end;

    // Overdue ones belong to the first month.
    const open = items.filter(({ date }) => {
      const k = monthNumber(date) - number;
      return k < HORIZON && (k >= 0 || number === first);
    });
    const ownOpen = goal && isOpen(goal, month) ? goal : null;
    const need = needWithGoal({
      month,
      items: paid ? [...open, { date: month, amount: paid }] : open,
      carry,
      goal: ownOpen,
    });
    const missing = Math.max(0, need.need - budget);
    const entered = budget !== 0 || !!zero;
    const level = balance + carry - rolling + (entered ? 0 : missing);

    list.push({
      ...need,
      month,
      carry,
      missing,
      level,
      balance,
      budget,
      zero: !!zero,
      paid,
      items: open,
      goal: ownOpen,
    });
    end =
      level -
      open
        .filter(({ date }) => monthNumber(date) <= number)
        .reduce((sum, { amount }) => sum + amount, 0);
    last = balance;
  }
  return list;
}

/**
 * How far the whole goal is, not only this month.
 * - by a day, fill up to: the balance against the amount
 * - planned: the balance against the next day of each series. Monthly ones
 *   count with this month only; what is already booked counts as saved.
 * - every month: has no end, so what is budgeted this month
 *
 * @param {object} entry - of forecast()
 * @returns {{saved: number, target: number, left: number, part: number}}
 */
export function progress({ month, items, goal, paid, balance, budget, carry }) {
  const now = monthNumber(month);
  const due = items.filter(({ date }) => monthNumber(date) <= now);
  let target = paid + due.reduce((sum, { amount }) => sum + amount, 0);

  const thisMonth = target > 0;
  const seen = new Set();
  [...items]
    .sort((a, b) => a.date.localeCompare(b.date))
    .filter(({ date }) => monthNumber(date) > now)
    .forEach(({ plan, amount }) => {
      if (seen.has(plan)) {
        return;
      }
      seen.add(plan);
      const isMonthly = plan && plan.repeat === "month";
      if (!isMonthly || !thisMonth) {
        target += amount;
      }
    });

  let saved = balance + paid;
  if (!thisMonth && items.every((i) => i.plan && i.plan.repeat === "month")) {
    saved = Math.max(saved, budget); // this month was paid without the plan
  }
  if (goal && goal.type === "month") {
    saved = target ? carry + budget : budget;
  }
  target += goal ? goal.amount : 0;
  saved = Math.max(0, saved);

  return {
    saved,
    target,
    left: Math.max(0, target - saved),
    part: target ? Math.min(1, saved / target) : 1,
  };
}

/**
 * "Alle Ziele auffüllen": earliest due day first, then goals without a day
 * in the order they come in. Never more than there is.
 *
 * @param {Array<{missing: number, due: ?string}>} list
 * @param {number} free
 */
export function distribute(list, free) {
  let left = Math.max(0, free);
  return list
    .map((entry, index) => ({ entry, index }))
    .sort(
      (a, b) =>
        (a.entry.due || "9999").localeCompare(b.entry.due || "9999") ||
        a.index - b.index,
    )
    .map(({ entry }) => {
      const amount = Math.min(entry.missing, left);
      left -= amount;
      return { ...entry, amount };
    });
}
