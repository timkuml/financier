import { distribute, needOf, needWithGoal } from "./need.js";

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
