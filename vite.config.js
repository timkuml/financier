import { defineConfig } from "vite";
import babelPlugin from "vite-plugin-babel";
import { VitePWA } from "vite-plugin-pwa";
import { nodePolyfills } from "vite-plugin-node-polyfills";

import pJson from "./package.json" with { type: "json" };
import { webfontDownload } from "vite-plugin-webfont-dl";
import { forkBuildDefine } from "./src/scripts/fork/buildInfo.js";

export default defineConfig({
  assetsInclude: ["src/**/*.html"],
  plugins: [
    {
      name: "wrap-i18n-as-module-plugin",
      enforce: "pre",
      async transform(code, id) {
        if (!isAngularLocaleFile(id)) return code;

        return `export default function() {\n${code}\n};`;
      },
    },
    webfontDownload(),
    nodePolyfills({
      include: ["events"], // https://github.com/vitejs/vite/issues/9238
      // globals injection breaks IIFE-bundled deps (angular-dateParser); `global` set via define instead
      globals: { Buffer: false, global: false, process: false },
    }),
    babelPlugin(),
    VitePWA({
      registerType: "autoUpdate",
      manifest: {
        name: "Financier",
        icons: [
          {
            src: "/icons/android-chrome-192x192.png",
            sizes: "192x192",
            type: "image/png",
          },
          {
            src: "/icons/android-chrome-512x512.png",
            sizes: "512x512",
            type: "image/png",
          },
        ],
        theme_color: "#76b852",
        start_url: "/",
        display: "standalone",
      },
      workbox: {
        globPatterns: ["**/*.{js,css,html,woff2,woff,ttf,svg,eot}"],
        // Text recognition of the screenshot import (fork/import/ocr.js):
        // large, so it is cached on first use instead of in advance.
        globIgnores: [
          "**/node_modules/**/*",
          "assets/tesseract-core-*",
          "assets/worker.min-*",
        ],
        runtimeCaching: [
          {
            urlPattern:
              /\/assets\/(tesseract-core-|worker\.min-|[^/]+\/deu\.traineddata)/,
            handler: "CacheFirst",
            options: {
              cacheName: "fork-ocr",
              expiration: { maxEntries: 6 },
            },
          },
        ],
        navigateFallbackDenylist: [/^\/(api|docs|manage|db)\/?/, /^\/_/, /^_/],
        ignoreURLParametersMatching: [/^v$/], // cache busting ?v= for font-awesome
      },
    }),
  ],
  css: {
    lightningcss: {
      errorRecovery: true,
    },
    preprocessorOptions: {
      scss: {
        quietDeps: true,
        silenceDeprecations: [
          "import",
          "slash-div",
          "global-builtin",
          "color-functions",
          "legacy-js-api",
        ],
      },
    },
  },
  define: {
    global: "globalThis",
    VERSION: {
      number: pJson.version,
      date: pJson.releaseDate,
    },
    ...forkBuildDefine(),
  },
  build: {
    rollupOptions: {
      output: {
        // Tesseract asks for "<folder>/deu.traineddata.gz", so the hash goes
        // into the folder name (fork/import/ocr.js).
        assetFileNames: (asset) =>
          asset.names.some((name) => name.endsWith(".traineddata.gz"))
            ? "assets/[hash]/[name][extname]"
            : "assets/[name]-[hash][extname]",
        manualChunks(id) {
          if (isAngularLocaleFile(id)) return "i18n";
        },
      },
    },
  },
  test: {
    include: ["src/**/*.spec.js"],
    environment: "jsdom",
    setupFiles: ["./testSetup"],
    globals: true,
  },
});

function isAngularLocaleFile(file) {
  return file.includes("/angular-locale_");
}
