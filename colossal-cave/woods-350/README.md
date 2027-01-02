# Adventure 350 · native Fortran reference

This local console build uses the Crowther and Woods 350-point PDP-10 program supplied by the owner. It runs the Fortran rules, parser and scoring with a portable console adapter. The [March editions](../../research/colossal-cave/README.md) have different source files and no scoring.

## Build and play

Use Python 3.11 or later and GNU Fortran on a little-endian system. The tested combination was Python 3.13.14 and GNU Fortran 16.2.0 (MSYS2 UCRT64) on Windows. Supply the reviewed `adv350-pdp10.tar.gz` archive. Run from the collection root.

```powershell
python colossal-cave/woods-350/woods.py build ./adv350-pdp10.tar.gz
python colossal-cave/woods-350/woods.py verify
python colossal-cave/woods-350/woods.py play
```

If the compiler is outside PATH, append `--compiler "path/to/gfortran.exe"` to the build command. Answer `no` to skip instructions. Try `enter building`, `take lamp`, `inventory` and `score`. Answer the quit question to continue or finish.

The build checks the archive’s SHA-256 before reading any members. The reviewed digest is `2516489a5ae78627c3f51a2ed2aed91cde7bf831f5d02f769a3a80499ec73c19`. The two Fortran inputs `adven.f4` and `advn2.f4` and their matching `adven.dat` were each compared byte for byte with the owner’s research copy. The archive stays unchanged. Generated source, converted data and executable stay under the ignored `.local/woods-350/` directory. Keep the archive and build products outside releases pending distribution review.

## Verification

The standalone smoke check covers instructions, travel, taking a lamp, inventory, an unknown word, a three-word command, scoring, hours, suspension and quitting.

With the private study’s `woods.in` and `full.in` available, run the longer checks.

```powershell
python colossal-cave/woods-350/woods.py verify --routes .local/classic-study/reference
```

The shorter route scores **81/350 in 49 turns**. The complete route scores **350/350 in 344 turns**, earning Adventurer Grandmaster. Both tests compare the entire output from the welcome question onward with digests of the earlier GNU Fortran study, folding whitespace. Five alternate endings score 330, 335, 315, 315 and 311. These checks cover the native build. The shared host, browser controls, checkpoint recovery and historical hardware fidelity need their own tests.

## Compatibility choices

- Convert DEC tab continuations and integer operations, packing five ASCII characters per 64-bit word. Check array bounds and guard the dwarf travel test against evaluation of discarded array references.
- Read up to 20 characters per command, fold ASCII case and accept one or two words. The original vocabulary lookup compares the first five letters. Character handling and integer overflow can differ from the PDP-10.
- Keep the program’s random generator. Simulate day 23 and minute 543 for ordinary play and the short route, or minute 68 for the full route. The clock advances one minute per read. The complete route depends on that starting clock.
- Skip site administration, startup statistics, access schedules and mainframe core-image saves. Hours are unrestricted and `suspend` explicitly reports that it is unavailable. Quitting the native process loses progress.
