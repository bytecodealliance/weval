<div align="center">
  <h1>weval</h1>

  <p>
    <strong>weval Wasm partial evaluator</strong>
  </p>

  <strong>A <a href="https://bytecodealliance.org/">Bytecode Alliance</a> project</strong>

  <p>
    <a href="https://github.com/bytecodealliance/weval/actions?query=workflow%3ACI"><img src="https://github.com/bytecodealliance/weval/workflows/CI/badge.svg" alt="build status" /></a>
    <a href="https://bytecodealliance.zulipchat.com/#narrow/stream/223391-wasm"><img src="https://img.shields.io/badge/zulip-join_chat-brightgreen.svg" alt="zulip chat" /></a>
    <a href="https://docs.rs/weval"><img src="https://docs.rs/weval/badge.svg" alt="Documentation Status" /></a>
  </p>

  <h3>
    <a href="https://github.com/bytecodealliance/weval/blob/main/CONTRIBUTING.md">Contributing</a>
    <span> | </span>
    <a href="https://bytecodealliance.zulipchat.com/#narrow/stream/223391-wasm">Chat</a>
  </h3>
</div>

`weval` partially evaluates WebAssembly snapshots to turn interpreters into
compilers (see [Futamura
projection](https://en.wikipedia.org/wiki/Partial_evaluation#Futamura_projections)
for more).

`weval` binaries are available via releases on this repo or via an [npm
package](https://www.npmjs.com/package/@cfallin/weval).

Usage of weval is like:

```
$ weval weval -w -i program.wasm -o wevaled.wasm
```

which runs Wizer on `program.wasm` to obtain a snapshot, then processes any
weval requests (function specialization requests) in the resulting heap image,
appending the specialized functions and filling in function pointers in
`wevaled.wasm`.

See the API in `include/weval.h` for more.

### Releasing

1. Run the [Create release PR](.github/workflows/create-release-pr.yml)
   workflow from the Actions tab with the version to release (ex. `0.6.0`, or
   `0.6.0-rc.0` for a prerelease). It opens a PR that bumps the version in
   `Cargo.toml`, `Cargo.lock` and `npm/weval/`, and updates `CHANGELOG.md`.
2. Review and merge the PR.

After merging the PR, the resulting commit is tagged, and the release workflow runs,
which creates the relevant GitHub, crates.io and NPM releases.

The npm release is `@bytecodealliance/weval` and one package for each platform
(ex. `@bytecodealliance/weval-linux-x64`) that contains the binary. The
platforms are listed in `npm/weval/platforms.js`.

#### Adding a platform package

The release workflow publishes to npm with trusted publishing, and npm can
configure a trusted publisher only for a package that exists. Thus, before the
first release that includes a new platform package, a maintainer must:

1. Make placeholder packages (version `0.0.0`, with no binary):
   `node npm/build-platform-packages.js --placeholder <out-dir>`
2. Publish the placeholder of each new package:
   `npm publish <out-dir>/weval-<os>-<cpu> --access public`
3. On npmjs.com, add a trusted publisher to each new package, for the
   `bytecodealliance/weval` repository and the `release.yml` workflow.

### Further Details

The theory behind weval is described in the author's blog post
[here](https://cfallin.org/blog/2024/08/28/weval/), covering partial evaluation
and Futamura projections as well as how weval's main transform works.

### Uses

weval is in use to provide ahead-of-time compilation of JavaScript by wevaling
a build of the [SpiderMonkey](https://spidermonkey.dev) interpreter, providing
3-5x speedups over the generic interpreter. Please let us know if you use it
elsewhere!
