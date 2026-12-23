// Own documents of the fork inside a budget:
//   b_<budgetId>_forkplan_<uuid>        planned booking (planned/planned.js)
//   b_<budgetId>_forkgoal_<categoryId>  goal of a category (goals/goals.js)
//
// The rest of the app never sees them, so they stay out of all balances and
// reports, and versions without them simply ignore them. Sync, backup and
// undo work per document and take them along.
//
// Upstream hook: forkDocs.load() in the resolve of user.app.manager
// (app.module.js), so everything is there before the first page shows.

export const KINDS = ["forkplan", "forkgoal"];

export const shortId = (id) => id.slice(id.lastIndexOf("_") + 1);

angular
  .module("financier")
  .factory("forkDocs", (db, uuid) => {
    let budgetId = null;
    let docs = new Map(); // _id -> document without _rev
    let revs = new Map();
    let writing = new Map(); // _id -> promise, one write after the other
    // Goes up with every change: for watchers and caches.
    const state = { version: 0 };

    const prefix = (kind) => `b_${budgetId}_${kind}_`;
    const kindOf = (id) =>
      budgetId && KINDS.find((kind) => id.startsWith(prefix(kind)));

    function keep(doc) {
      const { _rev, ...content } = doc;
      revs.set(doc._id, _rev);
      if (doc._deleted) {
        docs.delete(doc._id);
      } else {
        docs.set(doc._id, content);
      }
      state.version++;
    }

    function write(doc) {
      const known = writing;
      const pouch = db._pouch;
      const put = (rev) => pouch.put(rev ? { ...doc, _rev: rev } : { ...doc });
      const revisions = revs;
      const done = (known.get(doc._id) || Promise.resolve())
        .then(() => put(revisions.get(doc._id)))
        .catch((error) => {
          if (!error || error.status !== 409) {
            throw error;
          }
          // Changed by a sync a moment ago: the newer change counts.
          return pouch.get(doc._id).then((current) => put(current._rev));
        })
        .then((res) => {
          revisions.set(doc._id, res.rev);
        })
        .catch((error) => console.error("Could not save", doc._id, error));
      known.set(doc._id, done);
      return done;
    }

    return {
      state,

      load(id) {
        budgetId = id;
        docs = new Map();
        revs = new Map();
        writing = new Map();
        const pouch = db._pouch;
        return Promise.all(
          KINDS.map((kind) =>
            pouch.allDocs({
              include_docs: true,
              startkey: prefix(kind),
              endkey: `${prefix(kind)}\uffff`,
            }),
          ),
        ).then((results) => {
          if (budgetId === id) {
            results.forEach((res) => res.rows.forEach((row) => keep(row.doc)));
          }
          state.version++;
        });
      },

      list: (kind) => [...docs.values()].filter((d) => kindOf(d._id) === kind),
      get: (kind, id) => docs.get(prefix(kind) + id),

      /** Saves a document; without _id it gets a new one. */
      save(kind, data, id = uuid()) {
        const doc = { ...data, _id: data._id || prefix(kind) + id };
        docs.set(doc._id, doc);
        state.version++;
        return { doc, saved: write(doc) };
      },

      remove(doc) {
        docs.delete(doc._id);
        state.version++;
        return write({ _id: doc._id, _deleted: true });
      },

      // From another device or by undo.
      changed({ id, deleted, doc }) {
        if (kindOf(id)) {
          keep(deleted ? { ...doc, _id: id, _deleted: true } : doc);
        }
      },
    };
  })
  .run(($rootScope, forkDocs) => {
    $rootScope.$on("pouchdb:change", (e, change) => forkDocs.changed(change));
  });
