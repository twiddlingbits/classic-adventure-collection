// The distribution module exports the same UAI engine as the Node entry.
import {verifyInput} from '../experiments/cave-8086/inputs.mjs'
import {build} from 'esbuild'
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {join} from 'node:path'
import assert from 'node:assert/strict'
const root=fileURLToPath(new URL('../',import.meta.url))
const read=path=>readFileSync(join(root,path),'utf8').replaceAll('\r\n','\n')
const notice=name=>name+' '+JSON.parse(read('node_modules/'+name+'/package.json')).version+'\n'+read('node_modules/'+name+'/LICENSE')
const pkg='packages/colossal-cave-1977'
verifyInput('cpu8086.mjs',join(root,pkg,'runtime/cpu8086.mjs'))
const folder=join(root,pkg,'browser')
mkdirSync(folder,{recursive:true})
const notices=['CPU8086.js by Dao Hai Nam (e2a2a8d256da9da899f3023e8f36fc6edeaa95bb)',
  'https://github.com/daohainam/emulator-8086-js',...['buffer','base64-js','ieee754','fflate','@noble/hashes'].map(notice)]
const id='colossal-cave-1977/engine',name='engine'
const result=await build({
  absWorkingDir:root,entryPoints:[pkg+'/engine.mjs'],inject:['offline/buffer.mjs'],
  bundle:true,platform:'browser',format:'esm',target:'es2022',minify:true,write:false,metafile:true,
  banner:{js:'/*\n'+notices.join('\n')+'\n*/'}
})
const out=result.outputFiles[0]
assert.equal(result.outputFiles.length,1)
assert.deepEqual(Object.values(result.metafile.outputs)[0].imports,[])
assert.doesNotMatch(out.text,/\bnode:|\b(?:require|eval|import)\s*\(|new Function\(|__dirname/)
const {engine}=await import('data:text/javascript;base64,'+Buffer.from(out.contents).toString('base64'))
assert.equal(engine.id,id)
assert.equal(engine.apiVersion,1)
assert.equal(typeof engine.createSession,'function')
writeFileSync(join(folder,name+'.mjs'),out.contents)
console.log(id,out.contents.length,'bytes')
