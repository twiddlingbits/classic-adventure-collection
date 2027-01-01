import {readFileSync} from 'node:fs'
import {createCave} from '../../packages/colossal-cave-1977/engine.mjs'

export function files(day){
  if(day!=='11'&&day!=='31')throw Error('Choose March 11 or 31')
  const dir=new URL('../../.local/cave-8086/'+day+'/',import.meta.url)
  return name=>readFileSync(new URL(name,dir))
}


export const engine={
  apiVersion:1,id:'colossal-cave-1977',version:'0.1.0-experimental.0',
  createSession(day='11'){
    const read=files(day)
    const {welcome,save}=JSON.parse(read('opening.json'))
    return createCave(read('cave.exe'),read('text.dat'),save,welcome,'Colossal Cave Adventure · March '+day+', 1977')
  }
}
