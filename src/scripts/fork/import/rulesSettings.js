// List of the import rules in Settings → Ordnung: grouped by category, the
// whole search text readable; tapping a rule opens it for editing.
//
//   <fork-rules-settings></fork-rules-settings>   (settings.html)
//
// "Fertig" and "Löschen" save at once (undo takes them back). The page's own
// "Speichern" takes over an open rule too, see the event below.

import rulesSettingsHtml from "./rulesSettings.html?raw";
import ruleEditorHtml from "./ruleEditor.html?raw";
import { normalize } from "./bankScreenshot.js";

// Sent by settings.js before it saves the budget record.
export const SAVE_EVENT = "fork:settings-save";

angular
  .module("financier")
  .run(($templateCache) => {
    $templateCache.put("fork/ruleEditor.html", ruleEditorHtml);
  })
  .directive("forkRulesSettings", ($translate, forkImportRules) => ({
    restrict: "E",
    scope: true,
    template: rulesSettingsHtml,
    link(scope) {
      const { budgetRecord } = scope.settingsCtrl;
      if (!budgetRecord || !scope.dbCtrl) {
        return; // start page: no budget
      }

      const byName = (a, b) =>
        a.localeCompare(b, undefined, { sensitivity: "base", numeric: true });

      const ui = (scope.rulesUi = {
        search: "",
        groups: [],
        count: 0,
        categories: categories(),
        draft: null, // copy of the open rule

        refresh() {
          const rules = forkImportRules.get(budgetRecord);
          const search = normalize(ui.search);
          const groups = {};

          rules.forEach((rule) => {
            const category = ui.categories.find((c) => c.id === rule.category);
            const name = category
              ? category.name
              : $translate.instant("FORK_RULES_NO_CATEGORY");

            if (normalize(rule.text + name).includes(search)) {
              const group = (groups[rule.category] = groups[rule.category] || {
                name,
                missing: !category,
                rules: [],
              });
              group.rules.push(rule);
            }
          });

          ui.count = rules.length;
          ui.groups = Object.values(groups).sort(
            (a, b) => a.missing - b.missing || byName(a.name, b.name),
          );
          ui.groups.forEach((g) =>
            g.rules.sort((a, b) => byName(a.text, b.text)),
          );
        },

        complete: () =>
          !!(ui.draft && normalize(ui.draft.text) && ui.draft.category),

        // Opening another rule keeps the changes of the open one.
        toggle(rule) {
          const wasOpen = ui.draft && ui.draft.id === rule.id;
          ui.done();
          ui.draft = wasOpen ? null : { ...rule };
        },

        add() {
          ui.done();
          ui.draft = { ...forkImportRules.newRule(), isNew: true };
        },

        done() {
          if (keepDraft()) {
            budgetRecord.emitChange();
          }
        },

        remove() {
          const { id, isNew } = ui.draft;
          ui.draft = null;
          if (!isNew) {
            forkImportRules.apply(
              budgetRecord,
              forkImportRules.get(budgetRecord).filter((r) => r.id !== id),
            );
            budgetRecord.emitChange();
          }
        },
      });

      // Closes the open rule and writes it into the record WITHOUT saving.
      // An incomplete one is dropped. Returns whether something has changed.
      function keepDraft() {
        const { draft } = ui;
        const complete = ui.complete();
        ui.draft = null;
        return complete && forkImportRules.replace(budgetRecord, draft);
      }

      function categories() {
        const { masterCategories } = scope.dbCtrl;
        const income = $translate.instant("FORK_FILTER_INCOME");

        return Object.keys(masterCategories)
          .map((id) => masterCategories[id])
          .sort((a, b) => a.sort - b.sort)
          .reduce(
            (list, master) =>
              list.concat(
                master.categories.map((c) => ({
                  id: c.id,
                  name: c.name,
                  group: master.name,
                })),
              ),
            [
              { id: "income", name: income, group: income },
              {
                id: "incomeNextMonth",
                name: $translate.instant("FORK_RULES_NEXT_MONTH"),
                group: income,
              },
            ],
          );
      }

      scope.$on(SAVE_EVENT, keepDraft);

      // Also after undo and sync, which bring a new list.
      scope.$watch(() => budgetRecord.data.importRules, ui.refresh);
    },
  }));
