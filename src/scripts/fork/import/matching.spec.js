import {
  mergePending,
  mergeScreenshots,
  sameMerchant,
  splitKnown,
} from "./matching.js";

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

  describe("pending bookings", () => {
    const tickets = { cents: -1900, text: "MUSTER TICKETS NEUSTADT" };
    const waiting = (date, extra) => ({
      date,
      cents: tickets.cents,
      importText: tickets.text,
      pending: true,
      ...extra,
    });
    const booked = (date, cents = -1900, text = "VISA MUSTER TICKETS") =>
      b(date, cents, text);

    it("compares only the beginning of the texts", () => {
      expect(
        sameMerchant("MUSTER TICKETS NEUSTADT", "VISA MUSTER TICKETS"),
      ).toBe(true);
      expect(sameMerchant("H&M 0123 NEUSTADT", "VISA H&M")).toBe(true);
      expect(sameMerchant("ALDI SUED", "VISA REWE")).toBe(false);
      expect(sameMerchant("DB Vertrieb", "DM Drogerie")).toBe(false);
      expect(sameMerchant("", "VISA REWE")).toBe(false);
    });

    it("finds the pending one again when it is booked", () => {
      const existing = [waiting("2026-12-24")];
      const row = booked("2026-12-28");

      expect(splitKnown([row], existing)).toEqual({
        fresh: [],
        known: [],
        settled: [{ row, existing: existing[0] }],
      });
    });

    it("finds it on the day of the import, with the same text", () => {
      const row = booked("2026-12-24", -1900, tickets.text);

      expect(splitKnown([row], [waiting("2026-12-24")]).settled.length).toBe(1);
    });

    it("finds it when the amount was corrected by hand", () => {
      const { settled } = splitKnown(
        [booked("2026-12-28", -2500)],
        [waiting("2026-12-24", { value: -2500 })],
      );

      expect(settled.length).toBe(1);
    });

    it("knows it while it is still pending", () => {
      const rows = mergePending(
        [{ rows: [], pending: [tickets] }],
        "2026-12-26",
      );
      const { fresh, known } = splitKnown(rows, [waiting("2026-12-24")]);

      expect(fresh).toEqual([]);
      expect(known.length).toBe(1);
    });

    it("marks another amount or another text as unclear", () => {
      const find = (row) =>
        splitKnown([row], [waiting("2026-12-24")]).fresh[0].maybeKnown;

      expect(find(booked("2026-12-28", -2600))).toBe(true);
      expect(find(booked("2026-12-28", -1900, "Ticketservice"))).toBe(true);
      expect(find(booked("2026-12-28", -2600, "Ticketservice"))).toBe(false);
      expect(find(booked("2026-12-28", 2600))).toBe(false);
    });

    it("keeps a second purchase next to one that is still pending", () => {
      const page = { rows: [booked("2026-12-25", -900)], pending: [tickets] };
      const { fresh, known } = splitKnown(
        [...page.rows, ...mergePending([page], "2026-12-26")],
        [waiting("2026-12-24")],
      );

      expect(known.length).toBe(1);
      expect(fresh.map((r) => r.maybeKnown)).toEqual([false]);
    });

    it("marks a purchase shown pending and booked on two screenshots", () => {
      const old = { rows: [], pending: [tickets] };
      const now = { rows: [booked("2026-12-26")], pending: [] };
      const both = { rows: now.rows, pending: [tickets] };

      expect(mergePending([old, now], "2026-12-27")[0].maybeKnown).toBe(true);
      expect(mergePending([both], "2026-12-27")[0].maybeKnown).toBe(false);
    });
  });
});
