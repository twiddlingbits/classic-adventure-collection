# Colossal Cave package contents and notices

See [input URLs and checksums](../../colossal-cave/cave-8086/inputs.mjs) and [build notes](../../colossal-cave/cave-8086/README.md) to reproduce the package. The credits below identify each component and the terms found in the source archives.

## Credits and evidence

- **March 31, 1977** uses Will Crowther’s Fortran and text from `adv_crowther.zip`. **Woods 350** uses the Crowther and Don Woods expansion from `adv350-pdp10.tar.gz`. Both came from the [Interactive Fiction Archive](https://www.ifarchive.org/indexes/if-archive/games/source/). The reviewed archives contain no separate license files. The [later Open Adventure permission](https://www.catb.org/~esr/open-adventure/history.html) concerns version 2.5. We do not apply it to these earlier files.
- **Processor** uses Dao Hai Nam’s [CPU8086.js](https://github.com/daohainam/emulator-8086-js/blob/e2a2a8d256da9da899f3023e8f36fc6edeaa95bb/src/CPU8086.js) unchanged, renamed to `cpu8086.mjs`. The reviewed tree has no license file and the [upstream package](https://github.com/daohainam/emulator-8086-js/blob/e2a2a8d256da9da899f3023e8f36fc6edeaa95bb/package.json) is private. We found no explicit upstream redistribution terms for this file.
- **Compiler and runtime** use [Open Watcom F77](https://github.com/open-watcom/open-watcom-v2/releases/tag/2026-12-05-Build). Both linker maps identify `flibl.lib`, `mathl.lib` and `clibl.lib`. The compiler and standalone libraries stay outside the game package. The programs include linked runtime code. Preserve the [Open Watcom license](https://github.com/open-watcom/open-watcom-v2/blob/master/license.txt) and review the exact build’s `license.txt` when preparing notices.
- **Illustration** uses the modern opening-scene artwork created for Take a Lantern. Both editions use the same cover.

## Node and browser builds

After staging both games, run `npm test` to build the browser export and verify that each engine can restore checkpoints from the other build. Use [the local collection workflow](../../README.md#prepare-the-collection-for-local-review) for combined testing. The `npm run pack:game` alias runs `npm run release:prepare` and produces the local archive in `dist/`. Both environments use `colossal-cave-1977/engine` for the standalone tests and `original-adventure-collection/cave` for the combined package. The host supplies each edition's executable, text data and opening checkpoint through `GameSource`. The engine runs the same DOS code in both environments.

For a real browser comparison, install the tarball and Universal Adventure Interface directly in a clean project with Chrome and `playwright-core`. Use the UAI walkthrough runner with the arguments `colossal-cave-1977 march-31 cave.json text.dat opening.json`, then `colossal-cave-1977 woods-350 woods-350.json text.dat opening.json`. The runner and JSON files are in the UAI package under `examples/walkthroughs/`. Run from the project root and include that path when naming the JSON file.

The standalone Cave package contains 17 files. In the combined archive its runtime lives under `cave/` and the collection supplies a shared manifest. Each edition supplies a listing, cover, DOS executable, text data and opening checkpoint. The other seven files are the package manifest, engine, DOS adapter, two codecs, CPU module and standalone browser module. The engine export uses `browser/engine.mjs` in a browser build and `engine.mjs` by default. The browser file includes the CPU attribution and the notices for Buffer, base64-js, ieee754, fflate and Noble Hashes. Keep those notices when rebundling. No saved games or installation scripts are included.

## Rechecking a build

Verify all four input digests before building. Compare the library lists under “Libraries Used” in both `cave.map` files. Confirm the packaged CPU matches the pinned source and that each edition contains its own executable, text, opening checkpoint, cover and listing. Run the [replay checks](README.md) and test restoring a checkpoint in a fresh process. Check the [release notices](../../THIRD-PARTY-NOTICES.txt) against the browser bundle’s attribution and dependency licenses and the reviewed compiler’s license text. Include the notice file with the archive as a separate release asset.

If a future build needs a different processor, the least disruptive option is to obtain explicit terms for the exact file. A replacement such as [PCjs](https://github.com/jeffpar/pcjs/blob/master/LICENSE.txt) would require adapting register, memory and interrupt handling, regenerating the opening states and verifying replay and saved games again. No replacement is included here.
