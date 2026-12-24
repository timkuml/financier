// Screenshot import: turns bank screenshots into unconfirmed transactions.
//
// An imported transaction carries, in its own document:
//   forkImport: {
//     text, date, cents   as read from the screenshot; kept unchanged, so
//                         duplicates are found although memo, date or amount
//                         are edited later
//     unconfirmed         light blue row until it is saved in the editor or
//                         confirmed
//     flagged             the import has set the red flag (uncertain)
//     pending             the bank had not booked it yet; `date` is the day of
//                         the import then
//   }
//
// Pending ones count right away. A later import finds them again (settle):
// text and date become those of the bank, category and memo stay. If the bank
// books it in a later month, the transaction keeps its own date, because the
// money was planned in the month of the purchase.

import moment from "moment";

import { readScreenshots } from "./ocr.js";
import { similar } from "./bankScreenshot.js";
import { mergePending, mergeScreenshots, splitKnown } from "./matching.js";
import { shortId } from "../docs.js";

const RED = "#ff0000";

// Card payments booked up to this day of a month can be from the month before.
const LATE_UNTIL = 5;
const CARD = /^visa\b/i;

const toDate = (day) => moment(day).toDate();
const isLaterMonth = (a, b) => a.slice(0, 7) > b.slice(0, 7);

