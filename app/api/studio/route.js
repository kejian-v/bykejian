import {NextResponse} from 'next/server'
import {BlobPreconditionFailedError} from '@vercel/blob'
import {catalog,session,authenticate,prepare,ready,storage,save,upload,Conflict} from '../../../lib/studio'
import {BadInput} from '../../../lib/model.mjs'

function reply(body,status=200) {
  return NextResponse.json(body,{status,headers:{'Cache-Control':'private, no-store'}})
}
const error = (error,status) => reply({error},status)
const denied = () => error('请重新登录，未保存的文字可以先复制到本地',401)
const attempts = new Map()
function throttle(req) {
  const key = req.headers.get('x-vercel-forwarded-for') || req.headers.get('x-real-ip') || 'local'
  const now = Date.now()
  for (const [k,v] of attempts) if (v.until < now) attempts.delete(k)
  const record = attempts.get(key) || {count:0,until:now+60000}
  attempts.set(key,record)
  return ++record.count>8
}
export async function GET() {
  try {
    if (!(await session())?.owner) return denied()
    return reply(await catalog())
  } catch { return error('无法读取私有存储，请检查项目配置',503) }
}
export async function POST(req) {
  const origin = req.headers.get('origin')
  const expected = (process.env.VERCEL ? 'https:' : req.nextUrl.protocol) + '//' + req.headers.get('host')
  if (origin !== expected || req.headers.get('x-studio') !== '1') return error('来源验证失败，请使用本站后台',403)
  const type = req.headers.get('content-type')?.split(';')[0]
  if (!['application/json','image/jpeg'].includes(type)) return error('不支持此格式',415)
  try {
    let login = await session()
    if (!ready() || !storage()) return error('后台尚未完成配置',503)
    if (type === 'image/jpeg') {
      if (!login?.owner) return denied()
      return reply({id:await upload(await req.blob())})
    }
    const body = await req.json()
    if (['login','activate','prepare'].includes(body.action)) {
      if (throttle(req)) return error('尝试过于频繁，请稍后再试',429)
      if (body.action === 'prepare') {
        await prepare()
        return reply({ok:true})
      }
      const account = await authenticate(body)
      if (!account) return error('请核对邮箱、密码或激活码',401)
      login = await session(account)
      const result = await catalog()
      login.owner = true
      await login.save()
      return reply(result)
    }
    if (body.action === 'logout') {
      login?.destroy()
      return reply({ok:true})
    }
    if (!login?.owner) return denied()
    return reply(await save(body))
  } catch (err) {
    if (err instanceof BadInput) return error(err.message,400)
    if (err instanceof Conflict || err instanceof BlobPreconditionFailedError) return error('另一窗口已更新内容，请复制当前文字后刷新再编辑',409)
    console.error('Studio request failed',err?.name)
    return error('操作未确认，请检查私有存储连接和网络，再刷新核对',503)
  }
}
