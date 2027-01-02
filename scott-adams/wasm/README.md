# ScottFree 1.14 through WebAssembly

This experiment runs **Relay Hut**, an original diagnostic adventure, in the same WebAssembly module on the UAI server and in a browser. It is deliberately limited to one trusted fixture. Do not open external DAT files or load untrusted checkpoints with this harness.

## Reproduce the test

Use the [collection setup](../../README.md) with Chrome. Install Zig 0.14.1 or point the environment variable `ZIG` at its executable. This version of `zig cc` invokes Clang 19.1.7. It supplies the WebAssembly linker and C library.

Obtain the [ScottFree 1.14 source archive](https://deb.debian.org/debian/pool/main/s/scottfree/scottfree_1.14.orig.tar.gz) separately and verify the [archive checksum](../oracle/README.md#reproduce-the-independent-observations). The [GitHub mirror](https://github.com/dcsch/scottfree/tree/06e5ce0a064ddf99bb63efad154f7d4d710d5d17) has the same ScottCurses.c. Run from the collection root.

```sh
node scott-adams/wasm/build.mjs /path/to/scottfree-1.14.orig
npm run test:scott:wasm
node scott-adams/wasm/check.mjs --preview
```

Open the loopback URL, choose Begin and try `TAP DIAL`, `N`, `S` or `I`. Bracketed words are diagnostic markers. The preview uses the Node server. The automated test also runs entirely in Chrome with IndexedDB, checks for zero game requests during local play and compares every frame with the server. Its seven routes cover 82 commands and seven opening positions. Seven additional frames check movement, restart, a named save, reconnection, undo, redo and load.

## What changed

The [build script](build.mjs) verifies both upstream input hashes. It generates a disposable driver in `.local/scottfree/`. It replaces command-line startup, file I/O, curses and blocking input. The driver yields at the next prompt and resumes after the automatic rules for that turn. A small [C bridge](bridge.h) exposes the fixture’s fields, including its ten object locations. [The terminal adapter](shim.h) captures the upper and lower windows and supplies deterministic test randomness. The original parser, movement, conditions, action dispatch and lamp pass run in C. The script also corrects a format argument, literal text formatting and a missing integer return for the compiler.

The [UAI session](session.mjs) creates a fresh instance for each operation, restoring fields and the last upper window. This avoids replaying earlier commands. Asking the interpreter to redraw the room on restore changed the visible room during the darkness test. Preserving the displayed window fixed that discrepancy. The test uses a synthetic seed and recognizes unknown input from driver text. Those details need a stable interface before general use.

ScottFree 1.14 is licensed under GPL version 2 or later per the upstream C header. This repository contains the build adapter and tests only. The original code, generated source and WebAssembly binary remain outside Git. Review the applicable source, license and notice obligations before distributing a combined build. Game permissions are separate. This experiment establishes neither native TRS-80 fidelity nor support for arbitrary data or save files.
