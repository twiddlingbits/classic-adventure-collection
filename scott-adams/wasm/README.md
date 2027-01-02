# ScottFree 1.14 through WebAssembly

The local UAI player uses the same ScottFree WebAssembly module in Node and Chrome. The [display comparison](../../research/scott-adams/trs80-comparison.md) covers the 1997 collection and 13 games on the TRS-80 Adventure Game Pack. Use only the reviewed local inputs and trusted saves.

## Reproduce the test

Use the [collection setup](../../README.md) with Chrome. Install Zig 0.14.1 or point the environment variable `ZIG` at its executable. This version of `zig cc` invokes Clang 19.1.7. It supplies the WebAssembly linker and C library.

Obtain the [ScottFree 1.14 source archive](https://deb.debian.org/debian/pool/main/s/scottfree/scottfree_1.14.orig.tar.gz) separately and verify the [archive checksum](../oracle/README.md#reproduce-the-independent-observations). The [GitHub mirror](https://github.com/dcsch/scottfree/tree/06e5ce0a064ddf99bb63efad154f7d4d710d5d17) has the same ScottCurses.c. Run from the collection root.

```sh
node scott-adams/wasm/build.mjs /path/to/scottfree-1.14.orig
npm run test:scott:wasm
node scott-adams/wasm/check.mjs --preview
```

Open the loopback URL, choose Begin and try `TAP DIAL`, `N`, `S` or `I`. Bracketed words are diagnostic markers. The preview uses the Node server. The automated test also runs entirely in Chrome with IndexedDB, checks for zero game requests during local play and compares every frame with the server. Its seven routes cover 82 commands and seven opening positions. Seven additional frames check movement, restart, a named save, reconnection, undo, redo and load.

## Test the 1997 collection

For an existing copy of the [1997 shareware release](../../research/scott-adams/README.md#the-1997-shareware-release), point both commands at the directory containing `0readme.txt` and the 18 extracted text DAT files. The [loader](shareware.mjs) verifies a combined SHA-256 over the filenames, lengths and bytes. It never fetches a game. Run these commands after building ScottFree.

```sh
node scott-adams/wasm/check-library.mjs /path/to/collection
node scott-adams/wasm/check.mjs --preview /path/to/collection
```

The first compares Chrome-local and Node-hosted play, including save controls. The second prints a loopback URL for interactive server play. Use Ctrl+C to stop it.

## Screen and session

[createEngine(module)](../engine.mjs) takes a compiled WebAssembly.Module. The session uses UAI's `screen` presentation and returns `view.fixedScreen` with a cursor and literal line input. The [display adapter](screen.mjs) places the room above the divider, scrolls replies below it and accepts input on the last row.

ScottFree's TRS-80 option uses 64 columns and two curses windows of 11 and 13 rows. The bridge retains those internal sizes. The displayed grid follows the 8.5 disk interpreter at 64 × 16, including blank lines. A room longer than 11 rows grows the grid to leave space for play. This is a fallback for crowded rooms. The game controls when to redraw the upper window.

## What changed

The [build script](build.mjs) verifies both upstream input hashes. It generates a disposable driver in `.local/scottfree/`. It replaces command-line startup, file I/O, curses and blocking input. The driver yields at the next prompt and resumes after the automatic rules for that turn. A small [C bridge](bridge.h) exposes the saved fields and a variable number of object locations. [The terminal adapter](shim.h) captures the upper and lower windows and supplies deterministic test randomness. The original parser, movement, conditions, action dispatch and lamp pass run in C. The script also adjusts wrapping and inventory layout, bounds buffers and corrects format arguments, zero-treasure scoring and a missing integer return.

The [UAI session](session.mjs) creates a fresh instance for each operation, restoring fields and the last upper window. This avoids replaying earlier commands. Asking the interpreter to redraw the room on restore changed the visible room during the darkness test. Preserving the displayed window fixed that discrepancy. Checkpoints include the game ID, edition and data digest, interpreter state, current room display and visible scrollback. The test starts with seed 99 for reproducibility. The 1997 Buckaroo Banzai conversion has an offstage item in slot 50 beyond its 35 rooms. Only that exact digest accepts the extra location.

ScottFree 1.14 is licensed under GPL version 2 or later per the upstream C header. This repository contains the build adapter and tests only. The original code, generated source and WebAssembly binary remain outside Git. Review the applicable source, license and notice obligations before distributing a combined build. Game permissions are separate. This local harness does not import native saves or support arbitrary data.
