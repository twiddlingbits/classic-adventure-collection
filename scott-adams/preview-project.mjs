// Materialize a private UAI test project from separately supplied, reviewed
// inputs. Never add games to the engine archive or the public catalog.
import {readFileSync,writeFileSync,mkdirSync,mkdtempSync} from 'node:fs'
import {join,resolve} from 'node:path'
import {execFileSync} from 'node:child_process'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
import {reviewedSources} from './wasm/shareware.mjs'

export async function stagePreview(directory,archive,approved,output){
  const sources=reviewedSources(directory)
  const bytes=readFileSync(archive)
  assert.equal(createHash('sha256').update(bytes).digest('hex'),approved,'Unexpected engine archive')
  mkdirSync(output,{recursive:true})
  const project=mkdtempSync(join(output,'scott-review-'))
  const root=join(project,'node_modules','scott-free')
  mkdirSync(root,{recursive:true})
  execFileSync('tar',['-xzf','-','--strip-components=1','-C',root],{input:bytes})
  const write=(dir,path,data)=>writeFileSync(join(dir,path),JSON.stringify(data,null,2)+'\n')
  const pkg=JSON.parse(readFileSync(join(root,'package.json'),'utf8'))
  assert.equal(pkg.name,'scott-free')
  assert.equal(pkg.uai.engine,'./engine')
  assert.equal(Object.keys(pkg.uai.listings??{}).length,0)
  pkg.uai.listings={}
  pkg.private=true
  const games=[]
  for(const {id:selector,title,source,version} of sources){
    const id=title.toLowerCase().replaceAll("'",'').replace(/[^a-z0-9]+/g,'-').replace(/-$/,'')
    assert.match(id,/^[a-z0-9-]+$/)
    assert.ok(!games.some(g=>g.id===id))
    const dir=join(root,'games',selector)
    mkdirSync(dir,{recursive:true})
    const entry=source.entry
    const listing={id,edition:'shareware',title,updated:'1997',entry,engine:'scott-free/engine',requires:[],
      description:['The Scott Adams Collection 2.2',version].filter(Boolean).join(' · ')}
    write(dir,'listing.json',listing)
    writeFileSync(join(dir,entry),await source.read(entry))
    pkg.uai.listings[selector]='./games/'+selector+'/listing.json'
    const {entry:unused,...card}=listing
    games.push({...card,selector,localPackage:'scott-free',engineName:'ScottFree'})
  }
  write(root,'package.json',pkg)
  write(project,'package.json',{private:true,dependencies:{'scott-free':pkg.version}})
  write(project,'index.json',{version:1,shelves:[{id:'original',title:'Original Adventures',games}]})
  return project
}

if(import.meta.main){
  const [directory,archive,approved]=process.argv.slice(2)
  if(!approved)throw Error('Usage: node scott-adams/preview-project.mjs <collection> <reviewed-engine.tgz> <sha256>')
  console.log(await stagePreview(directory,archive,approved.toLowerCase(),resolve('.local')))
}
