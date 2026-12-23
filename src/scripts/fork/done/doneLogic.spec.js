import {
  doneChange,
  isDone,
  mark,
  newlyUsed,
  reopen,
  setAuto,
} from "./doneLogic.js";

const DEC = "2026-12-01";
const JAN = "2027-01-01";
const paid = { balance: 0, outflowCount: 1 };

describe("fork: categories done for this month", () => {
  it("counts a mark only in its month", () => {
    const data = {};
    mark(data, "rent", DEC, true);
    expect(isDone(data, "rent", DEC, undefined)).toBe(true);
    expect(isDone(data, "rent", JAN, undefined)).toBe(false);

    mark(data, "fun", JAN, true);
    expect(data.doneMonth).toEqual({ month: JAN, marks: { fun: "done" } });
  });

  it("brings an overspent category back", () => {
    const data = {};
    mark(data, "rent", DEC, true);
    expect(isDone(data, "rent", DEC, { balance: -1, outflowCount: 1 })).toBe(
      false,
    );
  });

  it("does it automatically only with a transaction and nothing left", () => {
    const data = {};
    setAuto(data, ["rent"]);
    expect(isDone(data, "rent", DEC, paid)).toBe(true);
    expect(isDone(data, "rent", JAN, paid)).toBe(true);
    expect(isDone(data, "rent", DEC, { balance: 0, outflowCount: 0 })).toBe(
      false,
    );
    expect(isDone(data, "rent", DEC, { balance: 1, outflowCount: 1 })).toBe(
      false,
    );
    expect(isDone(data, "fun", DEC, paid)).toBe(false);
  });

  it("keeps an automatic one that was brought back, for this month", () => {
    const data = {};
    setAuto(data, ["rent"]);
    mark(data, "rent", DEC, false);
    expect(isDone(data, "rent", DEC, paid)).toBe(false);
    expect(isDone(data, "rent", JAN, paid)).toBe(true);

    // saving the settings without a change must not hide it again
    setAuto(data, ["rent"]);
    expect(isDone(data, "rent", DEC, paid)).toBe(false);

    setAuto(data, []);
    setAuto(data, ["rent"]);
    expect(isDone(data, "rent", DEC, paid)).toBe(true);
  });

  it("names the change for undo", () => {
    const states = [{}];
    const step = (change) => {
      const next = structuredClone(states[states.length - 1]);
      change(next);
      states.push(next);
      return doneChange(states[states.length - 2], next);
    };
    expect(step((d) => mark(d, "a", DEC, true))).toEqual({
      id: "a",
      kind: "DONE",
    });
    // new month: the old marks are not part of the change
    expect(step((d) => mark(d, "b", JAN, true))).toEqual({
      id: "b",
      kind: "DONE",
    });
    expect(step((d) => mark(d, "b", JAN, false)).kind).toBe("REOPENED");
    expect(step((d) => setAuto(d, ["a"])).kind).toBe("AUTO_ON");
    expect(step((d) => setAuto(d, [])).kind).toBe("AUTO_OFF");
    expect(step((d) => (d.name = "x"))).toBe(null);
  });

  it("does nothing by itself while a planned booking is open", () => {
    const data = {};
    setAuto(data, ["rent"]);
    expect(isDone(data, "rent", DEC, paid)).toBe(true);
    expect(isDone(data, "rent", DEC, paid, true)).toBe(false);
    mark(data, "rent", DEC, true);
    expect(isDone(data, "rent", DEC, paid, true)).toBe(true);
  });

  it("opens a marked category again unless exactly 0 is left", () => {
    const data = {};
    mark(data, "fun", DEC, true);
    expect(reopen(data, "fun", DEC, { balance: 0 })).toBe(false);
    expect(reopen(data, "fun", JAN, { balance: 5 })).toBe(false);
    expect(reopen(data, "fun", DEC, { balance: 5 })).toBe(true);
    expect(isDone(data, "fun", DEC, { balance: 5 })).toBe(false);
    expect(reopen(data, "fun", DEC, { balance: 5 })).toBe(false);
  });

  it("finds the categories a transaction newly uses", () => {
    const trans = (category, date = "2026-12-20", splits = []) => ({
      category,
      date,
      splits,
    });
    expect(newlyUsed(null, trans("a"), DEC)).toEqual(["a"]);
    expect(newlyUsed(trans(null), trans("a"), DEC)).toEqual(["a"]);
    expect(newlyUsed(trans("a"), trans("a"), DEC)).toEqual([]);
    expect(newlyUsed(null, trans("a", "2026-11-30"), DEC)).toEqual([]);
    expect(newlyUsed(trans("a", "2026-11-30"), trans("a"), DEC)).toEqual(["a"]);
    expect(newlyUsed(trans("a"), null, DEC)).toEqual([]);
    expect(
      newlyUsed(
        null,
        trans("split", "2026-12-20", [{ category: "a" }, { category: "b" }]),
        DEC,
      ),
    ).toEqual(["a", "b"]);
  });
});
