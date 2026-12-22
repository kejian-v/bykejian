'use client'
import {useEffect,useState} from 'react'
import {media} from '../../lib/model.mjs'
import Reader from '../reader'

async function api(body) {
  const file = body instanceof Blob
  const response = await fetch('/api/studio',body ? {
    method:'POST',headers:{'X-Studio':'1','Content-Type':file?'image/jpeg':'application/json'},
    body:file?body:JSON.stringify(body)
  } : {cache:'no-store'})
  const result = await response.json().catch(()=>({error:'网络异常，请稍后再试'}))
  if (!response.ok || result.error) throw new Error(result.error || '操作失败')
  return result
}

async function compress(file) {
  const src = URL.createObjectURL(file)
  try {
    const image = new Image()
    image.src = src
    await image.decode().catch(()=>{throw new Error('无法打开 '+file.name+'，请换用 JPG、PNG 或 WebP')})
    const canvas = document.createElement('canvas')
    const ratio = Math.min(1,2400/Math.max(image.naturalWidth,image.naturalHeight))
    canvas.width = Math.max(1,Math.round(image.naturalWidth*ratio))
    canvas.height = Math.max(1,Math.round(image.naturalHeight*ratio))
    const ctx = canvas.getContext('2d')
    ctx.fillStyle = '#fff'
    ctx.fillRect(0,0,canvas.width,canvas.height)
    ctx.drawImage(image,0,0,canvas.width,canvas.height)
    for (const q of [.9,.81,.7,.58]) {
      const blob = await new Promise(resolve=>canvas.toBlob(resolve,'image/jpeg',q))
      if (blob && blob.size <= 3500000) return blob
    }
    throw new Error('图片过大，请缩小后再试')
  } finally { URL.revokeObjectURL(src) }
}
function blank(kind) {
  return {id:crypto.randomUUID(),kind,title:'',body:'',place:'',date:new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Shanghai'}).format(new Date()),photos:[],featured:false,hero:false}
}

export default function Studio({initial}) {
  const [mode,setMode] = useState(initial)
  const [book,setBook] = useState(null)
  const [item,setItem] = useState(null)
  const [changed,dirty] = useState(false)
  const [preview,show] = useState(false)
  const [busy,wait] = useState('')
  const [notice,tell] = useState('')
  const [filter,select] = useState('all')
  useEffect(()=>{
    if (initial==='login') api().then(setBook).catch(()=>{})
  },[initial])
  useEffect(()=>{
    if (!changed && !busy) return
    const warn = e=>{e.preventDefault();e.returnValue=true}
    window.addEventListener('beforeunload',warn)
    return ()=>window.removeEventListener('beforeunload',warn)
  },[changed,busy])
  async function run(task) {
    if (busy) return
    wait('处理中…');tell('')
    try {await task()} catch(e) {tell(e.message || '请检查网络后再试')} finally {wait('')}
  }
  function signin(e) {
    e.preventDefault()
    const data = Object.fromEntries(new FormData(e.currentTarget))
    run(async()=>{
      if (mode==='activate' && data.password!==data.repeat) throw new Error('两次密码不一致')
      delete data.repeat
      setBook(await api({...data,action:mode}))
      setMode('login')
    })
  }
  function edit(next) {
    if (changed && !confirm('离开会丢失未保存的修改，确定离开吗？')) return
    setItem(next);dirty(false);show(false);tell('')
    window.scrollTo(0,0)
  }
  function update(patch) {
    setItem(prev=>({...prev,...patch}));dirty(true)
  }
  function save(action,target=item) {
    const prompts = {remove:'确定删除这条内容，包括已发布版本和草稿吗？',discard:'放弃已保存的草稿吗？',unpublish:'移回草稿后，访客将无法查看，确定吗？',publish:'确认向所有访客公开这版内容吗？'}
    if (prompts[action] && !confirm(prompts[action])) return
    run(async()=>{
      const next = await api({action,item:target,version:book.version})
      setBook(next);dirty(false);show(false)
      if (action!=='draft') {setItem(null);select('all')}
      tell(next.warning || ({draft:'草稿已保存，只有你能看到修改',publish:'已发布，可点击「查看」检查页面',remove:'已删除',unpublish:'已移回草稿',discard:'已放弃修改'})[action])
      window.scrollTo(0,0)
    })
  }
  function add(files) {
    if (!files.length) return
    run(async()=>{
      if (item.photos.length+files.length>40) throw new Error('每篇最多 40 张，请分成多个相册')
      let current = item
      let version = book.version
      for (const [i,file] of files.entries()) {
        wait('上传并保存草稿　'+(i+1)+' / '+files.length)
        const {id} = await api(await compress(file))
        current = {...current,photos:[...current.photos,{id,caption:''}]}
        const next = await api({action:'draft',item:current,version})
        version = next.version
        setItem(current);setBook(next);dirty(false)
      }
      tell('照片已加入草稿，发布后访客才能看到')
    })
  }
  function move(from,to) {
    const photos = [...item.photos]
    const [one] = photos.splice(from,1)
    if (to>=0) photos.splice(to,0,one)
    update({photos,hero:photos.length>0 && item.hero})
  }
  const data = book?.data
  const list = data ? [...data.drafts,...data.live.filter(x=>!data.drafts.some(d=>d.id===x.id))] : []
  const activate = mode==='activate'
  const fields = (key,maxLength)=>({value:item[key],maxLength,onChange:e=>update({[key]:e.target.value})})
  return <main className="studio" lang="zh-CN">
    <nav><a href="/">BY KEJIAN</a><span>创作室</span><div/>
      {book && <button disabled={!!busy} onClick={()=>{if(!changed||confirm('放弃未保存的修改并退出？')) run(async()=>{await api({action:'logout'});setBook(null);setItem(null);dirty(false);show(false)})}}>退出登录</button>}
      <a className="visit" href="/" target="_blank" rel="noreferrer">访问网站 ↗</a>
    </nav>
    {(busy || notice) && <div className="message" role="status">{busy || notice}<button type="button" onClick={()=>tell('')} hidden={!!busy}>关闭</button></div>}
    <fieldset disabled={!!busy}>
    {!book ? <div className="gate">
      <p className="kicker">BY KEJIAN　/　STUDIO</p>
      <h1>{mode==='login'?'登录创作室':mode==='new'||activate?'启用创作室':'创作室'}</h1>
      {mode==='disabled' ? <p>请从正式网站进入后台。预览环境不开放管理功能。</p> :
      mode==='error' ? <p>暂时无法读取私有存储，请稍后刷新。</p> :
      mode==='new' ? <>
        <p>首次使用需要验证网站管理权限。激活码只会保存到站长的 Vercel 私有存储，有效期 30 分钟。</p>
        <button className="primary" onClick={()=>run(async()=>{await api({action:'prepare'});setMode('activate')})}>生成激活码 →</button>
      </> : <form onSubmit={signin}>
        {activate && <><p>打开 <a className="inline" target="_blank" rel="noreferrer" href="https://vercel.com/jian-efdf/bykejian/stores">Vercel 存储 ↗</a>，进入 bykejian-studio，在文件列表打开或下载 activation.txt，将里面的激活码填入下方。</p>
          <label>一次性激活码<input required name="code" autoComplete="off" placeholder="24 位激活码"/></label></>}
        <label>管理员邮箱<input name="email" type="email" autoComplete="username" required/></label>
        <label>{activate?'设置密码':'密码'}<input name="password" type="password" minLength={12} maxLength={256} required autoComplete={activate?'new-password':'current-password'} placeholder={activate?'至少 12 个字符':''}/></label>
        {activate && <label>确认密码<input name="repeat" type="password" required autoComplete="new-password"/></label>}
        <button type="submit" className="primary">{activate?'启用并登录':'登录'} →</button>
        {activate && <button type="button" onClick={()=>setMode('new')}>重新获取激活码</button>}
      </form>}
    </div> : !item ? <>
      <header className="tools"><div><p className="kicker">LIBRARY　/　{list.length}</p><h1>我的作品</h1></div>
        <button className="secondary" onClick={()=>edit(blank('album'))}>＋ 新建相册</button>
        <button className="primary" onClick={()=>edit(blank('post'))}>＋ 写文章</button>
      </header>
      <div className="tabs">{[['all','全部'],['post','文章'],['album','相册'],['draft','草稿']].map(([key,name])=>
        <button key={key} aria-pressed={key===filter} onClick={()=>select(key)}>{name}</button>)}</div>
      {!list.length && <div className="empty"><h2>从第一篇游记或一组照片开始</h2><p>可以先保存草稿，预览满意后再发布。</p></div>}
      {list.filter(x=>filter==='all'||x.kind===filter||(filter==='draft'&&data.drafts.includes(x))).map(x=>{
        const live = data.live.some(y=>y.id===x.id)
        const draft = data.drafts.includes(x)
        return <div key={x.id} className="work">
          {x.photos[0] ? <img src={media(x.photos[0].id)} alt=""/> : <div className="tile">文</div>}
          <div className="meta"><small>{x.kind==='album'?'相册':'文章'} · {x.date} · {draft?(live?'有未发布修改':'草稿'):'已发布'}{data.hero===x.id?' · 首页背景':''}</small>
            <h2>{x.title||'未命名'}</h2></div>
          <div className="actions">
            {live && <a href={'/journal/'+x.id} target="_blank" rel="noreferrer">查看 ↗</a>}
            <button onClick={()=>edit(x)}>编辑</button>
            {live && <button onClick={()=>save(draft?'discard':'unpublish',x)}>{draft?'放弃草稿':'撤下'}</button>}
            <button className="danger" onClick={()=>save('remove',x)}>删除</button>
          </div>
        </div>
      })}
    </> : <>
      <div className="toolbar">
        <button onClick={()=>edit(null)}>← 作品</button>
        <span>{changed?'未保存':item.kind==='post'?'文章':'相册'}</span>
        <button onClick={()=>{show(!preview);window.scrollTo(0,0)}}>{preview?'继续编辑':'预览'}</button>
        <button className="secondary" onClick={()=>save('draft')}>存草稿</button>
        <button className="primary" onClick={()=>save('publish')}>发布 ↗</button>
      </div>
      {preview ? <Reader item={item}/> : <div className="editor">
        <section>
          <label>标题<input className="headline" placeholder={item.kind==='album'?'相册名称':'给文章起个标题'} {...fields('title',100)}/></label>
          <div className="pair"><label>日期<input type="date" {...fields('date',10)}/></label>
          <label>地点或分类<input placeholder="例如 深圳 · 街拍" {...fields('place',80)}/></label></div>
          <label>{item.kind==='post'?'正文':'相册说明'}<textarea rows={item.kind==='post'?17:6} placeholder="写下你的故事，换行会保留。" {...fields('body',50000)}/></label>
          <label className="check"><input type="checkbox" checked={item.featured} onChange={e=>update({featured:e.target.checked})}/> 加入首页精选</label>
          <label className="check"><input type="checkbox" checked={item.hero} onChange={e=>update({hero:e.target.checked})}/> 用第一张照片替换首页大图</label>
        </section>
        <aside><h2>照片　{item.photos.length} / 40</h2>
          <p>第一张为封面，其他照片排在正文之后。上传时会自动压缩并保存草稿。</p>
          <label className="upload">＋ 选择照片，可多选<input type="file" accept="image/*" multiple onChange={e=>{add(Array.from(e.target.files));e.target.value=''}}/></label>
          {item.photos.map((p,i)=><div className="shot" key={p.id}>
            <img src={media(p.id)} alt={p.caption || '照片 '+(i+1)}/>
            <div><input aria-label="照片说明" placeholder={i===0?'封面说明':'照片说明'} maxLength={150} value={p.caption} onChange={e=>update({photos:item.photos.map((a,n)=>n===i?{...a,caption:e.target.value}:a)})}/>
              <div className="actions"><button disabled={!i} onClick={()=>move(i,0)}>设封面</button>
                <button disabled={!i} onClick={()=>move(i,i-1)}>上移</button>
                <button disabled={i===item.photos.length-1} onClick={()=>move(i,i+1)}>下移</button>
                <button className="danger" onClick={()=>move(i,-1)}>移除</button></div>
            </div>
          </div>)}
        </aside>
      </div>}
    </>}
    </fieldset>
  </main>
}
