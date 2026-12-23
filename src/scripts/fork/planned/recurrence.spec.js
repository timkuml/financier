import {
  bookedGroups,
  dayDistance,
  groups,
  monthEnd,
  nextDay,
  openPart,
} from "./recurrence.js";

const dueDays = (plan, end) => groups(plan, end).map(({ date }) => date);

describe("fork: dates of planned bookings", () => {
  it("takes the last day of short months, then the 31st again", () => {
    const plan = { date: "2027-01-31", day: 31, repeat: "month", until: null };
    expect(dueDays(plan, "2027-05-31")).toEqual([
      "2027-01-31",
      "2027-02-28",
      "2027-03-31",
      "2027-04-30",
      "2027-05-31",
    ]);
  });

  it("knows quarters, years and leap years", () => {
    const next = (date, repeat, day) => nextDay({ date, day, repeat });
    expect(next("2026-11-30", "quarter", 30)).toBe("2027-02-28");
    expect(next("2026-12-05", "year", 5)).toBe("2027-12-05");
    expect(next("2027-02-28", "year", 29)).toBe("2028-02-29");
    expect(next("2026-12-05", "none", 5)).toBe(null);
  });

  it("knows every second month", () => {
    const plan = { date: "2026-12-31", day: 31, repeat: "bimonth" };
    expect(dueDays(plan, "2027-06-30")).toEqual([
      "2026-12-31",
      "2027-02-28",
      "2027-04-30",
      "2027-06-30",
    ]);
  });

  it("counts the open days of a daily one per month", () => {
    const plan = { date: "2026-12-24", repeat: "day", until: null };
    const counts = (p, end) => groups(p, end).map((g) => [g.date, g.count]);
    expect(counts(plan, "2027-03-31")).toEqual([
      ["2026-12-31", 8],
      ["2027-01-31", 31],
      ["2027-02-28", 28],
      ["2027-03-31", 31],
    ]);
    expect(counts({ ...plan, date: "2028-02-01" }, "2028-02-29")).toEqual([
      ["2028-02-29", 29],
    ]);
    expect(counts({ ...plan, until: "2027-01-10" }, "2027-12-31")).toEqual([
      ["2026-12-31", 8],
      ["2027-01-10", 10],
    ]);
    expect(counts(plan, "2026-12-30")).toEqual([]);
  });

  it("splits a daily one into booked and open days", () => {
    const plan = { date: "2026-11-29", repeat: "day", until: null };
    const now = "2026-12-23";
    const booked = [
      { first: "2026-11-29", date: "2026-11-30", count: 2 },
      { first: "2026-12-01", date: "2026-12-23", count: 23 },
    ];
    expect(bookedGroups(plan, now)).toEqual(booked);
    expect(openPart(plan, now).date).toBe("2026-12-24");
    expect(groups(openPart(plan, now), "2026-12-31")[0].count).toBe(8);

    const single = bookedGroups({ ...plan, single: true }, now);
    expect(single.length).toBe(25);
    expect(single[24]).toEqual({ first: now, date: now, count: 1 });

    const ended = { ...plan, until: "2026-12-10" };
    expect(bookedGroups(ended, now)[1].count).toBe(10);
    expect(openPart(ended, now)).toBe(null);
    expect(bookedGroups({ ...plan, date: "2027-01-01" }, now)).toEqual([]);
    expect(bookedGroups({ ...plan, until: "2026-11-01" }, now)).toEqual([]);
  });

  it("stops at the end date", () => {
    const plan = { date: "2026-12-15", day: 15, repeat: "month" };
    expect(dueDays({ ...plan, until: "2027-02-15" }, "2027-12-31").length).toBe(
      3,
    );
    expect(nextDay({ ...plan, until: "2027-01-14" })).toBe(null);
  });

  it("calculates with days", () => {
    expect(monthEnd("2027-02-10")).toBe("2027-02-28");
    expect(dayDistance("2026-12-30", "2027-01-02")).toBe(3);
  });
});
