import {machine} from './dos.mjs'

export const engine={
  id:'colossal-cave-1977/engine',apiVersion:1,version:'0.1.0-experimental.7',
  async createSession(source){
    const [program,text,opening]=await Promise.all([source.entry,'text.dat','opening.json'].map(name=>source.read(name)))
    const {save,welcome}=JSON.parse(new TextDecoder().decode(opening))
    return createCave(Buffer.from(program),Buffer.from(text),save,welcome,source.listing?.title)
  }
}

// Only the DOS guest decides how to understand an answer. Keep questions in-band.
export function createCave(program,text,save,welcome,title='Colossal Cave Adventure'){
  function makeVM(){
    const vm=machine(program,text)
    vm.restore(save)
    vm.pin()
    return vm
  }
  let vm=makeVM(),screen='ready',last=''
  function present({output,exited}){
    screen=exited?'end':'play'
    last=output.replace(/ *\r\n/g,'\n').replace(/\n{3,}/g,'\n\n').trim()
    return {status:exited?'ended':'ok',parts:[{type:'text',text:last}]}
  }
  function request(){
    if(screen!=='play')return {kind:'none'}
    return vm.singleByteRead()?{kind:'key',lineFallback:true,prompt:'Press Enter to continue.'}:{kind:'line'}
  }
  return {
    gameId:'colossal-cave-1977',requires:[],presentation:'transcript',
    start(){
      if(screen!=='ready')throw Error('Already started')
      return present(welcome)
    },
    getPlayerView(){return {screen,title,input:request()}},
    submit(input){
      if(screen!=='play'||input.kind!==request().kind)throw Error('Unexpected input for the current prompt')
      const value=input.kind==='key'?(input.key==='Enter'?'\r':input.key):input.text
      if(typeof value!=='string'||(input.kind==='key'?!/^[ -~\r]$/.test(value):!/^[ -~]{0,255}$/.test(value)))
        throw Error('Expected an ASCII key or a command of up to 255 characters')
      const before=vm.snapshot()
      try {return {...present(vm.run(value)),createsUndoPoint:true}}
      catch(error){vm.restore(before);throw error}
    },
    snapshot(){
      if(screen==='ready')throw Error('Start before saving')
      return {formatVersion:1,state:{vm:vm.snapshot(),last}}
    },
    restore(checkpoint){
      if(checkpoint?.formatVersion!==1||typeof checkpoint.state?.last!=='string')throw Error('Incompatible Cave save')
      const next=makeVM()
      next.restore(checkpoint.state.vm)
      vm=next
      return present({output:checkpoint.state.last,exited:checkpoint.state.vm.dos.exited})
    }
  }
}
