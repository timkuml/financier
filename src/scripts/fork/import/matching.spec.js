import { mergeScreenshots, splitKnown } from "./matching.js";

const b = (date, cents, text) => ({ date, cents, text });
const eva = b("2026-12-18", 500, "Eva Muster");
const rewe = b("2026-12-18", -500, "REWE");

describe("fork: matching of imported bookings", () => {
  it("counts a booking on overlapping screenshots once", () => {
    expect(mergeScreenshots([[rewe, eva], [eva]]).length).toBe(2);
  });

  it("keeps twins shown on the same screenshot", () => {
    expect(mergeScreenshots([[eva, eva], [eva]]).length).toBe(2);
  });

  it("adds only the missing twin", () => {
    const { fresh, known } = splitKnown(
      [eva, eva],
      [{ ...eva, importText: "Eva Muster" }],
    );

    expect(fresh.length).toBe(1);
    expect(known.length).toBe(1);
  });

  it("knows bookings entered by hand on the same day", () => {
    expect(
      splitKnown([rewe], [{ date: rewe.date, cents: -500 }]).fresh,
    ).toEqual([]);
  });

  it("does not mix up different imported bookings", () => {
    const aldi = { ...rewe, importText: "ALDI SUED" };

    expect(splitKnown([rewe], [aldi]).fresh.length).toBe(1);
  });

  it("marks bookings entered by hand a few days earlier", () => {
    const find = (date) =>
      splitKnown([{ ...rewe }], [{ date, cents: -500 }]).fresh[0].maybeKnown;

    expect(find("2026-12-15")).toBe(true);
    expect(find("2026-12-10")).toBe(false);
    expect(find("2026-12-19")).toBe(false);
  });
});
