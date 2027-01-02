# ScottFree and the TRS-80 display

The collection uses [ScottFree 1.14 compiled to WebAssembly](../../scott-adams/wasm/README.md) for the local playtest. The historical reference is Adventure International's 8.5 interpreter running on an emulated Z80. Earlier TRS-80 interpreters may look different. This comparison covers opening moves.

## ScottFree in a terminal

The current [UAI player](../../scott-adams/wasm/README.md) uses ScottFree 1.14's built-in `-t` layout. The visible screen has 64 columns, 11 room rows and 13 scrolling rows. The original C code writes the startup text, items, exits, dashed line and prompts. A small in-memory curses implementation gives UAI the resulting cells and cursor.

For an independent check, compile the original ScottCurses.c against [PDCurses 3.9](https://github.com/wmcbrine/PDCurses/tree/6c1f95c4fa9f9f105879c2d99dd72a5bf335c046) in a Windows console. The local reference used a Windows portability wrapper, a fixed random sequence matching the playtest and a keyboard hook. Before each new line of input, read the character portions of both window buffers, followed by the lower window cursor column. Supply I, LOOK, N and S until the game ends. Compare all 1,536 cells with spaces intact at each live prompt. Check that the cursor is on the last row at the captured column.

All 84 live prompts from the 18 historical inputs matched. Relay Hut added five matching prompts. The separate server and browser check includes control actions and ending frames, with all 194 pairs matching on the historical inputs. These checks cover the sampled positions. The Windows reference and captures are external to the repository.

## Earlier 16-row experiment

The following results apply to the [earlier custom display at 6723bce](https://github.com/twiddlingbits/original-adventure-collection/tree/6723bce/scott-adams). That experiment targeted the 8.5 TRS-80 disk layout. Its measurements do not describe the current 24-row player.

## Inputs

| Archive | Contents | SHA-256 |
| --- | --- | --- |
| [AdamsGames.zip](https://www.ifarchive.org/indexes/if-archive/scott-adams/games/scottfree/) | 1997 shareware collection 2.2, 17 games and one sampler | `6a79737d6359414dbaa8e4ba246f776301e5ce1a23194a43c431dbedf288e882` |
| [trs.zip](https://www.ifarchive.org/indexes/if-archive/games/trs80/) | TRS-80 Adventure Game Pack, disks ADVENT1 and ADVENT2 | `630a6c5fd29166850e82e63d3e32a7571f7c835a2e0f0400365fae65416ff939` |

The [conversion notes](https://unbox.ifarchive.org/0d0llaky8n/0readme.txt) list Paul David Doherty's sources. Ten of the thirteen overlapping entries have matching version numbers. Two of those ten, Voodoo Castle and Pyramid of Doom, use Apple II data in the conversion. The disk set has no matching entry for 14A, 14B, either Questprobe game or the sampler.

| Different versions | Shareware | Disk |
| --- | --- | --- |
| The Count | 1.15 | 1.16 |
| Ghost Town | 2.23 | 1.24 |
| Savage Island, Part I | 1.23 | 1.24 |

Keep both archives external. See the [author's notice](https://www.ifarchive.org/if-archive/scott-adams/SA-Copyright.txt) and the collection README. Local testing does not establish permission to republish these files.

## Screen comparison

A separate local harness ran the original ADVENTUR/CMD program against the disk records, using a Z80 CPU emulator and minimal file and keyboard services at 0x4424, 0x4436, 0x4428 and 0x002b. It read video memory at 0x3c00 through 0x3fff after the program drew the screen. This isolates the interpreter's own display code. It does not test a complete machine boot, disk timing or CRT rendering.

For each selection from 1 through D, enter a name and decline a restore. Compare the first command prompt, then submit `I`, `LOOK`, `N` and `S` on both systems while the game continues. Preserve blank rows and the position of the divider. Ignore trailing spaces, represent the machine's 0x8c divider with the corresponding sextant and compare the underscore cursor by position. At the usual prompt input starts on row 16, column 32, counting from one.

| Observation | Matches |
| --- | ---: |
| Complete opening text grids | 13/13 |
| Room and divider across the route | 62/62 |
| Prompt position | 61/62 |
| Complete normalized grids across the route | 52/62 |
| Complete grids restricted to matching version numbers | 37/47 |

Adventureland matched in all five positions. The ten differences appeared in the lower window.

| Game | Positions | Observation |
| --- | ---: | --- |
| Pirate Adventure | 1 | A previous row remained different after LOOK. |
| Secret Mission | 4 | A 15% automatic rule changed the output after inventory. The line persisted in the later comparisons. |
| Voodoo Castle | 2 | A 25% automatic rule changed a line visible after N and S. |
| Pyramid of Doom | 1 | Two prior rows differed after N when the room display changed. |
| Savage Island, Part II | 1 | Both runs ended after I. The disk asked about replay. UAI offers Restart. |
| Sorcerer of Claymorgue Castle | 1 | A partial row differed after N. |

ScottFree used a repeatable test seed. The TRS-80 random sequence was independent. Do not change game events or select seeds to improve screen agreement.

## UAI checks

The [library test](../../scott-adams/wasm/check-library.mjs) compared 194 pairs of frames for all 18 entries, running the same Wasm in a Node server and in Chrome using IndexedDB. All matched. It checked entering play, saving, inventory, reconnecting, undoing, redoing, loading, the four commands above and restarting. The browser-local run made no game API requests. The two early endings were 11 after inventory and 14A after N. The opening layouts also fit 390 × 800 and 1280 × 800 viewports.

This verifies short routes, save controls and presentation. Complete solutions, long games, arbitrary DATs and native save interchange remain untested. The disk comparison requires separate emulator tooling and is independent of the repeatable UAI check.

## Cross-runtime walkthroughs

An independent offline run completed all 18 games in the 1997 set through [the UAI adapter](../../scott-adams/wasm/README.md). The same compiled interpreter ran under Node and Chrome. All 2,974 paired results and screens matched over 18 starts and 2,956 commands. Each runtime resumed 36 checkpoints from the other. The runs used the fixed test seed of 99 and a 64 × 24 display. This checks consistency of the port across hosts. It does not establish exact behavior on a physical TRS-80. The game data and solution routes stayed outside the repository.
