#!/usr/bin/env node
// Makes the platform packages of @bytecodealliance/weval. There is one package
// for each platform in `weval/platforms.js`, in `<out-dir>/weval-<os>-<cpu>/`.
//
// Usage:
//
//   node npm/build-platform-packages.js <dist-dir> <out-dir>
//
//     Makes the packages for a release. The version is the version of
//     `weval/package.json`. Each package gets the binary from the release
//     archive in <dist-dir> (made by `ci/build-tarballs.sh`).
//
//   node npm/build-platform-packages.js --placeholder <out-dir>
//
//     Makes placeholder packages with version 0.0.0 and no binary. npm can
//     configure a trusted publisher only for a package that exists, so a
//     maintainer publishes these one time, before the first release of a new
//     platform package.

import { execFileSync } from "node:child_process";
import { chmod, copyFile, mkdir, mkdtemp, readFile, readdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import { platforms, packageName, exeName } from "./weval/platforms.js";

const __dirname = dirname(fileURLToPath(import.meta.url));
const mainDir = join(__dirname, "weval");

const PLACEHOLDER_VERSION = "0.0.0";

function usage() {
  console.error("Usage: build-platform-packages.js <dist-dir> <out-dir>");
  console.error("       build-platform-packages.js --placeholder <out-dir>");
  process.exit(2);
}

const args = process.argv.slice(2);
if (args.length !== 2) usage();
const placeholder = args[0] === "--placeholder";
const distDir = placeholder ? null : resolve(args[0]);
const outDir = resolve(args[1]);

const mainPkg = JSON.parse(await readFile(join(mainDir, "package.json"), "utf8"));
const version = placeholder ? PLACEHOLDER_VERSION : mainPkg.version;

if (!placeholder) {
  checkOptionalDependencies(mainPkg);
}

await mkdir(outDir, { recursive: true });
for (const platform of platforms) {
  const name = packageName(platform);
  const pkgDir = join(outDir, name.split("/")[1]);
  // Fails if the directory exists, so that old files do not get published.
  await mkdir(pkgDir);

  await writeFile(join(pkgDir, "package.json"), JSON.stringify(packageJson(platform), null, 2) + "\n");
  await writeFile(join(pkgDir, "README.md"), readme(platform));
  await copyFile(join(mainDir, "LICENSE.md"), join(pkgDir, "LICENSE.md"));
  if (!placeholder) {
    await extractBinary(platform, join(pkgDir, exeName(platform)));
  }
  console.log(`${name}@${version}: ${pkgDir}`);
}

// The main package must depend on exactly the platform packages, at its own
// version, because npm installs only the platform packages that it names.
function checkOptionalDependencies(pkg) {
  const deps = pkg.optionalDependencies ?? {};
  const expected = platforms.map(packageName);
  const errors = [];
  for (const name of expected) {
    if (deps[name] !== pkg.version) {
      errors.push(`expected "${name}": "${pkg.version}", found ${JSON.stringify(deps[name])}`);
    }
  }
  for (const name of Object.keys(deps)) {
    if (!expected.includes(name)) {
      errors.push(`"${name}" is not in platforms.js`);
    }
  }
  if (errors.length > 0) {
    throw new Error(`optionalDependencies of weval/package.json:\n  ${errors.join("\n  ")}`);
  }
}

async function extractBinary(platform, destination) {
  const pattern = new RegExp(`^(weval-.+-${platform.build})\\.(tar\\.xz|zip)$`);
  const matches = (await readdir(distDir)).filter((f) => pattern.test(f));
  if (matches.length !== 1) {
    throw new Error(
      `Expected one release archive for ${platform.build} in ${distDir}, found ${matches.length}: ${matches.join(", ")}`
    );
  }
  const [archive, topDir, format] = pattern.exec(matches[0]);

  const tempDir = await mkdtemp(join(tmpdir(), "weval-npm-"));
  try {
    const archivePath = join(distDir, archive);
    if (format === "zip") {
      execFileSync("unzip", ["-q", archivePath, "-d", tempDir], { stdio: "inherit" });
    } else {
      execFileSync("tar", ["-xJf", archivePath, "-C", tempDir], { stdio: "inherit" });
    }
    await copyFile(join(tempDir, topDir, exeName(platform)), destination);
    await chmod(destination, 0o755);
  } finally {
    await rm(tempDir, { recursive: true, force: true });
  }
}

function packageJson(platform) {
  const label = `${platform.os}-${platform.cpu}`;
  return {
    name: packageName(platform),
    version,
    description: placeholder
      ? `Placeholder for the ${label} binary of weval. Install ${mainPkg.name}, not this package.`
      : `The ${label} binary of weval, the WebAssembly partial evaluator. Install ${mainPkg.name}, not this package.`,
    license: mainPkg.license,
    repository: mainPkg.repository,
    homepage: mainPkg.homepage,
    bugs: mainPkg.bugs,
    os: [platform.os],
    cpu: [platform.cpu],
    // Yarn Plug'n'Play must unpack the package, so that the binary can run.
    preferUnplugged: true,
  };
}

function readme(platform) {
  const label = `${platform.os}-${platform.cpu}`;
  const what = placeholder
    ? `This version is a placeholder. It does not contain the weval binary.`
    : `This package contains the weval binary for ${label}.`;
  return `# ${packageName(platform)}

${what}

Do not install this package directly. Install [\`${mainPkg.name}\`](https://www.npmjs.com/package/${mainPkg.name}),
which installs the correct binary for your platform.

See the [weval repository](https://github.com/bytecodealliance/weval) for more details.
`;
}
