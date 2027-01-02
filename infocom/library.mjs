// Only reviewed releases belong in the collection. Local stories never enter this list.
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {readFileSync} from 'node:fs'
import {basename} from 'node:path'

const sources=new URL('../research/infocom/sources/',import.meta.url)
const checksums=new Map(readFileSync(new URL('SHA256SUMS',sources),'utf8').trim().split(/\r?\n/).map(line=>{
  const [hash,file]=line.split('  ')
  return [file,hash]
}))
export const trilogy={
  zork1:{title:'Zork I: The Great Underground Empire',release:119,serial:'880429',year:'1980',
    description:'A white house stands at the edge of a forest. Somewhere below it lie the treasures of the Great Underground Empire.'},
  zork2:{title:'Zork II: The Wizard of Frobozz',release:63,serial:'860811',year:'1981',
    description:'Follow a faint glow beyond the barrow and match wits with a wizard whose spells have one curious thing in common.'},
  zork3:{title:'Zork III: The Dungeon Master',release:25,serial:'860811',year:'1982',
    description:'A strange dream leaves you at the foot of an endless stair. What will the Dungeon Master ask of you?'}
}

export function reviewed(key){
  assert.ok(Object.hasOwn(trilogy,key),'Unknown Infocom edition')
  const {release,serial,year,title,description}=trilogy[key]
  const entry=key+'.z3'
  const bytes=readFileSync(new URL(entry,sources))
  assert.equal(createHash('sha256').update(bytes).digest('hex'),checksums.get(entry))
  assert.equal(bytes[0],3)
  assert.equal(bytes.readUInt16BE(2),release)
  assert.equal(bytes.toString('ascii',18,24),serial)
  assert.equal(bytes.readUInt16BE(26)*2,bytes.length)
  assert.equal(bytes.subarray(64).reduce((a,b)=>a+b,0)%65536,bytes.readUInt16BE(28))
  const updated='19'+serial.match(/../g).join('-')
  const listing={id:key,edition:'r'+release+'-'+serial,title,description,entry,updated,
    originalPublishedYear:year,engine:'original-adventure-collection/z-machine',requires:[]}
  return {listing,bytes}
}

export function localStory(key){
  if(Object.hasOwn(trilogy,key))return reviewed(key)
  const bytes=readFileSync(key)
  const id='local-'+createHash('sha256').update(bytes).digest('hex')
  return {listing:{id,edition:'local',title:basename(key),entry:basename(key)},bytes}
}

export function gameSource({listing,bytes}){
  return {listing,entry:listing.entry,async read(path){
    if(path!==listing.entry)throw Object.assign(Error('No such file'),{code:'ENOENT'})
    return bytes
  }}
}
