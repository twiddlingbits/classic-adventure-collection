// Pack only the checked Cave editions. Research files and other families stay outside the stage.
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {copyFileSync,existsSync,lstatSync,mkdirSync,mkdtempSync,readFileSync,realpathSync,rmSync,writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {dirname,join,sep} from 'node:path'

const root=join(import.meta.dirname,'..')
const source=realpathSync(join(import.meta.dirname,'package'))
const {name,version,uai}=JSON.parse(readFileSync(join(source,'package.json')))
assert.equal(name,'colossal-cave-1977')
assert.match(version,/^\d+\.\d+\.\d+(?:-[a-zA-Z0-9.-]+)?$/)
assert.ok(process.env.npm_execpath,'Run npm run release:prepare')
const editions=['march-31','woods-350']
assert.deepEqual(Object.keys(uai.listings).sort(),editions)
const files=['package.json','engine.mjs','dos.mjs','codec.mjs','browser-codec.mjs','runtime/cpu8086.mjs','browser/engine.mjs']
for(const edition of editions){
  const folder='games/'+edition+'/'
  assert.equal(uai.listings[edition],'./'+folder+'listing.json')
  for(const file of ['listing.json','cover.webp','cave.exe','text.dat','opening.json'])files.push(folder+file)
}

const temp=mkdtempSync(join(tmpdir(),'cave-pack-'))
try{
  const stage=join(temp,name)
  for(const file of files){
    const from=join(source,file),to=join(stage,file)
    assert.ok(lstatSync(from).isFile()&&realpathSync(from).startsWith(source+sep))
    mkdirSync(dirname(to),{recursive:true})
    copyFileSync(from,to)
  }
  const [packed]=JSON.parse(execFileSync(process.execPath,[process.env.npm_execpath,
    'pack','--json','--pack-destination',temp,'--offline','--ignore-scripts','--no-audit',
    '--no-fund','--no-update-notifier','--cache',join(temp,'cache')],{cwd:stage,encoding:'utf8'}))
  assert.equal(packed.filename,name+'-'+version+'.tgz')
  assert.deepEqual(packed.files.map(file=>file.path).sort(),files.sort())

  const bytes=readFileSync(join(temp,packed.filename))
  const output=join(root,'dist',packed.filename)
  mkdirSync(dirname(output),{recursive:true})
  if(existsSync(output))assert.ok(readFileSync(output).equals(bytes),'Different local archive already exists')
  else writeFileSync(output,bytes,{flag:'wx'})
  console.log('Prepared dist/'+packed.filename)
}finally{
  rmSync(temp,{recursive:true,force:true})
}
