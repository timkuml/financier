// Settings → Ordnung, "Geplante beim Import erkennen": search text and
// tolerances per planned booking. "Fertig" saves at once, like the import
// rules above it (import/rulesSettings.js).

import plannedSettingsHtml from "./plannedSettings.html?raw";
import { SAVE_EVENT } from "../import/rulesSettings.js";
import { MATCH } from "./planned.js";
import { isDaily } from "./recurrence.js";

angular
  .module("financier")
  .directive("forkPlannedSettings", ($translate, forkDocs, forkPlanned) => ({
    restrict: "E",
    scope: true,
    template: plannedSettingsHtml,
    link(scope) {
      const { dbCtrl } = scope;
      if (!dbCtrl) {
        return; // start page: no budget
      }

      const ui = (scope.plannedUi = {
        groups: [],
        draft: null, // copy of the open one
        label: forkPlanned.label,

        toggle(plan) {
          const wasOpen = ui.draft && ui.draft._id === plan._id;
          ui.done();
          ui.draft = wasOpen
            ? null
            : { _id: plan._id, ...MATCH, ...plan.match };
        },

        done() {
          const { draft } = ui;
          ui.draft = null;
          const plan =
            draft && forkPlanned.all().find((p) => p._id === draft._id);
          if (!plan) {
            return;
          }
          const match = {
            text: (draft.text || "").trim(),
            percent: Math.max(0, draft.percent || 0),
            days: Math.max(0, Math.round(draft.days || 0)),
          };
          if (!angular.equals(match, { ...MATCH, ...plan.match })) {
            forkPlanned.save({ ...plan, match });
          }
        },
      });

      scope.$on(SAVE_EVENT, ui.done);

      scope.$watch(
        () => forkDocs.state.version,
        () => {
          const groups = {};
          // a daily one is never on a screenshot
          const plans = forkPlanned.all().filter((plan) => !isDaily(plan));
          plans.forEach((plan) => {
            const id = plan.category || "none";
            const name =
              dbCtrl.getCategoryName(plan.category, new Date()) ||
              $translate.instant(
                plan.transferAccount
                  ? "FORK_PLAN_TRANSFERS"
                  : "FORK_PLAN_NO_CATEGORY",
              );
            groups[id] = groups[id] || { id, name, plans: [] };
            groups[id].plans.push(plan);
          });
          ui.groups = Object.values(groups).sort((a, b) =>
            a.name.localeCompare(b.name),
          );
          ui.groups.forEach((g) =>
            g.plans.sort((a, b) =>
              forkPlanned.label(a).localeCompare(forkPlanned.label(b)),
            ),
          );
        },
      );
    },
  }));
