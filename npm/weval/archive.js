import { writeFile } from "node:fs/promises";
import { basename } from "node:path";

import { Archive, EntryType } from "@napi-rs/tar";
import { unzipSync } from "fflate";

export async function extractBinary(buf, assetSuffix, exeName, destination) {
  if (assetSuffix === "tar.xz") {
    const archive = new Archive(buf);
    for (const entry of archive.entries()) {
      const path = entry.path();
      if (path && basename(path) === exeName) {
        const type = entry.header().entryType();
        if (type !== EntryType.Regular && type !== EntryType.Continuous) {
          const typeName =
            Object.keys(EntryType).find((k) => EntryType[k] === type) ?? type;
          throw new Error(
            `Expected ${exeName} to be a regular file in the downloaded archive, found a ${typeName} entry`
          );
        }
        await writeFile(destination, entry.asBytes(), { mode: 0o755 });
        return;
      }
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
