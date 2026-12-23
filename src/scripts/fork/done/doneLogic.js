// "Erledigt für diesen Monat", the rules without Angular (see
// doneCategories.js).
//
// Stored in the budget record, so it reaches all devices and the backup:
// - doneMonth: { month: "2026-12-01", marks: { <categoryId>: "done"|"open" } }
//   What was set by hand. "open" = brought back although the automatic would
//   call it done. Only counts in that month; the first mark of a new month
//   replaces it.
// - autoDone: { <categoryId>: true }
//   Done by itself as soon as the month has a transaction and exactly 0 left.

export const monthId = (date) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-01`;

export function marksOf(data, month) {
  const stored = data && data.doneMonth;
  return (stored && stored.month === month && stored.marks) || {};
}

export const isAuto = (data, id) => !!((data && data.autoDone) || {})[id];

/**
 * @param {object} data - of the budget record
 * @param {string} id - of the category
 * @param {string} month - "2026-12-01"
 * @param {?object} cache - month.categoryCache[id]: balance, outflowCount
 * @param {boolean} [due] - a planned booking of this month is still open:
 *   nothing is done by itself then
 */
export function isDone(data, id, month, cache, due = false) {
  const { balance = 0, outflowCount = 0 } = cache || {};
  if (balance < 0) {
    return false; // overspent: has to be seen
  }
  const mark = marksOf(data, month)[id];
  if (mark) {
    return mark === "done";
  }
  return !due && isAuto(data, id) && outflowCount > 0 && balance === 0;
}

export function mark(data, id, month, done) {
  const marks = { ...marksOf(data, month) };
  if (done) {
    marks[id] = "done";
  } else if (isAuto(data, id)) {
    marks[id] = "open";
  } else {
    delete marks[id];
  }
  data.doneMonth = { month, marks };
}

/**
 * A new transaction uses a category that was marked as done by hand: it is
 * open again, unless exactly 0 is left.
 *
 * @returns {boolean} whether the mark was taken away
 */
export function reopen(data, id, month, cache) {
  if (marksOf(data, month)[id] !== "done" || !(cache && cache.balance)) {
    return false;
  }
  const marks = { ...marksOf(data, month) };
  delete marks[id];
  data.doneMonth = { month, marks };
  return true;
}

/**
 * The categories a written transaction uses now but did not use before in
 * this month: new transaction, category set afterwards, moved here by date.
 *
 * @param {?object} before - document, null if it is new
 * @param {?object} after - document, null if it was deleted
 * @param {string} month - "2026-12-01"
 */
export function newlyUsed(before, after, month) {
  const used = (doc) =>
    doc && String(doc.date).slice(0, 7) === month.slice(0, 7)
      ? (doc.category === "split" ? doc.splits || [] : [doc])
          .map((part) => part.category)
          .filter(Boolean)
      : [];
  const known = used(before);
  return [...new Set(used(after))].filter((id) => !known.includes(id));
}

// The categories with the automatic. Switching it (on or off) also forgets
// that a category was brought back by hand.
export function setAuto(data, ids) {
  const before = data.autoDone || {};
  const after = {};
  ids.forEach((id) => {
    after[id] = true;
  });
  data.autoDone = after;

  const stored = data.doneMonth;
  if (stored && stored.marks) {
    const marks = { ...stored.marks };
    Object.keys(marks).forEach((id) => {
      if (marks[id] === "open" && !!before[id] !== !!after[id]) {
        delete marks[id];
      }
    });
    data.doneMonth = { ...stored, marks };
  }
}

/**
 * What differs between two states of the budget record, for the undo texts.
 *
 * @returns {?{id: string, kind: string}} null if it was something else
 */
export function doneChange(before, after) {
  if (!before || !after) {
    return null;
  }
  const changed = (a = {}, b = {}) =>
    [...new Set([...Object.keys(a), ...Object.keys(b)])].filter(
      (id) => a[id] !== b[id],
    );

  const auto = changed(before.autoDone, after.autoDone);
  if (auto.length) {
    return auto.length === 1
      ? { id: auto[0], kind: isAuto(after, auto[0]) ? "AUTO_ON" : "AUTO_OFF" }
      : null;
  }

  const month = (after.doneMonth || before.doneMonth || {}).month;
  const now = marksOf(after, month);
  const ids = changed(marksOf(before, month), now);
  return ids.length === 1
    ? { id: ids[0], kind: now[ids[0]] === "done" ? "DONE" : "REOPENED" }
    : null;
}
