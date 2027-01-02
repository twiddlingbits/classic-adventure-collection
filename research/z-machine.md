# Infocom and the Z-machine

[Play locally](../infocom/README.md) · [Story files, revisions and credits](infocom/sources/README.md) · [Regression routes with spoilers](../infocom/walks.mjs)

## What we run

Infocom wrote these adventures in ZIL. Its compiler produced a story file containing bytecode and game data for a virtual computer called the Z-machine. The game supplies the parser and rules. A modern interpreter can execute those same instructions.

The TRS-80 ports emulate a Z80, and the Cave builds run 8086 programs compiled from Fortran. ScottFree interprets adventure databases. Here the preserved program already targets the machine we need. The three [MIT-licensed repositories](https://opensource.microsoft.com/blog/2025/11/20/preserving-code-that-shaped-generations-zork-i-ii-and-iii-go-open-source/) include compiled stories with valid checksums. The collection uses them directly. Recompiling ZIL with [ZILF](https://zilf.io/) is an option for source research and may produce a different build.

## Interpreter decision

| Candidate | Assessment for this host |
| --- | --- |
| [Christopher Schweda’s @frotzinc/zmachine](https://github.com/cschweda/frotzlens/tree/main/packages/zmachine) 0.2.0 | Selected. The MIT-licensed JavaScript core pauses at input and file requests, has a per-run instruction budget, exposes direct machine snapshots with random state, and works in Node and in a browser without dynamic code generation. |
| [Jeff Nyman’s Quendor](https://github.com/jeffnyman/quendor) 0.3.0 | Independent V3 transcript check. It also runs in both environments. Its V1–5 range includes early formats outside the chosen core. Only the test suite imports it. |
| [Daniel Lockard’s zmachine](https://github.com/daniellockard/zmachine) 0.3.0 | The primary input API awaits an I/O adapter and normal random draws use Math.random. Directly resuming a pending prompt with its random stream would need additional work. |
| [Parchment](https://github.com/curiousdannii/parchment) and [ZVM](https://github.com/curiousdannii/ifvms.js) | Useful browser references. We already have UAI hosts. A separate browser player would duplicate their input and save handling. |

The independent design review identified two implementation hazards. A Node Buffer slice can alias the original story. Copying the input to a fresh Uint8Array before constructing the machine preserves restart and verification. Keeping every lower-window run in every checkpoint would repeatedly save the whole transcript. Drain that output at the prompt and let the host retain history.

## Responsibilities

1. [The edition list](../infocom/library.mjs) binds a selector to one verified file, build date, edition and original publication year. Only the trilogy enters the package. The CLI also accepts a local file.
2. [The UAI adapter](../infocom/engine.mjs) reads the entry via GameSource and runs to a line, key, timer, disk request or quit. It passes player input to the original parser. It bounds each burst and the number of consecutive disk operations. Native save instructions use a Quetzal slot.
3. [The checkpoint codec](../infocom/position.mjs) retains dynamic memory, call frames, input request, random state, windows, native undo and disk data, and the last reply. It encodes typed arrays for JSON and compresses the result. Check the format, game, edition and SHA-256 of the story. Load into a fresh machine and replace the active state only after validation. Reconstruct the pending prompt without executing another instruction.
4. [The publisher](../infocom/build.mjs) bundles the interpreter once. Both export conditions reach the same portable JavaScript. The UAI terminal, browser and walkthrough runner keep their own controls. The [local preview](../infocom/preview.mjs) serves static resources on loopback and the [browser](../infocom/browser.mjs) uses UAI’s IndexedDB player. No UAI changes are required.

## Test evidence and limits

- The same 59 UAI steps ran in Node and Chrome, including entering the house, reaching the cellar, dying at the bridge, visiting the cliff, save, restore, undo, redo, quit and restart. A death can leave the story waiting for input. Only a VM quit ends the session.
- Compared the lower-window text at 26 prompts with Quendor, including the three openings. Apart from separating the final prompt and trimming boundary whitespace, all matched. The [comparison](../infocom/parity.test.mjs) avoids random events.
- Verified cold checkpoints in both directions between Node and Chrome, original SAVE and RESTORE, random continuation, a timed single-key test story, rejection of damaged and wrong-edition positions, browser reload, offline input, and page widths of 390 and 1280 pixels. These routes cover portions of each game. Full winning solutions remain untested.
- The [IF Archive](https://ifarchive.org/indexes/if-archive/infocom/demos/) provided eight additional local test files. Mini-Zork I, the 1984 Zork demo, four first-sampler builds, the second sampler and Zork: The Undiscovered Underground passed 20 short routes per runtime. These include samples of Planetfall, Infidel, Zork I, Trinity and Leather Goddesses of Phobos, a Witness transcript and tutorials. These materials are excluded from distribution.
- [The Infocom Catalog](https://eblong.com/infocom/) distinguishes the open trilogy from the wider proprietary collection. A listing in an archive alone is insufficient for inclusion. Bring a permitted copy to test additional stories. No full commercial game beyond the trilogy was verified.
- The V3 status line shows location and score/moves or time. Text from a split upper window appears at input boundaries. The transcript does not reproduce all styling, transient effects, graphics, sound or mouse interaction. V4 and V8 are supported by the core but have no title-level test here. The V5 promotional test and timed-key fixture do not establish compatibility with every later game. A timed game needs a host that delivers timeouts. Graphical V6 games such as Zork Zero require another approach.

## What about The Hitchhiker’s Guide to the Galaxy?

[IFDB](https://ifdb.org/viewgame?id=ouv80gvsl32xlion) identifies the story used by the BBC as release 59. Its serial is 851108 and it uses V3. The text program is a candidate for local compatibility testing with an authorized file. The BBC presentation and illustrations are separate. Free play on another site does not establish permission to distribute the story or its artwork here. This edition has not been tested or included.

## Publication checklist

Review covers, test results, notices and the new archive version. Register `original-adventure-collection/z-machine` as an Original engine in the catalog and approve the exact export and its resources in Take a Lantern before making a release discoverable. The npm UAI runtime can open the installed collection by selector or a raw file locally.
