// Text recognition for bank screenshots, completely on the device:
// Tesseract (WebAssembly) and the German language data are part of the app
// and come from its own server. No image and no text ever leaves the browser.
//
// Everything is loaded on the first import only (about 5 MB). The service
// worker keeps it afterwards (runtimeCaching in vite.config.js), so the
// import also works offline.
//
// public/.htaccess needs 'wasm-unsafe-eval' in its script-src for this.

import workerUrl from "tesseract.js/dist/worker.min.js?url";
import coreUrl from "tesseract.js-core/tesseract-core-simd-lstm.wasm.js?url";
import languageUrl from "@tesseract.js-data/deu/4.0.0_best_int/deu.traineddata.gz?url";

import { parseScreenshot } from "./bankScreenshot.js";

const SPARSE_TEXT = "11"; // page segmentation: find text anywhere

const absolute = (url) => new URL(url, window.location.href).href;

const brightness = (d, i) => 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];

async function createReader() {
  const { createWorker } = await import("tesseract.js");

  // When loading fails, createWorker() may never settle; the error handler
  // is always told.
  const worker = await new Promise((resolve, reject) => {
    createWorker("deu", 1, {
      workerPath: absolute(workerUrl),
      corePath: absolute(coreUrl),
      // Folder of deu.traineddata.gz, the worker adds the file name.
      langPath: absolute(languageUrl).replace(/\/[^/]*$/, ""),
      workerBlobURL: false, // blob: workers are blocked by the CSP
      cacheMethod: "none",
      errorHandler: reject,
    }).then(resolve, reject);
  });
  await worker.setParameters({ tessedit_pageseg_mode: SPARSE_TEXT });

  return worker;
}

// Black text on white, without the gray lines and the green badges.
function toBlackOnWhite(pixels) {
  let sum = 0;
  let count = 0;
  for (let i = 0; i < pixels.length; i += 400) {
    sum += brightness(pixels, i);
    count++;
  }
  const dark = sum / count < 128;

  for (let i = 0; i < pixels.length; i += 4) {
    const light = brightness(pixels, i);
    const contrast = ((dark ? light : 255 - light) - 100) * 2.2;
    const value = 255 - Math.max(0, Math.min(255, contrast));
    pixels[i] = pixels[i + 1] = pixels[i + 2] = value;
  }
}

async function readScreenshot(worker, file, today) {
  const bitmap = await createImageBitmap(file);
  const { width, height } = bitmap;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d", { willReadFrequently: true });
  context.drawImage(bitmap, 0, 0);
  bitmap.close();

  const image = context.getImageData(0, 0, width, height);
  const original = new Uint8ClampedArray(image.data);
  toBlackOnWhite(image.data);
  context.putImageData(image, 0, 0);

  const { data } = await worker.recognize(canvas, {}, { blocks: true });

  const words = (data.blocks || [])
    .flatMap((block) => block.paragraphs)
    .flatMap((paragraph) => paragraph.lines)
    .flatMap((line) => line.words)
    .map(({ text, confidence, bbox }) => ({ text, confidence, ...bbox }));

  // Incoming money has a green badge: look just left of the amount.
  const isInflow = (word) => {
    const x = Math.max(0, Math.round(word.x0 - width * 0.005));
    const y = Math.round((word.y0 + word.y1) / 2);
    const i = (y * width + x) * 4;
    const [r, g, b] = original.subarray(i, i + 3);
    return g > r + 15 && g > b + 15;
  };

  return parseScreenshot({ words, width, height, isInflow }, today);
}

/**
 * @param {Array<File>} files - screenshots
 * @param {function} onProgress - (number of the current file)
 * @returns {Promise<Array>} result of parseScreenshot() per file
 */
export async function readScreenshots(files, onProgress) {
  const worker = await createReader();
  try {
    const pages = [];
    for (let i = 0; i < files.length; i++) {
      onProgress(i + 1);
      pages.push(await readScreenshot(worker, files[i], new Date()));
    }
    return pages;
  } finally {
    worker.terminate();
  }
}
