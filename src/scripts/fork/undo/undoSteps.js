// Bookkeeping of undo/redo without Angular or the database.
//
// A step maps document ids to their content before and after. The content is
// kept as text with sorted keys and without revision, null = does not exist.

const LIMIT = 50;
// Writes of the same user action belong together, but only if they follow
// each other quickly (an import writes long after the click that started it).
const GAP = 1000; // ms

export function toText(doc) {
  if (!doc || doc._deleted) {
    return null;
  }
  const copy = { ...doc };
  delete copy._rev;
  delete copy._revisions;
  delete copy._conflicts;
  return JSON.stringify(sortKeys(copy));
}

function sortKeys(value) {
  if (Array.isArray(value)) {
    return value.map(sortKeys);
  }
  if (value && typeof value === "object" && !(value instanceof Date)) {
    return Object.keys(value)
      .sort()
      .reduce((sorted, key) => {
        sorted[key] = sortKeys(value[key]);
        return sorted;
      }, {});
  }
  return value;
}

// An empty budget cell counts as "does not exist"; whether a category group
// is folded is no change worth undoing.
function comparable(text) {
  if (!text) {
    return null;
  }
  const doc = JSON.parse(text);
  if (doc._id.includes("_m_category_")) {
    if (!doc.budget && !doc.forkZero && doc.overspending == null && !doc.note) {
      return null;
    }
  }
  delete doc.collapsed;
  return JSON.stringify(doc);
}

export const same = (a, b) => a === b || comparable(a) === comparable(b);

export function createSteps() {
  const done = [];
  const undone = [];

  return {
    done,
    undone,

    clear() {
      done.length = 0;
      undone.length = 0;
    },

    /**
     * Adds one written document to the current step or starts a new one.
     *
     * @param {object} change
     * @param {string} change.id
     * @param {?string} change.before
     * @param {?string} change.after
     * @param {number} change.gesture - number of the user action
     * @param {number} change.now - time in ms
     * @returns {?object} the step, null if nothing has changed
     */
    add({ id, before, after, gesture, now }) {
      let step = done[done.length - 1];
      const joins =
        step &&
        !step.closed &&
        step.gesture === gesture &&
        (now - step.time < GAP || (step.docs.size === 1 && step.docs.has(id)));

      if (!joins) {
        if (same(before, after)) {
          return null;
        }
        step = { gesture, docs: new Map() };
        done.push(step);
        if (done.length > LIMIT) {
          done.shift();
        }
      }

      undone.length = 0;
      step.time = now;
      const known = step.docs.get(id);
      this.set(step, id, { before: known ? known.before : before, after });
      return step;
    },

    // Drops documents that are back to where they were, and empty steps.
    set(step, id, entry) {
      if (same(entry.before, entry.after)) {
        step.docs.delete(id);
      } else {
        step.docs.set(id, entry);
      }
      if (!step.docs.size) {
        const index = done.indexOf(step);
        if (index !== -1) {
          done.splice(index, 1);
        }
      }
    },
  };
}
