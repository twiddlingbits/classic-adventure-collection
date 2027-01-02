// Read reviewed engine bytes and game data. Never run a supplied package's scripts.
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {createHash} from 'node:crypto'
import {existsSync,lstatSync,mkdirSync,mkdtempSync,readFileSync,readdirSync,realpathSync,
  renameSync,rmSync,writeFileSync} from 'node:fs'
import {dirname,join,resolve,sep} from 'node:path'
import {addInfocom} from '../infocom/build.mjs'
import {bindEngine} from './bind-engine.mjs'
import {verifySessions} from './check.mjs'

const repo=resolve(import.meta.dirname,'..')
const {name,version}=JSON.parse(readFileSync(join(repo,'package.json')))
assert.equal(name,'original-adventure-collection')
assert.match(version,/^\d+\.\d+\.\d+(?:-[a-zA-Z0-9.-]+)?$/)
const json=data=>Buffer.from(JSON.stringify(data,null,2)+'\n')
const slug=/^[a-z0-9][a-z0-9-]{0,80}$/
const reserved=/^(?:con|prn|aux|nul|com\d|lpt\d)(?:\.|$)/i

// ScottFree 1.14 standalone build, including corresponding source, GPL and notices.
// Bind the review to these bytes independently of the operator's listing set.
const scottFiles=[
  'COPYING','README.md','THIRD-PARTY-NOTICES.txt','browser/engine.mjs','engine.mjs',
  'source/generated/trial.c','source/package.json','source/scott-adams/dat.mjs',
  'source/scott-adams/engine.mjs','source/scott-adams/oracle/relay.mjs',
  'source/scott-adams/pack/COPYING','source/scott-adams/pack/README.md',
  'source/scott-adams/pack/build.mjs','source/scott-adams/wasm/bridge.h',
  'source/scott-adams/wasm/build.mjs','source/scott-adams/wasm/session.mjs',
  'source/scott-adams/wasm/shim.h','source/upstream/Definition','source/upstream/Makefile',
  'source/upstream/README','source/upstream/Scott.h','source/upstream/ScottCurses.c'
]
const scottHash='28db919adb419aa418656cadf5f430b444e2cdb2ae48be272434f92dda4cefd3'

function file(root,path,limit=4*1024*1024){
  const from=join(root,path)
  const stat=lstatSync(from)
  assert.ok(stat.isFile()&&stat.size>0&&stat.size<=limit&&realpathSync(from).startsWith(root+sep),
    'Expected a regular package file: '+path)
  return readFileSync(from)
}

// First releases of the games in the 1997 collection. Sources in research/scott-adams/README.md.
const publishedYears=new Map([
  ['adventureland','1978'],
  ['pirate-adventure','1978'],
  ['adventureland-sampler-version','1979'],
  ['secret-mission','1979'],
  ['voodoo-castle','1979'],
  ['the-count','1979'],
  ['strange-odyssey','1979'],
  ['mystery-fun-house','1979'],
  ['pyramid-of-doom','1979'],
  ['ghost-town','1980'],
  ['savage-island-part-i','1980'],
  ['savage-island-part-ii','1981'],
  ['the-golden-voyage','1981'],
  ['sorcerer-of-claymorgue-castle','1983'],
  ['return-to-pirates-isle','1983'],
  ['buckaroo-banzai','1984'],
  ['the-hulk','1984'],
  ['spiderman','1984']
])

