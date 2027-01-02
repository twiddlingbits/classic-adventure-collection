# Play Infocom games

From the collection root, use Node.js 24 or newer. Install once with `npm ci --ignore-scripts`. No compiler, game server, AI account or separate game download is needed for the three included stories.

| Story | Terminal | Browser |
| --- | --- | --- |
| Zork I | `node play.mjs zork1` | `node play.mjs zork1 --web` |
| Zork II | `node play.mjs zork2` | `node play.mjs zork2 --web` |
| Zork III | `node play.mjs zork3` | `node play.mjs zork3 --web` |

Add `--ansi` to request the interactive terminal. The plain terminal also accepts redirected commands. In Zork I try `open mailbox`, `take leaflet` and `read leaflet`. Type `:help` for UAI commands and `:quit` to leave the terminal.

With `--web`, open [the local player](http://127.0.0.1:4382/) on this computer. The local server supplies the player and one story. The browser runs the game. After loading, playing a move works offline. Stop the server with Ctrl+C. Start it again with the same game to reload that journey.

## Saving a game

- The original `SAVE` and `RESTORE` commands use one virtual disk slot within the current journey. Each new native save replaces it.
- The UAI host owns named saves, undo, redo and restart. Try `:save house`, `:undo`, `:redo`, `:restore house` or `:restart` in the terminal. A host save includes the virtual disk and the current prompt.
- This terminal launcher keeps saves for the session. The browser preview stores progress in IndexedDB for the current browser profile, address and edition. Clearing site data removes those saves. Host restart starts a new machine.

## Other stories

Pass a raw story file you have permission to use. Story files are data. Use trusted inputs.

```sh
node play.mjs ./my-game.z5
node play.mjs ./my-game.z5 --web
```

The same adapter accepts Z-code versions 3, 4, 5 and 8. It checks the header, so a raw story with a different suffix such as `.dat` works here too. Extract the story first if you have a ZIP archive. Disk images, executable wrappers, Blorb containers and graphical V6 games are outside this adapter. The [research notes](../research/z-machine.md) distinguish tested games from format support.

With the new collection archive installed as a dependency of a UAI project, use `uai play original-adventure-collection --game zork1`. The export also advertises `.z3`, `.z4`, `.z5` and `.z8`. Use `uai play ./my-game.z5 --engine original-adventure-collection/z-machine` when more than one installed engine claims a file type.

## Verify the games

```sh
node --test infocom/*.test.mjs
node infocom/chrome.mjs
```

The second command needs Chrome or Edge. Set `CHROME_PATH` if it is installed elsewhere. `npm run test:infocom` runs both checks. The [regression routes](walks.mjs) contain spoilers.

### Optional promotional files

The [Interactive Fiction Archive](https://ifarchive.org/indexes/if-archive/infocom/demos/) preserves tutorials, sampler revisions, Mini-Zork I and the promotional Zork prequel. To download the eight Z-machine files for local testing, verify the pinned story hashes and run the promotional checks, use the first command below. The next commands use the local cache.

```sh
node infocom/promos.mjs --download
node infocom/promos.mjs
node infocom/chrome.mjs --promos
node play.mjs .local/infocom/minizork.z3
node play.mjs .local/infocom/ZTUU.Z5 --web
```

These files stay under the ignored `.local/infocom/` directory. The collection publisher reads only the three reviewed stories. A sampler excerpt does not include the full commercial game.
