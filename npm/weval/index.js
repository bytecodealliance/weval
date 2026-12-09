import { createRequire } from "node:module";
import { endianness } from "node:os";
import { dirname, join } from "node:path";
import { platform, arch } from "node:process";

import { platforms, packageName, exeName } from "./platforms.js";

const require = createRequire(import.meta.url);

// Returns the path of the weval binary for the current platform. The binary
// comes from a platform package in "optionalDependencies", which npm installs
// together with this package.
async function getWeval() {
  const platformKey = `${platform} ${arch} ${endianness()}`;
  const current = platforms.find((p) => p.key === platformKey);
  if (current == null) {
    throw new Error(
      `Unsupported platform: "${platformKey}". weval does not have a precompiled binary for the platform/architecture you are using. You can open an issue on https://github.com/bytecodealliance/weval/issues to request for your platform/architecture to be included.`
    );
  }

  const pkg = packageName(current);
  let pkgJson;
  try {
    pkgJson = require.resolve(`${pkg}/package.json`);
  } catch (e) {
    throw new Error(
      `The package "${pkg}" could not be found, and is needed by @bytecodealliance/weval.
@bytecodealliance/weval uses "optionalDependencies" to install the weval binary for
your platform. Make sure that you do not install with "--omit=optional" or "--no-optional".`,
      { cause: e }
    );
  }

  return join(dirname(pkgJson), exeName(current));
}

export default getWeval;
