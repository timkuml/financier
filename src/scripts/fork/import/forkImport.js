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
//   }

import moment from "moment";

import { readScreenshots } from "./ocr.js";
import { similar } from "./bankScreenshot.js";
import { mergeScreenshots, splitKnown } from "./matching.js";

const RED = "#ff0000";

angular
  .module("financier")
  .factory("forkImport", ($q, transaction, forkImportRules, forkPlanned) => {
    const info = (trans) => trans && trans.data && trans.data.forkImport;

    const isUnconfirmed = (trans) => !!(info(trans) || {}).unconfirmed;

    // Changes the data only; the caller saves (editor: with everything else).
    // The red flag has done its job then, unless it got another color.
    function markConfirmed(trans) {
      if (!isUnconfirmed(trans)) {
        return false;
      }
      const { text, date, cents, flagged } = info(trans);
      trans.data.forkImport = { text, date, cents };
      if (flagged && trans.data.flag === RED) {
        trans.data.flag = null;
      }
      return true;
    }

    return {
      isUnconfirmed,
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
            const { text, date, cents } = info(trans) || {};
            return {
              importText: text,
              date: date || moment(trans.date).format("YYYY-MM-DD"),
              cents: text ? cents : Math.round(trans.value / unit),
            };
          });

          const rows = mergeScreenshots(pages.map((p) => p.rows));
          const { fresh, known } = splitKnown(rows, existing);
          const usedRules = [];

          // The real booking replaces the planned one. Oldest first: a
          // series is open for one day at a time.
          const plannedAmounts = [];
          const matched = new Set();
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
              const flagged = row.uncertain || row.maybeKnown;
              forkPlanned.create(hit.plan, {
                value: hit.value,
                date,
                imported: {
                  account: account.id,
                  flag: flagged ? RED : null,
                  data: { text, date, cents, unconfirmed: true, flagged },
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
            const flagged = row.uncertain || row.maybeKnown;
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
              forkImport: { text, date, cents, unconfirmed: true, flagged },
            });
            manager.addTransaction(trans);
            myBudget.put(trans);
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
            uncertain: fresh.filter((r) => r.uncertain).length,
            maybeKnown: fresh.filter((r) => r.maybeKnown).length,
            undated,
            unreadable: pages.reduce((sum, p) => sum + p.unreadable, 0),
          };
        });
      },
    };

    function categoryExists(dbCtrl, id) {
      return (
        id === "income" || id === "incomeNextMonth" || !!dbCtrl.categories[id]
      );
    }
  });
