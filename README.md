# Original Adventure Collection

Play the [Zork trilogy](infocom/README.md), 17 Scott Adams adventures and one sampler, and two editions of [Colossal Cave Adventure](research/colossal-cave/README.md) through the Universal Adventure Interface (UAI).

| Directory | Purpose |
| --- | --- |
| [colossal-cave](colossal-cave/) | Playable editions, build tools, offline player and regression tests |
| [scott-adams](scott-adams/) | ScottFree WebAssembly player, TRS-80 screen adapter and interpreter checks |
| [infocom](infocom/) | Z-machine adapter, local browser player and interpreter comparisons |
| [publisher](publisher/) | Builds one game package with all three engines, their listings and credits |
| [research](research/README.md) | Edition history, sources, walkthroughs and [Scott Adams interpreter research](research/scott-adams/README.md) |

With Node.js 24 or newer, run `npm ci --ignore-scripts` and then `node play.mjs zork1 --ansi`. Substitute `zork2` or `zork3`, or use `--web` for a browser. The [Z-machine notes](research/z-machine.md) explain the design and compatibility checks.

Each engine declares its display name once in the package's `uai.engines` object, keyed by the exact export (`./cave`, `./scott-free` or `./z-machine`). Readers can display these names without loading an interpreter.

## Sources and credits

