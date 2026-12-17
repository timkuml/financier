// Device-level display options from the settings page.
// Stored in localStorage (not in the budget), because they also apply to the
// budget overview, where no budget is open. Default: everything hidden,
// dark mode off.
// Each option toggles a class on <html>; fork.scss hides elements by it,
// darkMode.scss recolors the app by "fork-dark", scrollbars.scss tints the
// scroll bars by "fork-tinted-scrollbars".

const OPTIONS = {
  hideCloudHints: "fork-hide-cloud-hints",
  hideFooter: "fork-hide-footer",
  darkMode: "fork-dark",
  tintedScrollbars: "fork-tinted-scrollbars",
};

// theme-color of index.html and its dark mode counterpart ($dark-green in
// darkMode.scss).
const LIGHT_THEME_COLOR = "#76b852";
const DARK_THEME_COLOR = "#1b2219";

// Options that are off unless switched on.
const OFF_BY_DEFAULT = { darkMode: true, tintedScrollbars: true };

const STORAGE_PREFIX = "forkDisplay.";

angular
  .module("financier")
  .factory("displayPrefs", () => {
    function read(key) {
      const fallback = !OFF_BY_DEFAULT[key];
      try {
        const stored = localStorage.getItem(STORAGE_PREFIX + key);
        return stored === null ? fallback : stored === "true";
      } catch {
        return fallback;
      }
    }

    function apply(values) {
      Object.keys(OPTIONS).forEach((key) => {
        document.documentElement.classList.toggle(OPTIONS[key], values[key]);
      });

      // Window and status bar color (Mac app title bar, Safari, iPhone).
      const themeColor = document.querySelector('meta[name="theme-color"]');
      if (themeColor) {
        themeColor.setAttribute(
          "content",
          values.darkMode ? DARK_THEME_COLOR : LIGHT_THEME_COLOR,
        );
      }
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

      // Shows unsaved values (settings page preview); apply() restores the
      // saved ones.
      preview(values) {
        apply(values);
      },
    };
  })
  .run((displayPrefs) => {
    displayPrefs.apply();
  });
