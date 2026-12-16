// Device-level display options from the settings page.
// Stored in localStorage (not in the budget), because they also apply to the
// budget overview, where no budget is open. Default: everything hidden.
// Each option toggles a class on <html>; fork.scss hides elements by it.

const OPTIONS = {
  hideCloudHints: "fork-hide-cloud-hints",
  hideFooter: "fork-hide-footer",
};

const STORAGE_PREFIX = "forkDisplay.";

angular
  .module("financier")
  .factory("displayPrefs", () => {
    function read(key) {
      try {
        return localStorage.getItem(STORAGE_PREFIX + key) !== "false";
      } catch {
        return true;
      }
    }

    function apply(values) {
      Object.keys(OPTIONS).forEach((key) => {
        document.documentElement.classList.toggle(OPTIONS[key], values[key]);
      });
    }

    return {
      get() {
        const values = {};
        Object.keys(OPTIONS).forEach((key) => {
          values[key] = read(key);
        });
        return values;
      },

      save(values) {
        Object.keys(OPTIONS).forEach((key) => {
          try {
            localStorage.setItem(STORAGE_PREFIX + key, String(!!values[key]));
          } catch {
            // private mode etc.: still apply for this session
          }
        });
        apply(values);
      },

      apply() {
        apply(this.get());
      },
    };
  })
  .run((displayPrefs) => {
    displayPrefs.apply();
  });
