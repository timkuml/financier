// The lock screen: covers the whole app until the right code or password has
// been entered (budgetLock.js), or Face ID / Touch ID says yes.
//
// Appears before a budget is opened (nothing of it is loaded yet), and over
// the open budget after the set time without use. Unsaved input stays.

import "./lock.scss";
import toast from "../toast.js";
import biometrics from "./biometrics.js";
import "./biometricsHint.js";
import lockScreenHtml from "./lockScreen.html?raw";

const CHECK_EVERY = 5000; // ms
const KEYS = ["keydown", "keypress", "keyup"];

angular
  .module("financier")
  .factory(
    "forkLockScreen",
    (
      $q,
      $rootScope,
      $compile,
      $state,
      $timeout,
      $translate,
      db,
      forkLock,
      forkBiometricsHint,
    ) => {
      let shown = null; // { budgetId, element, scope, answer }

      // Shortcuts of the app must not see what is typed here, nor work
      // behind the lock.
      const blockKeys = (event) => {
        if (!shown.element.contains(event.target)) {
          event.preventDefault();
          event.stopImmediatePropagation();
        }
      };

      function hide() {
        const { element, scope } = shown;
        shown = null;
        KEYS.forEach((k) => window.removeEventListener(k, blockKeys, true));
        document.documentElement.classList.remove("fork-locked");
        element.remove();
        scope.$destroy();
      }

      function finish(open) {
        if (shown) {
          const { answer } = shown;
          hide();
          if (open) {
            answer.resolve();
          } else {
            answer.reject("locked");
          }
        }
      }

      function show(budgetId, lock) {
        if (shown) {
          finish(false);
        }
        forkBiometricsHint.hide();
        const answer = $q.defer();
        const scope = $rootScope.$new(true);
        const screen = (scope.screen = {
          name: "",
          value: "",
          passphrase: "",
          numeric: lock.kind === "code",
          busy: false,
          error: "",
          forgotten: false,
          canReset: false,
          biometrics: biometrics.enabled(budgetId, lock) && biometrics.label(),
        });

        const run = (test, done) => {
          if (screen.busy) {
            return;
          }
          screen.busy = true;
          screen.error = "";
          $q.when(test())
            .then((result) => {
              if (result === true) {
                done();
              } else {
                screen.error = result;
                screen.value = screen.passphrase = "";
              }
            })
            .catch((error) => {
              screen.error = (error && error.message) || String(error);
            })
            .finally(() => {
              screen.busy = false;
            });
        };

        screen.submit = () =>
          run(
            () => forkLock.tryPassword(budgetId, lock, screen.value),
            () => {
              finish(true);
              forkBiometricsHint.offer(budgetId, lock, screen.name);
            },
          );

        screen.reset = () =>
          run(
            () => forkLock.tryReset(budgetId, lock, screen.passphrase),
            () => {
              finish(true);
              toast.show($translate.instant("FORK_LOCK_RESET_DONE"), {
                ms: 8000,
              });
            },
          );

        screen.useBiometrics = () =>
          $q.when(biometrics.check(budgetId)).then(
            (ok) => ok && finish(true),
            () => {}, // cancelled: the password still works
          );

        screen.leave = () => {
          finish(false);
          $state.go("user.budget");
          // the clicked tile shows a spinner
          $rootScope.$broadcast("reset");
        };

        const element = $compile(lockScreenHtml.trim())(scope)[0];
        // The document's click and key handlers belong to the app behind.
        ["click", ...KEYS].forEach((name) =>
          element.addEventListener(name, (e) => e.stopPropagation()),
        );
        shown = { budgetId, element, scope, answer };

        if (document.activeElement) {
          document.activeElement.blur();
        }
        document.documentElement.classList.add("fork-locked");
        document.body.appendChild(element);
        KEYS.forEach((k) => window.addEventListener(k, blockKeys, true));

        $q.when(forkLock.canReset(lock)).then((can) => {
          screen.canReset = can;
        });
        $q.when(db._pouch.get(`budget_${budgetId}`)).then(
          (record) => (screen.name = record.name),
          () => {},
        );
        if (screen.biometrics) {
          screen.useBiometrics();
        } else {
          $timeout(() => element.querySelector("input").focus(), 50, false);
        }
        return answer.promise;
      }

      return {
        // Resolves when the budget may be opened.
        require(budgetId) {
          if (forkLock.isOpen(budgetId)) {
            return $q.when(true);
          }
          return $q
            .when(forkLock.get(budgetId))
            .then((lock) =>
              (lock ? show(budgetId, lock) : $q.when())
                .then(() => forkLock.get(budgetId))
                .then((now) => forkLock.opened(budgetId, now)),
            )
            .then(() => true);
        },

        check(active) {
          const expired = !shown && forkLock.expired(active);
          if (expired) {
            const { id, lock } = expired;
            $rootScope.$evalAsync(() => {
              if (!shown) {
                show(id, lock).then(
                  () => forkLock.get(id).then((l) => forkLock.opened(id, l)),
                  () => {},
                );
              }
            });
          }
        },

        // The user went somewhere else (e.g. the back button).
        dismiss(budgetId) {
          if (shown && shown.budgetId !== budgetId) {
            finish(false);
          }
        },
      };
    },
  )

  .run(($rootScope, $state, forkLock, forkLockScreen, forkBiometricsHint) => {
    $rootScope.$on("$stateChangeStart", (e, to, params) =>
      forkLockScreen.dismiss(params.budgetId),
    );
    $rootScope.$on("$stateChangeSuccess", (e, to, params) => {
      forkLockScreen.dismiss(params.budgetId);
      if (!params.budgetId || !forkLock.isOpen(params.budgetId)) {
        forkLock.left(); // asks again when the budget is opened again
        forkBiometricsHint.hide();
      }
    });
    // A locked budget opened by its address and then left again.
    $rootScope.$on("$stateChangeError", (e, to, p, from, fromP, error) => {
      if (error === "locked" && !$state.current.name && !$state.transition) {
        $state.go("user.budget");
      }
    });
    $rootScope.$on("pouchdb:change", (e, change) =>
      forkLock.remoteChange(change),
    );

    ["pointerdown", "keydown", "touchmove", "wheel"].forEach((name) =>
      document.addEventListener(name, () => forkLockScreen.check(true), {
        capture: true,
        passive: true,
      }),
    );
    // Timers stand still in the background: check when coming back.
    setInterval(() => forkLockScreen.check(false), CHECK_EVERY);
    ["visibilitychange", "pageshow"].forEach((name) =>
      window.addEventListener(name, () => forkLockScreen.check(false), true),
    );
  });
