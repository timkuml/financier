// Undo and redo for all changes inside a budget: transactions, budget
// amounts, categories, accounts, flags, rules, settings.
//
// Every single edit of the app ends in pouch.put(). While a budget is open,
// this keeps the content before and after each of these writes (undoSteps.js).
// Undo writes the old content as a new revision, exactly like a change from
// another device, so the sync carries it on. If a document has changed in the
// meantime (other device), the step is refused instead of overwriting it.
//
// Upstream hook: <fork-undo direction="undo|redo"> left and right of the
// budget name in src/views/appView.html. Keys: Cmd/Ctrl+Z, Shift+Cmd/Ctrl+Z.
//
// The steps live in memory only: per device, until the app is closed or the
// budget is left.

import "./undo.scss";
import "./undoTranslations.js";
import { isLockId } from "../lock/lockId.js";
import toast from "../toast.js";
import { isPhone } from "../mobileRows.js";
import { doneChange } from "../done/doneLogic.js";
import { createSteps, same, toText } from "./undoSteps.js";

const isTextField = (el) =>
  !!el &&
  (el.tagName === "TEXTAREA" ||
    el.isContentEditable ||
    (el.tagName === "INPUT" && !/^(checkbox|radio|button)$/.test(el.type)));

angular
  .module("financier")
  .factory(
    "forkUndo",
    ($rootScope, $state, $stateParams, $timeout, $translate, $filter, db) => {
      const steps = createSteps();
      const state = { canUndo: false, canRedo: false };

      let dbCtrl = null;
      let budgetId = null;
      let pouch = null;
      let gesture = 0; // 0: nothing done by the user yet in this budget
      let content = new Map(); // id -> text, what the database holds
      let busy = Promise.resolve();
      const writing = new Set();

      const type = (id) => {
        const rest = id.slice(`b_${budgetId}_`.length);
        return id === `budget_${budgetId}`
          ? "budget"
          : [
              "transaction",
              "m_category",
              "master-category",
              "category",
              "account",
              "payee",
              "forkplan",
              "forkgoal",
            ].find((name) => rest.startsWith(`${name}_`));
      };

      const isOurs = (id) =>
        id === `budget_${budgetId}` ||
        (id.startsWith(`b_${budgetId}_`) && !isLockId(id));

      function update() {
        $rootScope.$evalAsync(() => {
          state.canUndo = steps.done.length > 0;
          state.canRedo = steps.undone.length > 0;
        });
      }

      // -------------------------------------------------------- recording

      function attach(ctrl) {
        dbCtrl = ctrl;
        const id = ctrl.budgetRecord.id;
        if (id === budgetId && pouch === db._pouch) {
          return;
        }
        detach();
        dbCtrl = ctrl;
        budgetId = id;
        hook(db._pouch);

        const loading = (content = new Map());
        const remember = (doc) => {
          // written meanwhile: the newer content is already there
          if (!loading.has(doc._id)) {
            loading.set(doc._id, toText(doc));
          }
        };
        Promise.all([
          pouch.allDocs({
            include_docs: true,
            startkey: `b_${id}_`,
            endkey: `b_${id}_\uffff`,
          }),
          pouch.get(`budget_${id}`),
        ]).then(([res, record]) => {
          res.rows.forEach((row) => remember(row.doc));
          remember(record);
          loading.ready = true;
        });
      }

      function detach() {
        budgetId = null;
        dbCtrl = null;
        gesture = 0;
        content = new Map();
        steps.clear();
        toast.hide();
        update();
      }

      function hook(instance) {
        pouch = instance;
        if (pouch.forkUndoHooked) {
          return;
        }
        pouch.forkUndoHooked = true;
        const put = pouch.put;
        pouch.put = function (doc, ...rest) {
          const written = budgetId && doc && doc._id && isOurs(doc._id);
          const step = written ? record(doc._id, toText(doc)) : null;
          const result = put.call(this, doc, ...rest);
          if (written) {
            watch(doc._id, step, result);
          }
          return result;
        };
      }

      function record(id, after) {
        const ready = content.ready;
        const before = content.has(id) ? content.get(id) : null;
        content.set(id, after);
        if (!gesture || !ready) {
          return null;
        }
        const step = steps.add({ id, before, after, gesture, now: Date.now() });
        update();
        announce(step);
        if (before !== after) {
          $rootScope.$broadcast("fork:written", {
            type: type(id),
            before: JSON.parse(before),
            after: JSON.parse(after),
            dbCtrl,
          });
        }
        return step;
      }

      // A write that failed (e.g. two saves of the same document at once)
      // left the database as it was: note what is really there.
      function watch(id, step, result) {
        const known = content;
        const done = Promise.resolve(result)
          .catch(() =>
            pouch
              .get(id)
              .then(toText, () => null)
              .then((text) => {
                known.set(id, text);
                const entry = step && step.docs.get(id);
                if (entry) {
                  steps.set(step, id, { before: entry.before, after: text });
                  update();
                }
              }),
          )
          .finally(() => writing.delete(done));
        writing.add(done);
      }

      // "Gelöscht · Rückgängig" after deleting, marking a category as done, swiping a flag and changing several
      // transactions at once.
      let announcing = null;
      function announce(step) {
        toast.hide();
        $timeout.cancel(announcing);
        if (!step) {
          return;
        }
        announcing = $timeout(
          () => {
            const { count, kind } = summary(step);
            if (
              steps.done[steps.done.length - 1] === step &&
              ((doneOf(step) || {}).kind === "DONE" ||
                kind === "DELETED" ||
                (isPhone() && kind.endsWith("FLAGGED")) ||
                (count > 1 && kind !== "CREATED"))
            ) {
              step.closed = true;
              toast.show(describe(step), {
                action: $translate.instant("FORK_UNDO"),
                onAction: undo,
                ms: 6000,
              });
            }
          },
          150,
          false,
        );
      }

      // -------------------------------------------------------- wording

      // Was only a category marked as done, brought back or automated?
      function doneOf(step) {
        const entry = step.docs.get(`budget_${budgetId}`);
        return entry && step.docs.size === 1 && entry.before && entry.after
          ? doneChange(JSON.parse(entry.before), JSON.parse(entry.after))
          : null;
      }

      // The transactions of a step; both sides of a transfer count once.
      function summary(step) {
        const list = [];
        const partners = new Set();
        step.docs.forEach((entry, id) => {
          if (type(id) !== "transaction") {
            return;
          }
          const before = entry.before && JSON.parse(entry.before);
          const after = entry.after && JSON.parse(entry.after);
          if (partners.has(id.slice(id.lastIndexOf("_") + 1))) {
            return;
          }
          [before, after].forEach(
            (doc) =>
              doc &&
              [doc, ...doc.splits].forEach((d) => partners.add(d.transfer)),
          );
          list.push({ before, after });
        });

        const confirmed = ({ before, after }) =>
          before &&
          after &&
          (before.forkImport || {}).unconfirmed &&
          !(after.forkImport || {}).unconfirmed;

        // Only a flag was added or taken away, nothing else changed. Up to
        // two flags: `flag` and `flag2` (twoFlags.js).
        const flagCount = (doc) => [doc.flag, doc.flag2].filter(Boolean).length;
        const flagOnly = ({ before, after }) =>
          before &&
          after &&
          flagCount(before) !== flagCount(after) &&
          Object.keys({ ...before, ...after }).every(
            (key) =>
              key === "flag" ||
              key === "flag2" ||
              key === "_rev" ||
              angular.equals(before[key], after[key]),
          );

        let kind = "CHANGED";
        if (list.length) {
          if (list.every((t) => !t.before)) {
            kind = "CREATED";
          } else if (list.every((t) => !t.after)) {
            kind = "DELETED";
          } else if (list.every(confirmed)) {
            kind = "CONFIRMED";
          } else if (list.every(flagOnly)) {
            kind =
              flagCount(list[0].after) > flagCount(list[0].before)
                ? "FLAGGED"
                : "UNFLAGGED";
          }
        }
        return { count: list.length, kind, first: list[0] };
      }

      function describe(step) {
        const t = (key, values) => $translate.instant(key, values);
        const { count, kind, first } = summary(step);

        if (count) {
          const { value } = first.after || first.before;
          const digits = dbCtrl.currencyDigits;
          const amount = $filter("currency")(
            $filter("intCurrency")(value, true, digits),
            dbCtrl.currencySymbol,
            digits,
          );
          const what =
            count === 1
              ? t("FORK_UNDO_TRANSACTION", { amount })
              : t("FORK_UNDO_TRANSACTIONS", { count });
          return `${what} ${t(`FORK_UNDO_${kind}`)}`;
        }

        const find = (name) =>
          [...step.docs].find(([id]) => type(id) === name) || [];
        for (const name of ["master-category", "category", "account"]) {
          const [, entry] = find(name);
          if (entry) {
            const action = !entry.before
              ? "CREATED"
              : !entry.after
                ? "DELETED"
                : "CHANGED";
            const key = name === "account" ? "ACCOUNT" : "CATEGORY";
            return `${t(`FORK_UNDO_${key}`, {
              name: JSON.parse(entry.after || entry.before).name,
            })} ${t(`FORK_UNDO_${action}`)}`;
          }
        }
        const [planId, plan] = find("forkplan");
        if (planId) {
          const data = JSON.parse(plan.after || plan.before);
          const { payees, categories } = dbCtrl;
          const named = payees[data.payee] || categories[data.category] || {};
          return `${t("FORK_UNDO_PLAN", {
            name: named.name || data.memo || "",
          })} ${t(
            !plan.before
              ? "FORK_UNDO_CREATED"
              : !plan.after
                ? "FORK_UNDO_DELETED"
                : "FORK_UNDO_CHANGED",
          )}`;
        }
        const [goal] = find("forkgoal");
        if (goal) {
          const category = dbCtrl.categories[shortId(goal)];
          return `${t("FORK_UNDO_GOAL", {
            name: category ? category.name : "",
          })} ${t("FORK_UNDO_CHANGED")}`;
        }
        const [cell] = find("m_category");
        if (cell) {
          const cells = new Set(
            [...step.docs.keys()]
              .filter((id) => type(id) === "m_category")
              .map((id) => id.slice(id.lastIndexOf("_") + 1)),
          );
          if (cells.size > 1) {
            return `${t("FORK_UNDO_AMOUNTS", { count: cells.size })} ${t("FORK_UNDO_CHANGED")}`;
          }
          const category =
            dbCtrl.categories[cell.slice(cell.lastIndexOf("_") + 1)];
          return `${t("FORK_UNDO_AMOUNT", {
            name: category ? category.name : "",
          })} ${t("FORK_UNDO_CHANGED")}`;
        }
        const done = doneOf(step);
        if (done && dbCtrl.categories[done.id]) {
          const { name } = dbCtrl.categories[done.id];
          return `${t("FORK_UNDO_CATEGORY", { name })} ${t(`FORK_UNDO_DONE_${done.kind}`)}`;
        }
        return `${t("FORK_UNDO_SETTINGS")} ${t("FORK_UNDO_CHANGED")}`;
      }

      // -------------------------------------------------------- undo, redo

      const undo = () => run(steps.done, steps.undone, "after", "before");
      const redo = () => run(steps.undone, steps.done, "before", "after");

      function run(from, to, expected, wanted) {
        const budget = budgetId;
        busy = busy
          .then(async () => {
            await Promise.all([...writing]);
            if (!from.length || budget !== budgetId) {
              return;
            }
            const step = from.pop();
            step.closed = true;
            $timeout.cancel(announcing);

            const text = describe(step);
            const ok = await write(step, expected, wanted);
            if (ok) {
              to.push(step);
            }
            update();
            toast.show(
              $translate.instant(
                !ok
                  ? "FORK_UNDO_CONFLICT"
                  : wanted === "before"
                    ? "FORK_UNDO_DONE"
                    : "FORK_REDO_DONE",
                { text },
              ),
              ok ? {} : { ms: 7000 },
            );
          })
          .catch((error) => {
            console.error("Undo failed", error);
            update();
            toast.show($translate.instant("FORK_UNDO_FAILED"));
          });
        return busy;
      }

      async function write(step, expected, wanted) {
        const ids = [...step.docs.keys()];
        const read = async (keys) =>
          (await pouch.allDocs({ keys, include_docs: true })).rows;

        const rows = await read(ids);
        const unchanged = rows.every((row, i) =>
          same(toText(row.doc), step.docs.get(ids[i])[expected]),
        );
        if (!unchanged) {
          return false;
        }

        const docs = rows.map((row, i) => {
          const id = ids[i];
          const target = step.docs.get(id)[wanted];
          const doc = target
            ? JSON.parse(target)
            : type(id) === "m_category"
              ? { _id: id, budget: 0, overspending: null, note: null }
              : { _id: id, _deleted: true };
          if (row.value) {
            doc._rev = row.value.rev;
          }
          return doc;
        });

        const results = await pouch.bulkDocs(
          docs.filter((d) => d._rev || !d._deleted),
        );
        const failed = results.find((r) => r.error);
        if (failed) {
          throw failed;
        }

        const changes = (await read(ids)).map((row, i) => ({
          id: ids[i],
          deleted: !row.doc,
          created: !rows[i].doc,
          doc: row.doc || { _id: ids[i], _deleted: true },
          old: rows[i].doc,
        }));
        changes.forEach((c) => content.set(c.id, toText(c.doc)));
        await refresh(changes, read);
        return true;
      }

      // ------------------------------------------------- show the new state

      async function refresh(changes, read) {
        $rootScope.$broadcast("account:deselectTransactions");

        const record = changes.find((c) => type(c.id) === "budget");
        if (record) {
          dbCtrl.budgetRecord.data = record.doc;
        }

        // Categories and accounts that come or go change too much to patch:
        // load the budget again from the database.
        const structural = changes.some(
          (c) =>
            (/category$|^account$/.test(type(c.id)) &&
              type(c.id) !== "m_category" &&
              (c.deleted || c.created)) ||
            (type(c.id) === "account" && c.old.onBudget !== c.doc.onBudget),
        );
        if (structural) {
          await $state.go($state.current.name, angular.copy($stateParams), {
            reload: "user.app.manager",
          });
          return;
        }

        const transactions = await withPartners(
          changes.filter((c) => type(c.id) === "transaction"),
          read,
        );

        $rootScope.$apply(() => {
          changes
            .filter((c) => type(c.id) !== "transaction")
            .forEach((c) => $rootScope.$broadcast("pouchdb:change", c));

          // Out and in again: new objects, so transfers and splits are
          // linked just like after loading.
          const { manager } = dbCtrl;
          transactions.forEach((c) => {
            const old = manager.transactions[shortId(c.id)];
            if (old) {
              manager.removeTransaction(old);
            }
          });
        });

        // A digest of its own: the table only notices a new number of rows.
        $rootScope.$apply(() => {
          transactions
            .filter((c) => !c.deleted)
            .forEach((c) => $rootScope.$broadcast("pouchdb:change", c));
          $rootScope.$broadcast("vsRepeatTrigger");
        });
      }

      const shortId = (id) => id.slice(id.lastIndexOf("_") + 1);

      // Removing a transaction also takes out its transfer partners, so they
      // have to be put back as well, even if they have not changed.
      async function withPartners(changes, read) {
        const { transactions } = dbCtrl.manager;
        const docs = new Map(changes.map((c) => [c.id, c]));
        let open = changes.map((c) => c.id);

        while (open.length) {
          const found = new Set();
          open.forEach((id) => {
            const trans = transactions[shortId(id)];
            if (!trans) {
              return;
            }
            [trans, ...trans.splits].forEach((t) => {
              if (t.transfer) {
                const owner = t.transfer.transaction || t.transfer;
                found.add(owner._id);
              }
            });
          });
          // ...and the partners named in the new content
          open.forEach((id) => {
            const { doc, deleted } = docs.get(id);
            if (deleted) {
              return;
            }
            [doc, ...doc.splits].forEach((d) => {
              const partner = d.transfer && transactions[d.transfer];
              if (partner) {
                found.add((partner.transaction || partner)._id);
              }
            });
          });
          open = [...found].filter((id) => !docs.has(id));
          if (open.length) {
            (await read(open)).forEach((row, i) =>
              docs.set(open[i], {
                id: open[i],
                deleted: !row.doc,
                doc: row.doc || { _id: open[i], _deleted: true },
              }),
            );
          }
        }
        return [...docs.values()];
      }

      return {
        state,
        attach,
        detach,
        undo,
        redo,
        nextGesture() {
          gesture++;
        },
        remoteChange({ id, doc }) {
          if (budgetId && isOurs(id)) {
            content.set(id, toText(doc));
          }
        },
      };
    },
  )

  .run(($rootScope, forkUndo) => {
    // One user action = one step. Typing in a field is one action.
    document.addEventListener("pointerdown", forkUndo.nextGesture, true);

    let valueOnFocus = "";
    document.addEventListener("focusin", (event) => {
      valueOnFocus = event.target.value;
    });

    document.addEventListener(
      "keydown",
      (event) => {
        const inField = isTextField(event.target);
        if (!inField || /^(Enter|Tab|Arrow(Up|Down))$/.test(event.key)) {
          forkUndo.nextGesture();
        }

        const key = event.key.toLowerCase();
        if (
          !(event.metaKey || event.ctrlKey) ||
          event.altKey ||
          (key !== "z" && key !== "y") ||
          // While typing the keys belong to the text field.
          (inField && event.target.value !== valueOnFocus) ||
          document.querySelector(".ngdialog, .fork-lock") ||
          !(forkUndo.state.canUndo || forkUndo.state.canRedo)
        ) {
          return;
        }
        event.preventDefault();
        if (inField) {
          event.target.blur();
        }
        if (key === "y" || event.shiftKey) {
          forkUndo.redo();
        } else {
          forkUndo.undo();
        }
      },
      true,
    );

    $rootScope.$on("pouchdb:change", (e, change) =>
      forkUndo.remoteChange(change),
    );
    $rootScope.$on("$stateChangeSuccess", (e, to, params) => {
      if (!params.budgetId) {
        forkUndo.detach();
      }
    });
  })

  .directive("forkUndo", (forkUndo) => ({
    restrict: "E",
    scope: true,
    template: `
      <button
        type="button"
        class="fork-undo"
        ng-disabled="direction === 'undo' ? !undo.canUndo : !undo.canRedo"
        title="{{(direction === 'undo' ? 'FORK_UNDO_TITLE' : 'FORK_REDO_TITLE') | translate}}"
      >
        <i class="fa" ng-class="direction === 'undo' ? 'fa-undo' : 'fa-repeat'"></i>
      </button>
    `,
    link(scope, element, attrs) {
      scope.direction = attrs.direction;
      scope.undo = forkUndo.state;
      forkUndo.attach(scope.dbCtrl);
      element.on("click", (event) => {
        event.stopPropagation();
        forkUndo[attrs.direction]();
      });
    },
  }));
