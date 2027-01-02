import {sha256} from '@noble/hashes/sha2.js'
import {zlibSync,unzlibSync} from 'fflate'
export function hash(...chunks){
  const h=sha256.create()
  for(const chunk of chunks)h.update(chunk)
  return Buffer.from(h.digest()).toString('hex')
}
export const compress=bytes=>Buffer.from(zlibSync(bytes)).toString('base64')
export const decompress=(value,length)=>Buffer.from(unzlibSync(Buffer.from(value,'base64'),{out:new Uint8Array(length+1)}))
