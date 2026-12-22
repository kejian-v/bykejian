import {test} from 'node:test'
import assert from 'node:assert/strict'
import {empty,change,uses,allPhotos,BadInput} from '../lib/model.mjs'
import {randomUUID} from 'node:crypto'

const image = {id:randomUUID(),caption:'夕阳'}
const post = {id:randomUUID(),kind:'post',title:'深圳',date:'2026-12-22',place:'深圳',body:'散步',hero:true,photos:[image]}
test('New photos in a draft stay private, including changes to a public post',()=>{
  const draft = change(empty(),'draft',post)
  assert.equal(draft.live.length,0)
  const pub = change(draft,'publish',post)
  assert.equal(pub.hero,post.id)
  assert.equal(pub.drafts.length,0)
  const edit = change(pub,'draft',{...post,photos:[],body:'修改'})
  assert.equal(edit.live[0].body,'散步')
  assert.equal(uses(edit.live,image.id),true)
  assert.throws(()=>change(edit,'unpublish',post),BadInput)
  const original = change(edit,'discard',post)
  const down = change(original,'unpublish',post)
  assert.equal(down.hero,'')
  assert.equal(uses(down.live,image.id),false)
  assert.equal(allPhotos(down).has(image.id),true)
  assert.deepEqual(change(down,'remove',post),empty())
})
test('Reject malformed content, empty albums and invalid dates',()=>{
  for (const args of [{id:'../'},{body:''},{kind:'album',photos:[],hero:false},{photos:[image,image]},{date:'2025-02-29'}]) {
    assert.throws(()=>change(empty(),'publish',{...post,...args}),BadInput)
  }
})
test('Moving the cover preserves the previous article and shared photos',()=>{
  const a = change(empty(),'publish',post)
  const album = {...post,id:randomUUID(),kind:'album',body:'',date:'2026-12-23'}
  const b = change(a,'publish',album)
  assert.equal(b.hero,album.id)
  assert.equal(b.live[1].hero,false)
  assert.equal(allPhotos(change(b,'remove',post)).has(image.id),true)
})
