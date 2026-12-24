// Version label ("v1.23") in the header of the budget
// overview (start screen). Clicking it opens the fork changelog, so it is easy
// to see whether the latest deploy is running. A dot marks that a newer version
// is ready, the button to load it is at the top of the changelog (update.js).
//
// Used as <li class="budgets-header__action" fork-version></li> in
// src/views/budgets.html. FORK_BUILD comes from buildInfo.js via Vite define.

import moment from "moment";
import changelog from "./changelog.js";
import changelogHtml from "./changelog.html?raw";

angular
  .module("financier")
  .factory("forkVersion", () => {
    const time = moment(FORK_BUILD.time);

    return {
      number: changelog[0].version,
      upstream: VERSION.number,
      hash: FORK_BUILD.hash,
      buildLong: time.format("DD.MM.YY - HH:mm"),
      changelog: changelog.map((entry) => ({
        ...entry,
        // "YYYY-MM-DD HH:mm"; older entries without a time show the date only.
        date: moment(entry.date).format(
          entry.date.length > 10 ? "DD.MM.YY - HH:mm" : "DD.MM.YY",
        ),
      })),
    };
  })
  .directive(
    "forkVersion",
    (forkVersion, forkUpdate, ngDialog, $rootScope, $timeout) => ({
      restrict: "EA",
      scope: {},
      template: `<fork-update-dot></fork-update-dot> v{{ v.number }}`,
      link(scope, element) {
        scope.v = forkVersion;
        element.addClass("fork-version");
        element.attr("title", "Changelog");

        element.on("click", (event) => {
          event.stopPropagation();

          // Open inside a digest, so the dialog renders right away.
          $timeout(() => {
            const dialogScope = $rootScope.$new();
            dialogScope.v = forkVersion;
            dialogScope.update = forkUpdate;
            forkUpdate.check();

            ngDialog.open({
              template: changelogHtml,
              plain: true,
              scope: dialogScope,
              className: "ngdialog-theme-default modal fork-changelog-dialog",
              preCloseCallback: () => dialogScope.$destroy(),
            });
          });
        });
      },
    }),
  );
