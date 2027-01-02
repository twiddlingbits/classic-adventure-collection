# Original Adventure Collection

The collection combines two editions of *Colossal Cave Adventure* with adventures interpreted by ScottFree. Each game retains its own listing, edition identity and save data.

Install the reviewed archive in a clean project with an installed Universal Adventure Interface (UAI) CLI. Run `uai play original-adventure-collection` to choose a game. Use `--game march-31` or another key from `uai.listings` for direct play. Both engine exports offer a Node default and a standalone browser module.

- `original-adventure-collection/cave` runs both Cave editions. Supply each listing’s `cave.exe`, `text.dat` and `opening.json` together. See [component notices](THIRD-PARTY-NOTICES.txt).
- `original-adventure-collection/scott-free` reads the DAT named by each supplied listing. It uses ScottFree 1.14 in TRS-80 display mode. See the [interpreter’s build instructions](scott-free/README.md), [GPL](scott-free/COPYING), [runtime notices](scott-free/THIRD-PARTY-NOTICES.txt) and [corresponding source](scott-free/source/).

To reproduce the ScottFree module, follow the standalone rebuild instructions from `scott-free/source/`. Pass the resulting browser module bytes to the included `bindEngine` function in `scott-free/source/bind-engine.mjs` along with `scott-free/engine`, `original-adventure-collection/scott-free` and the collection’s package version. This final step changes the advertised export ID and version. Game files are separate inputs.

## Credits

Will Crowther wrote the March 31, 1977 original of *Colossal Cave Adventure*. Crowther and Don Woods created the 350-point expansion. The two editions share a modern cover illustration created for Take a Lantern. See the [Cave component and compiler credits](THIRD-PARTY-NOTICES.txt).

Scott Adams and Adventure International created the adventures in the 1997 shareware collection. Paul David Doherty converted the text data for 17 games and a sampler. See the [collection README and shareware notice](https://unbox.ifarchive.org/0d0llaky8n/0readme.txt) for individual versions, credits and terms. The game copyrights remain with their respective owners.

Alan Cox wrote the independent ScottFree interpreter, copyright 1993–1995 Swansea University Computer Society. Its GNU General Public License applies to the interpreter. Game files retain their own terms.
