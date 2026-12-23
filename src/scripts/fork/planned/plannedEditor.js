// The transaction editor for planned bookings: field "Wiederholung" with an
// optional end, and for an open plan the buttons "Jetzt buchen" and
// "Überspringen".
//
// What saving does (submit() in transactionEditor.js asks here first):
// - date in the future                  -> planned booking instead of a
//                                          transaction
// - today or earlier, with a repetition -> transaction, and a plan for the
//                                          next day
// - repeated daily                      -> only a plan, whatever the date;
//                                          its days book themselves
//                                          (dailyBookings.js)
// - open plan                           -> changes the plan, whatever the
//                                          date; only "Jetzt buchen" books it
//
// The editor works on a transaction object. For a plan it gets one that
// is in no account (forkPlan = the document), shown like a new transaction.
//
// Upstream hooks: transactionEditor.js (init, submit, finish),
// transactionEditor.html (<fork-repeat>, fork-plan-buttons,
// fork-fixed-amount).

import repeatHtml from "./repeat.html?raw";
import { MATCH } from "./planned.js";
import { shortId } from "../docs.js";
import toast from "../toast.js";
import {
  REPEATS,
  isDaily,
  isRunning,
  nextDay,
  toDate,
  toDay,
  today,
} from "./recurrence.js";

