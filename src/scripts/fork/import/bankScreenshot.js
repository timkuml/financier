// Turns the words found on a screenshot of the bank app into bookings.
// Pure functions without Angular or OCR, see bankScreenshot.spec.js.
//
// Layout of the bank app (all positions relative to the image width):
//   21. Dezember                     EUR    <- date header, starts at the left
//   [icon] VISA MUSTER APOTHEKE   -20,50    <- text (1-3 lines), amount right
//   Vorgemerkter Umsatz              EUR    <- pending: not booked, no date yet
//   ( Übersicht  Insight  ... Service )     <- tab bar floating over the list
//
// Only rows below a visible date header or the header of the pending ones
// count. Everything else (balance, rows cut off by the tab bar or the image
// edge) is left out.

const HEADER_LEFT = 0.08; // a header starts left of this
const TEXT_LEFT = 0.115; // left of this are only the icons
const AMOUNT_RIGHT = 0.88; // an amount ends right of this
const ROW_REACH = 0.06; // text lines belonging to an amount: max. distance
const EDGE = 0.03; // a complete row has this much room below the amount
const TAB_BAR_HEIGHT = 0.09; // from the tab names up to the edge of the bar

const MONTHS = [
  "januar",
  "februar",
  "märz",
  "april",
  "mai",
  "juni",
  "juli",
  "august",
  "september",
  "oktober",
  "november",
  "dezember",
];

const TABS = ["übersicht", "insight", "investieren", "produkte", "service"];

const AMOUNT = /^([+\-−–—])?(\d{1,3}(?:\.\d{3})+|\d+),(\d{2})$/;

// Below these OCR confidences (0-100) a booking gets the red flag.
const MIN_AMOUNT_CONFIDENCE = 70;
const MIN_TEXT_CONFIDENCE = 65;

// Letters and digits only, for comparing texts.
export function normalize(text) {
  return String(text || "")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]/gu, "");
}

function distance(a, b) {
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const row = [i];
    for (let j = 1; j <= b.length; j++) {
      row[j] = Math.min(
        prev[j] + 1,
        row[j - 1] + 1,
        prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1),
      );
    }
    prev = row;
  }
  return prev[b.length];
}

// Same text apart from a few misread characters?
export function similar(a, b) {
  const x = normalize(a);
  const y = normalize(b);
  const longest = Math.max(x.length, y.length);
  return !longest || distance(x, y) / longest <= 0.2;
}

// "21. Dezember" or "31. Dezember 2025" -> { day, month, year? }
function parseHeaderDate(text) {
  const m = /^(\d{1,2})\s*[.,]\s*(\p{L}+)\s*(\d{4})?$/u.exec(text.trim());
  if (!m) {
    return null;
  }
  const name = m[2].toLowerCase();
  // One wrong character is fine for the long names ("Dezernber").
  const month = MONTHS.findIndex(
    (n) => n === name || (n.length > 4 && distance(n, name) <= 2),
  );
  const day = +m[1];
  if (month < 0 || day < 1 || day > 31) {
    return null;
  }
  return { day, month, year: m[3] ? +m[3] : null };
}

// The screenshots show no year: this year, or last year if that would be in
// the future. Returns "YYYY-MM-DD", or null for days like 31. Februar.
export function resolveDate({ day, month, year }, today = new Date()) {
  let y = year || today.getFullYear();
  if (!year && new Date(y, month, day) > today) {
    y--;
  }
  if (new Date(y, month, day).getMonth() !== month) {
    return null;
  }
  const two = (n) => String(n).padStart(2, "0");
  return `${y}-${two(month + 1)}-${two(day)}`;
}

// "Vorgemerkter Umsatz", "Vorgemerkte Umsätze", with a few misread characters
const isPendingHeader = (text) =>
  distance(text.toLowerCase().slice(0, 10), "vorgemerkt") <= 3;

const middle = (w) => (w.y0 + w.y1) / 2;

// Words -> lines from top to bottom, words from left to right.
function groupLines(words, width) {
  const lines = [];
  [...words]
    .sort((a, b) => middle(a) - middle(b))
    .forEach((word) => {
      const line = lines[lines.length - 1];
      if (line && Math.abs(middle(word) - line.y) < width * 0.012) {
        line.words.push(word);
      } else {
        lines.push({ y: middle(word), words: [word] });
      }
    });
  lines.forEach((l) => l.words.sort((a, b) => a.x0 - b.x0));
  return lines;
}

const lineText = (words) => words.map((w) => w.text).join(" ");

/**
 * @param {object} page
 * @param {Array} page.words - { text, confidence, x0, y0, x1, y1 }
 * @param {number} page.width
 * @param {number} page.height
 * @param {function} [page.isInflow] - (word) => is the amount on the green
 *   background of incoming money? Checks the sign the OCR has read.
 * @param {Date} [today]
 * @returns {{rows: Array, pending: Array, undated: Array,
 *   unreadable: number}} rows: { date, cents, text, uncertain }; without a
 *   date: pending (not booked by the bank yet) and undated (rows above the
 *   first header).
 */
