import {notFound} from 'next/navigation'
import {published} from '../../../lib/studio'
import Reader from '../../reader'
import '../../style.css'
export const dynamic = 'force-dynamic'
export default async function Entry({params}) {
  const {id} = await params
  const {live} = await published()
  const item = live.find(x=>x.id===id)
  if (!item) notFound()
  return <main className="shell">
    <title>{item.title + ' · BY KEJIAN'}</title>
    <nav className="reader-nav"><a href="/">BY KEJIAN</a><a href="/#journal">← JOURNAL</a></nav>
    <Reader item={item}/>
  </main>
}
