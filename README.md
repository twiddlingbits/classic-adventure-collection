# Classic Adventure Collection

[Colossal Cave edition guide, build and previous Classic studies](docs/colossal-cave/README.md)

## Edition dates

Set `updated` in the edition’s `listing.json` when its playable source or in-game media changes. Use a calendar date, or just the year or year and month if that is all the evidence supports. For the two original editions use the March 11 and 31, 1977 source dates. Rebuilding, porting the interpreter and repackaging leave them unchanged. Keep the edition identity stable.

## Build from a fresh clone

On Windows x64 use Node.js 24, npm and the Windows copies of curl and tar. From the repository root run these two commands. No npm installation, UAI checkout or GitHub account is required for this step.

```powershell
npm run build:cave
npm run verify:cave
```

The first command downloads about 102 MB on a cold build. It checks the compiler, CPU module and Crowther archive against [pinned hashes](experiments/cave-8086/inputs.mjs), builds both March editions and stages them locally. Later builds reuse verified files in `.local/cave-8086/` and work offline. The second command checks 331 messages and 26 inputs in fresh processes per edition. See [sources and dependencies](experiments/cave-8086/README.md#rebuild-locally).

## Local Colossal Cave playtest

The original March 11 and March 31, 1977 Fortran builds run under an 8086 interpreter. Each edition has a [listing](packages/colossal-cave-1977/games) for the same engine. The engine reads the program, text and prepared initial state through UAI. The DOS integration owns the machine and the terminal owns history.

The terminal and browser use the Universal Adventure Interface (UAI). Until its npm release, these additional steps require read access to the private UAI repository. After the standalone build, place UAI beside this checkout and build it once. If you already have that checkout, skip the clone line.

```powershell
git clone https://github.com/twiddlingbits/universal-adventure-interface.git ../universal-adventure-interface
npm --prefix ../universal-adventure-interface ci --ignore-scripts
npm --prefix ../universal-adventure-interface run build
npm ci --ignore-scripts
npm test
node play.mjs 11
node play.mjs 31
```

Answer `no`, then try `enter`, `get lamp`, `:undo`, `:redo` and `:quit`. The original question is part of the opening text. Saved positions carry the latest output and a compressed machine checkpoint so restoring the question needs no replay. A saved result restored through Undo has no new move or undo flag.

The [26-input regression route](experiments/cave-8086/verify.mjs#L17) was written for the 8086 experiment during interactive testing. It ends after collecting the coins. It covers part of each March edition and makes no claim of solving either game.

## Offline browser playtest

Run `npm run offline` after staging to produce two self-contained files, `.local/offline/march-11.html` and `.local/offline/march-31.html`. Open either directly in Chrome or Edge. The current checkpoint survives reloads within one tab. Undo and Redo start fresh on reload. Restart returns to the instructions question. A browser that blocks session storage can still play without reload recovery.

Run `npm run test:offline` for the real-browser test. It uses Chrome or Edge on Windows. Set `CHROME_PATH` to a compatible executable elsewhere. The test disables the network, restores the one-byte pause, checks the controls and returns all five treasures for each edition. The builds remain local pending distribution review.

The local staging script copies only derived resources from this repository’s experiment and prints checksums. Guest executables, data and CPU code are ignored pending distribution review. The collection has no public release. See [preservation and release requirements](REQUIREMENTS.md).
