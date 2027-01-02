# Relay Hut reference tests

The [reference session](reference-session.mjs) runs our JavaScript comparison model. The optional [external engine check](check-external.mjs) runs the Signal Loom fixture against a separately reviewed implementation. Neither is the ScottFree player used in released games.

[Relay Hut](relay.mjs) is an original three-room diagnostic for the ScottFree text DAT format. It contains no historical game data. [The routes](routes.mjs) record the input, ordered message labels and selected text checks for **82 commands in seven fresh sessions**. The reference is Alan Cox's [ScottFree 1.14](https://www.ifarchive.org/indexes/if-archive/scott-adams/interpreters/scottfree/) with its default options.

## Test the collection engine

From the collection root with Node 24, run the first command for the comparison with the recorded observations. The second also needs the collection's development dependencies and Google Chrome.

```sh
node --test scott-adams/oracle/oracle.test.mjs
node scott-adams/oracle/chrome.mjs
```

The first test uses the UAI session API. It checks the messages, turn count, input and ending at each step, then independently resumes each JSON checkpoint in a fresh session and repeats the next command. Chrome repeats the same routes without any live network access and exchanges all 89 checkpoints with Node in both directions. Each restored view and subsequent reply must match uninterrupted play.

## Reproduce the independent observations

The reference run used the unmodified [Debian upstream source archive](https://deb.debian.org/debian/pool/main/s/scottfree/scottfree_1.14.orig.tar.gz) and [Tiny C Compiler 0.9.27 for Windows x64](https://download.savannah.gnu.org/releases/tinycc/tcc-0.9.27-win64-bin.zip). Check the archive digests before unpacking into a separate temporary directory. Use the [tracked ScottFree archive](../../research/scott-adams/sources/scottfree_1.14.orig.tar.gz). Keep the compiler outside Git.

| Input | SHA-256 |
| --- | --- |
| `scottfree_1.14.orig.tar.gz` | `13117ab3023245a095186ad769c4feffa45c4c3c0e891d9d738bcae87d995ddb` |
| `tcc-0.9.27-win64-bin.zip` | `34a721949a2583fdff725312da092fa0f5f1f284b702e6f811c6954714faabb2` |
| Generated `relay.dat` | `c8b03f081a6e2be457e2d9d840c72e84534096c79fcf5ef49236483ff54e4407` |

With the archives extracted into the current temporary directory, set `$oracle` to the full path of this directory in the checkout. Run in PowerShell.

```powershell
$oracle = 'C:\path\to\original-adventure-collection\scott-adams\oracle'
.\tcc\tcc.exe "-I$oracle" -o ref.exe .\scottfree-1.14.orig\ScottCurses.c
node "$oracle\reference.mjs" .\ref.exe --verbose
```

The local [terminal adapter](curses.h) flattens both windows into standard output, reads commands from standard input, marks command boundaries and omits terminal setup, signal handling and sleeps. The C interpreter still reads the DAT file, parses each command and executes its own game loop. Use this legacy program only with the short, controlled inputs here. The runner creates and removes its own temporary data file. Each route must exit successfully on the exact last command.

## What the reference did

| Route | Observed behavior |
| --- | --- |
| Commands | The opening emits `[boot] [tick]`. An unknown verb consumes no tick. An unknown noun and a failed condition each consume one. `TAP DIAL` and `rap knob` both emit four ordered messages. `LINK` runs the continuation after a failed intervening test, then runs the automatic rows. `SEND MIST` exercises wildcard noun matching and message 52. |
| Fallback | Missing or unknown directions prompt for a direction before wildcard GO. Known non-direction nouns can reach that wildcard. The armed coil rule intercepts direct GET. GET ALL and DROP ALL skip a fixed item, move the coil after its specific rule and consume one tick each. A successful whole-command rule intercepts GET ALL. |
| Conditions | Each `SCAN` reports the true condition numbers. Together with the movement route, the scans exercise both results of every condition from 1 through 19. FOLD and RESET test condition-zero operands in order. COUNT prints 0, 1, then 2. |
| Movement | Explicit GO, abbreviations and direction words use the exits before matching authored rules. A failed exit in light leaves the player in place. Moving the coil to another room distinguishes absence from destruction. Action 61 moves to the last room and permits further input. |
| Treasure | SCORE with no treasure stored continues play. Storing the gem in the loft and scoring again ends at 100 without another tick. |
| Lamp | Refill starts a two-turn lamp. The refill command consumes the first turn. The next recognized command sets flag 16 before the automatic pass. Refill clears the flag. SHUT closes the game during an automatic action. |
| Darkness | GET ALL fails in darkness. Taking a named item and dropping all items still work. A missing exit in darkness ends the game immediately. |

Both high and low positions of action 63 stop processing immediately. Any extra or missing bracketed message fails the reference comparison, including a stray zero-vocabulary row or an extra automatic turn.

This comparison covers deterministic rules. It leaves random distributions, terminal layout, exact interpreter wording and native save-file compatibility untested. The C driver repeats its lamp exhaustion warning on the following turn. The lamp test checks the first warning and flag timing. It permits either warning count. Passing these tests alone cannot establish compatibility with a historical game.
