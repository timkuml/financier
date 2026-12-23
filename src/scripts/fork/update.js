// Finds out whether a newer version of the app is on the server.
//
// The service worker always answers from its cache, so a start shows the old
// version while the new one is still being downloaded in the background. If the
// app is closed too early, the download starts over with the next start. This
// service checks on every start, when the app comes back to the foreground and
// when the changelog dialog is opened, and knows when the download is done.
// From then on one reload shows the new version. It never reloads by itself.
//
// Shown by version.js: dot at the version label, button in the changelog.

const CHECK_EVERY = 30 * 60 * 1000;
const TIMEOUT = 20000;

angular
  .module("financier")
  .factory("forkUpdate", ($rootScope, $window) => {
    const update = {
      state: "checking", // checking | loading | ready | latest | failed
      check,
      reload,
    };
    const serviceWorker = $window.navigator.serviceWorker;
    let checking = false;

    function set(state) {
      // Once a new version is there, this page stays outdated until reloaded.
      if (update.state !== "ready" && update.state !== state) {
        $rootScope.$evalAsync(() => {
          update.state = state;
        });
      }
    }

    // Every build has another script name. The index.html a reload would get
    // names a different one than this page: a reload brings the new version.
    async function compare() {
      const script = document.querySelector('script[type="module"][src]');
      const response = await fetch("/index.html", { cache: "no-store" });
      const html = await response.text();
      if (!response.ok || !html.includes('type="module"')) {
        throw new Error("no index.html");
      }
      set(html.includes(script.getAttribute("src")) ? "latest" : "ready");
    }

    const compareSafely = () => compare().catch(() => set("failed"));

    // The new service worker downloads all files, then takes over at once.
    function follow(worker) {
      const step = () => {
        if (worker.state === "activated") {
          compareSafely();
        } else if (worker.state === "redundant") {
          set("failed");
        } else {
          set("loading");
        }
      };
      worker.onstatechange = step;
      step();
    }

    function withTimeout(promise) {
      return Promise.race([
        promise,
        new Promise((resolve, reject) =>
          setTimeout(() => reject(new Error("timeout")), TIMEOUT),
        ),
      ]);
    }

    async function check() {
      if (checking || update.state === "ready") {
        return;
      }
      checking = true;
      set("checking");
      try {
        const registration =
          serviceWorker && (await serviceWorker.getRegistration());
        if (registration) {
          await withTimeout(registration.update());
        }
        const worker =
          registration && (registration.installing || registration.waiting);
        if (worker) {
          follow(worker);
        } else {
          await compare();
        }
      } catch {
        set("failed");
      } finally {
        checking = false;
      }
    }

    function reload() {
      $window.location.reload();
    }

    if (serviceWorker) {
      serviceWorker.addEventListener("controllerchange", compareSafely);
    }

    return update;
  })
  .run((forkUpdate) => {
    const checkIfVisible = () => {
      if (document.visibilityState === "visible") {
        forkUpdate.check();
      }
    };

    forkUpdate.check();
    document.addEventListener("visibilitychange", checkIfVisible);
    window.addEventListener("online", checkIfVisible);
    setInterval(checkIfVisible, CHECK_EVERY);
  });
