// Window of a goal: from the planned bookings, an own one or both, with the
// calculation for the month below.

import goalWindowHtml from "./goalWindow.html?raw";
import {
  monthEnd,
  monthNumber,
  monthStart,
  toDate,
  toDay,
} from "../planned/recurrence.js";

angular
  .module("financier")
  .factory(
    "forkGoalWindow",
    ($filter, forkSheet, forkGoals, forkPlanned) =>
      (dbCtrl, month, category) => {
        const stored = forkGoals.get(category.id);
        const horizon = monthEnd(monthStart(monthNumber(month.date) + 11));

        // Each planned booking once, with its next day.
        const plans = [];
        (forkPlanned.spending(horizon).get(category.id) || []).forEach(
          ({ plan, date, amount, count }) => {
            if (!plans.some((p) => p.plan === plan)) {
              plans.push({
                plan,
                date,
                amount,
                count,
                single: amount / count,
                name: forkPlanned.label(plan),
              });
            }
          },
        );
        plans.sort((a, b) => a.date.localeCompare(b.date));

        const goal = (values) => ({
          ...values,
          amount: values.amount || 0,
          date: values.day ? toDay(values.day) : null,
          rate: (ui.hasRate() && values.rate) || null,
        });
        const unit = Math.pow(10, dbCtrl.currencyDigits);

        const ui = {
          category,
          plans,
          monthName: $filter("date")(toDate(month.date), "MMMM"),
          exists: forkGoals.hasOwn(category.id),
          draft: {
            mode:
              stored.mode === "off" ||
              (stored.mode === "planned" && !plans.length)
                ? plans.length && stored.mode !== "off"
                  ? "planned"
                  : "own"
                : stored.mode,
            type: stored.type,
            amount: stored.amount || undefined,
            day: stored.date ? toDate(stored.date) : null,
            rate: stored.rate || undefined,
          },
          modes: ["planned", "own", "both"],
          types: ["month", "fill", "date"],

          info: () =>
            forkGoals.info(dbCtrl, month, category.id, goal(ui.draft)),
          hasOwn: () => ui.draft.mode !== "planned",
          // "Jeden Monat" is a rate already.
          hasRate: () => !ui.hasOwn() || ui.draft.type !== "month",
          round() {
            ui.draft.rate = ui.rounded;
          },
          ready: () =>
            !ui.hasOwn() ||
            (ui.draft.amount > 0 &&
              (ui.draft.type !== "date" ||
                (!!ui.draft.day && toDay(ui.draft.day) >= month.date))),

          submit() {
            if (ui.ready()) {
              forkGoals.save(category.id, goal(ui.draft));
              sheet.close();
            }
          },

          // Planned ones alone would show a ring again: switched off then.
          remove() {
            forkGoals.save(category.id, {
              ...goal(ui.draft),
              mode: plans.length ? "off" : "planned",
            });
            sheet.close();
          },
        };

        // The result is a new object each time: only look at it when
        // something has changed.
        const sheet = forkSheet.open({
          template: goalWindowHtml,
          dbCtrl,
          values: { ui },
        });
        sheet.scope.$watch(
          () =>
            JSON.stringify([
              ui.info(),
              ui.hasOwn() && ui.ready()
                ? forkGoals.path(dbCtrl, category.id, goal(ui.draft))
                : null,
              forkGoals.catchUp(dbCtrl, month, category.id, goal(ui.draft)),
            ]),
          (text) => {
            const [result, path, catchUp] = JSON.parse(text);
            const even = result ? result.even : 0;
            const rounded = even - (even % unit);
            ui.rounded =
              rounded !== even && rounded >= result.least ? rounded : 0;
            ui.catchUp = catchUp && {
              ...catchUp,
              name: $filter("date")(toDate(catchUp.month), "MMMM yyyy"),
              isMuch: catchUp.more > ui.draft.rate,
            };
            ui.result = result;
            ui.percent = result && Math.floor(result.progress.part * 100);
            ui.path = path && {
              columns: path.map(({ month: date, real, level }) => {
                const top = Math.max(ui.draft.amount, path.at(-1).level);
                return {
                  name: $filter("date")(toDate(date), "MMM").slice(0, 3),
                  title: `${$filter("date")(toDate(date), "MMMM yyyy")}: ${$filter("forkMoney")(level, dbCtrl)}`,
                  real: `${(real / top) * 100}%`,
                  open: `${((level - real) / top) * 100}%`,
                };
              }),
            };
          },
        );
      },
  );
