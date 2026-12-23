// Planned bookings: everything dated in the future, once or repeating.
//
// A planned booking is a document of its own (docs.js), not a transaction, so
// it is in no balance, no spending and no report until it is booked:
//   { _id, date, day, repeat, until,          see recurrence.js
//     account, value, category, payee, transferAccount, memo, flag,
//     splits: [{ value, category, payee, transferAccount, memo }],
//     match: { text, percent, days } }        recognized by the import
// One document stands for the whole series; `date` is the next open day.
// The app does not book it by itself: a day that has passed stays
// "überfällig" until it is booked, moved or skipped.
//
// Only a daily one ("day") does without a click, see dailyBookings.js. It has
// the amount of one day. What is still to come is shown as one sum per month.
//
// The transaction made from it carries forkPlan: { id, due }, so the goals
// still count it in its month (goals/goals.js).
//
// Upstream hooks: attach() in dbCtrl.js, usesPayee() where unused payees are
// deleted (transactionEditor.js, bulkEditTransactionsCtrl.js). The editor
// is connected in plannedEditor.js.

import { normalize } from "../import/bankScreenshot.js";
import { shortId } from "../docs.js";
import toast from "../toast.js";
import askEndHtml from "./askEnd.html?raw";
import askAmountsHtml from "./askAmounts.html?raw";
import {
  dayDistance,
  groups,
  isDaily,
  isRunning,
  monthEnd,
  nextDay,
  nextGroup,
  openPart,
  toDate,
  today,
} from "./recurrence.js";

const KIND = "forkplan";
export const MATCH = { text: "", percent: 10, days: 5 };

// The sum of several days
export const times = (plan, count) => ({
  ...plan,
  value: plan.value * count,
  splits: plan.splits.map((s) => ({ ...s, value: s.value * count })),
});

// Splits that add up to another amount: the last one takes the difference.
function fitSplits(splits, value) {
  if (!splits || !splits.length) {
    return [];
  }
  const sum = splits.reduce((total, s) => total + s.value, 0);
  const last = splits.length - 1;
  return splits.map((s, i) => ({
    ...s,
    value: i === last ? s.value + value - sum : s.value,
  }));
}

