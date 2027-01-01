# Adventure on an emulated 8086

The collection runs Will Crowther’s unscored March 31, 1977 original and the 350-point expansion by Crowther and Don Woods. The DOS executable interprets commands, handles questions, reads the cave and applies the rules. JavaScript supplies DOS services. The [edition guide](../../docs/colossal-cave/README.md) distinguishes the two programs from the historical March 11 study and the earlier Classic adaptations.

The playable UAI engine lives in this [collection](../../packages/colossal-cave-1977/engine.mjs). After building both editions locally, run `node stage.mjs` to stage the CPU and resources for the package. Run either edition from this repository with Node.js 24. The verification harness compares the new sessions with an uninterrupted original experimental VM.

```powershell
node experiments/cave-8086/play.mjs 350 --ansi
node experiments/cave-8086/play.mjs 31 --plain
```

Answer the opening question, then try `enter`, `get lamp`, `xyzzy` and `on`. The shared terminal supplies `:help`, `:save`, `:restore`, `:restart` and `:quit`. Its checkpoint lasts for this session. Use ASCII commands. The original reader considers the first 20 characters and uses five-character words.

## March 31 original

The unchanged March 11 file failed to compile. For example, the tab followed by 1 on line 6 denotes a continuation on the PDP-10. Watcom reported an invalid statement. The [build script](build.mjs) creates a new working copy from the ZIP on each build and leaves both historical repositories alone.

| Area | Adaptation |
| --- | --- |
| Fixed form | Convert tabbed labels and continuations, move the intact DATA block ahead of executable statements and put labelled CONTINUEs before six DO loops. A direct jump to the DO at 1017 restarted the main program during travel loading. |
| Text storage | Separate integer links and lengths from five-character text. Preserve the original column subscripts. With 1,000 rows the 100,000-byte character block wrapped during formatted reads and overwrote the first word of the road description. Use 600 rows and a matching limit. The highest populated row is 502. |
| Input and output | Use OPEN, explicit seven-column integer fields and WRITE. Remove the operator pause after initialization. Expand the data's tabs to seven-column fields, drop a blank record and use DOS line endings. The converted text is checked against the corresponding F77 data in the ZIP, ignoring trailing blanks. |
| PDP-10 word operations | Use the same ZIP's portable GETIN and UPCASE routines from `f77/advsup.f`, with a blank fifth buffer word and standard ICHAR and CHAR. This replaces 36-bit shifts and masks, including the March 11 shift-index discrepancy. Type the word variables and give YES a separate character scratch argument. |
| Randomness | A repeatable local RAN replaces the unavailable historical implementation. Its seed lives in guest memory. Random outcomes are not claimed to match the PDP-10. |

The main program comes from `advf4.77-03-31` with its matching `advdat.77-03-31`. The ZIP also contains March 23 source without a same-date database. Inspect `.local/cave-8086/31/` and compare `original.for` to `normalized.for` for layout and DATA relocation, then compare `normalized.for` to `cave.for` for the substantive edits.

## 350-point expansion

The second archive contains `adven.f4`, `advn2.f4` and `adven.dat`. The [converter](woods.py) reuses the [native study’s translation](../woods-350/woods.py), packs five six-bit characters per 30-bit word for Watcom’s 32-bit integers, and rewrites the hint loop to allow jumps back into it. The [console routines](woods-io.for) pack and unpack text and supply a simulated clock starting on day 23, minute 68. Each clock read adds a minute. Adventure uses its own random generator. Site access controls and core-image suspension are omitted. The `suspend` command directs players to host saves. See `.local/cave-8086/350/cave.for` for the integrated source.

## Rebuild locally

From the collection root on Windows x64 run `npm run build:cave` and then `npm run verify:cave`. With Node.js 24, Python 3.11 or later available as `python` and Windows curl and tar, these commands build, stage and check the two programs without relying on a sibling repository.

The [setup script](setup.mjs) downloads only missing inputs. It checks each file against its [SHA-256 pin](inputs.mjs) before use, including cached files. A mismatch stops the build. Review the source before replacing the affected cached file. The script extracts the compiler and libraries into a temporary folder without launching the installer, then runs the compiler and linker there.

