import {catalog,photo,session,ready} from '../../../lib/studio'
import {uuid,uses} from '../../../lib/model.mjs'

export const dynamic = 'force-dynamic'
export async function GET(req,{params}) {
  const {id} = await params
  const headers = {'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'}
  const missing = () => new Response(null,{status:404,headers})
  if (!uuid.test(id) || !ready()) return missing()
  try {
    const {data} = await catalog()
    if (!uses(data.live,id) && !(await session())?.owner) return missing()
    const result = await photo(id)
    if (!result?.stream) return missing()
    return new Response(result.stream,{headers:{...headers,'Content-Type':'image/jpeg'}})
  } catch { return missing() }
}
