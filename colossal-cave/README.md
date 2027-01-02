# Colossal Cave Adventure

Run commands from the [repository root](../README.md). Use `npm run build:cave` to prepare both editions, then `npm run verify:cave` to replay them. Use `npm run play -- 31` or `npm run play -- 350` with the terminal player installed.

| Directory | Purpose |
| --- | --- |
| [package](package/) | The UAI package, shared interpreter, game listings and covers |
| [cave-8086](cave-8086/) | Fortran compilation, CPU emulation and verification |
| [woods-350](woods-350/) | Independent native reference for the expanded edition |
| [offline](offline/) | Browser module and standalone player builds |
| [tests](tests/) | Cross-runtime checks and walkthroughs |

See [research and playtests](../research/colossal-cave/README.md) for edition choices and the earlier Classic adaptation.