angular
  .module("financier")
  .factory(
    "forkPlanned",
    ($q, $timeout, $translate, transaction, forkDocs, forkSheet, forkUndo) => {
      let dbCtrl = null;
      let cache = { version: -1 };

      const account = (id) => (id ? dbCtrl.manager.getAccount(id) : undefined);

      // Everything calculated from the documents, until one changes.
      function cached(key, create) {
        const version = `${forkDocs.state.version} ${today()}`;
        if (cache.version !== version) {
          cache = { version, values: new Map() };
        }
        if (!cache.values.has(key)) {
          cache.values.set(key, create());
        }
        return cache.values.get(key);
      }

      const stored = () => cached("stored", () => forkDocs.list(KIND));

      // Without those of a deleted account.
      const all = () => stored().filter((plan) => account(plan.account));

      const save = (plan) => forkDocs.save(KIND, plan);

      // On to the next day; the last one takes the document along.
      function advance(plan) {
        const date = nextDay(plan);
        return date ? save({ ...plan, date }).saved : forkDocs.remove(plan);
      }

      // Amount as the account sees it, null if it has nothing to do with it.
      // Without account: what is left for all accounts together.
      function valueFor(plan, accountId) {
        const incoming = (id) =>
          plan.splits
            .filter((s) => s.transferAccount === id)
            .reduce((sum, s) => sum - s.value, 0);

        if (!accountId) {
          return plan.value;
        }
        if (plan.account === accountId) {
          return plan.value;
        }
        if (plan.transferAccount === accountId) {
          return -plan.value;
        }
        return plan.splits.some((s) => s.transferAccount === accountId)
          ? incoming(accountId)
          : null;
      }

      // Change of the balance: a transfer between own accounts is none.
      function effect(plan, accountId) {
        if (accountId) {
          return valueFor(plan, accountId);
        }
        return account(plan.transferAccount)
          ? 0
          : plan.value -
              plan.splits
                .filter((s) => account(s.transferAccount))
                .reduce((sum, s) => sum + s.value, 0);
      }

      /**
       * All open days up to `end`, sorted.
       * @param {string} end
       * @param {?string} accountId
       * @param {boolean} [onlyNext] - each series once
       * @returns {Array<{key, plan, date, value, count, single, state}>}
       *   state: "late", "today" or ""; only the next day of a series can be
       *   booked: `next`; a daily one is count x single
       */
      function entries(end, accountId, onlyNext) {
        const now = today();
        return all()
          .flatMap((plan) => {
            const value = valueFor(plan, accountId);
            const open = openPart(plan);
            return value === null || !open
              ? []
              : (onlyNext ? [nextGroup(open)] : groups(open, end)).map(
                  ({ first, date, count }) => ({
                    key: `${plan._id}|${first}`,
                    plan,
                    date,
                    count,
                    single: Math.abs(value),
                    value: value * count,
                    effect: effect(plan, accountId) * count,
                    next: first === open.date,
                    state: date < now ? "late" : date === now ? "today" : "",
                  }),
                );
          })
          .sort(
            (a, b) =>
              a.date.localeCompare(b.date) || a.key.localeCompare(b.key),
          );
      }

      // Money to be spent per category up to `end`, money coming in (someone
      // else's share) with a negative amount:
      // Map category -> [{ date, amount, plan }]
      const spending = (end) =>
        cached(`spending ${end}`, () => {
          const map = new Map();
          all().forEach((plan) => {
            const parts = (plan.splits.length ? plan.splits : [plan]).filter(
              (part) => part.category && part.value,
            );
            const open = openPart(plan);
            if (!parts.length || !open) {
              return;
            }
            groups(open, end).forEach(({ date, count }) =>
              parts.forEach(({ category, value }) => {
                if (!map.has(category)) {
                  map.set(category, []);
                }
                map
                  .get(category)
                  .push({ date, amount: -value * count, plan, count });
              }),
            );
          });
          return map;
        });

      // Is something still to be paid from the category this month, or to come?
      const isDue = (category) =>
        !!forkDocs.state.version &&
        !!dbCtrl &&
        spending(monthEnd(today())).has(category);

      const Transaction = () => transaction(dbCtrl.budgetRecord.id);

      // The transaction(s) of a plan, not in any account yet: the one itself
      // and the other sides of its transfers.
      function build(plan, { value, date }) {
        const T = Transaction();
        const main = new T({
          value,
          date,
          account: plan.account,
          category: plan.category,
          payee: plan.payee,
          memo: plan.memo,
          flag: plan.flag,
          splits: fitSplits(plan.splits, value).map((s) => ({
            value: s.value,
            category: s.category,
            payee: s.payee,
            memo: s.memo,
          })),
          forkPlan: { id: shortId(plan._id), due: plan.date },
        });
        const created = [main];

        const connect = (side, target) => {
          if (!account(target)) {
            return;
          }
          const other = new T({
            value: -side.value,
            date,
            account: target,
            transfer: side.id,
            memo: side.memo,
          });
          side.transfer = other;
          side.data.transfer = other.id;
          other.transfer = side;
          created.push(other);
        };
        connect(main, plan.transferAccount);
        plan.splits.forEach((s, i) =>
          connect(main.splits[i], s.transferAccount),
        );

        return created;
      }

      // Real transaction(s) from a plan, saved. `imported`: { account, data,
      // flag } marks the side of the transfer that came from a screenshot.
      function create(plan, { value, date, imported }) {
        const { manager } = dbCtrl;
        const created = build(plan, { value, date });
        const [main] = created;
        if (imported) {
          const side =
            created.find((t) => t.account === imported.account) || main;
          side.data.forkImport = imported.data;
          side.data.flag = imported.flag || side.data.flag;
        }

        created.forEach((t) => {
          manager.addTransaction(t);
          t.splits.forEach((split) => manager.addTransaction(split));
        });
        created.forEach((t) => manager.saveFn(t));
        return main;
      }

      const label = (plan) =>
        dbCtrl.getPayeeName(plan.payee) ||
        plan.memo ||
        dbCtrl.getCategoryName(plan.category, toDate(plan.date)) ||
        (account(plan.transferAccount) || {}).name ||
        $translate.instant("FORK_PLAN_ONE");

      // "Miete übersprungen · Rückgängig", after the write: the undo
      // bookkeeping closes older messages when it notices one.
      const notify = (saved, key, plan) => {
        const text = $translate.instant(key, { name: label(plan) });
        return $q.when(saved).then(() =>
          $timeout(
            () =>
              toast.show(text, {
                action: $translate.instant("FORK_UNDO"),
                onAction: forkUndo.undo,
                ms: 6000,
              }),
            200,
          ),
        );
      };

      return {
        attach(ctrl) {
          dbCtrl = ctrl;
          cache = { version: -1 };
        },

        budget: () => dbCtrl,

        all,
        build,
        entries,
        spending,
        isDue,
        advance,
        create,
        label,
        save,
        fitSplits,
        get: (id) => forkDocs.get(KIND, id),

        // The next open day of every plan
        next: () => entries("9999-12-31", null, true),

        // Number of days that should have been booked already
        late: () => entries(today()).filter((e) => e.state === "late").length,

        /** Books the next day of a plan as it is; not later than today. */
        book(plan) {
          const now = today();
          create(plan, {
            value: plan.value,
            date: plan.date > now ? now : plan.date,
          });
          return notify(advance(plan), "FORK_PLAN_BOOKED", plan);
        },

        skip: (plan) => notify(advance(plan), "FORK_PLAN_SKIPPED", plan),

        // Has remove() a question of its own?
        asks: (plan) => isRunning(plan),

        // Deleting a daily one takes its transactions along, so ask first.
        remove(plan) {
          const remove = () =>
            notify(forkDocs.remove(plan), "FORK_PLAN_DELETED", plan);
          if (!isRunning(plan)) {
            remove();
            return;
          }
          const sheet = forkSheet.open({
            template: askEndHtml,
            dbCtrl,
            values: {
              name: label(plan),
              ended: !openPart(plan),
              end() {
                sheet.close();
                notify(
                  save({ ...plan, until: today() }).saved,
                  "FORK_PLAN_ENDED",
                  plan,
                );
              },
              remove() {
                sheet.close();
                remove();
              },
            },
          });
        },

        // A deleted account takes its plans along.
        removeAccount(id) {
          stored()
            .filter((p) => p.account === id || p.transferAccount === id)
            .forEach((plan) => forkDocs.remove(plan));
        },

        usesPayee: (id) =>
          !!id &&
          stored().some(
            (p) => p.payee === id || p.splits.some((s) => s.payee === id),
          ),

        /**
         * The plan a booking from a screenshot belongs to.
         * @param {{date: string, value: number, text: string}} row
         * @returns {?{plan: object, value: number}} value as the plan sees it
         */
        match(accountId, row) {
          const text = normalize(row.text);
          return (
            all()
              .map((plan) => {
                const match = { ...MATCH, ...plan.match };
                const search = normalize(match.text);
                const own = plan.account === accountId;
                if (
                  isDaily(plan) ||
                  !search ||
                  !text.includes(search) ||
                  !(own || plan.transferAccount === accountId)
                ) {
                  return null;
                }
                const value = own ? row.value : -row.value;
                const days = Math.abs(dayDistance(plan.date, row.date));
                const fits =
                  value < 0 === plan.value < 0 &&
                  Math.abs(value - plan.value) <=
                    (Math.abs(plan.value) * match.percent) / 100 &&
                  days <= match.days;
                return fits ? { plan, value, days } : null;
              })
              .filter(Boolean)
              .sort((a, b) => a.days - b.days)[0] || null
          );
        },

        // An unconfirmed import was thrown away: its day is open again.
        reopen({ id, due }) {
          const plan = forkDocs.get(KIND, id);
          if (plan && nextDay({ ...plan, date: due }) === plan.date) {
            save({ ...plan, date: due });
          }
        },

        /**
         * Asks if a different amount counts from now on.
         * @param {Array<{plan: object, value: number, splits: ?Array}>} list
         */
        askAmounts(list) {
          const changed = list
            .map((entry) => ({
              ...entry,
              plan: forkDocs.get(KIND, shortId(entry.plan._id)),
              keep: true,
            }))
            .filter(({ plan, value }) => plan && plan.value !== value);
          if (!changed.length) {
            return;
          }
          const sheet = forkSheet.open({
            template: askAmountsHtml,
            dbCtrl,
            values: {
              list: changed,
              label,
              apply() {
                changed
                  .filter((entry) => entry.keep)
                  .forEach(({ plan, value, splits }) =>
                    save({
                      ...plan,
                      value,
                      splits: splits || fitSplits(plan.splits, value),
                    }),
                  );
                sheet.close();
              },
            },
          });
        },
      };
    },
  );
