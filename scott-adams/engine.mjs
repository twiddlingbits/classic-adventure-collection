import {createSession} from './wasm/session.mjs'

// The host supplies the reviewed interpreter once. No network or filesystem
// access is required by a session, and each game retains its own state.
export function createEngine(module){
  if(!(module instanceof WebAssembly.Module))throw Error('Expected a compiled ScottFree module')
  return {
    id:'scott-free/engine',version:'0.1.0-experimental.1',apiVersion:1,
    createSession(source){return createSession(module,source)}
  }
}