export function assemble(directory){
  const result=new Map()
  const listings=Object.create(null),exports={},seen=new Set()
  function add(path,data){
    assert.ok(!result.has(path),'Repeated archive path: '+path)
    result.set(path,data)
  }
  for(const family of ['cave','scott-free']){
    const cave=family==='cave'
    const root=realpathSync(cave?join(repo,'colossal-cave/package'):directory)
    const pkg=JSON.parse(file(root,'package.json',65536))
    const original=cave?'colossal-cave-1977':'scott-free'
    assert.equal(pkg.name,original)
    const spec={browser:'./browser/engine.mjs',default:'./engine.mjs'}
    assert.deepEqual(pkg.exports['./engine'],spec)
    const engine=name+'/'+family
    exports['./'+family]={browser:'./'+family+'/browser/engine.mjs',default:'./'+family+'/engine.mjs'}
    const hash=createHash('sha256')
    const runtime=cave?['engine.mjs','browser/engine.mjs','codec.mjs','browser-codec.mjs',
      'dos.mjs','runtime/cpu8086.mjs']:scottFiles
    for(const path of runtime){
      const bytes=file(root,path)
      if(!cave)hash.update(path+':'+bytes.length+':').update(bytes)
      const adapt=path==='browser/engine.mjs'||(cave&&path==='engine.mjs')
      add(family+'/'+path,adapt?bindEngine(bytes,original+'/engine',engine,version):bytes)
    }
    if(!cave)assert.equal(hash.digest('hex'),scottHash,'Unreviewed ScottFree build or missing source')
    const keys=Object.keys(pkg.uai.listings)
    assert.ok(keys.length>0&&keys.length<=128,'Expected 1 to 128 supplied listings')
    if(cave)assert.deepEqual([...keys].sort(),['march-31','woods-350'])
    for(const selector of keys){
      assert.ok(slug.test(selector)&&!reserved.test(selector)&&!Object.hasOwn(listings,selector),'Invalid or duplicate selector')
      const folder='games/'+selector+'/'
      const path=folder+'listing.json'
      assert.equal(pkg.uai.listings[selector],'./'+path)
      const listing=JSON.parse(file(root,path,65536))
      assert.equal(listing.engine,original+'/engine')
      for(const field of [listing.id,listing.edition])assert.ok(typeof field==='string'&&slug.test(field),'Invalid edition identity')
      const identity=listing.id+'/'+listing.edition
      assert.ok(!seen.has(identity),'Duplicate edition: '+identity)
      seen.add(identity)
      if(cave)assert.equal(listing.entry,'cave.exe')
      else assert.ok(typeof listing.entry==='string'&&/^[a-z0-9][a-z0-9_-]{0,80}\.dat$/i.test(listing.entry)&&
        !reserved.test(listing.entry),'Expected a DAT basename')
      listings[selector]='./'+family+'/'+path
      if(!cave&&listing.edition==='shareware'&&publishedYears.has(listing.id))
        listing.originalPublishedYear=publishedYears.get(listing.id)
      add(family+'/'+path,json({...listing,engine}))
      const resources=cave?[listing.entry,'text.dat','opening.json']:[listing.entry]
      if(cave||existsSync(join(root,folder,'cover.webp')))resources.push('cover.webp')
      else {
        const art='scott-adams/art/'+listing.id+'.webp'
        const cover=listing.edition==='shareware'&&existsSync(join(repo,art))?art:'scott-adams/art/cover.webp'
        add(family+'/'+folder+'cover.webp',file(repo,cover))
      }
      for(const item of resources)add(family+'/'+folder+item,file(root,folder+item,/\.dat$/i.test(item)&&!cave?65536:4*1024*1024))
    }
  }
  addInfocom({add,listings,exports,seen})
  add('THIRD-PARTY-NOTICES.txt',file(repo,'THIRD-PARTY-NOTICES.txt'))
  add('scott-free/source/bind-engine.mjs',file(repo,'publisher/bind-engine.mjs'))
  add('README.md',file(repo,'publisher/README.md'))
  const imports={'#codec':{browser:'./cave/browser-codec.mjs',default:'./cave/codec.mjs'}}
  const engines={'./cave':{displayName:'Colossal Cave 8086'},'./scott-free':{displayName:'ScottFree'},
    './z-machine':{displayName:'Z-machine'}}
  add('package.json',json({name,version,private:true,type:'module',imports,exports,uai:{listings,engines,
    engine:'./z-machine',extensions:['.z3','.z4','.z5','.z8']}}))
  return result
}

// Build entirely in an empty directory. Keep an existing review intact on any failure.
async function pack(files,dist){
  mkdirSync(dist,{recursive:true})
  assert.ok(lstatSync(dist).isDirectory())
  const temp=mkdtempSync(join(dist,'.prepare-'))
  try{
    const stage=join(temp,'package')
    for(const [path,bytes] of files){
      const output=join(stage,path)
      mkdirSync(dirname(output),{recursive:true})
      writeFileSync(output,bytes,{flag:'wx'})
    }
    await verifySessions(stage)
    const [packed]=JSON.parse(execFileSync(process.execPath,[process.env.npm_execpath,
      'pack','--json','--pack-destination',temp,'--offline','--ignore-scripts','--no-audit',
      '--no-fund','--no-update-notifier','--cache',join(temp,'cache')],{cwd:stage,encoding:'utf8'}))
    assert.equal(packed.filename,name+'-'+version+'.tgz')
    assert.deepEqual(packed.files.map(f=>f.path).sort(),[...files.keys()].sort())
    const target=join(dist,'package')
    const archive=join(dist,packed.filename)
    const bytes=readFileSync(join(temp,packed.filename))
    const conflict='A different local review exists. Move it aside before preparing a new candidate.'
    if(existsSync(archive))assert.ok(readFileSync(archive).equals(bytes),conflict)
    if(existsSync(target)){
      assert.ok(lstatSync(target).isDirectory(),conflict)
      const paths=readdirSync(target,{recursive:true,withFileTypes:true}).filter(f=>!f.isDirectory())
      assert.equal(paths.length,files.size,conflict)
      for(const [path,bytes] of files)assert.ok(file(realpathSync(target),path).equals(bytes),conflict)
    }else renameSync(stage,target)
    if(!existsSync(archive))writeFileSync(archive,bytes,{flag:'wx'})
    console.log('Prepared locally:',packed.filename,createHash('sha256').update(bytes).digest('hex'))
  }finally{
    rmSync(temp,{recursive:true,force:true})
  }
}

export function operatorInput(){
  const configured=join(repo,'.local/scott-free-package.path')
  const directory=resolve(process.env.UAI_SCOTTFREE_PACKAGE||
    (existsSync(configured)?readFileSync(configured,'utf8').trim():join(repo,'.local/scott-free-package')))
  if(!existsSync(join(directory,'package.json')))throw Error('Set UAI_SCOTTFREE_PACKAGE to the reviewed package with game listings.')
  return directory
}

if(import.meta.main){
  await pack(assemble(operatorInput()),join(repo,'dist'))
}
