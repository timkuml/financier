// Asks for a password or numeric code in a dialog.
//
// forkPasswordDialog.ask({
//   title, hint,        texts
//   numeric: false,     digit keyboard on the iPhone
//   repeat: false,      a new password: enter it twice
//   min: 1,             minimum length
//   check(password),    promise; false or an error message keeps the dialog
//                       open
// }) -> promise with the password (or the result of check, if it is an
//       object), rejected with CANCELLED if the dialog is closed

import "./passwordDialog.scss";
import passwordDialogHtml from "./passwordDialog.html?raw";

export const CANCELLED = "cancelled";

angular
  .module("financier")
  .factory("forkPasswordDialog", ($q, $rootScope, $translate, ngDialog) => ({
    ask(options) {
      const scope = $rootScope.$new(true);
      const dialog = (scope.dialog = {
        min: 1,
        ...options,
        value: "",
        again: "",
        busy: false,
        error: "",
        differs: () =>
          !!options.repeat &&
          dialog.again !== "" &&
          dialog.value !== dialog.again,
        ready: () =>
          dialog.value.length >= dialog.min &&
          (!options.repeat || dialog.value === dialog.again),
      });

      let answer = null;
      dialog.submit = () => {
        if (!dialog.ready() || dialog.busy) {
          return;
        }
        dialog.busy = true;
        dialog.error = "";
        $q.when(options.check ? options.check(dialog.value) : true)
          .then((result) => {
            if (!result || typeof result === "string") {
              dialog.error =
                result || $translate.instant("FORK_PASSWORD_WRONG");
              dialog.value = "";
              return;
            }
            answer = { value: result === true ? dialog.value : result };
            opened.close();
          })
          .catch((error) => {
            dialog.error = (error && error.message) || String(error);
          })
          .finally(() => {
            dialog.busy = false;
          });
      };

      const opened = ngDialog.open({
        template: passwordDialogHtml,
        scope,
        className: "ngdialog-theme-default modal fork-password-dialog",
        closeByDocument: false,
      });

      return opened.closePromise.then(() => {
        scope.$destroy();
        return answer ? answer.value : $q.reject(CANCELLED);
      });
    },
  }));
