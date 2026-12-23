// Planned bookings: everything dated in the future, once or repeating.
//
// A planned booking is a document of its own (docs.js), not a transaction, so
// it is in no balance, no spending and no report until it is booked:
//   { _id, date, day, repeat, until,          see recurrence.js
//     account, value, category, payee, transferAccount, memo, flag,
//     splits: [{ value, category, payee, transferAccount, memo }],
//     match: { text, percent, days } }        recognized by the import
// One document stands for the whole series; `date` is the next open day.
// The app never books by itself: a day that has passed stays "überfällig"
// until it is booked, moved or skipped.
//
// A daily one ("day") has the amount of one day, but is shown and booked as
// one sum per month, due on its last day.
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
import askAmountsHtml from "./askAmounts.html?raw";
import {
  dayDistance,
  groups,
  isDaily,
  monthEnd,
  nextDay,
  nextGroup,
  toDate,
  today,
} from "./recurrence.js";

const KIND = "forkplan";
export const MATCH = { text: "", percent: 10, days: 5 };

// The sum of several days
const times = (plan, count) => ({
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
        if (cache.version !== forkDocs.state.version) {
          cache = { version: forkDocs.state.version, values: new Map() };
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

      // The day after the next one, of a daily one the 1st of the next month
      const following = (plan) =>
        nextDay({ ...plan, date: nextGroup(plan).date });

      // On to the next day; the last one takes the document along.
      function advance(plan) {
        const date = following(plan);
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
            return value === null
              ? []
              : (onlyNext ? [nextGroup(plan)] : groups(plan, end)).map(
                  ({ first, date, count }) => ({
                    key: `${plan._id}|${first}`,
                    plan,
                    date,
                    count,
                    single: Math.abs(value),
                    value: value * count,
                    effect: effect(plan, accountId) * count,
                    next: first === plan.date,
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
            if (!parts.length) {
              return;
            }
            groups(plan, end).forEach(({ date, count }) =>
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

      // Real transaction(s) from a plan, saved. `imported`: { account, data,
      // flag } marks the side of the transfer that came from a screenshot.
      function create(plan, { value, date, imported }) {
        const { manager } = dbCtrl;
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

        all,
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

        /**
         * Books the next day of a plan as it is; not later than today. A
         * daily one: the sum of the month.
         */
        book(plan) {
          const now = today();
          const { date, count } = nextGroup(plan);
          const sum = times(plan, count);
          create(sum, { value: sum.value, date: date > now ? now : date });
          return notify(advance(plan), "FORK_PLAN_BOOKED", plan);
        },

        skip: (plan) => notify(advance(plan), "FORK_PLAN_SKIPPED", plan),

        remove: (plan) =>
          notify(forkDocs.remove(plan), "FORK_PLAN_DELETED", plan),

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
         * @returns {?{plan: object, value: number}} value as the plan sees
         *   it; plan of a daily one: with the sum of the month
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
                  !search ||
                  !text.includes(search) ||
                  !(own || plan.transferAccount === accountId)
                ) {
                  return null;
                }
                const value = own ? row.value : -row.value;
                const { date, count } = nextGroup(plan);
                const sum = times(plan, count);
                const days = Math.abs(dayDistance(date, row.date));
                const fits =
                  value < 0 === sum.value < 0 &&
                  Math.abs(value - sum.value) <=
                    (Math.abs(sum.value) * match.percent) / 100 &&
                  days <= match.days;
                return fits ? { plan: sum, value, days } : null;
              })
              .filter(Boolean)
              .sort((a, b) => a.days - b.days)[0] || null
          );
        },

        // An unconfirmed import was thrown away: its day is open again.
        reopen({ id, due }) {
          const plan = forkDocs.get(KIND, id);
          if (plan && following({ ...plan, date: due }) === plan.date) {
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
            // the sum of a month says nothing about the amount per day
            .filter(
              ({ plan, value }) =>
                plan && !isDaily(plan) && plan.value !== value,
            );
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
