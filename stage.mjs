// Materialize locally built working copies. Redistribution review is separate.
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import {createHash} from 'node:crypto'
const root=new URL('packages/colossal-cave-1977/',import.meta.url)
const build=new URL('./.local/cave-8086/',import.meta.url)
mkdirSync(new URL('runtime/',root),{recursive:true})
function copy(from,to) {
  const bytes=readFileSync(new URL(from,build))
  writeFileSync(new URL(to,root),bytes)
  console.log(createHash('sha256').update(bytes).digest('hex'),to)
}
copy('cpu8086.mjs','runtime/cpu8086.mjs')
for(const [day,edition] of [['31','march-31'],['350','woods-350']])for(const file of ['cave.exe','text.dat','opening.json'])
  copy(day+'/'+file,'games/'+edition+'/'+file)
