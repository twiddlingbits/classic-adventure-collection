// Only for our locally compiled Watcom binaries. No guest access to host paths.
import {createEngine,executeStep} from './runtime/cpu8086.mjs'
import {hash,compress,decompress} from '#codec'

export const loadSegment=0x1010
const psp=loadSegment-16
function load(file){
  const word=i=>file.readUInt16LE(i)
  if(word(0)!==0x5a4d)throw Error('Expected a DOS MZ executable')
  const m=Buffer.alloc(1<<20)
  m.set(file.subarray(word(8)*16),16*loadSegment)
  for(let i=0;i<word(6);i++){
    const entry=word(24)+4*i
    const addr=16*(loadSegment+word(entry+2))+word(entry)
    m.writeUInt16LE((m.readUInt16LE(addr)+loadSegment)&65535,addr)
  }
  const cpu=createEngine({mem:m,disk:null,floppy:null})
  Object.assign(cpu.reg,{CS:loadSegment+word(22),IP:word(20),SS:loadSegment+word(14),SP:word(16),DS:psp,ES:psp})
  m.writeUInt16LE(0xa000,16*psp+2)
  m.writeUInt16LE(0xf00,16*psp+44)
  m.write('\0\0\x01\0CAVE.EXE\0',0xf000)
  m[16*psp+129]=13
  return cpu
}

export function machine(file,text){
  const cpu=load(file), m=cpu.mem, r=cpu.reg
  const ctx={}
  let dos={pos:0,open:false,heap:0x6000,dta:16*psp+128,exited:false}
  const build=hash(file,text)
  const filename=addr=>m.toString('ascii',addr,m.indexOf(0,addr)).toUpperCase()
  // Watcom reads a single character during Fortran PAUSE. A CRLF would overrun CX.
  const singleByteRead=()=>!dos.exited && r.AX>>>8===0x3f && r.BX===0 && r.CX===1
  function run(line){
    let input=line===undefined?null:Buffer.from(singleByteRead()?(line==='\r'?'\n':line):line+'\r\n','ascii')
    let output=''
    const result=()=>({output,exited:dos.exited})
    for(let steps=0;steps<20_000_000;steps++){
      const ip=16*r.CS+r.IP
      if(m[ip]!==0xcd){
        if(!executeStep(cpu,ctx))throw Error('Unexpected halt')
        continue
      }
      const ah=r.AX>>>8,al=r.AX&255,addr=16*r.DS+r.DX
      if(m[ip+1]!==0x21)throw Error('Unexpected interrupt '+m[ip+1].toString(16))
      // Stop *before* DOS reads stdin. The next invocation services this call.
      if(ah===0x3f&&r.BX===0&&!input)return result()
      r.IP=(r.IP+2)&65535
      cpu.flags.CF=0
      switch(ah){
        case 0x30:r.AX=5;r.BX=r.CX=0;break // DOS version
        case 0x63:r.AX=0x63ff;break // no double-byte character set
        case 0x35:r.ES=r.BX=0;break // no external interrupt handlers
        case 0x25:break
        case 0x4a: // resizing the program block
          if(r.BX>0xa000-r.ES){r.AX=8;r.BX=0xa000-r.ES;cpu.flags.CF=1}
          else dos.heap=r.ES+r.BX
          break
        case 0x48:
          if(dos.heap+r.BX>0xa000)throw Error('Out of DOS memory')
          r.AX=dos.heap
          dos.heap+=r.BX
          break
        case 0x19:r.AX=2;break // current drive
        case 0x47:m[16*r.DS+r.SI]=0;break // root
        case 0x1a:dos.dta=addr;break // current directory transfer buffer
        case 0x43:case 0x4e:case 0x3d:{
          const name=filename(addr)
          if(name!=='TEXT'&&name!=='C:\\TEXT')throw Error('Unexpected guest filename '+name)
          if(ah===0x43)r.CX=0
          if(ah===0x4e){
            m.fill(0,dos.dta,dos.dta+43)
            m.writeUInt32LE(text.length,dos.dta+26)
            m.write('TEXT',dos.dta+30)
          }
          if(ah===0x3d){r.AX=5;dos.pos=0;dos.open=true}
          break
        }
        case 0x57:r.CX=0;r.DX=0x21;break // fixed file date
        case 0x3e:dos.open=false;break
        case 0x42:
          dos.pos=[0,dos.pos,text.length][al]+((r.CX<<16)|r.DX)
          if(!(dos.pos>=0&&dos.pos<=text.length))throw Error('Bad guest seek')
          r.AX=dos.pos&65535;r.DX=dos.pos>>>16
          break
        case 0x44:if(al===0)r.DX=r.BX===5?0:r.BX===0?0x81:0x82
          break
        case 0x40:
          if(r.BX!==1&&r.BX!==2)throw Error('Guest attempted a file write')
          output+=m.toString('ascii',addr,addr+r.CX)
          r.AX=r.CX
          break
        case 0x3f:
          if(r.BX===5&&dos.open){
            r.AX=text.copy(m,addr,dos.pos,dos.pos+r.CX)
            dos.pos+=r.AX
          }else if(r.BX===0&&input&&input.length<=r.CX){
            r.AX=input.copy(m,addr)
            input=null
          }else throw Error('Unsupported guest read')
          break
        case 0x4c:
          if(al)throw Error('Guest exit '+al+' '+output)
          dos.exited=true
          return result()
        default:throw Error('Unsupported DOS call '+ah.toString(16))
      }
    }
    throw Error('Instruction limit exceeded')
  }

  // Baseline is immutable. A build can pin either the MZ load image or the
  // initialized first prompt, which already contains all the text tables.
  let base=Buffer.from(m),anchor='load'
  function pin(){
    base=Buffer.from(m)
    anchor=hash(base)
  }
  function xor(bytes){
    if(bytes.length!==base.length)throw Error('Invalid RAM length')
    for(let i=0;i<bytes.length;i++)bytes[i]^=base[i]
    return bytes
  }
  function snapshot(){
    return {version:1,build,anchor,reg:{...r},flags:{...cpu.flags},inhibitIRQ:cpu.inhibitIRQ,
      dos:{...dos},ram:compress(xor(Buffer.from(m)))}
  }
  function restore(s){
    if(s.version!==1||s.build!==build||s.anchor!==anchor)throw Error('Incompatible Cave snapshot')
    xor(decompress(s.ram,m.length)).copy(m)
    Object.assign(r,s.reg)
    cpu.flags={...s.flags}
    cpu.inhibitIRQ=s.inhibitIRQ
    dos={...s.dos}
  }
  return {run,pin,snapshot,restore,m,singleByteRead}
}
