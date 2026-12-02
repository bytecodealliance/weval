import { createWriteStream } from "node:fs";
import { writeFile } from "node:fs/promises";
import { basename } from "node:path";
import { pipeline } from "node:stream/promises";

import xz from "@napi-rs/lzma/xz";
import { unzipSync } from "fflate";
import tar from "tar-stream";

export async function extractBinary(buf, assetSuffix, exeName, destination) {
  if (assetSuffix === "tar.xz") {
    const archive = tar.extract();
    archive.end(await xz.decompress(buf));
    for await (const entry of archive) {
      const { type, name } = entry.header;
      if (basename(name) === exeName) {
        if (type !== "file" && type !== "contiguous-file") {
          throw new Error(
            `Expected ${exeName} to be a regular file in the downloaded archive, found a ${type} entry`
          );
        }
        await pipeline(entry, createWriteStream(destination, { mode: 0o755 }));
        return;
      }
      entry.resume();
    }
  } else {
    const entries = unzipSync(buf, {
      filter: ({ name }) => basename(name) === exeName,
    });
    const [binary] = Object.values(entries);
    if (binary) {
      await writeFile(destination, binary, { mode: 0o755 });
      return;
    }
  }
  throw new Error(`Could not find ${exeName} inside the downloaded archive`);
}
