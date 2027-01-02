// Collection packaging changes only the advertised UAI engine ID and version.
// Keep the bundled interpreter, its game identity and its checkpoint format intact.
import assert from 'node:assert/strict'
export function bindEngine(bytes,original,id,version){
  const source=bytes.toString('utf8')
  const once=(pattern,value)=>{
    assert.equal(source.match(pattern)?.length,1,'Expected one engine identity field')
    return value
  }
  const match=/\bid:['"][a-z0-9-]+\/engine['"]/g
  const build=/\bversion:['"]\d+\.\d+\.\d+(?:-[a-zA-Z0-9.-]+)?['"]/g
  assert.ok(source.match(match)?.[0]?.slice(4,-1)===original,'Unexpected engine ID')
  return Buffer.from(source.replace(match,once(match,'id:'+JSON.stringify(id)))
    .replace(build,once(build,'version:'+JSON.stringify(version))))
}
