// The platforms that have a prebuilt weval binary on npm. Each one has its own
// package, which is an optional dependency of @bytecodealliance/weval.
//
// - `key`: `${process.platform} ${process.arch} ${os.endianness()}`.
// - `os`, `cpu`: the `os` and `cpu` fields of the platform package.
// - `build`: the name of the release build in `.github/workflows/release.yml`.
export const platforms = [
  { key: "darwin arm64 LE", os: "darwin", cpu: "arm64", build: "aarch64-macos" },
  { key: "darwin x64 LE", os: "darwin", cpu: "x64", build: "x86_64-macos" },
  { key: "linux arm64 LE", os: "linux", cpu: "arm64", build: "aarch64-linux" },
  { key: "linux x64 LE", os: "linux", cpu: "x64", build: "x86_64-linux" },
  { key: "win32 x64 LE", os: "win32", cpu: "x64", build: "x86_64-windows" },
];

export function packageName(platform) {
  return `@bytecodealliance/weval-${platform.os}-${platform.cpu}`;
}

export function exeName(platform) {
  return platform.os === "win32" ? "weval.exe" : "weval";
}
