# Scott Adams interpreter evaluation

This directory contains two small original test adventures and no Adventure International game files. The [research](../research/scott-adams/README.md) tracks edition origins and results. The [independent assessment](../research/scott-adams/engine-assessment.md) compares the approaches.

## Run the tests

Use Node 24, the built UAI sibling checkout and the collection’s npm dependencies. From the collection root, run `npm run test:scott` with Chrome installed.

- [The DAT loader](dat.mjs) validates the text format. [The machine](machine.mjs) evaluates the rules. [The engine](engine.mjs) provides the UAI session and binds snapshots to the edition and game bytes. Text DAT here requires complete UTF-8 input including the footer. Binary, SAGA+ and native save formats are outside the prototype.
- [Relay Hut](oracle/README.md) checks rule behavior against a separately compiled ScottFree 1.14 reference. It exercises seven routes and restores between Node and Chrome. The [direct WebAssembly experiment](wasm/README.md) runs the same fixture through UAI with a browser-local connection and a Node server.
- [Signal Loom](signal-data.mjs) isolates individual rules, including packed instructions, synonyms and room movement. The optional third-party comparison below uses this same data.

These tests do not establish exact TRS-80 presentation or compatibility with any historical title. Game turns, random state and prompts should be compared against a matching edition before adding a listing.

## Run the comparison

Use the [collection setup](../README.md) with Node 24, the built UAI sibling package, npm dependencies and Chrome. Obtain only the four TypeScript engine files from [the reviewed revision](https://github.com/EricGrill/scott-adams-interpreter/tree/285b02f0f7ba9d07436148ceabea563c03977f4e/src/engine), preserving the upstream [MIT license](https://github.com/EricGrill/scott-adams-interpreter/blob/285b02f0f7ba9d07436148ceabea563c03977f4e/LICENSE). Keep those files in a separate local directory.

From the repository root, pass the directory containing `parser.ts`, `vm.ts`, `types.ts` and `actions.ts`.

```sh
node scott-adams/compare.mjs /path/to/src/engine
```

The runner checks the reviewed hashes before bundling in memory. It runs the same UAI walkthrough in Node and Chrome and transfers checkpoints both ways. No remote game requests are made. The output includes 13 probes, automatic actions and malformed input. Agreement across runtimes can include identical interpreter bugs.
