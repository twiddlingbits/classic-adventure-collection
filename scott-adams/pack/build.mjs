// Build an engine only. No game folders, install hooks or network inputs.
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {createHash} from 'node:crypto'
import {mkdirSync,mkdtempSync,readFileSync,writeFileSync,existsSync} from 'node:fs'
import {dirname,join,resolve} from 'node:path'
import {build,version as esbuildVersion} from 'esbuild'

const project=resolve(import.meta.dirname,'../..')
const external=resolve(process.argv[2]??join(project,'upstream'))
const sha=bytes=>createHash('sha256').update(bytes).digest('hex')
function verified(file,hash){
  const bytes=readFileSync(file)
  assert.equal(sha(bytes),hash,'Unreviewed source or license file: '+file)
  return bytes
}
function put(file,data){
  mkdirSync(dirname(file),{recursive:true})
  writeFileSync(file,data,{flag:'wx'})
}
const zig=JSON.parse(execFileSync(process.env.ZIG||'zig',['env'],{encoding:'utf8'}))
assert.equal(zig.version,'0.14.1')
assert.equal(esbuildVersion,'0.28.2')
const inputs={
  'ScottCurses.c':'9258751a46368dfa9033891c50e433899043c932d8ca13d75fb3dabba5856af2',
  'Scott.h':'3f3692cde42c847a953b399b9b99aec30b8c6fabbd97927b2706338928180917',
  README:'b4d0d077fa68021880129fa5e54caed10ac3e8d5c501479ffba6337a6f3ea82d',
  Makefile:'63ecfffc3284b22ffefc12d26698a4953114ecf0fe55c88aa6b70f1402d94f31',
  Definition:'33fbcd3bcddec409136cf5727c64e33c405e39affd41bd44ae30c5a2ddd98626'
}
const licenses={
  'LICENSE':'5c537d6853e005298a285d508cff9ac7192cea23576c840d485b2b586a7ff177',
  'lib/libc/musl/COPYRIGHT':'f9bc4423732350eb0b3f7ed7e91d530298476f8fec0c6c427a1c04ade22655af',
  'lib/libc/wasi/LICENSE':'673f577e363e80e0058bd78214683f045d1d0c63930969a87f01a1d87d7cf1d6',
  'lib/libc/wasi/LICENSE-APACHE':'a60eea817514531668d7e00765731449fe14d059d3249e0bc93b36de45f759f2',
  'lib/libc/wasi/LICENSE-APACHE-LLVM':'268872b9816f90fd8e85db5a28d33f8150ebb8dd016653fb39ef1f94f2686bc5',
  'lib/libc/wasi/LICENSE-MIT':'23f18e03dc49df91622fe2a76176497404e46ced8a715d9d2b67a7446571cca3',
  'lib/libc/wasi/libc-bottom-half/cloudlibc/LICENSE':'c8b789cf5a746611e6300a0cc7750dbf92b61912a709d04e639245f7290656d0',
  'lib/libc/wasi/libc-top-half/musl/COPYRIGHT':'f9bc4423732350eb0b3f7ed7e91d530298476f8fec0c6c427a1c04ade22655af'
}
const notices=Object.entries(licenses).map(([path,digest])=>
  'Zig 0.14.1 / '+path+'\n\n'+verified(join(dirname(zig.lib_dir),path),digest)).join('\n\n')
const original=Object.entries(inputs).map(([name,digest])=>[name,verified(join(external,name),digest)])
const gpl=verified(join(import.meta.dirname,'COPYING'),'edaef632cbb643e4e7a221717a6c441a4c1a7c918e6e4d56debc3d8739b233f6')

