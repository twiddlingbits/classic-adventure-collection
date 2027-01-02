# Infocom and the Z-machine

[Microsoft’s November 2025 announcement](https://opensource.microsoft.com/blog/2025/11/20/preserving-code-that-shaped-generations-zork-i-ii-and-iii-go-open-source/) links the Zork I, II and III source releases and describes the ZIL tools. Check the actual license and build instructions for the selected edition. An open-source interpreter and the stories it reads have separate terms.

A player normally consumes a compiled Z-machine story. Keep the ZIL compilation step outside the UAI engine. Evaluate [zmachine](https://github.com/daniellockard/zmachine) for a portable TypeScript core and [Parchment](https://github.com/curiousdannii/parchment) as a browser reference. These are leads from the December interpreter review. No compatibility claim or tested Z-machine edition is included here.

Before proposing an edition, demonstrate line input, status display, random state, save and restore, and restart across Node and a browser using an original test story.