angular
  .module("financier")
  .factory("forkImport", ($q, transaction, forkImportRules, forkPlanned) => {
    const info = (trans) => trans && trans.data && trans.data.forkImport;

    const isUnconfirmed = (trans) => !!(info(trans) || {}).unconfirmed;

    const isPending = (trans) => !!(info(trans) || {}).pending;

    // Changes the data only; the caller saves (editor: with everything else).
    // The red flag has done its job then, unless it got another color. A
    // second flag of the user stays (twoFlags.js).
    function markConfirmed(trans) {
      if (!isUnconfirmed(trans)) {
        return false;
      }
      const { text, date, cents, flagged, pending } = info(trans);
      trans.data.forkImport = { text, date, cents };
      if (pending) {
        trans.data.forkImport.pending = true;
      }
      if (flagged && [trans.data.flag, trans.data.flag2].includes(RED)) {
        const rest = [trans.data.flag, trans.data.flag2].filter(
          (color) => color && color !== RED,
        );
        trans.data.flag = rest[0] || null;
        delete trans.data.flag2;
      }
      return true;
    }

    // Several changes, saved once: two saves at once would be a conflict.
    function saveOnce(trans, change) {
      const all = [trans, trans.transfer]
        .concat(trans.splits.map((s) => s.transfer))
        .filter(Boolean);
      const saves = all.map((t) => t.fn);
      all.forEach((t) => (t.fn = null));
      change();
      all.forEach((t, i) => (t.fn = saves[i]));
      all.forEach((t) => t._emitChange());
    }

    // The bank has booked a pending one. Returns true if the transaction
    // keeps its date, because the bank was only that far in a later month.
    function settle(trans, { date, cents, text }, plan) {
      const own = moment(trans.date).format("YYYY-MM-DD");
      const late = isLaterMonth(date, own);
      saveOnce(trans, () => {
        const old = { ...info(trans) };
        delete old.pending;
        trans.data.forkImport = { ...old, text, date, cents };
        if (plan) {
          trans.data.forkPlan = { id: shortId(plan._id), due: plan.date };
        }
        if (!late && date !== own) {
          trans.date = toDate(date);
        }
      });
      return late;
    }

    return {
      isUnconfirmed,
      isPending,
      markConfirmed,
      text: (trans) => (info(trans) || {}).text,

      confirm(transactions) {
        transactions.forEach((trans) => {
          if (markConfirmed(trans)) {
            trans._emitChange();
          }
        });
      },

      remove(transactions, manager) {
        transactions.filter(isUnconfirmed).forEach((trans) => {
          if (trans.data.forkPlan) {
            forkPlanned.reopen(trans.data.forkPlan);
          }
          manager.removeTransaction(trans);
          trans.remove();
        });
      },

      /**
       * @param {object} options
       * @param {Array<File>} options.files
       * @param {Account} options.account - gets the new transactions
       * @param {object} options.dbCtrl
       * @param {object} options.myBudget
       * @param {function} options.onProgress - (number of the current file)
       * @returns {Promise<object>} numbers for the result line
       */
      run({ files, account, dbCtrl, myBudget, onProgress }) {
        return $q.when(readScreenshots(files, onProgress)).then((pages) => {
          const { manager, budgetRecord, currencyDigits } = dbCtrl;
          const Transaction = transaction(budgetRecord.id);
          // Amounts are stored in the smallest unit of the currency.
          const unit = Math.pow(10, currencyDigits - 2);

          const existing = account.transactions.map((trans) => {
            const { text, date, cents, pending } = info(trans) || {};
            const value = Math.round(trans.value / unit);
            return {
              trans,
              importText: text,
              pending: !!pending,
              value,
              date: date || moment(trans.date).format("YYYY-MM-DD"),
              cents: text ? cents : value,
            };
          });

          const today = moment().format("YYYY-MM-DD");
          const rows = [
            ...mergeScreenshots(pages.map((p) => p.rows)),
            ...mergePending(pages, today),
          ];
          const { fresh, known, settled } = splitKnown(rows, existing);
          const usedRules = [];

          // What the unconfirmed transaction of a row remembers
          const remember = ({ date, cents, text, pending }, flagged) => ({
            text,
            date,
            cents,
            unconfirmed: true,
            flagged,
            ...(pending && { pending }),
          });

          // Purchases around the change of the month, see monthItem()
          const late = [];
          const early = [];

          // The real booking replaces the planned one. Oldest first: a
          // series is open for one day at a time.
          const plannedAmounts = [];
          const matched = new Set();

          settled.forEach(({ row, existing: { trans } }) => {
            // Its text as pending may not have told that it was planned.
            const hit =
              !trans.data.forkPlan &&
              forkPlanned.match(account.id, {
                date: row.date,
                text: row.text,
                value: row.cents * unit,
              });
            if (settle(trans, row, hit && hit.plan)) {
              late.push(monthItem(trans, trans.date, toDate(row.date)));
            }
            if (hit) {
              forkPlanned.advance(hit.plan);
              plannedAmounts.push(hit);
            }
          });

          [...fresh]
            .sort((a, b) => a.date.localeCompare(b.date))
            .forEach((row) => {
              const { date, cents, text } = row;
              const hit = forkPlanned.match(account.id, {
                date,
                text,
                value: cents * unit,
              });
              if (!hit) {
                return;
              }
              const flagged = !!(row.uncertain || row.maybeKnown);
              forkPlanned.create(hit.plan, {
                value: hit.value,
                date,
                imported: {
                  account: account.id,
                  flag: flagged ? RED : null,
                  data: remember(row, flagged),
                },
              });
              forkPlanned.advance(hit.plan);
              plannedAmounts.push(hit);
              matched.add(row);
            });
          forkPlanned.askAmounts(plannedAmounts);

          fresh.forEach((row) => {
            if (matched.has(row)) {
              return;
            }
            const { date, cents, text } = row;
            const flagged = !!(row.uncertain || row.maybeKnown);
            const rule =
              account.onBudget && forkImportRules.find(budgetRecord, text);
            const category = rule && categoryExists(dbCtrl, rule.category);
            if (category) {
              usedRules.push(rule.id);
            }

            const trans = new Transaction({
              value: cents * unit,
              date,
              account: account.id,
              memo: text,
              category: category ? rule.category : null,
              flag: flagged ? RED : null,
              forkImport: remember(row, flagged),
            });
            manager.addTransaction(trans);
            myBudget.put(trans);

            if (
              !row.pending &&
              cents < 0 &&
              CARD.test(text) &&
              +date.slice(8) <= LATE_UNTIL
            ) {
              const before = moment(date).startOf("month").subtract(1, "day");
              early.push(monthItem(trans, before.toDate(), toDate(date)));
            }
          });

          forkImportRules.count(budgetRecord, usedRules);

          // Rows above the first date header, unless another screenshot or
          // the account has them anyway.
          const undated = pages
            .flatMap((p) => p.undated)
            .filter(
              (u) =>
                !rows.some(
                  (r) => r.cents === u.cents && similar(r.text, u.text),
                ) &&
                !existing.some(
                  (e) =>
                    e.importText &&
                    e.cents === u.cents &&
                    similar(e.importText, u.text),
                ),
            ).length;

          return {
            found: rows.length,
            added: fresh.length,
            planned: matched.size,
            known: known.length,
            pending: fresh.filter((r) => r.pending).length,
            settled: settled.length,
            late,
            early,
            uncertain: fresh.filter((r) => r.uncertain).length,
            maybeKnown: fresh.filter((r) => r.maybeKnown).length,
            undated,
            unreadable: pages.reduce((sum, p) => sum + p.unreadable, 0),
          };
        });
      },
    };

    // A purchase that can count in one of two months; `before` and `after` are
    // its date in either of them.
    function monthItem(trans, before, after) {
      const item = {
        trans,
        before,
        after,
        isBefore: () => moment(trans.date).isSame(before, "month"),
        move(toBefore) {
          if (item.isBefore() !== toBefore) {
            trans.date = new Date(toBefore ? before : after);
          }
        },
      };
      return item;
    }

    function categoryExists(dbCtrl, id) {
      return (
        id === "income" || id === "incomeNextMonth" || !!dbCtrl.categories[id]
      );
    }
  });
