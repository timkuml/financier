// Tab "Sperre" in the settings of a budget: set, change and remove its lock
// (budgetLock.js), switch on Face ID / Touch ID for this device.

import biometrics from "./biometrics.js";
import lockSettingsHtml from "./lockSettings.html?raw";
import { CANCELLED } from "../files/passwordDialog.js";

const MIN_CODE = 4;
const MIN_PASSWORD = 6;
// The password counts for a moment, so that Face ID can be tried again.
const CONFIRMED_FOR = 60000; // ms

angular.module("financier").directive("forkLockSettings", () => ({
  restrict: "E",
  scope: { budgetRecord: "=" },
  template: lockSettingsHtml,
  controllerAs: "lock",
  controller: function ($scope, $q, $translate, forkLock) {
    const record = $scope.budgetRecord;
    const t = (key, values) => $translate.instant(key, values);

    this.hasBudget = !!record;
    this.biometrics = biometrics.label();
    this.times = [1, 5, 15, 30, 60, 0].map((minutes) => ({
      minutes,
      label: minutes
        ? t("FORK_LOCK_MINUTES", { minutes })
        : t("FORK_LOCK_NEVER"),
    }));
    this.form = null;
    this.current = null;
    this.message = "";
    this.error = false;
    this.busy = false;

    let confirmedAt = 0;
    const confirm = () =>
      Date.now() - confirmedAt < CONFIRMED_FOR
        ? $q.when()
        : forkLock.confirm(record.id).then(() => {
            confirmedAt = Date.now();
          });

    const load = () =>
      $q
        .when(forkLock.get(record.id))
        .then((lock) => {
          this.current = lock;
          this.minutes = lock ? lock.minutes : 5;
          this.loaded = true;
          this.biometricsOn = biometrics.enabled(record.id, lock);
          return $q.when(
            lock ? forkLock.canReset(lock) : forkLock.canReset({}),
          );
        })
        .then((can) => {
          this.canReset = can;
        });

    const run = (fn, done) => {
      this.busy = true;
      this.message = "";
      this.error = false;
      return $q
        .when(fn())
        .then(load)
        .then(() => {
          this.message = t(done);
        })
        .catch((error) => {
          if (error !== CANCELLED) {
            this.error = true;
            this.message =
              error && error.name === "NotAllowedError"
                ? t("FORK_LOCK_BIOMETRICS_FAILED", { name: this.biometrics })
                : (error && error.message) || String(error);
          }
          return load();
        })
        .finally(() => {
          this.busy = false;
        });
    };

    this.openForm = () => {
      this.message = "";
      this.form = {
        kind: this.current ? this.current.kind : "code",
        secret: "",
        again: "",
      };
    };

    this.min = () => (this.form.kind === "code" ? MIN_CODE : MIN_PASSWORD);
    this.differs = () =>
      !!this.form &&
      this.form.again !== "" &&
      this.form.secret !== this.form.again;
    this.ready = () =>
      !!this.form &&
      this.form.secret.length >= this.min() &&
      this.form.secret === this.form.again;

    this.kindChanged = () => {
      this.form.secret = this.form.again = "";
    };

    this.save = () => {
      if (!this.ready()) {
        return;
      }
      const { kind, secret } = this.form;
      const minutes = this.minutes;
      const isNew = !this.current;
      run(
        () =>
          confirm()
            .then(() => forkLock.set(record.id, { kind, secret, minutes }))
            .then(() => {
              this.form = null;
              confirmedAt = Date.now();
            }),
        isNew ? "FORK_LOCK_SET_DONE" : "FORK_LOCK_CHANGE_DONE",
      );
    };

    this.saveMinutes = () => {
      if (this.current) {
        const minutes = this.minutes;
        run(
          () => confirm().then(() => forkLock.setMinutes(record.id, minutes)),
          "SETTINGS_SAVED",
        );
      }
    };

    this.remove = () =>
      run(
        () =>
          confirm()
            .then(() => forkLock.remove(record.id))
            .then(() => biometrics.disable(record.id)),
        "FORK_LOCK_REMOVE_DONE",
      );

    this.toggleBiometrics = () => {
      if (biometrics.enabled(record.id, this.current)) {
        biometrics.disable(record.id);
        load();
        return;
      }
      run(
        () =>
          confirm().then(() =>
            biometrics.enable(record.id, this.current, record.name),
          ),
        "FORK_LOCK_BIOMETRICS_DONE",
      );
    };

    if (record) {
      load();
      $q.when(biometrics.available()).then((yes) => {
        this.biometricsAvailable = yes;
      });
    }
  },
}));
