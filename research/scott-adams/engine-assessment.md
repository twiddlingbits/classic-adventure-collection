# Should we write our own Scott Adams interpreter?

> Earlier independent assessment. The project subsequently selected ScottFree compiled to WebAssembly. See the [historical game checks](trs80-comparison.md) for the next phase.

**Continue the collection’s JavaScript interpreter for ScottFree text DAT.** Keep ScottFree 1.14 as an independent check on behavior. Both JavaScript and WebAssembly ran the original diagnostic game in Node and Chrome. The JavaScript version already accepts game bytes through the Universal Adventure Interface (UAI), validates them and restores a saved position. The WebAssembly experiment is a useful second implementation when a rule or a display update is in doubt.

This assessment covers the local prototypes reviewed on 2 January 2027. All of the tests used original diagnostic data. No historical game or edition has been certified by these results.

## Why a new implementation is simpler

One action-table entry can contain four instructions. For example, the first packed number in Signal Loom’s `TAP DIAL` rule is 152. Dividing by 150 gives instruction 1 and a remainder of 2. The correct reply prints the amber pulse and then the blue pulse. The [reviewed TypeScript VM](https://github.com/EricGrill/scott-adams-interpreter/blob/285b02f0f7ba9d07436148ceabea563c03977f4e/src/engine/vm.ts#L215-L260) executes only instruction 2 and treats 1 as its argument. Arguments actually come from earlier condition slots. See the [DAT encoding notes](https://github.com/MikeTaylor/scottkit/blob/master/docs/notes/Definition.txt#L32-L67).

Fixing the arithmetic would still leave the [condition and instruction handlers](https://github.com/EricGrill/scott-adams-interpreter/blob/285b02f0f7ba9d07436148ceabea563c03977f4e/src/engine/actions.ts), command matching, automatic rules and input validation to repair. The original parser would also need stricter validation for complete games and malformed files. Most of the work would be the same either way.

The format notes explain how the data is stored. Use recorded interpreter behavior to settle questions about play. For example, an unknown verb costs no turn in the Relay Hut reference run, while a recognized verb with an unknown noun spends a turn. That difference changes the lamp timer and automatic events. A test that checks only the final room can miss it.

## Evidence

### Signal Loom

The [candidate comparison](../../scott-adams/README.md) is pinned to `285b02f0f7ba9d07436148ceabea563c03977f4e`. Its 10-step UAI walkthrough and transfers of checkpoints passed in both runtimes. The separate diagnostic commands exposed the failures below. Each command starts from a fresh [Signal Loom fixture](../../scott-adams/signal-data.mjs). The last two rows use the alternate rule tables in the [probe](../../scott-adams/signal-loom.mjs).

| Test | TypeScript candidate | Collection JavaScript prototype |
| --- | --- | --- |
| `TAP DIAL` and its synonym `RAP DIAL` | Blue only for TAP. RAP unknown. | Amber then blue for both |
| `CHECK DIAL` and `FIND DIAL` with the dial in the room | Carried test succeeds and present test fails | Carried test fails and present test succeeds |
| `PULL DIAL` and `SHIFT DIAL` | Empty inventory and no move | Takes the dial and moves to room 2 in the respective trials |
| `N`, `GO NORTH` and `GET COIL` | Only N works | Both directions reach room 2. GET carries the coil. |
| `READ DIAL` and wildcard `NOTE DIAL` | Only READ works | READ prints amber. NOTE prints blue. |
| `END DIAL` and `RING DIAL` | Only the low-position ending works | Both end play |
| Guaranteed automatic message | Absent | Runs at opening and after the command |
| Continuation without a preceding request | Runs twice and masks the command | Skipped. The command prints blue. |

The original candidate was tested with just its four generic engine files. The collection comparison bundles the extensionless imports and checks the source hashes. The JavaScript column comes from a separate Node run using the same data and player inputs. No claim of exact historical wording follows from these checks.

### Relay Hut and restore

The [independent reference notes](../../scott-adams/oracle/README.md) record the C interpreter, build inputs, fixture and routes. Seven fresh games have 82 commands and seven openings, giving **89 positions**. The Node tests check ordered messages, selected text, turns, endings and input against recorded observations. The Chrome test checks complete JavaScript results and views against Node and exchanges checkpoints in both directions.

| Check | Observed result |
| --- | --- |
| Collection JavaScript | Eight parser tests and seven reference routes passed. All 89 positions matched between Node and Chrome, including restored views and subsequent moves. |
| Random continuation | A separate 64-turn Node check on a 50% rule produced both possible outcomes. Each JSON checkpoint restored into a fresh session with a different initial seed and produced the same next reply and state. Another game ID rejected the checkpoint. This tests repeatability, not the original generator’s distribution. |
| Direct WebAssembly experiment | The 66,164-byte ScottFree 1.14 test module passed the same 89 reference positions. Chrome and Node agreed, including continuations after fresh-instance restore in both directions. The harness saved the displayed upper window because rebuilding it with LOOK can reveal information the player had not seen yet. |

These comparisons do not establish identical transcripts between the two engines. The reference checks selected wording and message order. For example, the lamp route permits a difference in repeated exhaustion warnings.

### Repeat the checks

Use the [collection setup](../../README.md) with Node 24 and Chrome. Run these commands from the repository root in a checkout containing the prototypes.

```sh
node --test scott-adams/dat.test.mjs scott-adams/oracle/oracle.test.mjs
node scott-adams/oracle/chrome.mjs
node scott-adams/oracle/check-external.mjs /path/to/reviewed/src/engine
```

Only the last command requires the separately obtained MIT candidate. The [reference instructions](../../scott-adams/oracle/README.md) describe how to repeat the original C comparison. For the additional random check, use the Signal Loom fixture with rows `[[50, [], 1], [1357, [], 2]]`, seed 7 and repeated `READ DIAL` commands. Before each command serialize the snapshot to JSON, restore it in a new session created with seed 987 and compare the full reply and next snapshot with uninterrupted play.

## What remains

The estimates below are engineering judgment for one developer familiar with UAI. They assume an approved, accessible text DAT edition, a reference route and the existing hosts. They exclude waiting for permissions, illustration work, native save-file import, other dialects and exact machine emulation.

| Work | Focused developer-days | Completion check |
| --- | ---: | --- |
| Build the interpreter and first synthetic checks from scratch | 2–4 | Substantially demonstrated by the current loader, machine, UAI adapter and two fixtures |
| Review remaining interpreter behavior | 1–2 | Cover random events, lamp timing, special instructions, bad saves and output limits. Record deliberate display and save differences. |
| Validate the first approved edition | 1–2 | Run a winning route and failure branches against a named reference. Check vocabulary, room refresh, scoring, and restores at difficult prompts. |
| Package and test the player experience | 1–2 | Install the package in a clean project. Verify TTY, ANSI, offline Chrome, cross-runtime saves, undo and restart. Document source and distribution terms separately. |

**Allow 5–10 developer-days from scratch or 3–6 more from the current prototype** for one verified edition if the existing prototypes hold up. An additional straightforward edition with a known route might take half a day to two days. A format variant or a missing walkthrough calls for a fresh estimate.

### When to choose WebAssembly

Choose the C-based route if preserving a specific interpreter’s behavior is the main goal, or if comparisons on an approved edition expose recurring, costly differences in JavaScript. The small module size is encouraging. The initial experiment used a fixed diagnostic database, bounded test buffers and a modified input loop. A general player still needs validated game loading, limits, per-session state, versioned checkpoints, host save handling, reproducible builds and a review of the applicable distribution terms. Test historical screen timing separately from the game’s logical state.

### First release boundary

Use one portable engine for the supported text DAT dialect. Keep command interpretation, rules, game state and randomness inside it. Let UAI handle input, layout, history and storage. Keep the game’s identity and content digest with each checkpoint. Do not add a new UAI field for this work. Use the [edition and provenance notes](README.md) when selecting the first historical file. Treat binary formats, enhanced graphics and native save files as separate compatibility decisions.
