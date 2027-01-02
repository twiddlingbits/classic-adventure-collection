# Scott Adams interpreter evaluation

This is a test harness for a candidate interpreter. It contains **Signal Loom**, an original two-room diagnostic fixture, and no Adventure International game data. See the [research and results](../research/scott-adams/README.md) before interpreting a passing test.

## Run the comparison

Use the [collection setup](../README.md) with Node 24, the built UAI sibling package, npm dependencies and Chrome. Obtain only the four TypeScript engine files from [the reviewed revision](https://github.com/EricGrill/scott-adams-interpreter/tree/285b02f0f7ba9d07436148ceabea563c03977f4e/src/engine), preserving the upstream [MIT license](https://github.com/EricGrill/scott-adams-interpreter/blob/285b02f0f7ba9d07436148ceabea563c03977f4e/LICENSE). Keep those files in a separate local directory.

From the repository root, pass the directory containing `parser.ts`, `vm.ts`, `types.ts` and `actions.ts`.

```sh
node scott-adams/compare.mjs /path/to/src/engine
```

The runner checks the reviewed hashes before bundling in memory. It runs the same UAI walkthrough in Node and Chrome and transfers checkpoints both ways. No remote game requests are made. The output includes 13 probes, automatic actions and malformed input. Agreement across runtimes can include identical interpreter bugs.
