import { endianness } from "node:os";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { platform, arch } from "node:process";
import { mkdir, mkdtemp, readdir, rename, rm, stat } from "node:fs/promises";
import { existsSync } from "node:fs";

import { extractBinary } from "./archive.js";

const __dirname = dirname(fileURLToPath(import.meta.url));

const TAG = "v0.5.1";

// Temporary download directories older than this are assumed to be left over
// from an interrupted install, rather than belonging to one still in progress.
const STALE_DOWNLOAD_MS = 60 * 60 * 1000;

async function removeStaleDownloads(exeDir) {
  const now = Date.now();
  for (const name of await readdir(exeDir)) {
    if (!name.startsWith("download-")) continue;
    const dir = join(exeDir, name);
    try {
      if (now - (await stat(dir)).mtimeMs > STALE_DOWNLOAD_MS) {
        await rm(dir, { recursive: true, force: true });
      }
    } catch {
      // Another process may have removed it already.
    }
  }
}

async function getWeval() {
  const knownPlatforms = {
    "win32 x64 LE": "x86_64-windows",
    "darwin arm64 LE": "aarch64-macos",
    "darwin x64 LE": "x86_64-macos",
    "linux x64 LE": "x86_64-linux",
    "linux arm64 LE": "aarch64-linux",
  };

  function getPlatformName() {
    let platformKey = `${platform} ${arch} ${endianness()}`;

    if (platformKey in knownPlatforms) {
      return knownPlatforms[platformKey];
    }
    throw new Error(
      `Unsupported platform: "${platformKey}". "weval does not have a precompiled binary for the platform/architecture you are using. You can open an issue on https://github.com/bytecodealliance/weval/issues to request for your platform/architecture to be included."`
    );
  }

  const platformName = getPlatformName();
  const assetSuffix = platform == "win32" ? "zip" : "tar.xz";
  const exeSuffix = platform == "win32" ? ".exe" : "";
  const exeName = `weval${exeSuffix}`;

  const exeDir = join(__dirname, platformName);
  const exe = join(exeDir, exeName);

  // If we already have the executable installed, then return it
  if (existsSync(exe)) {
    return exe;
  }

  await mkdir(exeDir, { recursive: true });
  const downloadUrl = `https://github.com/bytecodealliance/weval/releases/download/${TAG}/weval-${TAG}-${platformName}.${assetSuffix}`;
  let data = await fetch(downloadUrl);
  if (!data.ok) {
    console.error(`Error downloading ${downloadUrl}`);
    process.exit(1);
  }
  const buf = new Uint8Array(await data.arrayBuffer());

  await removeStaleDownloads(exeDir);

  // Publish the executable only after it is completely written.
  const tempDir = await mkdtemp(join(exeDir, "download-"));
  try {
    const tempExe = join(tempDir, exeName);
    await extractBinary(buf, assetSuffix, exeName, tempExe);
    await rename(tempExe, exe);
  } finally {
    await rm(tempDir, { recursive: true, force: true });
  }

  return exe;
}

export default getWeval;