| Cached file under `.local/cave-8086/` | Upstream |
| --- | --- |
| `adv_crowther.zip` | [Crowther archive at the Interactive Fiction Archive](https://www.ifarchive.org/if-archive/games/source/adv_crowther.zip) |
| `adv350-pdp10.tar.gz` | [Crowther/Woods PDP-10 archive at the Interactive Fiction Archive](https://www.ifarchive.org/if-archive/games/source/adv350-pdp10.tar.gz) |
| `watcom.exe` | [Open Watcom F77 Windows x64, 2026-12-05 build](https://github.com/open-watcom/open-watcom-v2/releases/tag/2026-12-05-Build) |
| `cpu8086.mjs` | [Dao Hai Nam’s CPU8086.js](https://github.com/daohainam/emulator-8086-js/blob/e2a2a8d256da9da899f3023e8f36fc6edeaa95bb/src/CPU8086.js) at `e2a2a8d`, unchanged bytes with a local ESM extension |

One pinned CPU file suffices. A fork would add the upstream assembler, debugger and web application, which this integration does not use. No redistribution license was apparent for the CPU. Review the CPU, game, data and linked runtime before distributing an archive or offline player. Keep these files out of Git.

To work offline, populate the four cache paths in advance. Alternatively, for a manual build set `WATCOM` to an extracted toolchain containing `binnt64` and `lib286`, set `CAVE_CPU` to the matching local module and run `node experiments/cave-8086/build.mjs path/to/adv_crowther.zip path/to/adv350-pdp10.tar.gz`, then `node stage.mjs`. The manual path never downloads files. It trusts your installed compiler and verifies the other three inputs.

Watcom uses `wfc -ml -0 -fpc -od -save cave.for`, then `wlink system dos option map file cave.obj`. The optimizer crashed on this source. With optimization disabled, both runs returned zero and reported zero source errors, four warnings for March and three for Woods. Both also printed `*ERR* CP-09 dynamic memory not freed` at compiler shutdown. Each link used a fresh object in a new build directory. Full logs and map files are local. The compiler, CPU module, source archive and generated games are excluded from Git.

## How to check the result

[The DOS adapter](dos.mjs) loads the MZ image into a 1 MiB address space. DOS interrupt 21h reads the bundled TEXT file through handle 5. At a read from standard input, execution stops before the interrupt. One submitted line completes the read. The next read suspends execution again. Only trusted local builds and snapshots are supported.

The build captures the initialized first prompt once, including the loaded text. Only initialization of the larger Woods database gets a higher instruction limit. Ordinary play retains the existing limit. Each subsequent save contains the registers, flags, DOS state, last reply and a compressed RAM difference against that fixed prompt. The build and baseline hashes guard against mixing editions. A fresh process restores the snapshot directly.

**Route provenance.** I wrote this partial route during the local 8086 experiment. I tried individual commands, ran a shorter sequence through `get gold` against both March editions, then extended it through the snake puzzle to `get coins`. The Crowther ZIP supplied the programs and data. The command sequence is a regression fixture created here. It does not establish a complete solution.

[The regression test](verify.mjs) checks March 31’s 331 message rows in RAM. For each edition it compares the replies and complete machine snapshots of 26 fresh Node processes against uninterrupted play. It also checks the affirmative instructions branch, XYZZY and rejection of cross-edition saves. For Woods, it continues through all 346 inputs and checks the normalized transcript against the native study, including 350/350 in 344 counted turns.

| Edition | DOS executable | Largest session snapshot over the first 26 inputs |
| --- | ---: | ---: |
| March 31 | 208,790 bytes | 3,184 bytes |
| 350 points | 209,842 bytes | 3,347 bytes |

The [offline browser builds](../../README.md#offline-browser-playtest) also pass the [longer expeditions](../../docs/colossal-cave/README.md#offline-verification). These checks cover specific routes. No original PDP-10 transcript comparison or full coverage is claimed.
