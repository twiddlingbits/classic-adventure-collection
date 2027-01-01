import {readFileSync} from 'node:fs'
import {createCave,engine as packaged} from '../../packages/colossal-cave-1977/engine.mjs'

export function files(day){
  if(day!=='31'&&day!=='350')throw Error('Choose 31 or 350')
  const dir=new URL('../../.local/cave-8086/'+day+'/',import.meta.url)
  return name=>readFileSync(new URL(name,dir))
}


export const engine={
  apiVersion:1,id:'colossal-cave-1977',version:packaged.version,
  createSession(day='31'){
    const read=files(day)
    const {welcome,save}=JSON.parse(read('opening.json'))
    return createCave(read('cave.exe'),read('text.dat'),save,welcome,day==='350'?'Colossal Cave Adventure — 350 points':'Colossal Cave Adventure · March 31, 1977')
  }
}
