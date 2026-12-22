import {owner,ready} from '../../lib/studio'
import Studio from './studio'
import './studio.css'

export const metadata = {title:'创作室 · BY KEJIAN', robots:{index:false,follow:false}}
export const dynamic = 'force-dynamic'
export default async function Admin() {
  let state = 'disabled'
  if (ready()) {
    try { state = await owner() ? 'login' : 'new' }
    catch { state = 'error' }
  }
  return <Studio initial={state}/>
}
