// Build information for the version label (see version.js).
// Imported by vite.config.js and injected as the global FORK_BUILD.
// Runs in Node at build time, not in the browser.

import { execSync } from "node:child_process";

function gitHash() {
  try {
    return execSync("git rev-parse --short HEAD", {
      stdio: ["ignore", "pipe", "ignore"],
    })
      .toString()
      .trim();
  } catch {
    // No git available: fall back to the commit GitHub Actions builds.
    return (process.env.GITHUB_SHA || "").slice(0, 7) || "unknown";
  }
}

export function forkBuildDefine() {
  return {
    FORK_BUILD: {
      hash: gitHash(),
      time: new Date().toISOString(),
    },
  };
}
