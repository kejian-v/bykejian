import {get, put, del, head} from '@vercel/blob'
import {cookies} from 'next/headers'
import {getIronSession} from 'iron-session'
import {timingSafeEqual, randomUUID, randomBytes, scrypt} from 'node:crypto'
import {promisify} from 'node:util'
import {empty, allPhotos, change, BadInput} from './model.mjs'

const manifest = 'studio/v1/catalog.json'
const imagePath = id => 'studio/v1/photos/' + id + '.jpg'
const access = 'private'
export const storage = () => Boolean(process.env.BLOB_READ_WRITE_TOKEN || process.env.BLOB_STORE_ID)
export const ready = () => Boolean(process.env.STUDIO_EMAIL && storage() && process.env.VERCEL_ENV !== 'preview')
const credentials = 'studio/private/owner.json'
const activation = 'activation.txt'
const derive = promisify(scrypt)
const bytes = () => randomBytes(32).toString('hex')
async function readPrivate(path) {
  const result = await get(path,{access,useCache:false})
  return result ? new Response(result.stream).text() : null
}
export async function owner() {
  if (!ready()) return null
  const data = await readPrivate(credentials)
  return data ? JSON.parse(data) : null
}
export async function prepare() {
  if (!ready() || await owner()) throw new BadInput('无法生成激活码')
  const code = randomBytes(12).toString('hex')
  const old = await get(activation,{access,useCache:false})
  if (old) {
    await old.stream.cancel()
    if (Date.now() - new Date(old.blob.uploadedAt).getTime() < 1800000) return
  }
  await put(activation,code,{access,contentType:'text/plain',addRandomSuffix:false,
    ...(old ? {allowOverwrite:true,ifMatch:old.blob.etag} : {allowOverwrite:false})})
}
export async function authenticate({action,email,password,code}) {
  if (typeof password !== 'string' || password.length > 256 ||
    typeof email !== 'string' || email.trim().toLowerCase() !== process.env.STUDIO_EMAIL.trim().toLowerCase()) return null
  const account = await owner()
  if (action === 'activate') {
    if (account) throw new BadInput('已启用，请返回登录')
    if (password.length < 12) throw new BadInput('密码至少需要 12 个字符')
    const ticket = await get(activation,{access,useCache:false})
    if (!ticket || Date.now() - new Date(ticket.blob.uploadedAt).getTime() >= 1800000)
      throw new BadInput('请重新获取激活码')
    const actual = (await new Response(ticket.stream).text()).trim()
    if (!actual || typeof code !== 'string' || code.trim() !== actual) return null
    const salt = bytes()
    const data = {salt,hash:(await derive(password,salt,64)).toString('hex'),key:bytes()}
    await put(credentials,JSON.stringify(data),{access,contentType:'application/json',allowOverwrite:false,addRandomSuffix:false})
    await del(activation).catch(() => {})
    return data
  }
  if (!account || !timingSafeEqual(await derive(password,account.salt,64),Buffer.from(account.hash,'hex'))) return null
  return account
}
export async function session(account) {
  if (!ready()) return null
  const secure = process.env.NODE_ENV === 'production'
  const cookieName = secure ? '__Host-studio' : 'studio'
  const jar = await cookies()
  if (!account && !jar.has(cookieName)) return null
  const data = account || await owner()
  if (!data) return null
  return getIronSession(jar,{password:data.key,cookieName,ttl:43200,
    cookieOptions:{secure,httpOnly:true,sameSite:'lax',path:'/'}})
}

export async function catalog() {
  if (!storage()) throw new Error('No store')
  const result = await get(manifest,{access,useCache:false})
  if (!result) return {data:empty(),version:''}
  if (!result.blob.etag || result.statusCode !== 200) throw new Error('Unexpected version')
  return {data:await new Response(result.stream).json(),version:result.blob.etag}
}
export async function published() {
  if (!ready()) return {live:[],hero:''}
  try {
    const {data:{live,hero}} = await catalog()
    return {live,hero}
  } catch {
    console.error('Studio catalog unavailable')
    return {live:[],hero:''}
  }
}
export async function upload(file) {
  if (!file.size || file.size > 3500000 || file.type !== 'image/jpeg') throw new BadInput('请选择 3.5 MB 以内的 JPEG 照片')
  const bytes = Buffer.from(await file.arrayBuffer())
  if (bytes.readUInt16BE(0) !== 0xffd8 || bytes.readUInt16BE(bytes.length-2) !== 0xffd9) throw new BadInput('照片格式有误')
  const id = randomUUID()
  await put(imagePath(id),bytes,{access,contentType:'image/jpeg',addRandomSuffix:false})
  return id
}
export function photo(id) {
  return get(imagePath(id),{access})
}
export class Conflict extends Error {}
export async function save({action,item,version}) {
  const current = await catalog()
  if (version !== current.version) throw new Conflict()
  const data = change(current.data,action,item)
  const before = allPhotos(current.data)
  const after = allPhotos(data)
  for (const id of after) if (!before.has(id)) await head(imagePath(id))
  const json = JSON.stringify(data)
  if (Buffer.byteLength(json)>3000000) throw new BadInput('文字目录达到容量上限，请先备份并整理内容')
  const result = await put(manifest,json,{access,addRandomSuffix:false,contentType:'application/json',
    ...(version ? {allowOverwrite:true,ifMatch:version} : {allowOverwrite:false})})
  const removed = [...before].filter(id => !after.has(id))
  let warning = ''
  if (removed.length) {
    try { await del(removed.map(imagePath)) }
    catch { warning = '已更新页面，部分旧图可能仍保留在私有存储中' }
  }
  return {data,version:result.etag,warning}
}
