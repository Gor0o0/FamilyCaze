import {DatabaseSync} from 'node:sqlite'
import {serialize,deserialize} from 'node:v8'
import {createHash} from 'node:crypto'
import {mkdirSync} from 'node:fs'
import {homedir} from 'node:os'
import {join} from 'node:path'

export function roomStateDirectory(directory=process.env.ROOM_STATE_DIR){
  const checkout=createHash('sha256').update(import.meta.url).digest('hex').slice(0,12)
  return directory || join(homedir(),'.local','state','familycaze',checkout)
}
export function openRoomStore(directory){
  const path=roomStateDirectory(directory)
  mkdirSync(path,{recursive:true,mode:0o700})
  const db=new DatabaseSync(join(path,'rooms.sqlite'))
  db.exec('PRAGMA locking_mode=EXCLUSIVE; CREATE TABLE IF NOT EXISTS state(id INTEGER PRIMARY KEY, snapshot BLOB NOT NULL); BEGIN EXCLUSIVE; COMMIT;')
  const write=db.prepare('INSERT INTO state VALUES (1,?) ON CONFLICT(id) DO UPDATE SET snapshot=excluded.snapshot')
  const read=db.prepare('SELECT snapshot FROM state WHERE id=1')
  return {
    load(){const row=read.get();return row?deserialize(row.snapshot):{rooms:new Map(),sessions:new Map()}},
    save(state){write.run(serialize(state))},
    close(){db.close()}
  }
}