- **Infocom.** [Zork I, II and III](research/infocom/sources/README.md) run from the compiled stories in the MIT-licensed releases. Christopher Schweda wrote the [Z-machine interpreter](https://github.com/cschweda/frotzlens/tree/main/packages/zmachine).
- **Colossal Cave Adventure.** [Will Crowther’s 1977 Fortran and the 350-point expansion with Don Woods](research/colossal-cave/sources/README.md) come from the [Interactive Fiction Archive](https://www.ifarchive.org/indexes/if-archive/games/source/).
- **Scott Adams and Adventure International.** [The 18 game databases](research/scott-adams/sources/README.md) come from Paul David Doherty’s [1997 conversions](https://www.ifarchive.org/indexes/if-archive/scott-adams/games/scottfree/).
- **ScottFree.** The [original ScottFree 1.14 source](research/scott-adams/sources/README.md#scottfree-114) by Alan Cox comes from [Debian’s upstream archive](https://deb.debian.org/debian/pool/main/s/scottfree/). Our [WebAssembly build and curses adapter](scott-adams/wasm/README.md) work on a separate copy.

The source directories include per-file SHA-256 checksums. See the [research index](research/README.md) for edition history, comparisons and source notices.

## Edition dates

For Scott Adams games, `originalPublishedYear` gives the [original publication year](research/scott-adams/README.md#original-publication-years). The shareware collection keeps `updated` set to `1997`.

Set `updated` in the edition’s `listing.json` when its playable source or in-game media changes. Use a calendar date, or just the year or year and month if that is all the evidence supports. Use March 31, 1977 for [Will Crowther’s unscored original](colossal-cave/package/games/march-31/listing.json) and 1977 for [the 350-point expansion by Will Crowther and Don Woods](colossal-cave/package/games/woods-350/listing.json). Rebuilding, porting the interpreter and repackaging leave them unchanged. Keep the edition identity stable.

## Build from a fresh clone

On Windows x64 use Node.js 24, npm, Python 3.11 or later on PATH as `python`, and the Windows copies of curl and tar. From the repository root run these two commands. No npm installation, UAI checkout or GitHub account is required for this step.

```powershell
npm run build:cave
npm run verify:cave
```

The first command downloads about 102 MB on a cold build. It checks the compiler, CPU module and both PDP-10 archives against [pinned hashes](colossal-cave/cave-8086/inputs.mjs), builds the original and the 350-point expansion and stages them locally. Later builds reuse verified files in `.local/cave-8086/` and work offline. The second command compares 26 fresh-process restores per edition, checks the original’s 331 messages and verifies the expansion’s full 350/350 transcript against a [native Fortran reference](colossal-cave/woods-350/README.md). See [sources and dependencies](colossal-cave/cave-8086/README.md#rebuild-locally).

## Prepare the collection for local review

Build the two Cave editions as described above. Use Node.js 24, npm 11 and a reviewed local ScottFree package with its own game listings. See [preparing the ScottFree input](scott-adams/README.md#package-and-play-locally). Keep the prepared input package outside Git. The verified DAT files are available in the [research collection](research/scott-adams/sources/README.md).

```powershell
npm ci --ignore-scripts
$env:UAI_SCOTTFREE_PACKAGE = 'C:\path\to\review\node_modules\scott-free'
npm run release:prepare
```

The environment variable points to the unpacked package directory. For repeated builds, put its absolute path on one line in the ignored file `.local/scott-free-package.path`, or supply the package under `.local/scott-free-package/`. The environment variable takes precedence. Preparation stops if the required inputs are missing.

The [collection packer](publisher/prepare.mjs) stages one `original-adventure-collection` package in `dist/package/` and creates `dist/original-adventure-collection-<version>.tgz`. It uses the verified local Cave builds and the supplied ScottFree package offline. If the inputs change, move the previous review aside before rebuilding. It never overwrites a different archive for the same version.

| Export | Game selectors | Files for each game |
| --- | --- | --- |
| `original-adventure-collection/z-machine` | `zork1`, `zork2`, `zork3` | Listing, cover and the exact reviewed `.z3` story |
| `original-adventure-collection/cave` | `march-31`, `woods-350` | Listing, cover, `cave.exe`, `text.dat`, `opening.json` |
| `original-adventure-collection/scott-free` | Every key in the supplied package’s `uai.listings` | Listing, the named DAT file and a companion `cover.webp` for the game |

The collection keeps each game’s selector, ID, edition, date and entry filename. Use the new export IDs for host approvals. A host that stores journeys by export may need to map earlier keys. The packer checks the reviewed ScottFree engine, source and notices together, then exercises each edition with the Node.js and browser engines. See [runtime and rebuild instructions](publisher/README.md).

From a clean commit with development dependencies installed, run `npm run release` for the local archive, listing review and checksums. Check the output against the [distribution requirements](REQUIREMENTS.md#6-distribution-and-verification). After approval, push the exact reviewed commit to the default branch. Only then use `npm run release -- --draft` to create a draft tagged `v<version>`. Review the files and notices in [GitHub Releases](https://github.com/twiddlingbits/original-adventure-collection/releases) and publish manually. The [catalog](https://github.com/twiddlingbits/universal-adventure-catalog#publish-a-game) follows the latest published release. Check the resolved tag, checksum and full listing set. Take a Lantern approves executable changes separately.

## Local Colossal Cave playtest

Both Fortran builds run under an 8086 interpreter. Each edition has a [listing](colossal-cave/package/games) for the same engine. The engine reads the program, text and prepared initial state through UAI. The DOS integration owns the machine and the terminal owns history.

The tests and local players use `universal-adventure-interface` from npm. The development dependency tracks `latest`. The lockfile selects the exact version for `npm ci`, including the CLI used by npm scripts. After the standalone build, run the following in this checkout.

```powershell
npm ci --ignore-scripts
npm test
node play.mjs 31
node play.mjs 350
```

To adopt a newer UAI version, run `npm update universal-adventure-interface --ignore-scripts` and repeat the tests. The [publisher smoke test](.github/workflows/publisher.yml) runs the original diagnostic fixtures and UAI controls without external game files.

Answer `no`, then try `enter`, `get lamp`, `:undo`, `:redo` and `:quit`. The original question is part of the opening text. Saved positions carry the latest output and a compressed machine checkpoint so restoring the question needs no replay. A saved result restored through Undo has no new move or undo flag.

The [26-input regression route](colossal-cave/cave-8086/verify.mjs#L17) was written for the 8086 experiment during interactive testing. It ends after collecting the coins. The original has no score. For the expansion, the [346-input walkthrough](research/colossal-cave/routes/woods-350.txt) reaches Adventurer Grandmaster in 344 counted turns.

## Offline browser playtest

Run `npm run offline` after staging to produce two self-contained files, `.local/offline/march-31.html` and `.local/offline/woods-350.html`. Open either directly in Chrome or Edge. The current checkpoint survives reloads within one tab. Undo and Redo start fresh on reload. Restart returns to the instructions question. A browser that blocks session storage can still play without reload recovery.

Run `npm run test:offline` for the real-browser test. It uses Chrome or Edge on Windows. Set `CHROME_PATH` to a compatible executable elsewhere. The test disables the network, checks the original’s one-byte pause and five treasures, then plays through the expansion to 350/350 and reloads the ending.

The staging script copies the playable resources and prints checksums. Keep the guest executables, generated data and CPU code out of Git. See the [Node and browser builds and component notices](research/colossal-cave/distribution.md) and the [preservation and release requirements](REQUIREMENTS.md).

## Cover illustration

Both editions use the same newly generated black-and-white illustration of the opening scene. A forest road ends at a small brick building beside a stream. This is modern catalog artwork created for Take a Lantern in 2027. The historical programs and their text are unchanged. Each listing has its own companion `cover.webp`.

### Collection cover styles

**Infocom scratchboard.** Use the [three Zork covers](infocom/art/) as a starting point. Choose a scene a player would recognize, like the mailbox outside the white house in Zork I or the lantern at the foot of the stairs in Zork III. Give it the atmosphere of an early fantasy adventure. Bold cuts of ivory against deep black shadows should carry the image at card size. Use fine carved lines and restrained gray stippling for texture.

Try a prompt like “Create an original black-and-ivory scratchboard engraving of [scene from the game]. Give the main subject a clear silhouette against deep shadows. Use bold carved lines and sparse gray stippling. Compose a 16:9 landscape without lettering, titles, logos or borders.”

The Zork covers are new AI-generated illustrations for this collection. The original story files and in-game text are unchanged.

**Cave Fine Engraving:** depict an identifiable location in detailed black-and-white pen and ink, with fine crosshatching and the character of an old exploration journal. Both Cave editions share the opening-scene cover. Example prompt: “Illustrate [verified scene] as a landscape black-ink engraving on light paper, with fine crosshatching and readable focal shapes. No text, logos, UI or invented story details.”

**Scott Adams Storybook Gray Wash:** each of the 18 listings has its own [game illustration](scott-adams/art/). These modern, AI-generated illustrations were created for Take a Lantern in 2027. The style uses playful, rounded storybook forms, soft gray ink washes and restrained detail. Example prompt: “Illustrate [verified adventure scene] in a vintage monochrome storybook style, with expressive forms and soft gray ink washes, composed to read at thumbnail size. No lettering, logos, UI or invented game details.”

For all three styles, compose a 16:9 landscape, preferably at least 1600 × 900. Keep important features away from the edges. For current Take a Lantern cards, export `cover.webp` at 768 × 432 and at most 200 KB. Check that the scene still reads at card size.

Record the source of each illustration and check permission to use it. Keep useful prompts or references when they help future work. Preserve existing historical artwork when appropriate.

Aim for an inviting, accurate, spoiler-free description in about 15–30 words. Use more or fewer if the story calls for it. Leave out details already shown on the card.
