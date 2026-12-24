import {
  countOptions,
  monthLayout,
  monthRange,
  visibleColumns,
  widestTable,
} from "./monthLayout.js";

describe("month layout", () => {
  it("keeps the upstream rule when nothing is chosen", () => {
    expect(monthLayout(907, 160, null).count).toBe(2);
    expect(monthLayout(1147, 160, null).count).toBe(3);
    expect(monthLayout(3000, 160, null).count).toBe(5);
    expect(monthLayout(382, 160, null)).toEqual({
      count: 1,
      max: 3,
      columns: 3,
    });
  });

  it("drops columns when the months get narrow", () => {
    expect(monthLayout(907, 160, 3).columns).toBe(3);
    expect(monthLayout(907, 160, 4).columns).toBe(2);
    expect(monthLayout(907, 160, 6).columns).toBe(1);
    expect(monthLayout(382, 160, 2).columns).toBe(1);
  });

  it("never shows more months than fit", () => {
    expect(monthLayout(382, 160, 6).count).toBe(3);
    expect(monthLayout(5000, 160, 40).count).toBe(12);
    expect(monthLayout(0, 160, null)).toEqual({ count: 1, max: 1, columns: 3 });
  });

  it("limits the width of a month", () => {
    expect(widestTable(1, 160)).toBe(460);
    expect(widestTable(3, 160)).toBe(1070);
  });

  it("picks the visible columns", () => {
    expect(visibleColumns(3, "outflow")).toEqual([
      "budget",
      "outflow",
      "balance",
    ]);
    expect(visibleColumns(2, "budget")).toEqual(["budget", "balance"]);
    expect(visibleColumns(2, "outflow")).toEqual(["budget", "outflow"]);
    expect(visibleColumns(1, "outflow")).toEqual(["outflow"]);
  });

  it("offers a drawn range as its own number", () => {
    expect(countOptions(false, null)).toEqual([1, 2, 3, 4, 6]);
    expect(countOptions(false, 5)).toEqual([1, 2, 3, 4, 5, 6]);
    expect(countOptions(true, 2)).toEqual([1, 2, 3]);
  });

  it("counts a range in both directions and over the new year", () => {
    const nov = new Date(2026, 10, 1);
    const feb = new Date(2027, 1, 1);
    expect(monthRange(nov, feb)).toEqual({ start: nov, count: 4 });
    expect(monthRange(feb, nov)).toEqual({ start: nov, count: 4 });
    expect(monthRange(nov, nov).count).toBe(1);
  });
});
