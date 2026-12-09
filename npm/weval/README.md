# weval

> Prebuilt weval binaries available via npm

See the [weval repository](https://github.com/bytecodealliance/weval) for more details.

## API

```
$ npm install --save @bytecodealliance/weval
```

```js
import { execFile } from "node:child_process";
import getWeval from "@bytecodealliance/weval";

const weval = await getWeval();

execFile(weval, ["weval", "-w", "-i", "program.wasm", "-o", "wevaled.wasm"], (err, stdout) => {
  console.log(stdout);
});
```

The weval binary for each platform is in a separate package, for example
`@bytecodealliance/weval-linux-x64`. This package has those packages as
`optionalDependencies`, and npm installs only the one for your platform. Do not
install with `--omit=optional` or `--no-optional`.
