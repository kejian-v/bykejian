// Imported only in a temporary CI copy of the site, never by production code.
import {readFile,writeFile,rm,stat} from 'node:fs/promises'
import {createHash} from 'node:crypto'
import {BlobPreconditionFailedError} from '@vercel/blob'
const path = name => './mock-' + name.replaceAll('/','_')
const tag = content => createHash('sha256').update(content).digest('hex')
export async function get(name) {
  try {
    const data = await readFile(path(name))
    return {statusCode:200,stream:new Response(data).body,blob:{etag:tag(data),uploadedAt:(await stat(path(name))).mtime}}
  } catch (e) { if (e.code==='ENOENT') return null; throw e }
}
export async function put(name,content,options) {
  const prev = await get(name)
  if (options.access!=='private') throw Error('Must be private')
  if (prev && (!options.allowOverwrite || options.ifMatch!==prev.blob.etag)) throw new BlobPreconditionFailedError()
  await writeFile(path(name),content)
  return {etag:tag(content)}
}
export async function head(name) {return stat(path(name))}
export async function del(names) {for(const n of [names].flat()) await rm(path(n))}
