# Scott Adams adventures with ScottFree

The [ScottFree WebAssembly player](wasm/README.md) runs reviewed text DAT files through UAI in Node and Chrome. The player uses ScottFree’s 64 × 24 terminal display. See the [TRS-80 screen comparison](../research/scott-adams/trs80-comparison.md) for the 13 overlapping editions. The repository contains two original diagnostic adventures. The [1997 DAT files](../research/scott-adams/sources/README.md) are preserved alongside their checksums and source credits.

## Package and play locally

Use the [engine package guide](pack/README.md) for Node and browser builds. The [local preview helper](preview-project.mjs) checks the archive digest and prepares a private project under .local from the DAT files and the original `0readme.txt`. To use the tracked files, copy them into a temporary directory with the [collection README](https://unbox.ifarchive.org/0d0llaky8n/0readme.txt) and preserve its original bytes. Its command is `node scott-adams/preview-project.mjs <data-directory> <engine-tgz> <sha256>`. Keep the generated directory outside Git.

For [combined local review](../README.md#prepare-the-collection-for-local-review), point `UAI_SCOTTFREE_PACKAGE` at the generated project’s `node_modules/scott-free` directory. The publisher reads each `uai.listings` key from that package. A selector such as `adv01` resolves to `./games/adv01/listing.json`. Put the DAT named by `entry` in the same folder. The name must be a simple filename ending in `.dat`. An optional `cover.webp` goes beside it. Supply accurate IDs, edition names, titles and dates. Keep the standalone input’s `scott-free/engine` identifier. The collection writes `original-adventure-collection/scott-free` into its own listings.

The publisher first checks for `cover.webp` beside the game listing. For the 1997 collection it then looks for `art/<id>.webp` using the listing's game ID. Each of the 17 adventures and the Adventureland sampler has a distinct illustration. The [pirate-island cover](art/cover.webp) remains the fallback for a listing without artwork. See the [collection style guide](../README.md#collection-cover-styles).

Keep the reviewed [engine build](pack/README.md), corresponding source, GPL and notices together. When the interpreter changes, review the [publisher’s pinned files](../publisher/prepare.mjs) before updating their digest. The digest covers each sorted relative path, byte length and contents. It excludes the variable game listings and data. A successful local build grants no redistribution rights.

## Run the tests

Use Node 24 and run `npm ci --ignore-scripts` from the repository root to install the UAI player library and test dependencies from npm. From the collection root, run `npm run test:scott` with Chrome installed.

- [The engine](engine.mjs) accepts the compiled ScottFree module. The [DAT loader](dat.mjs) checks the data before the C interpreter runs. The earlier [JavaScript machine](machine.mjs) and [session](oracle/reference-session.mjs) remain for independent comparisons.
- [Relay Hut](oracle/README.md) checks rule behavior against a separately compiled ScottFree 1.14 reference. It exercises seven routes and restores between Node and Chrome. The [WebAssembly player](wasm/README.md) runs the same fixture through UAI with a browser-local connection and a Node server.
- [Signal Loom](signal-data.mjs) isolates individual rules, including packed instructions, synonyms and room movement. The optional third-party comparison below uses this same data.

Use the [library test instructions](wasm/README.md#test-the-1997-collection) for the historical inputs. The short routes do not cover full solutions, SAGA+ or native save files.

## Optional third-party TypeScript comparison

Use the [collection setup](../README.md#local-colossal-cave-playtest) with Node 24, npm dependencies and Chrome. Obtain only the four TypeScript engine files from [the reviewed revision](https://github.com/EricGrill/scott-adams-interpreter/tree/285b02f0f7ba9d07436148ceabea563c03977f4e/src/engine), preserving the upstream [MIT license](https://github.com/EricGrill/scott-adams-interpreter/blob/285b02f0f7ba9d07436148ceabea563c03977f4e/LICENSE). Keep those files in a separate local directory.

From the repository root, pass the directory containing `parser.ts`, `vm.ts`, `types.ts` and `actions.ts`.

```sh
node scott-adams/oracle/check-external.mjs /path/to/src/engine
```

The runner checks the reviewed hashes before bundling in memory. It runs the same UAI walkthrough in Node and Chrome and transfers checkpoints both ways. No remote game requests are made. The output includes 13 probes, automatic actions and malformed input. Agreement across runtimes can include identical interpreter bugs.
