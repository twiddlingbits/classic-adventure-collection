import {deflateSync,inflateSync} from 'node:zlib'
import {createHash} from 'node:crypto'
export function hash(...chunks){
  const h=createHash('sha256')
  for(const chunk of chunks)h.update(chunk)
  return h.digest('hex')
}
export const compress=bytes=>deflateSync(bytes).toString('base64')
export const decompress=(value,maxOutputLength)=>inflateSync(Buffer.from(value,'base64'),{maxOutputLength})
