// Local playtests only. Never read by the publisher or the engine.
import {createHash} from 'node:crypto'
import {existsSync,mkdirSync,readFileSync,writeFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {unzipSync} from 'fflate'
import {runWalkthrough} from 'universal-adventure-interface/walk'
import {engine} from './engine.mjs'
import {gameSource,localStory} from './library.mjs'

const folder=new URL('../.local/infocom/',import.meta.url)
const archive='https://ifarchive.org/if-archive/infocom/demos/'
const sources=[
  ['minizork.z3','c74f01a232e8df4b05d7ebcba14870143f49b3c9a25f194f7a7d2c69e31ea4a6'],
  ['sampler1_R26.z3','8a333e2381095439acb66db43385f4f94ba5fe63c478c95079ae764bacd2942b'],
  ['sampler1_R52.z3','ed2c75188b4a20d4b9b8ec499d9fa4f913999b15bfacdf2fa7a2af513e5efda4'],
  ['sampler1_R53.z3','ed2d8edd2084cfa38762c9e834c7958b7ed5f2ac666f6d7c40c8948397a8e943'],
  ['sampler1_R55.z3','7a2e5b7698f42a83e73dab5d9c5fbead294cf7b407f6daa8fe57caa429bd35bf'],
  ['sampler2.z3','c60b85b61d89a9684cb60436efac92c521bc17f925e1f928bc62086abb1d511b'],
  ['zork_1_demo.z3','bd2792c0ddde0d0bca4eba3b3780c444683d4c1d665fe3fb68f555ab12d2d996','zork_1_demo.zip'],
  ['ZTUU.Z5','c5c120169e5b210dd462834439a76ba90e2c78f1c063af6caa9548eeebd7cee8','ztuu.zip']
]

async function acquire(file,zip){
  const response=await fetch(archive+(zip??file),{signal:AbortSignal.timeout(30000)})
  if(!response.ok)throw Error('Download failed for '+file+' ('+response.status+')')
  const data=new Uint8Array(await response.arrayBuffer())
  if(data.length>2**20)throw Error('Unexpected archive size')
  return zip?unzipSync(data,{filter:f=>f.name===file&&f.originalSize<=524288})[file]:data
}

export function examples(file){
  let choices
  if(file==='minizork.z3')choices={'open mailbox':'leaflet'}
  else if(file==='ZTUU.Z5')choices={look:'New Excavation'}
  else if(file==='sampler2.z3')choices={z:'Zork I',i:'Tutorial',l:'LEATHER GODDESSES',t:'London vacation'}
  else if(file.startsWith('sampler1_R5'))choices={p:'Planetfall',i:'Infidel',z:'Zork I',w:'The Witness'}
  else choices={'':'Tutorial Game'}
  return Object.entries(choices).map(([command,textContains])=>({
    name:file+' '+command,opening:{input:'line'},steps:[
      ...(/sampler|demo/.test(file)?[{command:''}]:[]),
      {control:'save'},{command,expect:{textContains}},{control:'undo'},
      {control:'redo',expect:{textContains}},{control:'restore'},{control:'restart'}
    ]
  }))
}

export async function promos(download=false){
  if(download)mkdirSync(folder,{recursive:true})
  const cases=[]
  for(const [file,hash,zip] of sources){
    const path=new URL(file,folder)
    const cached=existsSync(path)
    if(!cached&&!download)throw Error('Run node infocom/promos.mjs --download first')
    const bytes=cached?readFileSync(path):await acquire(file,zip)
    if(!bytes||createHash('sha256').update(bytes).digest('hex')!==hash)throw Error('Unexpected story '+file)
    if(!cached)writeFileSync(path,bytes,{flag:'wx'})
    cases.push({story:localStory(fileURLToPath(path)),walks:examples(file)})
  }
  return cases
}

if(import.meta.main){
  for(const {story,walks} of await promos(process.argv.includes('--download'))){
    for(const walk of walks)await runWalkthrough(()=>engine.createSession(gameSource(story)),walk)
    console.log(story.listing.entry,walks.length,'local promotional routes passed')
  }
}
