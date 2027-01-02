# Scott Adams and Adventure International

## Current player

We selected ScottFree 1.14 compiled to WebAssembly. See the [playtest and TRS-80 comparison](trs80-comparison.md) for the input versions, measured differences and scope. The JavaScript VM remains a diagnostic reference.

## Game files and interpreter source

The [game databases](sources/README.md) and [ScottFree source archive](sources/README.md#scottfree-114) are in Git with their credits and checksums. The [collection release](https://github.com/twiddlingbits/original-adventure-collection/releases/latest) includes the converted games and the source for the independent player. Download the attached package and inspect `package/scott-free/` inside it. The attached package includes the generated C used for that release.

| Path in the package | Contents |
| --- | --- |
| `games/<id>/<id>.dat` | The vocabulary, actions, locations, objects and messages for 17 games and one sampler |
| `source/upstream/ScottCurses.c` and `Scott.h` | Alan Cox’s ScottFree 1.14 interpreter |
| `source/generated/trial.c` | C prepared for the WebAssembly build |
| `source/scott-adams/wasm/` | Build script, compatibility headers and session adapter |

The [build script](../../scott-adams/wasm/build.mjs) verifies the original C and header before adapting a copy. The [curses layer](../../scott-adams/wasm/shim.h) draws both windows into the UAI screen. The [bridge](../../scott-adams/wasm/bridge.h) connects the interpreter to the host. The game databases come from the [1997 conversion](#the-1997-shareware-release). The collection does not contain Scott Adams’s original TRS-80 interpreter source or his original authoring files.

## Findings from the interpreter review

Read the [independent implementation assessment](engine-assessment.md) for tradeoffs between the existing TypeScript VM, a portable JavaScript interpreter and C compiled to WebAssembly.

The target is a portable player for the text adventure data format. Start with one engine and a separate data file for each edition. Keep the game’s action tables, vocabulary and messages together. Do not transcribe each game into JavaScript or Classic Adventure Kit.

| Lead | What it provides | How to evaluate it |
| --- | --- | --- |
| [Eric Grill’s interpreter](https://github.com/EricGrill/scott-adams-interpreter/tree/285b02f0f7ba9d07436148ceabea563c03977f4e/src/engine) | MIT-licensed TypeScript project with a parser, action evaluator and virtual machine. The author describes DAT and SAO support. | Check the engine independently of its Next.js interface. Test each format separately before claiming support. |
| [Tensodoct](https://github.com/pdxiv/tensodoct) | Node.js command-line player derived from PerlScott, GPL-2.0. | Use as an independent behavioral comparison. Review licensing before incorporating any source. |
| [Keith P. Graham’s browser player](https://cthreepo.com/games/scott-adams-aventure-games/index.html) | A JavaScript interpreter using XML converted from ScottFree files. | Compare presentation and input. The XML conversion is an extra step for a DAT-based catalog. |
| [ScottFree](https://www.ifarchive.org/indexes/if-archive/scott-adams/interpreters/scottfree/) | Existing implementations of the format. | Cross-check rules, display changes and command handling. |
| [Scott Adams Adventure Compiler manual](https://www.miketaylor.org.uk/tech/advent/sac/Manual.html) | Authoring concepts including vocabulary, conditions and actions. | Use small original test scenarios to isolate rule behavior. |

## Original publication years

Each listing's `originalPublishedYear` gives the first known release of the game. The sampler has its own date. Some titles circulated before Adventure International used its own imprint. The 1997 collection keeps its own `updated` year and edition identity.

| Year | Games and sources |
| --- | --- |
| 1978 | [Adventureland](https://www.mobygames.com/game/9818/adventureland/) and [Pirate Adventure](https://www.ifwiki.org/Pirate_Adventure). The [first known magazine ad for Pirate Adventure](https://bbcmicro.co.uk/game.php?id=1629) appeared in an issue dated February 1979. |
| 1979 | [Adventureland sampler](https://adventure.if-legends.org/Adventure_International/Classic.html) and [six new games](https://www.filfre.net/2011/07/a-busy-1979/), including Secret Mission (originally Mission Impossible), Voodoo Castle, The Count, Strange Odyssey, Mystery Fun House and Pyramid of Doom. |
| 1980 | [Ghost Town and Savage Island, Part I](https://www.filfre.net/2011/08/a-busy-1980/). |
| 1981 | [Savage Island, Part II and The Golden Voyage](https://www.filfre.net/2012/08/saga/). |
| 1983 | [Sorcerer of Claymorgue Castle](https://www.lcurtisboyle.com/nitros9/adventure13_thesorcererofclaymorgue.html). A [November 1983 advertisement](https://bbcmicro.co.uk/game.php?id=1733) predates the 1984 BBC Micro version. |
| 1983 | [Return to Pirate's Isle](https://www.mobygames.com/game/29339/return-to-pirates-isle/). The [TI manual](https://www.blunham.com/Misc/Texas/Modules-SmallDocs/ReturnToPiratesIsle.pdf) carries a 1983 copyright. A [December 4, 1983 report](https://vgpavilion.com/mags/1983/12/04egh/pages/19831204-egh.pdf#page=2) describes the game in its coverage of the TI Christmas catalog. We use 1983 as the best estimate of first publication. The [TI cartridge record](https://www.videogamehouse.net/gamemain/cartsnr/rpiratesisle/) gives the first quarter of 1984. |
| 1984 | [Buckaroo Banzai](https://www.mobygames.com/game/22352/the-adventures-of-buckaroo-banzai-across-the-eighth-dimension/) and [both Questprobe games, The Hulk and Spider-Man](https://ifdb.org/search?searchfor=series%3AQuestprobe). |

## The 1997 shareware release

The [collection README, version 2.2](https://unbox.ifarchive.org/0d0llaky8n/0readme.txt) is the primary source for the release, versions and original platforms. If that viewer link changes, open [AdamsGames.zip in the IF Archive](https://www.ifarchive.org/indexes/if-archive/scott-adams/games/scottfree/), choose **View contents** and select **0readme.txt**. The November 24, 1997 entry documents the change to shareware. The archive is dated December 3.

Paul David Doherty converted 17 games and a separate sampler. The README’s **Contents** identifies the game files and versions. Its **Credits** identifies the platforms that supplied the data.

| Source platform | Adventure numbers and other entries | Full games |
| --- | --- | ---: |
| TRS-80 | 1–3, 5–7, 9–13 and Questprobe 1 | 12 |
| Apple II | 4 and 8, plus the separate sampler | 2 |
| TI-99/4A | 14A | 1 |
| ZX Spectrum | 14B | 1 |
| Commodore 64 | Questprobe 2 | 1 |

For example, the first two TRS-80 conversions are Adventureland 4.16 and Pirate Adventure 4.08. Match edition numbers when comparing behavior. A TRS-80 data origin alone does not establish that the original display, prompts or machine code survived the conversion. The enhanced SAGA+ versions are outside this collection.

The **Shareware Notice** allows free play and makes contributions voluntary. The games remain copyrighted. The README explicitly calls the sampler freely distributable. It does not establish rights to redistribute separate TRS-80 executables or their interpreter. Record the exact edition, notices and permitted use before including a game.

## Interpreters and display

[ScottFree](https://www.ifarchive.org/indexes/if-archive/scott-adams/interpreters/scottfree/) is Alan Cox’s independent C interpreter. Adams published an early BASIC listing in [December 1980 BYTE](https://www.worldradiohistory.com/Archive-Byte/80s/Byte-1980-12.pdf#page=194). Later releases used assembly. The shareware collection expects a separate interpreter.

[The Digital Antiquarian](https://www.filfre.net/2011/07/a-busy-1979/) describes the later fixed room display above scrolling interaction. The [TRS-80 software index](https://willus.com/trs80/) lists Adventureland 4.16 for Model I. This is a lead for a future display comparison. [Scott19](https://github.com/voidware/scott19) is a later TRS-80 port of ScottFree, so it cannot independently establish how Adams’s original interpreter behaved.

## Signal Loom results

The [runnable comparison](../../scott-adams/README.md) exercises Eric Grill’s engine at `285b02f0f7ba9d07436148ceabea563c03977f4e` with original test data. Ten UAI steps ran identically on Node and Chrome. Checkpoints transferred in both directions. Neither result establishes that the interpreter correctly implements the format.

| Probe | Observed result |
| --- | --- |
| Two packed messages | Only the second message appeared. An end action in the high position also failed. |
| Item in the room | The checks for carried and present were reversed. |
| Take an item or change rooms with a parameter | Action 52 left the inventory empty. Action 54 left the player in the first room. |
| Direction and vocabulary | `N` moved north. `GO NORTH`, `GET COIL` and a starred synonym failed. |
| Automatic action | A guaranteed action was skipped. A separate zero-vocabulary rule fired twice and displaced the command. |
| Incomplete data | A JavaScript exception escaped instead of a useful format error. |

The [format notes](https://github.com/MikeTaylor/scottkit/blob/master/docs/notes/Definition.txt#L32-L67) describe two action codes per packed value and the separate parameter list. The candidate [virtual machine](https://github.com/EricGrill/scott-adams-interpreter/blob/285b02f0f7ba9d07436148ceabea563c03977f4e/src/engine/vm.ts#L243-L248) and [action handlers](https://github.com/EricGrill/scott-adams-interpreter/blob/285b02f0f7ba9d07436148ceabea563c03977f4e/src/engine/actions.ts) need further work.

**Earlier recommendation from the TypeScript review.** Keep the UAI session and the diagnostic fixture. Use a small platform-independent DAT interpreter with explicit action decoding, rule ordering and input validation. Treat the existing TypeScript code as a parser and state reference. Compare every probe with a second implementation before accepting the engine. The test does not require a new UAI field.

## Relay Hut results

The [independent comparison](../../scott-adams/oracle/README.md) checks the order of markers emitted by an original game, with additional assertions on selected responses. The native C driver and the portable JavaScript session passed seven routes covering 82 commands. The JavaScript version also exchanged 89 checkpoints between Chrome and Node. These tests revealed errors in handling missing directions, bulk transfers and lamp timing. Regression tests now cover all three.

The [direct WebAssembly proof](../../scott-adams/wasm/README.md) uses ScottFree 1.14 through Clang 19.1.7 from Zig 0.14.1. Its UAI browser-local player and Node server matched on 96 frames, including history controls. The key display finding was that a fresh room description can differ from the last visible one. Preserve the top window when saving. For historical games see the [separate comparison](trs80-comparison.md).

## UAI integration checklist

1. Load the selected listing’s entry through UAI’s game source. Start with the text DAT format. Parse as data, bound counts and string sizes, and reject invalid references before starting play.
2. Keep one session per playthrough. Factor out terminal input, DOM updates, clock and randomness. Save the action state, player and object positions, flags, counters, lamp, pending question and random state. Tie checkpoints to the game bytes.
3. Check the split display against the reference above and consult the [TRS-80 instructions](https://mocagh.org/ai/scottadams-loading-alt3.pdf#page=2). Keep the current room, objects and exits visible while responses scroll. Preserve explicit look replies even if the room is unchanged.
4. Run one original fixture through the Node and browser entries. Compare each response and restored position, including automatic actions, continuations, darkness, scoring, abbreviations, save and undo. Check against a separate interpreter before testing any approved game edition.
5. Add a catalog pointer only after an edition has a verified archive, source record, labeling, notices, save checks and a repeatable walkthrough.