export function parseScreenshot(
  { words, width, height, isInflow },
  today = new Date(),
) {
  const lines = groupLines(
    words.filter((w) => w.text.trim()),
    width,
  );

  const tabBar = lines.find(
    (l) =>
      l.y > height * 0.75 &&
      l.words.filter((w) => TABS.includes(w.text.toLowerCase())).length >= 2,
  );
  const bottom = tabBar
    ? Math.min(...tabBar.words.map((w) => w.y0)) - width * TAB_BAR_HEIGHT
    : height;

  // Sections: header line -> rows until the next header.
  const sections = [{ date: null, first: true, amounts: [], texts: [] }];

  lines.forEach((line) => {
    if (line.y > bottom) {
      return;
    }
    const last = line.words[line.words.length - 1];
    const isHeaderRow = last.text === "EUR" && line.words.length > 1;
    const left = line.words.filter(
      (w) => w !== last || !isHeaderRow || w.text !== "EUR",
    );

    if (line.words[0].x0 < width * HEADER_LEFT) {
      const parsed = parseHeaderDate(lineText(left));
      const date = parsed && resolveDate(parsed, today);
      // Header without a (readable) date: its rows are ignored. A balance
      // ("100,00 EUR") ends in EUR as well, but is no header.
      if (date || (isHeaderRow && !/\d,\d{2}/.test(lineText(left)))) {
        sections.push({
          date,
          pending: !date && isPendingHeader(lineText(left)),
          amounts: [],
          texts: [],
        });
        return;
      }
    }

    const section = sections[sections.length - 1];
    const content = line.words.filter((w) => w.x0 > width * TEXT_LEFT);
    const amountWords = content.filter(
      (w) => w.x1 > width * AMOUNT_RIGHT && w.x0 > width * 0.55,
    );
    // The sign can be a word of its own.
    const amount = amountWords[0];
    const sign =
      amount &&
      content.find(
        (w) =>
          /^[+\-−–—]$/.test(w.text) &&
          w.x1 <= amount.x0 &&
          amount.x0 - w.x1 < width * 0.03,
      );

    if (amount) {
      section.amounts.push({
        ...amount,
        text: (sign ? sign.text : "") + lineText(amountWords).replace(/ /g, ""),
      });
    }
    const text = content.filter((w) => w !== sign && !amountWords.includes(w));
    if (text.length) {
      section.texts.push({ y: line.y, words: text });
    }
  });

  const result = { rows: [], pending: [], undated: [], unreadable: 0 };

  sections.forEach((section) => {
    const rows = section.amounts.map((amount) => ({ amount, texts: [] }));
    let orphans = 0;
    section.texts.forEach((text) => {
      const nearest = rows
        .map((row) => ({ row, d: Math.abs(middle(row.amount) - text.y) }))
        .sort((a, b) => a.d - b.d)[0];
      if (nearest && nearest.d < width * ROW_REACH) {
        nearest.row.texts.push(...text.words);
      } else {
        orphans++;
      }
    });

    const parsed = [];
    rows.forEach((row) => {
      if (row.amount.y1 + width * EDGE > bottom) {
        return; // cut off at the bottom
      }
      const booking = parseRow(row, isInflow);
      if (booking) {
        parsed.push(booking);
      } else {
        orphans++;
      }
    });

    if (section.date) {
      parsed.forEach((b) => result.rows.push({ date: section.date, ...b }));
      result.unreadable += orphans;
    } else if (section.pending) {
      result.pending.push(...parsed);
      result.unreadable += orphans;
    } else if (section.first) {
      // Balance and buttons are up there too: only complete rows count.
      result.undated.push(...parsed);
    } else {
      result.unreadable += Math.max(parsed.length, 1);
    }
  });

  return result;
}

function parseRow({ amount, texts }, isInflow) {
  const m = AMOUNT.exec(amount.text);
  if (!m || !texts.length) {
    return null;
  }

  const cents = +m[2].replace(/\./g, "") * 100 + +m[3];
  const read = m[1] && (m[1] === "+" ? 1 : -1);
  const seen = isInflow && (isInflow(amount) ? 1 : -1);
  const sign = read || seen || -1;

  const confidence =
    texts.reduce((sum, w) => sum + w.confidence, 0) / texts.length;

  return {
    cents: sign * cents,
    text: lineText(texts),
    uncertain:
      !read ||
      (!!seen && seen !== read) ||
      amount.confidence < MIN_AMOUNT_CONFIDENCE ||
      confidence < MIN_TEXT_CONFIDENCE,
  };
}
