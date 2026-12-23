// How much a category needs in a month, without Angular. Amounts are whole
// numbers in the smallest unit of the currency (cents), money to be spent is
// positive.

import { monthNumber } from "../planned/recurrence.js";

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
