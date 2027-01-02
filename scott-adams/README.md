# Scott Adams adventures with ScottFree

The [ScottFree WebAssembly player](wasm/README.md) runs reviewed text DAT files through UAI in Node and Chrome. The player uses ScottFree’s 64 × 24 terminal display. See the [TRS-80 screen comparison](../research/scott-adams/trs80-comparison.md) for the 13 overlapping editions. The repository contains two original diagnostic adventures. All historical game files stay outside Git.

## Package and play locally

Use the [engine package guide](pack/README.md) for Node and browser builds. The [local preview helper](preview-project.mjs) checks the archive digest and prepares a private project under .local from separately supplied DAT files. Its command is `node scott-adams/preview-project.mjs <data-directory> <engine-tgz> <sha256>`. Keep the generated directory out of releases.

## Run the tests

Use Node 24, the built UAI sibling checkout and the collection’s npm dependencies. From the collection root, run `npm run test:scott` with Chrome installed.

- [The engine](engine.mjs) accepts the compiled ScottFree module. The [DAT loader](dat.mjs) checks the data before the C interpreter runs. The earlier [JavaScript machine](machine.mjs) and [session](comparison.mjs) remain for independent comparisons.
- [Relay Hut](oracle/README.md) checks rule behavior against a separately compiled ScottFree 1.14 reference. It exercises seven routes and restores between Node and Chrome. The [WebAssembly player](wasm/README.md) runs the same fixture through UAI with a browser-local connection and a Node server.
- [Signal Loom](signal-data.mjs) isolates individual rules, including packed instructions, synonyms and room movement. The optional third-party comparison below uses this same data.

Use the [library test instructions](wasm/README.md#test-the-1997-collection) for the historical inputs. The short routes do not cover full solutions, SAGA+ or native save files.

## Optional third-party TypeScript comparison

Use the [collection setup](../README.md) with Node 24, the built UAI sibling package, npm dependencies and Chrome. Obtain only the four TypeScript engine files from [the reviewed revision](https://github.com/EricGrill/scott-adams-interpreter/tree/285b02f0f7ba9d07436148ceabea563c03977f4e/src/engine), preserving the upstream [MIT license](https://github.com/EricGrill/scott-adams-interpreter/blob/285b02f0f7ba9d07436148ceabea563c03977f4e/LICENSE). Keep those files in a separate local directory.

From the repository root, pass the directory containing `parser.ts`, `vm.ts`, `types.ts` and `actions.ts`.

```sh
node scott-adams/compare.mjs /path/to/src/engine
```

The runner checks the reviewed hashes before bundling in memory. It runs the same UAI walkthrough in Node and Chrome and transfers checkpoints both ways. No remote game requests are made. The output includes 13 probes, automatic actions and malformed input. Agreement across runtimes can include identical interpreter bugs.
