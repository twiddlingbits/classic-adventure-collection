# Scott Adams and Adventure International

## Findings from the interpreter review

The target is a portable player for the text adventure data format. Start with one engine and a separate data file for each edition. Keep the game’s action tables, vocabulary and messages together. Do not transcribe each game into JavaScript or Classic Adventure Kit.

| Lead | What it provides | How to evaluate it |
| --- | --- | --- |
| [Eric Grill’s interpreter](https://github.com/EricGrill/scott-adams-interpreter/tree/285b02f0f7ba9d07436148ceabea563c03977f4e/src/engine) | MIT-licensed TypeScript project with a parser, action evaluator and virtual machine. The author describes DAT and SAO support. | Check the engine independently of its Next.js interface. Test each format separately before claiming support. |
| [Tensodoct](https://github.com/pdxiv/tensodoct) | Node.js command-line player derived from PerlScott, GPL-2.0. | Use as an independent behavioral comparison. Review licensing before incorporating any source. |
| [Keith P. Graham’s browser player](https://cthreepo.com/games/scott-adams-aventure-games/index.html) | A JavaScript interpreter using XML converted from ScottFree files. | Compare presentation and input. The XML conversion is an extra step for a DAT-based catalog. |
| [ScottFree](https://www.ifarchive.org/indexes/if-archive/scott-adams/interpreters/scottfree/) | Existing implementations of the format. | Cross-check rules, display changes and command handling. |
| [Scott Adams Adventure Compiler manual](https://www.miketaylor.org.uk/tech/advent/sac/Manual.html) | Authoring concepts including vocabulary, conditions and actions. | Use small original test scenarios to isolate rule behavior. |

## Game files

The [IF Archive index](https://www.ifarchive.org/indexes/if-archive/scott-adams/games/scottfree/) describes Paul David Doherty’s 1997 conversion as 17 copyrighted shareware games plus a separately identified freely distributable sampler. The game data and interpreter have separate terms. Keep the edition, source, notices and scope of permission for each file in its own record. This research does not include any of those game files.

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

**Recommendation.** Keep the UAI session and the diagnostic fixture. Use a small platform-independent DAT interpreter with explicit action decoding, rule ordering and input validation. Treat the existing TypeScript code as a parser and state reference. Compare every probe with a second implementation before accepting the engine. The test does not require a new UAI field.

## UAI integration plan

1. Load the selected listing’s entry through UAI’s game source. Start with the text DAT format. Parse as data, bound counts and string sizes, and reject invalid references before starting play.
2. Keep one session per playthrough. Factor out terminal input, DOM updates, clock and randomness. Save the action state, player and object positions, flags, counters, lamp, pending question and random state. Tie checkpoints to the game bytes.
3. Preserve the split display documented in the [TRS-80 instructions](https://mocagh.org/ai/scottadams-loading-alt3.pdf#page=2). Keep the current room, objects and exits visible while responses scroll. Preserve explicit look replies even if the room is unchanged.
4. Run one original fixture through the Node and browser entries. Compare each response and restored position, including automatic actions, continuations, darkness, scoring, abbreviations, save and undo. Check against a separate interpreter before testing any approved game edition.
5. Add a catalog pointer only after an edition has a verified archive, source record, labeling, notices, save checks and a repeatable walkthrough.
