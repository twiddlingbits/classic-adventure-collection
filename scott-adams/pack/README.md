# ScottFree for Universal Adventure Interface

This engine runs reviewed ScottFree 1.14 text DAT inputs in Node 24 and modern browsers. It uses the built-in `-t` layout of 64 columns by 24 rows, with 11 room rows and 13 scrolling rows. Games are separate. This package contains no historical game data, artwork or game listings.

## Run a game

Install the reviewed local tarball as a direct project dependency. Use the UAI CLI from that project with `uai play /path/to/game.dat --engine scott-free/engine --ansi`. For a game package, set its listing's engine to `scott-free/engine` and entry to the relative path of a reviewed DAT. No file extension is claimed automatically.

The named export `engine` is identical in Node and the browser. A host can use the self-contained `browser/engine.mjs` with an existing UAI player. It compiles the embedded WebAssembly at import time. Use HTTPS or localhost and allow WebAssembly compilation in your site's content security policy. Do not use arbitrary downloads or untrusted saves. Test runs use seed 99. UAI handles Save, Load and Restart. Checkpoints have format 3 and include the current display. Earlier experimental saves are incompatible.

## Build the local candidate

Use Node 24, npm 11, esbuild 0.28.2 and the full [Zig 0.14.1 distribution](https://ziglang.org/download/). Place Zig on PATH or set `ZIG` to its executable. From the collection root with its development dependencies installed, extract the [tracked ScottFree 1.14 source archive](https://github.com/twiddlingbits/original-adventure-collection/blob/main/research/scott-adams/sources/scottfree_1.14.orig.tar.gz), SHA-256 `13117ab3023245a095186ad769c4feffa45c4c3c0e891d9d738bcae87d995ddb`.

```sh
node scott-adams/pack/build.mjs /path/to/scottfree-1.14.orig
node scott-adams/pack/check.mjs /path/to/scott-free-0.1.0-experimental.1.tgz
```

Build output goes into a fresh ignored directory under `.local/scottfree-dist*`. The command prints the archive path and digests. The offline installation check uses the collection's built UAI dependency, Chrome and the original Relay Hut diagnostic fixture. No download or game archive is required by this check.

## Rebuild from the package

The unpacked package includes its source. From `source/`, install the pinned esbuild version with `npm install --ignore-scripts`. Run `node scott-adams/pack/build.mjs`. With the build dependency available, this command works offline. It checks the five upstream files, compiles the modified C engine in a separate folder, bundles it with the adapter and packs a fresh archive. To change the adapter, edit the files in `source/scott-adams/`. The generated driver in `source/generated/trial.c` is included for comparison. The upstream files stay unchanged.

## Notices

ScottFree 1.14 by Alan Cox, copyright 1993–1995 Swansea University Computer Society. See the original notice in `source/upstream/README` and the GPL version 2 or later grant in `source/upstream/ScottCurses.c`. On 2027-01-02 the adapter changed the startup, terminal, input, file handling and safety checks to use direct WebAssembly and UAI. Modified driver sources and generation scripts accompany this build. See `COPYING` for the GNU General Public License version 2 and `THIRD-PARTY-NOTICES.txt` for compiler runtime and C library notices. This software comes without warranty.

Keep the corresponding source, license and notices available with distributed engine bytes, including browser builds. Review release terms separately for each game and host. The package does not grant redistribution rights for any game.
