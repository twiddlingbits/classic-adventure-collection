# Original adventure research

Use this index for edition decisions, interpreter comparisons, sources and test evidence. Implementation work lives in the family directories [colossal-cave](../colossal-cave/), [scott-adams](../scott-adams/) and [infocom](../infocom/).

A fresh clone includes the [Cave Fortran and data](colossal-cave/sources/README.md), [Scott Adams game databases](scott-adams/sources/README.md), [Zork story files](infocom/sources/README.md) and [ScottFree source archive](scott-adams/sources/README.md#scottfree-114). Run `sha256sum -c SHA256SUMS` in each source directory to check the files.

| Subject | Findings | Status |
| --- | --- | --- |
| [Colossal Cave](colossal-cave/README.md) | March 31 original and the Crowther and Woods 350-point expansion, [source and runtime notices](colossal-cave/distribution.md), [walkthroughs](colossal-cave/routes/) and [earlier Classic studies](colossal-cave/classic/) | Both editions tested on Node and in the browser |
| [Scott Adams and Adventure International](scott-adams/README.md) | [1997 edition origins](scott-adams/README.md#the-1997-shareware-release), [interpreter assessment](scott-adams/engine-assessment.md) and display behavior | [18 local entries and 13 TRS-80 comparisons](scott-adams/trs80-comparison.md) |
| [Infocom and the Z-machine](z-machine.md) | Three reviewed V3 stories and independent interpreter checks | Node and Chrome walkthroughs, cross-runtime restores and local promotional tests |

The earlier Cave study explored expressing game logic in Classic rules. The released-game approach here builds from the Fortran sources and runs the resulting programs on an emulated CPU. The [8086 build](../colossal-cave/cave-8086/README.md) and [native Woods reference](../colossal-cave/woods-350/README.md) document how to repeat the comparison. Walkthroughs and regression fixtures contain spoilers.

When evaluating a new family, record the exact input format, edition, source, terms for the engine and game separately, tested revision, remaining differences and a repeatable check. Mark an edition playable only after its recorded tests pass.
