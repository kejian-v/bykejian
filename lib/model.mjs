export const uuid = /^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/
export const empty = () => ({ drafts: [], live: [], hero: '' })
export const media = id => '/media/' + id
export const uses = (items, id) => items.some(item => item.photos.some(photo => photo.id === id))
export const allPhotos = data => new Set([...data.live, ...data.drafts].flatMap(item => item.photos.map(p => p.id)))
export const byDate = (a,b) => b.date.localeCompare(a.date)
export class BadInput extends Error {}
function check(ok, reason = '内容格式有误，请刷新后重试') {
  if (!ok) throw new BadInput(reason)
}
function field(value,max) {
  check(typeof value === 'string' && value.length <= max, '字段缺失或超过长度限制')
  return value.trim()
}

export function clean(item, publishing) {
  check(item && uuid.test(item.id) && ['post','album'].includes(item.kind))
  check(Array.isArray(item.photos) && item.photos.length <= 40, '每篇最多放 40 张照片')
  const photos = item.photos.map(p => {
    check(p && uuid.test(p.id))
    return {id:p.id, caption:field(p.caption,150)}
  })
  check(new Set(photos.map(p => p.id)).size === photos.length)
  const title = field(item.title,100)
  const body = field(item.body,50000)
  const date = field(item.date,10)
  check(/^\d{4}-\d\d-\d\d$/.test(date) && !isNaN(Date.parse(date)) &&
    new Date(date).toISOString().slice(0,10) === date, '请填写有效日期')
  if (publishing) {
    check(title, '请先填写标题')
    check(item.kind === 'album' ? photos.length : body, item.kind === 'album' ? '相册至少需要一张照片' : '请先填写正文')
    check(!item.hero || photos.length, '设为首页背景需要一张封面')
  }
  return {id:item.id, kind:item.kind, title, body, date, place:field(item.place,80),
    featured:!!item.featured, hero:!!item.hero, photos}
}

// Draft and public versions coexist. Only an explicit publish replaces the public version.
export function change(data, action, item) {
  check(item && uuid.test(item.id))
  const without = list => list.filter(x => x.id !== item.id)
  const old = data.live.find(x => x.id === item.id)
  const draft = data.drafts.find(x => x.id === item.id)
  const next = {...data, drafts: without(data.drafts)}
  if (action === 'draft') {
    next.drafts.unshift(clean(item,false))
  } else if (action === 'publish') {
    const entry = clean(item,true)
    next.live = [entry,...without(data.live)].sort(byDate)
    if (entry.hero) {
      next.hero = entry.id
      next.live = next.live.map(x => x.id === entry.id ? x : {...x, hero:false})
    } else if (next.hero === entry.id) next.hero = ''
  } else if (action === 'discard') {
    check(draft, '草稿不存在')
  } else if (action === 'remove' || action === 'unpublish') {
    check(old || draft, '未找到内容')
    if (action === 'unpublish') {
      check(old && !draft, '请先处理待发布的修改')
      next.drafts.unshift(old)
    }
    next.live = without(data.live)
    if (next.hero === item.id) next.hero = ''
  } else throw new BadInput('未知操作')
  return next
}
