# Infocom source records

Microsoft, Team Xbox and Activision [announced the MIT release](https://opensource.microsoft.com/blog/2025/11/20/preserving-code-that-shaped-generations-zork-i-ii-and-iii-go-open-source/) on November 20, 2025. Each linked repository contains a compiled V3 story in `COMPILED/`. These are the exact inputs for the collection. All three repositories have the same [MIT license](LICENSE). Retain the in-game notices too.

| Story | First published | Selected release | Pinned upstream file |
| --- | --- | --- | --- |
| Zork I, The Great Underground Empire | 1980 | 119, 880429 | [zork1.z3](https://github.com/historicalsource/zork1/blob/97b7b3d68c075dd9af7da499c3e9690ada3471fd/COMPILED/zork1.z3) |
| Zork II, The Wizard of Frobozz | 1981 | 63, 860811 | [zork2.z3](https://github.com/historicalsource/zork2/blob/3da9661098809788a99cef00f00c865c6c204f96/COMPILED/zork2.z3) |
| Zork III, The Dungeon Master | 1982 | 25, 860811 | [zork3.z3](https://github.com/historicalsource/zork3/blob/3ec9ed412b5f3cafe65d83c727d07db1fe4a86a8/COMPILED/zork3.z3) |

Marc Blank, Dave Lebling, Bruce Daniels and Tim Anderson created Zork. Infocom published the trilogy. These later revisions preserve the program and writing for the Z-machine. The original publication year and build date have separate fields. Each edition key contains its release and serial. The collection leaves the story files unchanged.

Run `sha256sum -c SHA256SUMS` in this directory. On any supported Node.js platform `node --test infocom/*.test.mjs` from the root also checks the recorded hashes, version, release, serial, encoded file length and Z-machine checksum.

See the [technical assessment](../../z-machine.md), [play instructions](../../../infocom/README.md) and [runtime notices](../../../THIRD-PARTY-NOTICES.txt).
