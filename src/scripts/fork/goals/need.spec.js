import {
  distribute,
  forecast,
  needOf,
  needWithGoal,
  progress,
} from "./need.js";
import { monthNumber } from "../planned/recurrence.js";

const DEC = "2026-12-01";
const insurance = [
  { date: "2027-03-15", amount: 6000 },
  { date: "2027-06-10", amount: 9000 },
  { date: "2027-11-05", amount: 36000 },
];
const monthly = (amount) =>
  Array.from({ length: 12 }, (_, i) => ({
    date: `${i ? 2027 : 2026}-${String(((11 + i) % 12) + 1).padStart(2, "0")}-01`,
    amount,
  }));

describe("fork: need of a category", () => {
  it("takes the highest value of all due dates", () => {
    const need = (items) => needOf({ month: DEC, items, carry: 3000 });
    expect(need(insurance.slice(0, 1))).toBe(750);
    expect(need(insurance.slice(0, 2))).toBe(1715); // 17.142... rounded up
    expect(need(insurance)).toBe(4000);
  });

  it("needs a monthly amount once per month", () => {
    expect(needOf({ month: DEC, items: monthly(90000), carry: 0 })).toBe(90000);
  });

  it("counts overdue bookings in this month", () => {
    const items = [{ date: "2026-11-20", amount: 500 }];
    expect(needOf({ month: DEC, items, carry: 0 })).toBe(500);
  });

  it("needs nothing when enough is there, and ignores the 13th month", () => {
    expect(needOf({ month: DEC, items: insurance, carry: 51000 })).toBe(0);
    const items = [{ date: "2027-12-01", amount: 500 }];
    expect(needOf({ month: DEC, items, carry: 0 })).toBe(0);
  });

  it("adds an own monthly goal", () => {
    const goal = { type: "month", amount: 1000 };
    expect(
      needWithGoal({ month: DEC, items: insurance, carry: 3000, goal }),
    ).toEqual({ need: 5000, planned: 4000, own: 1000 });
  });

  it("fills up to an amount, on top of the planned ones", () => {
    const goal = { type: "fill", amount: 10000 };
    const need = (carry, items = []) =>
      needWithGoal({ month: DEC, items, carry, goal }).need;
    expect(need(4000)).toBe(6000);
    expect(need(12000)).toBe(0);
    expect(need(10000, insurance)).toBe(4250); // all of them, nothing there
  });

  it("saves until a day, also more than a year ahead", () => {
    const need = (date, carry = 0, items = []) =>
      needWithGoal({
        month: DEC,
        items,
        carry,
        goal: { type: "date", amount: 60000, date },
      }).need;
    expect(need("2027-05-31")).toBe(10000);
    expect(need("2028-11-30")).toBe(2500);
    expect(need("2028-11-30", 60000)).toBe(0);
    expect(need("2026-11-30")).toBe(0); // over
  });

  it("distributes the free money by due date", () => {
    const list = [
      { id: "c", missing: 5000, due: null },
      { id: "b", missing: 10000, due: null },
      { id: "a", missing: 3000, due: "2027-03-15" },
    ];
    expect(distribute(list, 12000).map((e) => [e.id, e.amount])).toEqual([
      ["a", 3000],
      ["c", 5000],
      ["b", 4000],
    ]);
    expect(distribute(list, -5).every((e) => e.amount === 0)).toBe(true);
  });
});

describe("fork: months in a row", () => {
  const first = monthNumber(DEC);
  const july = { type: "date", amount: 100000, date: "2027-07-31" };
  // budgets of the months from December, nothing is spent
  const run = (
    budgets,
    { goal = july, items = [], count = 8, start = 0, zeros = [] } = {},
  ) =>
    forecast({
      first,
      count,
      goal,
      items,
      real(number) {
        const i = number - first;
        if (i >= budgets.length) {
          return null;
        }
        const sum = (n) => budgets.slice(0, n).reduce((s, b) => s + b, start);
        return {
          rolling: sum(i),
          balance: sum(i + 1),
          budget: budgets[i],
          zero: zeros.includes(i),
          paid: 0,
        };
      },
    });
  const missing = (...args) => run(...args).map((m) => m.missing);

  it("suggests the same sum every month", () => {
    expect(missing([0, 0, 0])).toEqual(new Array(8).fill(12500));
    expect(run([0]).at(-1).level).toBe(100000);
  });

  it("counts an entered amount, the later months share the rest", () => {
    const [december, ...later] = missing([5000, 0]);
    expect(december).toBe(7500);
    expect(later.slice(0, 2)).toEqual([13572, 13572]); // 950 € / 7
    expect(run([5000, 0]).at(-1).level).toBe(100000);
  });

  it("takes an entered 0 seriously, unlike an empty month", () => {
    const list = run([0, 0], { zeros: [0] });
    expect(list[0].missing).toBe(12500);
    expect(list[1].missing).toBe(14286); // 1000 € / 7
    expect(list[0].level).toBe(0);
  });

  it("lowers the later months after more than needed", () => {
    expect(missing([30000, 0])).toEqual([0, ...new Array(7).fill(10000)]);
  });

  it("fills up only once", () => {
    const goal = { type: "fill", amount: 5000 };
    expect(missing([0, 0], { goal, count: 3 })).toEqual([5000, 0, 0]);
  });

  it("pays planned bookings on the way", () => {
    const items = [{ date: "2027-02-10", amount: 6000 }];
    const list = run([0], { goal: null, items, count: 4 });
    expect(list.map((m) => m.missing)).toEqual([2000, 2000, 2000, 0]);
    expect(list.map((m) => m.level)).toEqual([2000, 4000, 6000, 0]);
  });

  it("forgets overspending that the category doesn't carry", () => {
    const list = forecast({
      first,
      count: 2,
      items: [],
      goal: { type: "fill", amount: 5000 },
      real: (n) =>
        n === first
          ? { rolling: 0, balance: -8000, budget: 0, paid: 0 }
          : { rolling: 0, balance: 0, budget: 0, paid: 0 },
    });
    expect(list[1].missing).toBe(5000);
  });

  it("knows how far the whole goal is", () => {
    expect(progress(run([10000], { start: 20000 })[0])).toEqual({
      saved: 30000,
      target: 100000,
      left: 70000,
      part: 0.3,
    });
  });

  it("measures planned ones by their next day, monthly ones by month", () => {
    const rent = { repeat: "month" };
    const base = { month: DEC, goal: null, budget: 0, carry: 0 };
    const paidRent = progress({
      ...base,
      items: [{ plan: rent, date: "2027-01-03", amount: 80000 }],
      paid: 80000,
      balance: 0,
    });
    expect(paidRent.part).toBe(1);
    const paidByHand = progress({
      ...base,
      items: [{ plan: rent, date: "2027-01-03", amount: 80000 }],
      paid: 0,
      balance: 0,
      budget: 80000,
    });
    expect(paidByHand.part).toBe(1);
    const yearly = { repeat: "year" };
    const saving = progress({
      ...base,
      items: [{ plan: yearly, date: "2027-03-15", amount: 6000 }],
      paid: 0,
      balance: 3000,
    });
    expect(saving.part).toBe(0.5);
  });

  it("measures an amount every month by the budget of the month", () => {
    const goal = { type: "month", amount: 5000 };
    expect(progress(run([2500], { goal })[0]).part).toBe(0.5);
  });
});
