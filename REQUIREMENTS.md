# Original Adventure Collection

**Draft requirements for review**

See [Colossal Cave research and earlier Classic test results](research/colossal-cave/README.md).

Play historical text adventures in a modern browser. A player can open a game on Take a Lantern, type the commands the original game understood, save progress and come back later. Someone who clones this repository can build and play the same collection locally.

## 1. What belongs in the collection

Each entry represents a specific historical edition. Preserve the original program, game data, parser, puzzles and writing as closely as possible. A player should be able to tell which edition they are playing, who made it and what changed for the browser.

New adventures written with [Classic Adventure Kit](https://github.com/twiddlingbits/classic-adventure-kit) or AI Adventure go through the shared Universal Adventure Catalog. The website can display all of them together. A new TypeScript adaptation and an original program can coexist as clearly labeled editions with separate saves.

## 2. Candidate games

These are candidates for technical and permissions review. Listing a title here makes no claim that distribution is authorized or that the game is already playable.

| Game or family | Edition and approach to evaluate |
| --- | --- |
| Colossal Cave Adventure · original | Offer the March 31, 1977 Will Crowther program, the more recent of the two tested March builds. Credit its PDP-10 Fortran origin and identify the unscored edition. Retain the March 11 study as historical evidence. |
| Infocom | Preserve the exact compiled V3 files included with the MIT-licensed releases of *Zork I*, *II* and *III*. Run them through a portable Z-machine interpreter. Evaluate other titles individually for compatibility and permission. |
| Colossal Cave Adventure · 350 points | Offer the 1977 expansion by Will Crowther and Don Woods, with its own program, data, credits, listing and saves. Identify the 350-point scoring system on its card. |
| [Adventure International](research/scott-adams/README.md) | Evaluate the original adventure data with a compatible interpreter for titles such as *Adventureland* and *Pirate Adventure*. Verify the terms for the specific files used. |
| Additional editions | Consider the 430-point *Adventure* and other games supported by the collection's interpreters. |

See the [research index](research/README.md) for sources, interpreter comparisons and evaluation results.

## 3. Preservation and credits

**Treat all original game, interpreter and emulator repositories as read-only.** Put all ports, updates, compatibility patches, build changes and new tests in this new collection repository. Work on separate copies and retain the original source revision or checksum for comparison.

- Prefer the original source with its original data. Where the surviving work is a compiled program or story file, use that artifact with an appropriate interpreter or emulator and identify it accurately.
- Keep the source edition intact wherever permitted. Record its origin, revision and checksum. Keep compatibility changes identifiable and explain their effect on play.
- Adapt keyboard input, screen output and save devices as needed. Preserve meaningful timing, vocabulary, line breaks, clues, scoring, deaths and alternate endings. Record known original bugs. Identify intentional gameplay corrections separately so the player can tell which behavior to expect.
- Verify distribution and modification terms for each game, interpreter, supporting file, ROM and illustration. Include the required notices and attribution. Keep restricted materials, personal details, private archives and player saves out of public releases.
- Give every game a short history and credits page with the authors, year, original platform, edition, source links, browser changes and known limitations.

## 4. Playing in the browser

All editions must run in Node.js and directly in a browser. Keep one UAI engine identity, one set of game files and one checkpoint format for each edition. The default export serves the terminal and server. The browser condition selects a standalone module that needs no Node.js services. Leave command input and storage to the host. No move should require a game server after the browser has loaded its resources.

Run the same public walkthroughs against Node.js and a real browser. Check original prompts, command results, named saves, restore, undo, redo and restart. Verify checkpoint transfers in both directions and keep saves separate by edition.

Every published game executes on the player's device. Starting a game downloads the selected edition and the runtime it needs. Playing a move requires no server process, AI call, account or third-party game service. A loaded game must remain playable if the connection drops.

Use one consistent player on Take a Lantern and in the standalone collection. The interface should feel familiar when moving between games while respecting the original interaction.

| Player feature | Expected behavior |
| --- | --- |
| Reading | Readable text, consistent spacing and a scrollable history. Preserve fixed-width maps, status lines and screen layouts when they carry information. |
| Commands | Keyboard and touch entry, command recall and a clear input prompt. Support a single keystroke, a line of text or a timed response when the game asks for it. |
| Game controls | Resume, save, restore, restart, return to the collection and view credits. Show undo only when it can be performed reliably. Confirm before discarding progress. |
| Navigation | Give each edition a stable link. Opening the home page always shows the game selection. A player can resume a saved game from its card. |
| Accessibility | Keep controls usable by keyboard and at narrow widths. Make narrative text and prompts available to assistive technology wherever the runtime exposes them. |

Historical games keep their own parsers. The player passes through lines or keys and displays the resulting text or screen updates. It must handle prompts such as a yes/no question or a request to press Space without assuming every input is a new move.

## 5. Saves and resume

Store progress in the browser, separately for each game and edition. Keep an automatic resume point and allow named saves. Support export and import so players can move a save between devices or keep it before clearing site data. Explain that local saves belong to the current browser and device.

A restored game must resume at the correct prompt with the same inventory, location, timers and game state. Preserve original SAVE and RESTORE commands where available. An emulator may capture the whole machine when that is necessary for faithful resume.

If browser storage is unavailable, saving fails or a file is incompatible, explain the problem and preserve the current game and any existing good save. Never claim that a game was saved when it was not.

## 6. Distribution and verification

**Current status.** The March 31 original and the 350-point expansion build and pass standalone verification from a clean Windows x64 checkout. Local players and tests use the npm UAI development dependency pinned by the lockfile. Release preparation must work independently with the verified local Cave build, the reviewed operator-supplied ScottFree package and installed build dependencies.

The repository supplies the reusable player, interpreter integrations, approved game materials, listings, credits, build instructions and replay tests. Include or pin everything needed to build the playable editions. A clean checkout must work without access to private repositories, a private server or the maintainer's computer.

Run [collection preparation](README.md#prepare-the-collection-for-local-review) from the repository root. Build one `original-adventure-collection` archive with default and browser exports for `./cave`, `./scott-free` and `./z-machine`. Include the two Cave editions, all supplied ScottFree listings and the reviewed Zork trilogy. Preserve selectors, identities, dates and original game bytes. Reject collisions, unexpected paths, changed interpreter bytes and missing corresponding source or notices. Treat the supplied game files as data. Omit unlisted games, unrelated scripts, toolchains, research files and saves.

Verify each edition’s opening, first command and checkpoint transfers in both directions. Preserve the original Cave Fortran and game data and the 18 ScottFree DAT files under each family’s research directory. Record credits, upstream archive references and per-file SHA-256 checksums. Verify these bytes in CI. Keep the unmodified ScottFree 1.14 source archive with its credits and checksum. Store staged packages, other downloaded archives, compiler files and private notes outside Git. Anthony Wood, the repository owner, approved the inclusion of the two reviewed Cave builds and the 1997 Scott Adams Collection 2.2 text conversions. This records a distribution decision. The original copyright and license terms remain in effect. Preserve the [Scott Adams credits and shareware notice](research/scott-adams/README.md#the-1997-shareware-release), ScottFree’s GPL, matching source, build instructions and notices, and the [Cave credits](THIRD-PARTY-NOTICES.txt). Review any additional data separately.

Preparation is local by default. Review the complete archive and SHA-256 checksums before requesting a GitHub draft for the exact pushed commit. Publication is a separate manual step.

Take a Lantern selects a reviewed collection revision and provides its own branding, navigation and hosting. Each game has one authoritative listing in this collection. The site can combine those listings with the community catalog without copying game definitions between repositories.

For each edition, compare the opening, ordinary commands, misunderstood input, win and loss paths, and save and restore against the source game. Exercise both desktop and phone layouts. Record which differences are intentional, which remain unresolved and what has yet to be tested.

For [Infocom](research/z-machine.md), verify the story hash, header version, release, serial, length and checksum. Preserve the original parser and distinguish host controls from the story’s own save slot. Include dynamic memory, stack, pending input, windows and random state in edition-bound checkpoints. Test cross-runtime restores, compare transcripts with a second interpreter and retain locally supplied games and promotional files outside the archive.

Validate the March 31 program’s 331 message rows. Play the [full 350-point route](research/colossal-cave/routes/woods-350.txt) to Grandmaster and compare the complete normalized transcript with the native Fortran study. For both editions compare 26 consecutive [fresh-process restores](colossal-cave/cave-8086/verify.mjs) against uninterrupted play. Verify offline browser restore, correct prompt handling and rejection of the other edition’s saves. Record source changes and any known differences in timing or randomness before release.

Anthony Wood’s early games belong in [AW UAI Early Adventures](https://github.com/twiddlingbits/aw-uai-early-adventures). Keep their ports, listings and regression cases there. Both collections can use the same UAI hosts.

## Questions for review

- When an original bug prevents progress, should players choose between historical and corrected editions?
- Should the player offer an original terminal appearance alongside the standard Take a Lantern presentation?
- Should the browser interface offer a file picker in addition to the Z-machine command-line launcher?
