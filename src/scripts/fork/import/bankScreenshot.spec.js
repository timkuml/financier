import { parseScreenshot, resolveDate, similar } from "./bankScreenshot.js";

// Word positions as on a screenshot 1000 wide.
const word = (text, x0, y, x1 = x0 + 100, confidence = 95) => ({
  text,
  confidence,
  x0,
  x1,
  y0: y - 14,
  y1: y + 14,
});
const header = (y, ...texts) => [
  ...texts.map((t, i) => word(t, 40 + i * 110, y)),
  word("EUR", 905, y, 960),
];
const row = (y, text, amount) => [
  word(text, 130, y),
  word(amount, 850, y, 950),
];

const today = new Date(2026, 11, 22);
const parse = (words, extra) =>
  parseScreenshot({ words, width: 1000, height: 2160, ...extra }, today);

describe("fork: bank screenshot", () => {
  it("reads booked and pending rows, but not the balance", () => {
    const { rows, pending, undated } = parse([
      word("Girokonto", 40, 300),
      word("100,00", 720, 320, 870),
      word("EUR", 880, 320, 950),
      ...header(700, "Vorgemerkter", "Umsatz"),
      ...row(800, "TICKETS", "-19,00"),
      ...header(950, "21.", "Dezember"),
      ...row(1050, "APOTHEKE", "-1.200,50"),
      ...row(1150, "Muster", "+15,00"),
    ]);

    expect(rows).toEqual([
      {
        date: "2026-12-21",
        cents: -120050,
        text: "APOTHEKE",
        uncertain: false,
      },
      { date: "2026-12-21", cents: 1500, text: "Muster", uncertain: false },
    ]);
    expect(pending).toEqual([
      { cents: -1900, text: "TICKETS", uncertain: false },
    ]);
    expect(undated).toEqual([]);
  });

  it("joins text of two lines", () => {
    const { rows } = parse([
      ...header(500, "16.", "Dezember"),
      word("Bargeldauszahlung", 130, 578),
      word("MUSTERBANK", 130, 626),
      word("-80,00", 850, 602, 950),
    ]);

    expect(rows.map((r) => r.text)).toEqual(["Bargeldauszahlung MUSTERBANK"]);
  });

  it("reports rows without a visible date and unreadable rows", () => {
    const result = parse([
      ...row(360, "Internet", "-8,00"),
      ...header(500, "16.", "Dezember"),
      ...row(600, "Mobilfunk", "-11,0"),
    ]);

    expect(result.rows).toEqual([]);
    expect(result.undated.map((r) => r.cents)).toEqual([-800]);
    expect(result.unreadable).toBe(1);
  });

  it("skips rows behind the tab bar and at the lower edge", () => {
    const words = [
      ...header(1700, "17.", "Dezember"),
      ...row(1800, "A", "-1,00"),
      ...row(1960, "B", "-2,00"),
    ];
    const tabs = ["Übersicht", "Insight", "Service"].map((t, i) =>
      word(t, 100 + i * 200, 2060),
    );

    expect(parse(words).rows.length).toBe(2);
    expect(parse([...words, ...tabs]).rows.map((r) => r.text)).toEqual(["A"]);
    expect(parse(words, { height: 1990 }).rows.length).toBe(1);
  });

  it("marks doubtful readings", () => {
    const words = [
      ...header(500, "16.", "Dezember"),
      ...row(600, "A", "80,00"),
    ];

    expect(parse(words).rows[0]).toMatchObject({
      cents: -8000,
      uncertain: true,
    });
    expect(parse(words, { isInflow: () => true }).rows[0]).toMatchObject({
      cents: 8000,
      uncertain: true,
    });
  });

  it("finds the year", () => {
    const on = (day, month) => resolveDate({ day, month }, today);

    expect(on(22, 11)).toBe("2026-12-22");
    expect(on(23, 11)).toBe("2025-12-23");
    expect(on(31, 1)).toBe(null);
  });

  it("compares texts tolerantly", () => {
    expect(similar("Cie, S.C.A.", "Cie, S.C.A")).toBe(true);
    expect(similar("DB Vertrieb GmbH", "DB Vertneb GmbH")).toBe(true);
    expect(similar("Eva Muster", "PAYPAL")).toBe(false);
  });
});
