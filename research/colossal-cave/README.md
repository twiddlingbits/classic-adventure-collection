# Colossal Cave research and playtests

There are two lines of work. The current collection runs the March 31 original and the 350-point expansion from their respective 1977 PDP-10 Fortran sources on an emulated 8086. The earlier Classic project expressed the game rules in data and compared them with portable Fortran builds. That project lived under `ai-adventure` before the kits split. These were different implementations, even where they share a title and source date.

| Edition | Implementation | Evidence |
| --- | --- | --- |
| Crowther, March 31, 1977 | Playable [original](../../colossal-cave/package/games/march-31/listing.json) | 331 message records, 26 cold resumes, five treasures returned, no scoring |
| Crowther and Woods, 1977 | Playable [350-point expansion](../../colossal-cave/package/games/woods-350/listing.json) | 26 cold resumes, 15 treasures, 350/350 in 344 counted turns |
| Crowther, March 11, 1977 | Earlier 8086 study, the catalog uses March 31 | 331 message records, 26 cold resumes, five treasures returned |
| Original Cave | March 11 Classic rules adaptation | [Expedition](classic/colossal-cave-original/tests/expedition.case.json) and [comparison report](classic/build-plans/03e-colossal-cave/RESULTS.md) |
| Crowther and Woods, 350 points | Classic rules adaptation | [Grandmaster replay](classic/colossal-cave-350/tests/grandmaster.case.json) and [350-point report](classic/build-plans/03e-colossal-cave/RESULTS.md#woods-350-point-edition) |

The last two rows preserve earlier work. Neither is a current UAI package. The 350-point result does not apply to the March games. The commercial TRS-80 Microsoft Adventure is a separate implementation.

Other historical leads include the [Fortran browser port](https://github.com/minhqdao/colossal-cave-wasm) and [Open Adventure](https://www.catb.org/~esr/open-adventure/history.html). Neither is the executable used for these editions.

## Historical source files

The [source directory](sources/README.md) contains the original dated Fortran and data files from Crowther and the Crowther/Woods expansion. It includes the upstream archive references, credits and checksums. The build still checks the original archives independently.

## Play the two editions

See the [local setup](../../README.md) and [Fortran changes, toolchain and verification](../../colossal-cave/cave-8086/README.md). From the collection root, use `node play.mjs 31` for the original or `node play.mjs 350` for the expansion. Answer `no` to skip the instructions. Try `enter`, `get lamp` and `:undo`.

## Three different checks for the original

These route files contain spoilers. Each command occupies one line.

1. The [26-input 8086 route](../../colossal-cave/cave-8086/verify.mjs#L17) was created while testing the emulator. It stops at the coins. It compares each restored reply and machine state with uninterrupted execution. The 331 message checks compare the text table loaded in memory against the March 31 data.
2. The [older 66-input expedition](routes/march-reference.txt) comes from `reference/all.in` in the private Classic comparison study. It returned five treasures on the earlier March 11 portable Fortran build. That build seeded its replacement random routine with 5 and multiplied by 1021 modulo 1048576. The Watcom builds use seed 1234 and multiply by 16807 modulo 65521. Neither is evidence for the exact original PDP-10 random stream.
3. The [71-input 8086 expedition](routes/march-8086.txt) adds three `LOOK` commands immediately after `DROP SILVER` and two after `DROP DIAMONDS`. With the existing Watcom builds these change the timing of the dwarf encounter. The final `LOOK` in the well house lists bars of silver, diamonds, jewelry, coins and a gold nugget on March 31, as it did in the earlier March 11 study. The original keeps accepting commands. There is no score or victory screen.

**A useful failure.** With the unmodified 66-input route, both March DOS builds print `GAMES OVER` at input 51. The program executes Fortran `PAUSE`. Watcom requests one byte from standard input. Normal command lines include a line terminator and exceeded the requested size. The DOS adapter now exposes the wait as a UAI key request, including after restore. Enter supplies one LF and the original program resumes in the south side chamber. The engine follows the program’s request even when the displayed words suggest an ending.

## The 350-point walkthrough

The [346-input walkthrough](routes/woods-350.txt) contains just the commands from the earlier native study’s full route. It includes answers to questions, so the game counts 344 turns. It earns **350/350 and Adventurer Grandmaster**. The current 8086 build matches the [native GNU Fortran reference](../../colossal-cave/woods-350/README.md) across all 6,485 words from the welcome through the ending, folding whitespace and excluding input echoes. Both start their simulated clocks at day 23, minute 68. The route depends on this timing.

Run `npm test` for the [route tests](../../colossal-cave/tests/expedition.test.mjs) and session controls. Run `node colossal-cave/cave-8086/verify.mjs` separately for the fresh-process comparison. These tests do not establish complete historical equivalence.

## Offline verification

The [offline build](../../colossal-cave/offline/build.mjs) embeds the same listing and resources in one local HTML file per edition. The [browser test](../../colossal-cave/offline/check.mjs) runs without networking. It restores the instructions and road with Undo and Redo, reloads during the one-byte pause, continues in the south side chamber and completes the adjusted March 31 expedition. In the expansion it earns 350/350, undoes and redoes the ending, reloads the final score and restarts. The VM’s zlib stream and SHA-256 build identity are preserved across Node and browser implementations. The browser consumes the staged initial image produced in Node. See [how to build and run](../../README.md#offline-browser-playtest).

## Earlier Classic work

Start with the [original plan](classic/build-plans/03e-colossal-cave/PLAN.md) and [chronological results](classic/build-plans/03e-colossal-cave/RESULTS.md). The later sections supersede early discrepancies. For example, the Woods short route improved from 46 of 47 matching positions to 47 of 47. The old full-game comparison reported 350/350 in both versions and 340 aligned positions. The final case file contains 169 grouped inputs and 351 actions. The earlier 155-group count describes a different revision.

| Subject | Historical design and tests |
| --- | --- |
| Rules and visibility | [World policies](classic/build-plans/03e23-classic-rules/RESULTS.md), [visibility](classic/build-plans/03e27-visibility/RESULTS.md) |
| Dwarves and pirate | [Roaming](classic/build-plans/03e24-roaming/RESULTS.md), [offstage actions](classic/build-plans/03e25-offstage/RESULTS.md), [encounters](classic/build-plans/03e28-encounters/RESULTS.md) |
| Action ordering and moving objects | [Step resolution](classic/build-plans/03e26-resolved/RESULTS.md), [room transfers](classic/build-plans/03e29-room-transfers/RESULTS.md) |
| Replays, mappings and edge cases | [Original Cave](classic/colossal-cave-original/tests/), [350-point Cave](classic/colossal-cave-350/tests/) |

## Provenance and limitations

The [source manifest](classic/sources.json) records 21 plans, results and decisions plus 22 JSON replay and mapping files taken from the [December 23, 2026 pre-split tree](https://github.com/twiddlingbits/ai-adventure-kit/tree/5b0ad27b22d87d4160f2c8d3199efa1697151b23). Hashes describe the original Git blobs’ content. Markdown links now resolve within this collection or to the pinned source tree. Historical commands, paths, prompts and release plans in those documents describe the old checkout. They are not setup steps for this repository. The Classic runtime and adventure definitions remain in Git history. No earlier Classic playtest figures were rerun against a modern kit here.

The private GNU Fortran study notes, four original input scripts and compiler details were also recovered under the ignored `.local/classic-study/` directory. The local research copy under `sources/classic-study/` includes the earlier comparison scripts and adapted Fortran files. Its historical commands refer to the former development checkout. Keep private working files and original archives out of releases. The historical comparison used a simulated clock for Woods and a deterministic replacement random routine for March. See the [build and preservation requirements](../../REQUIREMENTS.md) before distributing anything.
