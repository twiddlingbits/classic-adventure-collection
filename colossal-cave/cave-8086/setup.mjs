// Only this explicit setup command downloads files. The compiler build is offline.
import {execFileSync} from 'node:child_process'
import {existsSync,mkdirSync,mkdtempSync,renameSync,rmSync} from 'node:fs'
import {join} from 'node:path'
import {fileURLToPath} from 'node:url'
import {inputs,verifyInput} from './inputs.mjs'

if(process.platform!=='win32'||process.arch!=='x64')throw Error('The pinned Open Watcom compiler requires Windows x64.')
const root=fileURLToPath(new URL('../../.local/cave-8086/',import.meta.url))
mkdirSync(root,{recursive:true})
const work=mkdtempSync(join(root,'setup-'))
try{
  for(const [name,{url}] of Object.entries(inputs)){
    const target=join(root,name)
    if(existsSync(target)){
      verifyInput(name,target)
      console.log('Verified cached',name)
      continue
    }
    const temp=join(work,name)
    console.log('Fetching',url)
    execFileSync('curl.exe',['-q','--proto','=https','--fail','--silent','--show-error',
      '--location','--max-time','300','--retry','2','--output',temp,url],{stdio:'inherit'})
    verifyInput(name,temp)
    renameSync(temp,target)
  }
  // Extract from the verified archive each time. Never launch the installer.
  execFileSync('tar.exe',['-xf',join(root,'watcom.exe'),'-C',work,'binnt64','lib286'],{stdio:'inherit'})
  execFileSync(process.execPath,[join(import.meta.dirname,'build.mjs')],{
    stdio:'inherit',env:{...process.env,WATCOM:work,CAVE_CPU:join(root,'cpu8086.mjs')}
  })
}finally{
  rmSync(work,{recursive:true,force:true,maxRetries:3})
}
