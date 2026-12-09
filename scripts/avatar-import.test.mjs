import test from 'node:test'
import assert from 'node:assert/strict'
import {createServer} from 'node:http'
import {readFile} from 'node:fs/promises'
import {playableCharacters,isPlayableCharacter} from '../src/features/characters/roster.ts'
import {roomMiddleware} from '../server/rooms.mjs'

test('all nine imported portraits are unique and have a working gameplay identity and art fallback',async t=>{
  const portraits=playableCharacters.filter(p=>p.id.startsWith('jpwein-'))
  assert.equal(portraits.length,9)
  assert.equal(new Set(portraits.map(p=>p.id)).size,9)
  for(const p of portraits){
    const art=await readFile(new URL('../public'+p.portrait,import.meta.url))
    assert.equal(art.subarray(8,12).toString(),'WEBP')
    assert.deepEqual(art,await readFile(new URL('../public/assets/poker-victory/'+p.id+'.webp',import.meta.url)))
  }
  assert.equal(isPlayableCharacter('unknown'),false)
  let now=Date.now()
  const api=roomMiddleware(undefined,{now:()=>now})
  const server=createServer((req,res)=>api(req,res,()=>res.writeHead(404).end()))
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve))
  t.after(()=>{api.stop();return new Promise(done=>server.close(done))})
  const base='http://127.0.0.1:'+server.address().port+'/api/game-rooms'
  const identity=await fetch(base+'/identity',{method:'POST',headers:{'content-type':'application/json'},body:'{}'})
  const cookie=identity.headers.get('set-cookie').split(';')[0]
  const create=await fetch(base,{method:'POST',headers:{cookie,'content-type':'application/json'},
    body:JSON.stringify({name:'Portrait test',character:portraits[8].id,capacity:3,game:'blackjack'})})
  assert.equal(create.status,201)
  const room=await create.json()
  assert.equal(room.seats[0].character,portraits[8].id)
  const started=await fetch(base+'/'+room.id,{method:'POST',headers:{cookie,'content-type':'application/json'},
    body:JSON.stringify({action:'start',serial:room.serial})})
  assert.equal(started.status,200)
  const state=(await started.json()).state
  assert.equal(state.stage,'dealing')
  now+=310
  const view=await fetch(base+'/'+room.id,{headers:{cookie}}).then(r=>r.json())
  assert.equal(view.state.players[0].character,portraits[8].id)
})