// Never reuse a dirty output tree or touch an active preview's .local/scottfree.
const parent=join(project,'.local')
mkdirSync(parent,{recursive:true})
let dist=join(parent,'scottfree-dist')
if(existsSync(dist))dist=mkdtempSync(dist+'-')
const pkg=join(dist,'package')
const src=join(pkg,'source')
const stage=join(dist,'compiler')
const json=data=>JSON.stringify(data,null,2)+'\n'
for(const [name,bytes] of original)put(join(src,'upstream',name),bytes)
for(const file of ['engine.mjs','dat.mjs','oracle/relay.mjs','wasm/session.mjs',
  'wasm/bridge.h','wasm/shim.h','wasm/build.mjs','pack/build.mjs','pack/README.md','pack/COPYING']){
  const contents=readFileSync(join(project,'scott-adams',file),'utf8').replaceAll('\r\n','\n')
  put(join(src,'scott-adams',file),contents)
  if(file.startsWith('wasm/'))put(join(stage,'scott-adams',file),contents)
}
put(join(src,'package.json'),json({private:true,type:'module',devDependencies:{esbuild:esbuildVersion}}))
execFileSync(process.execPath,[join(stage,'scott-adams/wasm/build.mjs'),join(src,'upstream')],{stdio:'inherit'})
const wasm=readFileSync(join(stage,'.local/scottfree/ref.wasm'))
const modified='Modified 2027-01-02 for UAI. See source/scott-adams/wasm/build.mjs.'
put(join(src,'generated/trial.c'),'/* '+modified+' */\n'+readFileSync(join(stage,'.local/scottfree/trial.c'),'utf8'))
const credit='ScottFree 1.14 by Alan Cox, copyright 1993-1995 Swansea University Computer Society.\n'+
  'GPL-2.0-or-later. No warranty. See COPYING, source/ and THIRD-PARTY-NOTICES.txt.\n'+modified
put(join(pkg,'COPYING'),gpl)
put(join(pkg,'THIRD-PARTY-NOTICES.txt'),credit+'\n\n'+notices)
put(join(pkg,'README.md'),readFileSync(join(src,'scott-adams/pack/README.md')))
const bundle=await build({
  absWorkingDir:src,platform:'browser',format:'esm',target:'es2022',bundle:true,
  minify:true,metafile:true,write:false,banner:{js:'/* '+credit+' */'},
  stdin:{resolveDir:src,contents:[
    "import {createEngine} from './scott-adams/engine.mjs'",
    "const bytes=Uint8Array.from(atob('"+wasm.toString('base64')+"'),ch=>ch.charCodeAt(0))",
    "export const engine=createEngine(await WebAssembly.compile(bytes))"
  ].join('\n')},
  // Relay Hut is an independent diagnostic fixture imported by the test constructor.
  plugins:[{name:'fixture',setup(builder){
    builder.onResolve({filter:/^\.\.\/oracle\/relay\.mjs$/},args=>({
      path:resolve(args.resolveDir,args.path),sideEffects:false
    }))
  }}]
})
const [output]=bundle.outputFiles
const meta=Object.values(bundle.metafile.outputs)[0]
assert.equal(bundle.outputFiles.length,1)
assert.deepEqual(meta.imports,[])
assert.ok(!Object.keys(meta.inputs).some(path=>path.includes('relay.mjs')))
assert.doesNotMatch(output.text,/\bnode:|\b(?:require|eval|import)\s*\(|new Function\(|__dirname/)
const {engine}=await import('data:text/javascript;base64,'+Buffer.from(output.contents).toString('base64'))
assert.equal(engine.id,'scott-free/engine')
assert.equal(engine.apiVersion,1)
assert.equal(typeof engine.createSession,'function')
put(join(pkg,'browser/engine.mjs'),output.contents)
put(join(pkg,'engine.mjs'),"export {engine} from './browser/engine.mjs'\n")
put(join(pkg,'package.json'),json({
  name:'scott-free',version:engine.version,private:true,type:'module',license:'GPL-2.0-or-later',
  exports:{'./engine':{browser:'./browser/engine.mjs',default:'./engine.mjs'}},
  uai:{engine:'./engine',extensions:[]}
}))

const command=process.platform==='win32'?
  [process.execPath,[join(dirname(process.execPath),'node_modules/npm/bin/npm-cli.js')]]:['npm',[]]
const [pack]=JSON.parse(execFileSync(command[0],
  [...command[1],'pack','--offline','--ignore-scripts','--pack-destination','..','--json'],
  {cwd:pkg,encoding:'utf8'}))
const archive=join(dist,pack.filename)
const digest=sha(readFileSync(archive))
put(join(dist,'SHA256SUMS'),digest+'  '+pack.filename+'\n')
console.log(JSON.stringify({archive,sha256:digest,integrity:pack.integrity,
  moduleSHA256:sha(output.contents),wasmSHA256:sha(wasm)},null,2))
