import assert from 'node:assert/strict'
import {test} from 'node:test'
import {dirname,join} from 'node:path'
import {tmpdir} from 'node:os'
import {copyFileSync,mkdirSync,mkdtempSync,readFileSync,rmSync,writeFileSync} from 'node:fs'
import {dat} from '../scott-adams/oracle/relay.mjs'
import {assemble,operatorInput} from './prepare.mjs'

// Use only the supplied engine component and the project's original diagnostic game.
test('assemble a reviewed ScottFree package without running its scripts',t=>{
  const input=operatorInput()
  const tmp=mkdtempSync(join(tmpdir(),'collection-test-'))
  t.after(()=>rmSync(tmp,{recursive:true,force:true}))
  const pkg=JSON.parse(readFileSync(join(input,'package.json')))
  const candidate=assemble(input)
  for(const path of candidate.keys()){
    if(!path.startsWith('scott-free/')||path.startsWith('scott-free/games/')||path.endsWith('/bind-engine.mjs'))continue
    const file=path.slice('scott-free/'.length)
    mkdirSync(dirname(join(tmp,file)),{recursive:true})
    copyFileSync(join(input,file),join(tmp,file))
  }
  const launch='games/relay/listing.json'
  pkg.scripts={prepare:'exit 1'}
  pkg.uai.listings={relay:'./'+launch}
  const listing={id:'relay-hut',edition:'test',title:'Relay Hut',updated:'2027',
    entry:'relay.dat',engine:'scott-free/engine',requires:[]}
  const set=(path,data)=>writeFileSync(join(tmp,path),JSON.stringify(data))
  mkdirSync(join(tmp,'games/relay'),{recursive:true})
  set('package.json',pkg)
  set(launch,listing)
  writeFileSync(join(tmp,'games/relay/relay.dat'),dat)
  writeFileSync(join(tmp,'games/relay/notes.txt'),'Private draft')
  writeFileSync(join(tmp,'games/relay/extra.dat'),'Unlisted')
  set(launch,{...listing,id:'voodoo-castle',edition:'shareware',updated:'1997'})
  const castle=assemble(tmp)
  const dated=JSON.parse(castle.get('scott-free/'+launch))
  assert.equal(dated.originalPublishedYear,'1979')
  assert.equal(dated.updated,'1997')
  assert.equal(dated.edition,'shareware')
  const cover='games/relay/cover.webp'
  const commonCover=readFileSync(new URL('../scott-adams/art/cover.webp',import.meta.url))
  const castleCover=readFileSync(new URL('../scott-adams/art/voodoo-castle.webp',import.meta.url))
  assert.deepEqual(castle.get('scott-free/'+cover),castleCover)
  assert.notDeepEqual(castleCover,commonCover)
  set(launch,{...listing,id:'voodoo-castle'})
  assert.deepEqual(assemble(tmp).get('scott-free/'+cover),commonCover)
  set(launch,{...listing,id:'return-to-pirates-isle',edition:'shareware',updated:'1997'})
  const pirate=JSON.parse(assemble(tmp).get('scott-free/'+launch))
  assert.equal(pirate.originalPublishedYear,'1983')
  assert.equal(pirate.updated,'1997')
  set(launch,listing)
  const result=assemble(tmp)
  const combined=JSON.parse(result.get('package.json'))
  assert.deepEqual(Object.keys(combined.uai.listings),['march-31','woods-350','relay','zork1','zork2','zork3'])
  assert.deepEqual(Object.keys(combined.uai.engines),Object.keys(combined.exports))
  assert.equal(combined.uai.engines['./scott-free'].displayName,'ScottFree')
  assert.equal(combined.uai.engines['./cave'].displayName,'Colossal Cave 8086')
  assert.equal(combined.uai.engines['./z-machine'].displayName,'Z-machine')
  assert.equal(combined.uai.engine,'./z-machine')
  assert.deepEqual(combined.uai.extensions,['.z3','.z4','.z5','.z8'])
  for(const key of ['zork1','zork2','zork3']){
    assert.deepEqual(result.get('z-machine/games/'+key+'/cover.webp'),
      readFileSync(new URL('../infocom/art/'+key+'.webp',import.meta.url)))
  }
  assert.equal(JSON.parse(result.get('z-machine/games/zork1/listing.json')).edition,'r119-880429')
  assert.deepEqual([...result.keys()].filter(x=>/\.z[0-9]$/i.test(x)),
    [1,2,3].map(i=>'z-machine/games/zork'+i+'/zork'+i+'.z3'))
  assert.equal(combined.scripts,undefined)
  assert.deepEqual(JSON.parse(result.get('scott-free/'+launch)),{...listing,engine:combined.name+'/scott-free'})
  assert.equal(result.get('scott-free/games/relay/relay.dat').toString(),dat)
  assert.ok(!result.has('scott-free/games/relay/notes.txt')&&!result.has('scott-free/games/relay/extra.dat'))
  assert.deepEqual(result.get('scott-free/'+cover),commonCover)
  assert.equal(result.has('scott-free/art/cover.webp'),false)
  const replacement=result.get('cave/games/march-31/cover.webp')
  assert.notDeepEqual(replacement,commonCover)
  set(launch,{...listing,id:'voodoo-castle',edition:'shareware'})
  writeFileSync(join(tmp,cover),replacement)
  assert.deepEqual(assemble(tmp).get('scott-free/'+cover),replacement)
  for(const entry of ['../other.dat','other.mjs','CON.dat']){
    set(launch,{...listing,entry})
    assert.throws(()=>assemble(tmp),/DAT basename/)
  }
  set(launch,listing)
  set('package.json',{...pkg,uai:{listings:{'march-31':'./'+launch}}})
  assert.throws(()=>assemble(tmp),/duplicate selector/)
  set('package.json',pkg)
  writeFileSync(join(tmp,'browser/engine.mjs'),'\n// modified',{flag:'a'})
  assert.throws(()=>assemble(tmp),/Unreviewed ScottFree/)
})
