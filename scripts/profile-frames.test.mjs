import test from 'node:test'
import assert from 'node:assert/strict'
import {findProfileFrames,getProfileFrame,profileFrames} from '../src/features/profile-frames/frameCatalog.ts'

test('frame catalog exposes three distinct items with safe fallback for old IDs',()=>{
  assert.equal(new Set(profileFrames.map(frame=>frame.id)).size,3)
  assert.equal(getProfileFrame('winter-frost')?.name,'Winter Frost')
  assert.equal(getProfileFrame(null),null)
  assert.equal(getProfileFrame('obsolete-item'),null)
})

test('frame search matches name and style case-insensitively and never invents results',()=>{
  assert.equal(findProfileFrames('   ').length,3)
  assert.deepEqual(findProfileFrames(' BURgundy  classic ').map(x=>x.id),['burgundy-gold'])
  assert.deepEqual(findProfileFrames('frost').map(x=>x.id),['winter-frost'])
  assert.deepEqual(findProfileFrames('missing'),[])
})
