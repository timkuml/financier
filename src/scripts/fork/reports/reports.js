// Additional reports of the fork: month comparison, spending by category,
// budget vs. actual, income vs. expenses and a year table.
//
// Every number comes from the month caches the budget view already keeps
// (spending per category, budgeted amount, income), so the reports match
// the budget exactly and nothing is recalculated from transactions.
// Each report is its own child state of the upstream "reports" state.

import template from "./reports.html?raw";
import "./reports.scss";

const KINDS = [
  ["compare", "/compare"],
  ["budgetActual", "/budget-vs-actual"],
  ["byCategory", "/by-category"],
  ["inOut", "/income-expenses"],
  ["yearTable", "/year-table"],
];

const PALETTE = [
  "#2f8f5b",
  "#4a90c2",
  "#e0a040",
  "#a565b8",
  "#d9534f",
  "#5bb5a8",
];

const STORE = "forkReports";

const en = {
  FORK_REP_COMPARE: "Month comparison",
  FORK_REP_BY_CATEGORY: "Spending by category",
  FORK_REP_BUDGET_ACTUAL: "Budget vs. actual",
  FORK_REP_IN_OUT: "Income / expenses",
  FORK_REP_YEAR_TABLE: "Year table",
  FORK_REP_UNTIL: "until",
  FORK_REP_MONTHS: "{{n}} months",
  FORK_REP_ADD_CATEGORY: "+ Category",
  FORK_REP_AVERAGE: "Avg.",
  FORK_REP_TOTAL: "Total",
  FORK_REP_CATEGORY: "Category",
  FORK_REP_PREV_MONTH: "vs. last month",
  FORK_REP_BUDGETED: "Budgeted",
  FORK_REP_SPENT: "Spent",
  FORK_REP_INCOME: "Income",
  FORK_REP_EXPENSES: "Expenses",
  FORK_REP_SAVED: "Saved",
  FORK_REP_SAVING_RATE: "Saving rate",
  FORK_REP_NO_DATA: "No spending in this period.",
  FORK_REP_COMPARE_HINT:
    "Pick categories to compare. Dashed line = average of the period.",
  FORK_REP_IN_OUT_HINT:
    "Income = money assigned to “To be budgeted”. Expenses = spending in budget categories. Line = saving rate.",
};

const de = {
  FORK_REP_COMPARE: "Monatsvergleich",
  FORK_REP_BY_CATEGORY: "Ausgaben nach Kategorie",
  FORK_REP_BUDGET_ACTUAL: "Budget vs. Ist",
  FORK_REP_IN_OUT: "Einnahmen / Ausgaben",
  FORK_REP_YEAR_TABLE: "Jahrestabelle",
  FORK_REP_UNTIL: "bis",
  FORK_REP_MONTHS: "{{n}} Monate",
  FORK_REP_ADD_CATEGORY: "+ Kategorie",
  FORK_REP_AVERAGE: "Ø",
  FORK_REP_TOTAL: "Summe",
  FORK_REP_CATEGORY: "Kategorie",
  FORK_REP_PREV_MONTH: "zum Vormonat",
  FORK_REP_BUDGETED: "Budgetiert",
  FORK_REP_SPENT: "Ausgegeben",
  FORK_REP_INCOME: "Einnahmen",
  FORK_REP_EXPENSES: "Ausgaben",
  FORK_REP_SAVED: "Gespart",
  FORK_REP_SAVING_RATE: "Sparquote",
  FORK_REP_NO_DATA: "Keine Ausgaben in diesem Zeitraum.",
  FORK_REP_COMPARE_HINT:
    "Kategorien zum Vergleichen wählen. Gestrichelte Linie = Durchschnitt des Zeitraums.",
  FORK_REP_IN_OUT_HINT:
    "Einnahmen = Geld für „Zu budgetieren“. Ausgaben = alles aus Budgetkategorien. Linie = Sparquote.",
};

function loadPrefs() {
  try {
    return JSON.parse(localStorage.getItem(STORE)) || {};
  } catch {
    return {};
  }
}

function savePrefs(prefs) {
  try {
    localStorage.setItem(STORE, JSON.stringify(prefs));
  } catch {
    // private mode: prefs just are not kept
  }
}

