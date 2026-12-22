import { CANCELLED } from "../fork/files/passwordDialog.js";

angular
  .module("financier")
  .controller(
    "importBudgetCtrl",
    function ($rootScope, $scope, backup, forkBackupFile) {
      this.submit = (file) => {
        this.loading = true;
        this.error = null;

        var reader = new FileReader();

        // Closure to capture the file information.
        reader.onload = (() => {
          return (e) => {
            let reading;

            try {
              reading = forkBackupFile.read(e.target.result);
            } catch (e) {
              this.error = e;
              throw e; // rethrow for debugging
            }

            reading
              .then((docs) => backup.restore(docs))
              .then(() => {
                $scope.closeThisDialog();

                $rootScope.$broadcast("reset");
              })
              .catch((e) => {
                if (e === CANCELLED) {
                  this.loading = false;
                  return;
                }
                this.error = e;
              });
          };
        })(file);

        // Read in the image file as a data URL.
        reader.readAsText(file);
      };
    },
  );
