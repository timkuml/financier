// The JSON backup files: encrypted when written, encrypted or old plain ones
// when read.
//
// With encrypted sync the file is encrypted with the key of this device. The
// file carries the salt, so the encryption password alone opens it, on any
// device. Without encrypted sync the app asks for a password for the file.
//
//   { "format": "financier-backup", "version": 1, "iterations": 600000,
//     "salt": "...", "data": "..." }     PBKDF2-SHA-256, AES-256-GCM

import fileSaver from "file-saver";

import { isLockId } from "../lock/lockId.js";
import syncCrypto from "../syncCrypto.js";

const FORMAT = "financier-backup";
const MIN_LENGTH = 8;
const MAX_ITERATIONS = 10000000;

angular
  .module("financier")
  .factory("forkBackupFile", ($q, $translate, forkSync, forkPasswordDialog) => {
    const t = (key) => $translate.instant(key);

    // Key for new files; asks for a password if there is none.
    function getKey() {
      return $q.when(forkSync.encryptionKey()).then((known) => {
        if (known) {
          return known;
        }
        return forkPasswordDialog.ask({
          title: t("FORK_FILE_NEW_PASSWORD"),
          hint: t("FORK_FILE_NEW_PASSWORD_HINT"),
          repeat: true,
          min: MIN_LENGTH,
          check: async (password) => {
            if (!syncCrypto.available()) {
              return t("FORK_SYNC_ERR_CRYPTO");
            }
            const salt = syncCrypto.newSalt();
            return { salt, key: await syncCrypto.deriveKey(password, salt) };
          },
        });
      });
    }

    async function write({ salt, key }, name, docs) {
      // The lock belongs to the app, not to the data: a restored budget
      // starts without one, so nobody locks themselves out.
      const list = docs.filter((d) => !isLockId(d._id));
      const file = {
        format: FORMAT,
        version: 1,
        iterations: syncCrypto.ITERATIONS,
        salt,
        data: await syncCrypto.encrypt(key, JSON.stringify(list), FORMAT),
      };
      fileSaver.saveAs(
        new Blob([JSON.stringify(file)], {
          type: "text/plain;charset=utf-8",
        }),
        `${name}.json`,
      );
    }

    return {
      /**
       * @param {Array<{name: string, docs: Array}>} budgets - one file each
       * @returns {Promise<number>} number of files
       */
      save(budgets) {
        return getKey().then((key) =>
          $q.when(
            (async () => {
              for (const { name, docs } of budgets) {
                await write(key, name, docs);
                // Browsers drop downloads that come too fast.
                await new Promise((r) => setTimeout(r, 400));
              }
              return budgets.length;
            })(),
          ),
        );
      },

      // Text of a file -> documents.
      read(text) {
        const file = JSON.parse(text);
        if (Array.isArray(file)) {
          return $q.when(file); // plain, as before version 1.75
        }
        if (
          !file ||
          file.format !== FORMAT ||
          !(file.iterations > 0 && file.iterations <= MAX_ITERATIONS)
        ) {
          throw new Error("Unknown file format");
        }

        const open = async (key) =>
          JSON.parse(await syncCrypto.decrypt(key, file.data, FORMAT));

        return $q
          .when(forkSync.encryptionKey())
          .then((known) =>
            known && known.salt === file.salt
              ? $q.when(open(known.key))
              : $q.reject(),
          )
          .catch(() =>
            forkPasswordDialog.ask({
              title: t("FORK_FILE_PASSWORD"),
              hint: t("FORK_FILE_PASSWORD_HINT"),
              check: async (password) => {
                const key = await syncCrypto.deriveKey(
                  password,
                  file.salt,
                  file.iterations,
                );
                return open(key).catch(() => false);
              },
            }),
          );
      },
    };
  });