angular
  .module("financier")
  .config(($stateProvider, $translateProvider) => {
    KINDS.forEach(([kind, url]) => {
      $stateProvider.state(`user.app.manager.view.reports.${kind}`, {
        url,
        template,
        controller: "forkReportCtrl as rep",
        data: { forkReport: kind },
        onEnter: [
          "$rootScope",
          ($rootScope) => {
            $rootScope.lastOpenedReport = kind;
          },
        ],
      });
    });

    ["en", "es", "ru", "ca", "no", "fr", "sv"].forEach((lang) => {
      $translateProvider.translations(lang, en);
    });
    $translateProvider.translations("de", de);
  })
  .controller("forkReportCtrl", function ($scope, $state, $filter) {
    const dbCtrl = $scope.dbCtrl;
    const dateFilter = $filter("date");
    const currencyFilter = $filter("currency");
    const intCurrency = $filter("intCurrency");
    const digits = dbCtrl.currencyDigits;
    const prefs = loadPrefs();

    this.kind = $state.current.data.forkReport;

    // full amount, e.g. "1.234,56 €"
    this.money = (v) =>
      currencyFilter(
        intCurrency(v, true, digits),
        dbCtrl.currencySymbol,
        digits,
      );
    // whole units for chart axes, e.g. "1.235 €"
    const short = (v) =>
      currencyFilter(
        Math.round(v / Math.pow(10, digits)),
        dbCtrl.currencySymbol,
        0,
      );

    // ---------- data access ----------

    const spent = (m, id) => -((m.categoryCache[id] || {}).outflow || 0);
    const budgeted = (m, id) =>
      (m.categories[id] && m.categories[id].budget) || 0;

    const now = new Date();
    const currentId = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;

    // newest first, nothing after the current month
    this.months = dbCtrl.manager.months
      .filter((m) => m.date.slice(0, 7) <= currentId)
      .map((m) => {
        const [y, mo] = m.date.split("-");
        const date = new Date(y, mo - 1, 1);
        return {
          id: m.date.slice(0, 7),
          year: +y,
          date,
          month: m,
          label: dateFilter(date, "MMMM yyyy"),
          short: dateFilter(date, "MMM yy"),
        };
      })
      .reverse();

    this.masters = Object.keys(dbCtrl.masterCategories)
      .map((id) => dbCtrl.masterCategories[id])
      .sort((a, b) => a.sort - b.sort)
      .map((master) => ({
        name: master.name,
        categories: (master.categories || [])
          .slice()
          .sort((a, b) => a.sort - b.sort)
          .map((c) => ({ id: c.id, name: c.name })),
      }));
    this.categories = this.masters.reduce(
      (list, master) => list.concat(master.categories),
      [],
    );
    const nameOf = {};
    this.categories.forEach((c) => (nameOf[c.id] = c.name));

    this.selectedMonth =
      this.months.find((m) => m.id === prefs.month) || this.months[0];
    this.periods = [3, 6, 12, 24];
    this.period = this.periods.includes(prefs.period) ? prefs.period : 6;

    const years = [...new Set(this.months.map((m) => m.year))];
    this.years = [{ label: null, value: "last12" }].concat(
      years.map((y) => ({ label: String(y), value: y })),
    );
    this.year = prefs.year || "last12";

    // months of the period, oldest first, ending with the selected month
    const range = () => {
      const start = Math.max(this.months.indexOf(this.selectedMonth), 0);
      return this.months.slice(start, start + this.period).reverse();
    };

    // ---------- reports ----------

    const build = {
      compare: () => {
        const months = range();

        if (!prefs.compare) {
          // first visit: the three biggest categories of the period
          prefs.compare = this.categories
            .map((c) => ({
              id: c.id,
              sum: months.reduce((s, m) => s + spent(m.month, c.id), 0),
            }))
            .sort((a, b) => b.sum - a.sum)
            .slice(0, 3)
            .filter((c) => c.sum > 0)
            .map((c) => c.id);
        }

        prefs.compare = prefs.compare.filter((id) => nameOf[id]);
        this.selected = prefs.compare.map((id, i) => ({
          id,
          name: nameOf[id],
          color: PALETTE[i % PALETTE.length],
        }));
        this.addable = this.categories.filter(
          (c) => !prefs.compare.includes(c.id),
        );

        this.chart = {
          labels: months.map((m) => m.short),
          fmt: short,
          avg: true,
          series: this.selected.map((c) => ({
            name: c.name,
            color: c.color,
            values: months.map((m) => spent(m.month, c.id)),
          })),
        };
        this.selected.forEach((c, i) => {
          const values = this.chart.series[i].values;
          c.avg = values.reduce((a, b) => a + b, 0) / (values.length || 1);
        });
      },

      byCategory: () => {
        const index = this.months.indexOf(this.selectedMonth);
        const m = this.selectedMonth.month;
        const prev = this.months[index + 1] && this.months[index + 1].month;

        const rows = this.categories
          .map((c) => {
            const value = spent(m, c.id);
            const before = prev ? spent(prev, c.id) : 0;
            return {
              name: c.name,
              value,
              delta: before > 0 ? Math.round((value / before - 1) * 100) : null,
            };
          })
          .filter((r) => r.value > 0)
          .sort((a, b) => b.value - a.value);

        const max = rows.length ? rows[0].value : 1;
        rows.forEach((r) => (r.width = (r.value / max) * 100));
        this.rows = rows;
        this.total = rows.reduce((s, r) => s + r.value, 0);
      },

      budgetActual: () => {
        const m = this.selectedMonth.month;
        this.groups = this.masters
          .map((master) => ({
            name: master.name,
            rows: master.categories
              .map((c) => {
                const budget = budgeted(m, c.id);
                const value = spent(m, c.id);
                return {
                  name: c.name,
                  budget,
                  value,
                  over: value > budget,
                  width:
                    budget > 0
                      ? Math.min(Math.max(value, 0) / budget, 1) * 100
                      : value > 0
                        ? 100
                        : 0,
                };
              })
              .filter((r) => r.budget !== 0 || r.value !== 0),
          }))
          .filter((g) => g.rows.length);

        const all = this.groups.reduce((l, g) => l.concat(g.rows), []);
        this.totalBudget = all.reduce((s, r) => s + r.budget, 0);
        this.total = all.reduce((s, r) => s + r.value, 0);
      },

      inOut: () => {
        const months = range();
        const income = months.map((m) => m.month.cache.totalIncome);
        const out = months.map((m) => -m.month.cache.totalOutflow);
        const sumIn = income.reduce((a, b) => a + b, 0);
        const sumOut = out.reduce((a, b) => a + b, 0);

        this.kpi = {
          income: sumIn / (months.length || 1),
          out: sumOut / (months.length || 1),
          saved: sumIn - sumOut,
          rate: sumIn > 0 ? Math.round(((sumIn - sumOut) / sumIn) * 100) : null,
        };

        this.chart = {
          labels: months.map((m) => m.short),
          fmt: short,
          series: [
            { name: "in", color: "#8cc9a3", values: income },
            { name: "out", color: "#e0928f", values: out },
          ],
          line: {
            color: "#2f8f5b",
            values: income.map((v, i) =>
              v > 0 ? Math.round(((v - out[i]) / v) * 100) : null,
            ),
          },
        };
      },

      yearTable: () => {
        const months = this.months
          .filter((m) => (this.year === "last12" ? true : m.year === this.year))
          .slice(0, 12)
          .reverse();
        this.columns = months;

        const rowOf = (c) => {
          const values = months.map((m) => spent(m.month, c.id));
          const sum = values.reduce((a, b) => a + b, 0);
          const max = Math.max(...values, 1);
          return {
            name: c.name,
            sum,
            avg: sum / (months.length || 1),
            cells: values.map((v) => ({
              v,
              alpha: v > 0 ? ((v / max) * 0.35).toFixed(2) : 0,
            })),
          };
        };

        this.groups = this.masters
          .map((master) => {
            const rows = master.categories
              .map(rowOf)
              .filter((r) => r.cells.some((c) => c.v !== 0));
            return {
              name: master.name,
              rows,
              cells: months.map((m, i) =>
                rows.reduce((s, r) => s + r.cells[i].v, 0),
              ),
              sum: rows.reduce((s, r) => s + r.sum, 0),
            };
          })
          .filter((g) => g.rows.length);

        this.totals = months.map((m, i) =>
          this.groups.reduce((s, g) => s + g.cells[i], 0),
        );
        this.totalSum = this.totals.reduce((a, b) => a + b, 0);
      },
    };

    this.refresh = () => {
      prefs.month = this.selectedMonth && this.selectedMonth.id;
      prefs.period = this.period;
      prefs.year = this.year;
      savePrefs(prefs);

      if (this.selectedMonth) {
        build[this.kind]();
      }
    };

    this.addCategory = (id) => {
      if (id) {
        prefs.compare.push(id);
        this.toAdd = null;
        this.refresh();
      }
    };

    this.removeCategory = (id) => {
      prefs.compare = prefs.compare.filter((c) => c !== id);
      this.refresh();
    };

    this.refresh();
  })
  // Small SVG bar chart: grouped bars, optional dashed averages and an
  // optional percentage line (own scale) on top.
  .directive("forkBarChart", () => ({
    restrict: "E",
    scope: { chart: "<" },
    link(scope, element) {
      const ns = "http://www.w3.org/2000/svg";
      const host = element[0];

      const add = (parent, tag, attrs, text) => {
        const node = document.createElementNS(ns, tag);
        Object.keys(attrs).forEach((k) => node.setAttribute(k, attrs[k]));
        if (text != null) {
          node.textContent = text;
        }
        parent.appendChild(node);
        return node;
      };

      const niceMax = (v) => {
        const mag = Math.pow(10, Math.floor(Math.log10(v)));
        const step = [1, 2, 2.5, 5, 10].find((s) => s * mag * 4 >= v);
        return step * mag * 4;
      };

      function render() {
        const c = scope.chart;
        host.innerHTML = "";

        if (!c || !c.labels.length || !c.series.length) {
          return;
        }

        const W = Math.max(host.clientWidth, 300);
        const H = 250;
        const left = 58;
        const right = c.line ? 34 : 8;
        const top = 14;
        const plotH = H - top - 26;
        const plotW = W - left - right;
        const n = c.labels.length;

        const values = c.series.reduce((l, s) => l.concat(s.values), []);
        const max = niceMax(Math.max(1, ...values));
        const y = (v) => top + plotH - (Math.max(v, 0) / max) * plotH;

        const svg = add(host, "svg", {
          width: W,
          height: H,
          viewBox: `0 0 ${W} ${H}`,
          class: "fork-chart__svg",
        });

        for (let i = 0; i <= 4; i++) {
          const v = (max / 4) * i;
          add(svg, "line", {
            x1: left,
            x2: W - right,
            y1: y(v),
            y2: y(v),
            class: "fork-chart__grid",
          });
          add(
            svg,
            "text",
            {
              x: left - 6,
              y: y(v) + 4,
              "text-anchor": "end",
              class: "fork-chart__axis",
            },
            c.fmt(v),
          );
        }

        const groupW = plotW / n;
        const barW = Math.min(30, (groupW * 0.78) / c.series.length);
        const every = Math.ceil(42 / groupW);

        c.labels.forEach((label, i) => {
          const gx = left + i * groupW + (groupW - barW * c.series.length) / 2;

          c.series.forEach((s, j) => {
            const v = s.values[i];
            const bar = add(svg, "rect", {
              x: gx + j * barW + 1,
              y: y(v),
              width: Math.max(barW - 2, 1),
              height: top + plotH - y(v),
              rx: 2,
              fill: s.color,
            });
            add(bar, "title", {}, `${label}: ${c.fmt(v)}`);
          });

          if (i % every === 0) {
            add(
              svg,
              "text",
              {
                x: left + (i + 0.5) * groupW,
                y: H - 8,
                "text-anchor": "middle",
                class: "fork-chart__axis",
              },
              label,
            );
          }
        });

        if (c.avg) {
          c.series.forEach((s) => {
            const avg = s.values.reduce((a, b) => a + b, 0) / n;
            add(svg, "line", {
              x1: left,
              x2: W - right,
              y1: y(avg),
              y2: y(avg),
              stroke: s.color,
              "stroke-width": 1.5,
              "stroke-dasharray": "5 4",
            });
          });
        }

        if (c.line) {
          const pct = c.line.values;
          const pmax = Math.max(10, ...pct.filter((v) => v != null));
          const py = (v) => top + plotH - (Math.max(v, 0) / pmax) * plotH;
          const points = pct
            .map((v, i) =>
              v == null ? null : [left + (i + 0.5) * groupW, py(v), v],
            )
            .filter(Boolean);

          add(svg, "polyline", {
            points: points.map((p) => `${p[0]},${p[1]}`).join(" "),
            fill: "none",
            stroke: c.line.color,
            "stroke-width": 2.5,
          });
          points.forEach((p) => {
            add(svg, "circle", {
              cx: p[0],
              cy: p[1],
              r: 3,
              fill: c.line.color,
            });
            add(
              svg,
              "text",
              {
                x: p[0],
                y: p[1] - 8,
                "text-anchor": "middle",
                class: "fork-chart__pct",
                fill: c.line.color,
              },
              `${p[2]} %`,
            );
          });
        }
      }

      scope.$watch("chart", render);

      let timer;
      const onResize = () => {
        clearTimeout(timer);
        timer = setTimeout(render, 150);
      };
      window.addEventListener("resize", onResize);
      scope.$on("$destroy", () =>
        window.removeEventListener("resize", onResize),
      );
    },
  }));
