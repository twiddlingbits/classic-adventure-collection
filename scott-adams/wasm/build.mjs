// Build only from an independently supplied, verified source tree.
// Never edit the original. The generated work stays under .local.
import fs from 'node:fs'
import {createHash} from 'node:crypto'
import {join,resolve} from 'node:path'
import {execFileSync} from 'node:child_process'

if (!process.argv[2]) throw Error('Specify an extracted ScottFree 1.14 directory')
const src=resolve(process.argv[2])
const dir=resolve(import.meta.dirname,'../../.local/scottfree')
fs.mkdirSync(dir,{recursive:true})
function source(file,expected){
  const bytes=fs.readFileSync(join(src,file))
  if(createHash('sha256').update(bytes).digest('hex')!==expected)throw Error('Unreviewed '+file)
  return bytes.toString('utf8')
}
fs.writeFileSync(join(dir,'Scott.h'),source('Scott.h','3f3692cde42c847a953b399b9b99aec30b8c6fabbd97927b2706338928180917'))
const raw=source('ScottCurses.c','9258751a46368dfa9033891c50e433899043c932d8ca13d75fb3dabba5856af2')
// Keep the original automatic, player and lighting passes. Yield at an
// empty prompt. On the next call, skip the already completed automatic pass.
const start=raw.indexOf('void main('), loop=raw.indexOf('while(1)',start), input=raw.indexOf('GetInput(&vb,&no);',loop)
if(start<0||loop<0||input<0)throw Error("wrong source")
let body=raw.slice(0,start).replace('wprintw(Bottom,word);','wprintw(Bottom,"%s",word);')
.replace(/(Output\([^\n]+;\s+wrefresh\(Bottom\);\s+)LineInput\(buf\);/,'if (!pending) { $1*vb=-1;return; } LineInput(buf);')
.replace(/void SaveGame[^]*?int PerformLine/,`void SaveGame(void){ Output("Use host save."); }
int PerformLine`)
.replaceAll('exit(', 'halt(')
.replace('&mn,&trm,&ct)','&mn,&trm)')
// Retain the upstream startup credit, wrapping and TRS80_STYLE display.
const banner=raw.slice(raw.indexOf('OutBuf("',start),raw.indexOf('LoadDatabase(f,',start))
if(!banner.startsWith('OutBuf("'))throw Error('Missing ScottFree banner')
body+='\nstatic void banner(void){'+banner+'}\n'
// Bound C buffers for the fields checked by the DAT reader.
body=body
  .replace('(n*100)/GameHeader.Treasures','GameHeader.Treasures ? (n*100)/GameHeader.Treasures : 0')
  .replace('char tmp[1024]', 'char tmp[4097]')
  .replace('char block[512]', 'char block[4097]')
  .replace('char word[80]', 'char word[4097]')
  .replace('char lastword[16]', 'char lastword[4097]')
body+=`
static void cycle(int opening){
 int vb,no;
 if(!opening)goto request;
 `+raw.slice(loop,input)+'request: GetInput(&vb,&no); if(vb<0)return; advanced=1;\n'+raw.slice(input+'GetInput(&vb,&no);'.length)
body=body.replaceAll('#include <curses.h>','#include "shim.h"')
body=body.replace('#include <signal.h>','').replace(/(int PerformActions[^]*?)\breturn;/,'$1return 0;')

fs.writeFileSync(join(dir,'trial.c'),'/* Modified for the UAI WebAssembly test. See scott-adams/wasm/build.mjs. */\n'+body+'\n#include "bridge.h"\n')
execFileSync(process.env.ZIG??'zig',['cc','-target','wasm32-wasi','-std=gnu11','-Os',
  '-I'+import.meta.dirname,'-Wno-deprecated-non-prototype','-fwrapv','-mexec-model=reactor',
  '-o','ref.wasm','trial.c'],{cwd:dir,stdio:'inherit'})
console.log(join(dir,'ref.wasm'),fs.statSync(join(dir,'ref.wasm')).size,'bytes')
