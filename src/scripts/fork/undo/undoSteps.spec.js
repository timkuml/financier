import { createSteps, same, toText } from "./undoSteps.js";

const text = (id, more) => toText({ _id: id, _rev: "1-a", ...more });

describe("undo steps", () => {
  it("ignores revision and key order", () => {
    expect(toText({ _id: "a", _rev: "1-x", b: 1, c: 2 })).toBe(
      toText({ c: 2, b: 1, _rev: "2-y", _id: "a" }),
    );
    expect(toText({ _id: "a", _deleted: true })).toBe(null);
  });

  it("treats an empty budget cell like a missing one", () => {
    const id = "b_1_m_category_2026-12-01_x";
    expect(same(null, text(id, { budget: 0, overspending: null }))).toBe(true);
    expect(same(null, text(id, { budget: 5 }))).toBe(false);
    // 0 entered on purpose
    expect(same(null, text(id, { budget: 0, forkZero: true }))).toBe(false);
  });

  it("joins writes of one action and separates actions", () => {
    const steps = createSteps();
    const add = (id, gesture, now, before = null) =>
      steps.add({ id, before, after: text(id, { now }), gesture, now });
    add("a", 1, 0);
    add("b", 1, 10);
    expect(steps.done.length).toBe(1);
    add("c", 2, 20);
    expect(steps.done.length).toBe(2);
    add("d", 2, 5000); // same action, much later
    expect(steps.done.length).toBe(3);
    add("d", 2, 9000); // typing on in the same field
    expect(steps.done.length).toBe(3);
  });

  it("drops steps that end where they began", () => {
    const steps = createSteps();
    const a = text("a", { v: 1 });
    const b = text("a", { v: 2 });
    steps.add({ id: "a", before: a, after: b, gesture: 1, now: 0 });
    steps.add({ id: "a", before: b, after: a, gesture: 1, now: 1 });
    expect(steps.done.length).toBe(0);
  });

  it("keeps 50 steps and forgets redo after a new change", () => {
    const steps = createSteps();
    steps.undone.push({});
    for (let i = 0; i < 60; i++) {
      const after = text("a", { v: i });
      steps.add({ id: "a", before: null, after, gesture: i, now: i });
    }
    expect(steps.done.length).toBe(50);
    expect(steps.undone.length).toBe(0);
  });
});
