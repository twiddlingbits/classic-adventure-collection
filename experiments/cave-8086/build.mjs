// Create local DOS builds straight from two reviewed PDP-10 archives. Never write to the source tree.
import {execFileSync, spawnSync} from 'node:child_process'
import {verifyInput} from './inputs.mjs'
import {mkdirSync, readFileSync, writeFileSync, copyFileSync, mkdtempSync} from 'node:fs'
import {resolve, join} from 'node:path'
import {fileURLToPath} from 'node:url'
import assert from 'node:assert/strict'

const root=fileURLToPath(new URL('../../.local/cave-8086/',import.meta.url))
const zip=resolve(process.argv[2] ?? join(root,'adv_crowther.zip'))
const woods=resolve(process.argv[3] ?? join(root,'adv350-pdp10.tar.gz'))
const watcom=resolve(process.env.WATCOM || join(root,'tools'))
const bin=join(watcom,'binnt64')
const cpu=resolve(process.env.CAVE_CPU || join(root,'cpu8086.mjs'))
verifyInput('adv_crowther.zip',zip)
verifyInput('adv350-pdp10.tar.gz',woods)
verifyInput('cpu8086.mjs',cpu)
mkdirSync(root,{recursive:true})
if(cpu!==resolve(root,'cpu8086.mjs'))copyFileSync(cpu,join(root,'cpu8086.mjs'))
function member(name){
  return execFileSync('tar',['-xOf',zip,name],{encoding:'ascii'}).replaceAll('\r','')
}

// Reuse only the archive's portable GETIN and UPCASE. Its RAND(0) is not Watcom's RNG.
const support=member('f77/advsup.f')
const getin=support.slice(0,support.indexOf('       FUNCTION RAN')).trimEnd()
  .replace('6      READ',"       A(5)=' '\n6      READ")
const upcase=support.slice(support.indexOf('       FUNCTION UPCASE')).trimEnd()
  .replace('IAChar','IChar').replace('AChar','Char')

// Fixed seed for repeatable tests. These products fit in signed INTEGER*4.
const ran=[
  '      REAL FUNCTION RAN(I)',
  '      INTEGER SEED',
  '      DATA SEED /1234/',
  '      SEED=MOD(SEED*16807,65521)',
  '      RAN=SEED/65521.0',
  '      END'
].join('\n')

function port(source){
  // DEC tab continuations to fixed form. Relocate the DATA block intact.
  const lines=source.split('\n').map(s=>s.replace(/^\t([1-9])/,'     $1')
    .replace(/^(\d*)\t/,(_,label)=>label.padEnd(6)))
  const begin=lines.findIndex(l=>l.includes('DATA('))
  const data=lines.splice(begin,lines.findIndex(l=>l.includes('DO 1001'))-begin)
  lines.splice(lines.indexOf('C READ THE PARAMETERS'),0,...data)
  const normalized=lines.join('\n')
  const output=normalized
    .replace(/      SUBROUTINE GETIN[^]*?(?=      SUBROUTINE YES)/,getin+'\n\n')
    .replace(/\n      SUBROUTINE SHIFT[^]*/,'') // used only by PDP-10 GETIN
    .replace(/^(.{6})TYPE (\d+),? */gm,'$1WRITE(*,$2) ')
    .replace("CALL IFILE(1,'TEXT')","OPEN(1,FILE='TEXT',STATUS='OLD')")
    .replace(/FORMAT\((\d*)G(?=[,)])/g,'FORMAT($1I7')
    .replace('REAL RAN','REAL RAN\n      CHARACTER*5 A,B,WD2,ATAB')
    .replace('CALL GETIN(JUNK,IA1,JUNK,IB1)','CALL GETIN(JUNK,IA1,SKIP,IB1)')
    .replace('CALL SPEAK(X)','CHARACTER*5 IA1,IB1,SKIP\n      CALL SPEAK(X)')
    // One PDP-10 word held either five letters or an integer. Keep the original
    // subscripts. The two numeric columns stay in LLINE. TEXT fits one segment.
    .replaceAll('LLINE(1000,22)','LLINE(1000,2)')
    .replaceAll('COMMON RTEXT,LLINE','COMMON RTEXT,LLINE\n      CHARACTER*5 TEXT(600,3:22)\n      COMMON /WORDS/ TEXT')
    .replace('LLINE(I,J)','TEXT(I,J)').replace('LLINE(I,21-K)','TEXT(I,21-K)')
    .replace(/LLINE\((KKT?),JJ/g,'TEXT($1,JJ')
    .replace('IF(I.NE.1000)GOTO 1004','IF(I.NE.600)GOTO 1004')
    // Branching straight to a labelled DO miscompiled at label 1017.
    .replace(/^(\d+ +)DO /gm,'$1CONTINUE\n      DO ')
    .replace("PAUSE 'INIT DONE'",'CONTINUE')
    .trimEnd()+'\n\n'+upcase+'\n\n'+ran+'\n'
  assert.ok(output.split('\n').every(s=>s.length<=72||s.startsWith('C')))
  return {normalized,output}
}

function march(cwd){
  const write=(name,s)=>writeFileSync(join(cwd,name),s.replaceAll('\n','\r\n'))
  const source=member('advf4.77-03-31')
  const {normalized,output}=port(source)
  write('original.for',source)
  write('normalized.for',normalized)
  write('cave.for',output)
  const records=member('advdat.77-03-31').trimEnd().split('\n').filter(Boolean)
    .map(line=>line.split('\t').map((v,i,a)=>i===a.length-1?v:v.padEnd(7)).join(''))
  assert.deepEqual(records.map(s=>s.trimEnd()),member('f77/advdat31.dat').trimEnd().split('\n').map(s=>s.trimEnd()))
  write('text.dat',records.join('\n')+'\n')
}

for(const edition of ['31','350']){
  const dir=join(root,edition)
  mkdirSync(dir,{recursive:true})
  const cwd=mkdtempSync(join(dir,'build-'))
  if(edition==='31')march(cwd)
  else execFileSync('python',['-B',join(import.meta.dirname,'woods.py'),woods,cwd],{stdio:'inherit'})
  const run=(tool,args)=>{
    const env={...process.env,WATCOM:watcom,PATH:bin+';'+process.env.PATH}
    const proc=spawnSync(join(bin,tool+'.exe'),args,{cwd,encoding:'utf8',env})
    if(proc.error)throw proc.error
    const log=proc.stdout+proc.stderr
    writeFileSync(join(cwd,tool+'.txt'),log)
    console.log(log.trim())
    assert.equal(proc.status,0,tool+' failed')
    if(tool==='wfc')assert.match(log,/0 errors\b/)
  }
  run('wfc',['-ml','-0','-fpc','-od','-save','cave.for'])
  run('wlink',['system','dos','option','map','file','cave.obj'])
  const {machine}=await import('./dos.mjs')
  const vm=machine(readFileSync(join(cwd,'cave.exe')),readFileSync(join(cwd,'text.dat')))
  // Permit longer initialization for the larger database only at build time.
  const welcome=edition==='350'?vm.run(undefined,150_000_000):vm.run()
  assert.match(welcome.output,/WOULD YOU LIKE INSTRUCTIONS/)
  writeFileSync(join(cwd,'opening.json'),JSON.stringify({welcome,save:vm.snapshot()}))
  const logs=['cave.exe','cave.map','text.dat','cave.for','wfc.txt','wlink.txt','opening.json']
  if(edition==='31')logs.push('original.for','normalized.for')
  for(const f of logs)
    copyFileSync(join(cwd,f),join(dir,f))
  console.log('Built',edition==='31'?'March 31':'350 points','in',dir)
}
