import {parseDat} from '../dat.mjs'
import {initialState,scene,begin,command} from '../machine.mjs'

const integer=(x,max=Number.MAX_SAFE_INTEGER,min=0)=>Number.isSafeInteger(x)&&x>=min&&x<=max
const vector=(xs,n,valid)=>Array.isArray(xs)&&xs.length===n&&Array.from(xs).every(valid)
function readState(game,identity,save) {
  const position=save?.state
  if (!integer(save?.formatVersion,Number.MAX_SAFE_INTEGER,1) ||
      typeof position?.identity!=='string' || !/^[a-f0-9]{64}$/.test(position.identity) ||
      !integer(position.machine?.turn) || !Array.isArray(position.machine.objects))
    throw Error('Invalid checkpoint')
  if (save.formatVersion!==1 || position.identity!==identity)
    throw Object.assign(Error('Checkpoint for another edition or format'),{code:'UAI_INCOMPATIBLE_SAVE'})
  const s=position.machine
  const room=x=>integer(x,game.rooms.length-1)
  const counter=x=>integer(x,Number.MAX_SAFE_INTEGER,-1)
  if (!s || !integer(s.turn) || !room(s.room) ||
      !vector(s.objects,game.items.length,x=>x===255||room(x)) ||
      !vector(s.flags,32,x=>typeof x==='boolean') ||
      !counter(s.counter) || !vector(s.counters,16,counter) ||
      !room(s.savedRoom) || !vector(s.savedRooms,16,room) ||
      !integer(s.lamp,game.lightTime,-1) || !integer(s.seed,0xffffffff) ||
      typeof s.ended!=='boolean' || typeof s.won!=='boolean' || (s.won&&!s.ended) ||
      typeof s.noun!=='string' || s.noun.length>1024 ||
      Object.keys(s).length!==Object.keys(initialState(game,0)).length) throw Error('Invalid checkpoint')
  return structuredClone(s)
}

export async function createSession(source,{seed}={}) {
  const bytes=await source.read(source.entry)
  const game=parseDat(bytes)
  const gameId=source.listing?.id??'scott-free'
  const title=source.listing?.title??gameId
  const fingerprint=new TextEncoder().encode(JSON.stringify([gameId,source.listing?.edition??'']))
  const data=new Uint8Array(fingerprint.length+bytes.length)
  data.set(fingerprint);data.set(bytes,fingerprint.length)
  const digest=await crypto.subtle.digest('SHA-256',data)
  const identity=Array.from(new Uint8Array(digest),byte=>byte.toString(16).padStart(2,'0')).join('')
  if (seed!==undefined && !integer(seed,0xffffffff)) throw Error('Invalid seed')
  let current
  function commit(state,result) {
    current=state
    return state.won?{...result,outcome:'victory'}:result
  }
  return {
    gameId, requires:[], presentation:'structured',
    start(){
      const state=initialState(game,seed??crypto.getRandomValues(new Uint32Array(1))[0])
      return commit(state,begin(game,state))
    },
    submit(input){
      if (!current || current.ended || input.kind!=='line' || typeof input.text!=='string' || input.text.length>1024)
        throw Error('Expected a command during play')
      const next=structuredClone(current)
      return commit(next,command(game,next,input.text))
    },
    getPlayerView(){
      if (!current) return {title,screen:'ready',input:{kind:'none'}}
      return {title,turn:current.turn,...scene(game,current),
        screen:current.ended?'end':'play',
        input:current.ended?{kind:'none'}:{kind:'line',prompt:'What now? '},
        ...(current.won?{outcome:'victory'}:{})}
    },
    snapshot(){
      if (!current) throw Error('Start the adventure first')
      return {formatVersion:1,state:{identity,machine:structuredClone(current)}}
    },
    restore(save){
      const state=readState(game,identity,save)
      return commit(state,{status:state.ended?'ended':'ok',parts:[]})
    }
  }
}

export const engine={
  id:'scott-free/engine',version:'0.1.0-experimental.0',apiVersion:1,
  createSession(source){return createSession(source)}
}
