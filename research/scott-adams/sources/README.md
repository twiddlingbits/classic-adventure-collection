# Scott Adams game databases and interpreter source

Scott Adams and Adventure International produced these games. Paul David Doherty converted 17 adventures and one sampler to the ScottFree text format. These files are from [AdamsGames.zip](https://www.ifarchive.org/if-archive/scott-adams/games/scottfree/AdamsGames.zip), collection 2.2 (1997), preserved in the [collection release](https://github.com/twiddlingbits/original-adventure-collection/releases/tag/v0.1.1). See the [original README](https://unbox.ifarchive.org/0d0llaky8n/0readme.txt) for individual credits, versions and the shareware notice. Copyright remains with the respective owners.

[SHA256SUMS](SHA256SUMS) records each database and the interpreter archive. The [comparison notes](../trs80-comparison.md) record the checksum for AdamsGames.zip. The dates below are the [original publication years](../README.md#original-publication-years).

| Database | Game | Year |
| --- | --- | --- |
| [adv01.dat](adv01.dat) | Adventureland | 1978 |
| [adv02.dat](adv02.dat) | Pirate Adventure | 1978 |
| [adv03.dat](adv03.dat) | Secret Mission | 1979 |
| [adv04.dat](adv04.dat) | Voodoo Castle | 1979 |
| [adv05.dat](adv05.dat) | The Count | 1979 |
| [adv06.dat](adv06.dat) | Strange Odyssey | 1979 |
| [adv07.dat](adv07.dat) | Mystery Fun House | 1979 |
| [adv08.dat](adv08.dat) | Pyramid of Doom | 1979 |
| [adv09.dat](adv09.dat) | Ghost Town | 1980 |
| [adv10.dat](adv10.dat) | Savage Island, Part I | 1980 |
| [adv11.dat](adv11.dat) | Savage Island, Part II | 1981 |
| [adv12.dat](adv12.dat) | The Golden Voyage | 1981 |
| [adv13.dat](adv13.dat) | Sorcerer of Claymorgue Castle | 1983 |
| [adv14a.dat](adv14a.dat) | Return to Pirate's Isle | 1984 |
| [adv14b.dat](adv14b.dat) | Buckaroo Banzai | 1984 |
| [quest1.dat](quest1.dat) | The Hulk | 1984 |
| [quest2.dat](quest2.dat) | Spiderman | 1984 |
| [sampler1.dat](sampler1.dat) | Adventureland (sampler version) | 1979 |

Each DAT contains the game rules, vocabulary, rooms, objects and text.

## ScottFree 1.14

Alan Cox wrote the independent ScottFree interpreter. The [unmodified source archive](scottfree_1.14.orig.tar.gz) is a byte-for-byte copy of [Debian’s scottfree_1.14.orig.tar.gz](https://deb.debian.org/debian/pool/main/s/scottfree/scottfree_1.14.orig.tar.gz). It includes `ScottCurses.c`, `Scott.h`, `Makefile`, `Definition` and `README`. The C source credits Swansea University Computer Society, 1993–1995. See the [GNU GPL](../../../scott-adams/pack/COPYING) and the upstream notice for version 2 or later.

The [build](../../../scott-adams/wasm/build.mjs) verifies the original files, generates modified C in a local work directory and compiles it to WebAssembly. The [curses adapter](../../../scott-adams/wasm/shim.h) and [UAI bridge](../../../scott-adams/wasm/bridge.h) are tracked separately. See [build instructions](../../../scott-adams/wasm/README.md) to reproduce the port.
