import {buildSync} from 'esbuild'
import {readFileSync} from 'node:fs'
import {resolve} from 'node:path'
import {reviewed,trilogy} from './library.mjs'

export function bundle(entry='engine.mjs'){
  const notices=readFileSync(new URL('../THIRD-PARTY-NOTICES.txt',import.meta.url),'utf8').replaceAll('\r\n','\n')
  const result=buildSync({entryPoints:[resolve(import.meta.dirname,entry)],platform:'browser',
    banner:{js:'/*\n'+notices+'*/'},bundle:true,format:'esm',write:false,target:'es2022',metafile:true})
  if(Object.values(result.metafile.outputs).some(o=>o.imports.length))throw Error('Expected standalone Z-machine module')
  return Buffer.from(result.outputFiles[0].contents)
}

export function addInfocom({add,listings,exports,seen}){
  const prefix='z-machine/'
  // Both conditions execute the very same module. Retain the collection's conventional paths.
  exports['./z-machine']={browser:'./z-machine/browser/engine.mjs',default:'./z-machine/engine.mjs'}
  add(prefix+'engine.mjs',Buffer.from("export {engine} from './browser/engine.mjs'\n"))
  add(prefix+'browser/engine.mjs',bundle())
  for(const key of Object.keys(trilogy)){
    const {listing,bytes}=reviewed(key)
    const identity=listing.id+'/'+listing.edition
    if(Object.hasOwn(listings,key)||seen.has(identity))throw Error('Duplicate Infocom edition '+key)
    seen.add(identity)
    const folder=prefix+'games/'+key+'/'
    listings[key]='./'+folder+'listing.json'
    add(folder+'listing.json',Buffer.from(JSON.stringify(listing,null,2)+'\n'))
    add(folder+listing.entry,bytes)
    const cover=readFileSync(new URL('./art/'+key+'.webp',import.meta.url))
    if(cover.length>200000||cover.toString('ascii',0,4)!=='RIFF'||cover.toString('ascii',8,12)!=='WEBP')
      throw Error('Expected a reviewed WebP cover for '+key)
    add(folder+'cover.webp',cover)
  }
}
