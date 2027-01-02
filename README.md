# Original Adventure Collection

The collection currently runs two editions of [Colossal Cave Adventure](research/colossal-cave/README.md) through the Universal Adventure Interface (UAI). Start with the March 31, 1977 original or the Crowther and Woods 350-point expansion.

| Directory | Purpose |
| --- | --- |
| [colossal-cave](colossal-cave/) | Playable editions, build tools, offline player and regression tests |
| [scott-adams](scott-adams/) | ScottFree WebAssembly player, TRS-80 screen adapter and interpreter checks |
| [research](research/README.md) | Edition history, sources, walkthroughs and [Scott Adams interpreter research](research/scott-adams/README.md) |

The next planned family is Infocom. The [Z-machine notes](research/z-machine.md) cover the available interpreters.

## Edition dates

Set `updated` in the edition’s `listing.json` when its playable source or in-game media changes. Use a calendar date, or just the year or year and month if that is all the evidence supports. Use March 31, 1977 for [Will Crowther’s unscored original](colossal-cave/package/games/march-31/listing.json) and 1977 for [the 350-point expansion by Will Crowther and Don Woods](colossal-cave/package/games/woods-350/listing.json). Rebuilding, porting the interpreter and repackaging leave them unchanged. Keep the edition identity stable.

## Build from a fresh clone

On Windows x64 use Node.js 24, npm, Python 3.11 or later on PATH as `python`, and the Windows copies of curl and tar. From the repository root run these two commands. No npm installation, UAI checkout or GitHub account is required for this step.

```powershell
npm run build:cave
npm run verify:cave
```

The first command downloads about 102 MB on a cold build. It checks the compiler, CPU module and both PDP-10 archives against [pinned hashes](colossal-cave/cave-8086/inputs.mjs), builds the original and the 350-point expansion and stages them locally. Later builds reuse verified files in `.local/cave-8086/` and work offline. The second command compares 26 fresh-process restores per edition, checks the original’s 331 messages and verifies the expansion’s full 350/350 transcript against a [native Fortran reference](colossal-cave/woods-350/README.md). See [sources and dependencies](colossal-cave/cave-8086/README.md#rebuild-locally).

## Prepare a Colossal Cave release

Use Node.js 24 and npm 11. The reviewed builds used npm 11.16.0. Run `npm run build:cave` first on Windows x64 to populate the local build directory. Refresh it when the pinned inputs or Fortran build steps change. Then run these commands from the repository root.

```sh
npm ci --ignore-scripts
npm run release:prepare
```

Preparation works offline with the build outputs and dependencies in place. It stages both editions, rebuilds the browser engine, repeats the standalone checks and tests checkpoint transfers between Node.js and browser builds. It writes `dist/colossal-cave-1977-<version>.tgz` from the [Cave package](colossal-cave/package/package.json). Only the [17 approved runtime files](research/colossal-cave/distribution.md#node-and-browser-builds) enter the archive. The checks stop if a different archive already occupies that filename.

For a new release, update the version in the Cave package and engine, refresh the root lockfile and review the [component notices](THIRD-PARTY-NOTICES.txt). Commit the reviewed source changes. Install the UAI CLI through npm on your PATH and start from a clean checkout.

```sh
npm run release
```

UAI runs the preparation checks, verifies the package and both listings and writes checksums and catalog information to `dist/`. Review the local files. After pushing that exact commit, run `npm run release -- --draft` to create a GitHub draft tagged `colossal-cave-1977-v<version>`. Check the archive, notices and checksums in [Releases](https://github.com/twiddlingbits/original-adventure-collection/releases) before manually publishing. The [catalog](https://github.com/twiddlingbits/universal-adventure-catalog/blob/main/docs/publishing.md) tracks the latest published release of this package. Check the resolved tag, archive and checksum against your reviewed download. All entries in `uai.listings` are included. Take a Lantern approves executable changes separately.

## Local Colossal Cave playtest

Both Fortran builds run under an 8086 interpreter. Each edition has a [listing](colossal-cave/package/games) for the same engine. The engine reads the program, text and prepared initial state through UAI. The DOS integration owns the machine and the terminal owns history.

For the full development test suite and local players, this checkout uses a sibling UAI development build. After the standalone build, place UAI beside this checkout and build it once. If you already have that checkout, skip the clone line.

```powershell
git clone https://github.com/twiddlingbits/universal-adventure-interface.git ../universal-adventure-interface
npm --prefix ../universal-adventure-interface ci --ignore-scripts
npm --prefix ../universal-adventure-interface run build
npm ci --ignore-scripts
npm test
node play.mjs 31
node play.mjs 350
```

Answer `no`, then try `enter`, `get lamp`, `:undo`, `:redo` and `:quit`. The original question is part of the opening text. Saved positions carry the latest output and a compressed machine checkpoint so restoring the question needs no replay. A saved result restored through Undo has no new move or undo flag.

The [26-input regression route](colossal-cave/cave-8086/verify.mjs#L17) was written for the 8086 experiment during interactive testing. It ends after collecting the coins. The original has no score. For the expansion, the [346-input walkthrough](research/colossal-cave/routes/woods-350.txt) reaches Adventurer Grandmaster in 344 counted turns.

## Offline browser playtest

Run `npm run offline` after staging to produce two self-contained files, `.local/offline/march-31.html` and `.local/offline/woods-350.html`. Open either directly in Chrome or Edge. The current checkpoint survives reloads within one tab. Undo and Redo start fresh on reload. Restart returns to the instructions question. A browser that blocks session storage can still play without reload recovery.

Run `npm run test:offline` for the real-browser test. It uses Chrome or Edge on Windows. Set `CHROME_PATH` to a compatible executable elsewhere. The test disables the network, checks the original’s one-byte pause and five treasures, then plays through the expansion to 350/350 and reloads the ending.

The staging script copies the playable resources and prints checksums. Keep the guest executables, data and CPU code out of Git. See the [Node and browser builds and component notices](research/colossal-cave/distribution.md) and the [preservation and release requirements](REQUIREMENTS.md).

## Cover illustration

Both editions use the same newly generated black-and-white illustration of the opening scene. A forest road ends at a small brick building beside a stream. This is modern catalog artwork created for Take a Lantern in 2027. The historical programs and their text are unchanged. Each listing has its own companion `cover.webp`.
