import {build} from 'esbuild'
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import {resolve} from 'node:path'
import {fileURLToPath} from 'node:url'
const root=fileURLToPath(new URL('../../',import.meta.url))
const local=resolve(root,'.local/offline')
mkdirSync(local,{recursive:true})
const page=readFileSync(new URL('index.html',import.meta.url),'utf8')
for(const edition of ['march-31','woods-350']){
  const dir=resolve(root,'colossal-cave/package/games/',edition)
  const listing=JSON.parse(readFileSync(resolve(dir,'listing.json')))
  if(listing.edition!==edition||listing.engine!=='colossal-cave-1977/engine'||listing.entry!=='cave.exe')throw Error('Unexpected edition')
  const data=Object.fromEntries([listing.entry,'text.dat','opening.json'].map(name=>[name,readFileSync(resolve(dir,name),'base64')]))
  const result=await build({
    absWorkingDir:root,bundle:true,platform:'browser',format:'iife',target:'es2022',write:false,
    entryPoints:['colossal-cave/offline/player.mjs'],inject:['colossal-cave/offline/buffer.mjs'],minify:true,
    define:{BUNDLE:JSON.stringify({listing,data})}
  })
  const html=page.replace('/*BUNDLE*/',()=>result.outputFiles[0].text.replace(/<\/script/gi,'<\\/script'))
  const file=resolve(local,edition+'.html')
  writeFileSync(file,html)
  console.log(file,Buffer.byteLength(html),'bytes')
}
