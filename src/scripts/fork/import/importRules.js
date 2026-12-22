// Import rules: text in a booking -> category ("simon" -> Mobilfunk).
// Applied when importing screenshots. Edited in Settings → Ordnung, created
// there or with "Speichern + Regel" in the transaction editor.
//
// Stored in the budget record as
//   importRules: [{ id, text, category, hits }]
// so they travel with backups and sync.

import { normalize } from "./bankScreenshot.js";

angular.module("financier").factory("forkImportRules", ($q, uuid) => {
  const stored = (budgetRecord) =>
    (budgetRecord && budgetRecord.data.importRules) || [];

  function clean(rules) {
    return rules
      .filter((r) => normalize(r.text) && r.category)
      .map(({ id, text, category, hits }) => ({
        id,
        text: text.trim(),
        category,
        hits: hits || 0,
      }));
  }

  return {
    get: (budgetRecord) => angular.copy(stored(budgetRecord)),

    isUsable: (text) => !!normalize(text),

    newRule: (text = "", category = null) => ({
      id: uuid(),
      text,
      category,
      hits: 0,
    }),

    // The longest search text wins, being the most specific one.
    find(budgetRecord, bookingText) {
      const text = normalize(bookingText);
      return stored(budgetRecord)
        .filter((r) => text.includes(normalize(r.text)))
        .sort((a, b) => normalize(b.text).length - normalize(a.text).length)[0];
    },

    // Search text suggested for a booking: without "VISA" in front and
    // without long numbers, which differ from one booking to the next.
    suggestText(bookingText) {
      const text = String(bookingText || "").trim();
      const short = text
        .replace(/^VISA\s+/i, "")
        .replace(/\s*\b\d{5,}\b/g, "")
        .trim();
      return normalize(short) ? short : text;
    },

    // Writes into the record WITHOUT saving it (settings page). Hits counted
    // while the settings were open are kept.
    apply(budgetRecord, rules) {
      const current = stored(budgetRecord);
      budgetRecord.data.importRules = clean(rules).map((rule) => {
        const known = current.find((r) => r.id === rule.id);
        return { ...rule, hits: known ? known.hits : rule.hits };
      });
    },

    // Changed or new rule, WITHOUT saving. Replaces another rule with the
    // same text. Returns false if nothing is different.
    replace(budgetRecord, rule) {
      const rules = this.get(budgetRecord);
      const known = rules.find((r) => r.id === rule.id);
      if (
        known &&
        known.text === rule.text.trim() &&
        known.category === rule.category
      ) {
        return false;
      }
      const others = rules.filter(
        (r) => r.id !== rule.id && normalize(r.text) !== normalize(rule.text),
      );
      this.apply(budgetRecord, [...others, rule]);
      return true;
    },

    // New rule, or a new category for the rule with the same text.
    add(budgetRecord, text, category) {
      const rules = this.get(budgetRecord);
      const known = rules.find((r) => normalize(r.text) === normalize(text));
      if (known) {
        known.category = category;
      } else {
        rules.push(this.newRule(text, category));
      }
      budgetRecord.data.importRules = clean(rules);
      return $q.when(budgetRecord.emitChange());
    },

    // Counts the used rules (one entry per hit).
    count(budgetRecord, usedIds) {
      if (!usedIds.length) {
        return $q.when();
      }
      usedIds.forEach((id) => {
        const rule = stored(budgetRecord).find((r) => r.id === id);
        rule.hits = (rule.hits || 0) + 1;
      });
      return $q.when(budgetRecord.emitChange());
    },
  };
});