angular
  .module("financier")
  .factory(
    "forkPlannedEditor",
    (
      $timeout,
      $rootScope,
      transaction,
      payee,
      forkPlanned,
      forkImport,
      forkImportRules,
    ) => {
      let pending = null; // plan to open in the account view
      let origin = null; // where to go back to afterwards

      function toTransaction(dbCtrl, plan) {
        const Transaction = transaction(dbCtrl.budgetRecord.id);
        const trans = new Transaction({
          value: plan.value,
          date: plan.date,
          account: plan.account,
          category: plan.category,
          payee: plan.payee,
          memo: plan.memo,
          flag: plan.flag,
          splits: plan.splits.map(({ value, category, payee, memo }) => ({
            value,
            category,
            payee,
            memo,
          })),
        });
        trans.forkPlan = plan;
        return trans;
      }

      // The id of the payee; a new name is created, as in the editor.
      function payeeId(dbCtrl, value, category) {
        if (!value || value.constructorName === "Account") {
          return null;
        }
        if (value.constructorName === "Payee") {
          return value.id;
        }
        const known = Object.values(dbCtrl.payees).find(
          (p) => p.name === value,
        );
        if (known) {
          return known.id;
        }
        const Payee = payee(dbCtrl.budgetRecord.id);
        const created = new Payee({ name: value, categorySuggest: category });
        const { saveFn } = dbCtrl.manager;
        dbCtrl.payees[created.id] = created;
        saveFn(created);
        created.subscribe(saveFn);
        return created.id;
      }

      // What is entered in the editor, as fields of a plan.
      function read(editor, dbCtrl) {
        const account = dbCtrl.manager.getAccount(editor.account);
        const part = (value, chosen, memo, wanted) => {
          const target =
            chosen && chosen.constructorName === "Account" ? chosen : null;
          const category =
            !account.onBudget || (target && target.onBudget)
              ? null
              : wanted || null;
          return {
            value: value.value || 0,
            category,
            payee: payeeId(dbCtrl, chosen, category),
            transferAccount: target ? target.id : null,
            memo: memo || null,
          };
        };
        const { repeat, until } = editor.plan;
        return {
          ...part(editor.value, editor.payee, editor.memo, editor.category),
          account: account.id,
          flag: editor.flag || null,
          splits: editor.splits.map((s) =>
            part(s.value, s.payee, s.memo, s.category),
          ),
          repeat,
          // The field is locked, see forkFixedAmount.
          ...(editor.plan.running ? { value: editor.plan.doc.value } : {}),
          single: repeat === "day" && editor.plan.single === true,
          until: repeat !== "none" && until ? toDay(until) : null,
        };
      }

      const dayOf = (day) => Number(day.slice(8));

      // Text for the recognition, if the booking came from a screenshot.
      const matchFor = (trans) => {
        const text = forkImport.text(trans);
        return {
          ...MATCH,
          text: text ? forkImportRules.suggestText(text) : "",
        };
      };

      return {
        toTransaction,

        /** Opens a plan in the editor of the account view. */
        open(accountCtrl, dbCtrl, plan) {
          accountCtrl.editingTransaction = null;
          accountCtrl.selectedTransactions = [];
          accountCtrl.newTransaction = null;
          $timeout(() => {
            const trans = toTransaction(dbCtrl, plan);
            trans.addTransaction = (t) => dbCtrl.manager.addTransaction(t);
            trans.removeTransaction = (t) =>
              dbCtrl.manager.removeTransaction(t);
            accountCtrl.newTransaction = trans;
            $rootScope.$broadcast("vsRepeatTrigger");
          });
        },

        // From the page "Geplant": open there, come back when it closes.
        remember(plan, state) {
          pending = plan;
          origin = state;
        },
        take() {
          const taken = { plan: pending, origin };
          pending = origin = null;
          return taken;
        },

        // ------------------------------------------ hooks of the editor

        init(editor, dbCtrl) {
          const { transaction: trans } = editor;
          const doc = trans.forkPlan;
          const link = trans.data.forkPlan;
          editor.plan = {
            doc,
            // booked from a series that goes on
            series: (link && forkPlanned.get(link.id)) || null,
            repeat: doc ? doc.repeat : "none",
            single: !!doc && doc.single === true, // daily: a row per day
            until: doc && doc.until ? toDate(doc.until) : null,
            booking: false,
            running: isRunning(doc),
            // An existing booking can't become a daily one: that would
            // replace it by a plan. A running one stays daily, or its
            // transactions would disappear.
            repeats: isRunning(doc)
              ? ["day"]
              : !doc && dbCtrl.manager.transactions[trans.id]
                ? REPEATS.filter((repeat) => repeat !== "day")
                : REPEATS,
          };
          if (doc) {
            const target = (part) =>
              part.transferAccount &&
              dbCtrl.manager.getAccount(part.transferAccount);
            editor.payee = target(doc) || editor.payee;
            editor.splits.forEach((split, i) => {
              split.payee = target(doc.splits[i]) || split.payee;
            });
          }
        },

        /** @returns {boolean} true if there is no transaction to be saved */
        submit(editor, dbCtrl) {
          const { transaction: trans, plan } = editor;
          const { manager } = dbCtrl;
          if (
            plan.booking ||
            !manager.getAccount(editor.account) ||
            !editor.date
          ) {
            return false;
          }
          const date = toDay(editor.date);

          if (plan.doc) {
            forkPlanned.save({
              ...plan.doc,
              ...read(editor, dbCtrl),
              date,
              // the 31st stays the 31st while the date is not touched
              day: date === plan.doc.date ? plan.doc.day : dayOf(date),
            });
            return true;
          }

          // The other side of a split can't be planned on its own.
          const other = trans.transfer;
          if (
            (date <= today() && !isDaily(plan)) ||
            (other && other.constructorName === "SplitTransaction")
          ) {
            return false;
          }

          forkPlanned.save({
            ...read(editor, dbCtrl),
            date,
            day: dayOf(date),
            match: matchFor(trans),
          });
          if (manager.transactions[trans.id]) {
            manager.removeTransaction(trans);
            trans.remove();
            // after the editor has closed: it would mark the removed row
            $timeout(() =>
              $rootScope.$broadcast("account:deselectTransactions"),
            );
          }
          return true;
        },

        /** Just before the transaction is written. */
        finish(editor, dbCtrl) {
          const { transaction: trans, plan } = editor;
          const { doc } = plan;

          if (doc) {
            trans.data.forkPlan = { id: shortId(doc._id), due: doc.date };
            forkPlanned.advance(doc);
            const { value, splits } = read(editor, dbCtrl);
            if (value !== doc.value) {
              forkPlanned.askAmounts([{ plan: doc, value, splits }]);
            }
            return;
          }

          if (plan.repeat === "none" || plan.series) {
            return;
          }
          const date = toDay(editor.date);
          const fields = {
            ...read(editor, dbCtrl),
            date,
            day: dayOf(date),
            match: matchFor(trans),
          };
          const next = nextDay(fields);
          if (next) {
            const saved = forkPlanned.save({ ...fields, date: next });
            trans.data.forkPlan = { id: shortId(saved.doc._id), due: date };
          }
        },
      };
    },
  )

  // Twice in the template: between the fields (iPhone) and next to the
  // buttons (Mac); planned.scss shows one of them.
  .directive("forkRepeat", () => ({
    restrict: "E",
    template: repeatHtml,
    link(scope) {
      scope.forkIsFuture = () => {
        const { date } = scope.transactionCtrl;
        return !!date && toDay(date) > today();
      };
    },
  }))

  // On the cells with the amount. A running daily booking keeps its amount:
  // a new one would change all days that are booked already.
  .directive("forkFixedAmount", ($translate) => ({
    restrict: "A",
    link(scope, element) {
      const isFixed = () => scope.transactionCtrl.plan.running;
      scope.$watch(isFixed, (fixed) => {
        element.toggleClass("fork-fixed-amount", !!fixed);
        const input = element[0].querySelector("input");
        if (input) {
          input.disabled = !!fixed;
        }
      });
      element.on("click", () => {
        if (isFixed()) {
          toast.show($translate.instant("FORK_DAILY_FIXED_HINT"), {
            ms: 7000,
          });
        }
      });
    },
  }))

  .directive("forkPlanButtons", (forkPlanned) => ({
    restrict: "A",
    link(scope, element, attrs) {
      element.on("click", (event) => {
        event.stopPropagation();
        const editor = scope.transactionCtrl;
        const { doc } = editor.plan;
        scope.$apply(() => {
          if (attrs.forkPlanButtons === "book") {
            const now = new Date();
            now.setHours(0, 0, 0, 0);
            if (editor.date > now) {
              editor.date = now; // paid earlier than planned
            }
            editor.plan.booking = true;
            try {
              editor.submit(); // throws if something is missing
            } finally {
              editor.plan.booking = false;
            }
          } else if (attrs.forkPlanButtons === "skip") {
            forkPlanned.skip(doc);
          } else {
            forkPlanned.remove(doc);
          }
          scope.accountCtrl.stopEditing();
        });
      });
    },
  }));
