import assert from 'node:assert/strict'
import {mkdtempSync,existsSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import test from 'node:test'
import {resolveDataStorage,mountedStorage} from '../server/data-mode.mjs'

test('hosted accounts require an explicit storage mode',()=>{
  assert.throws(()=>resolveDataStorage({env:{RENDER:'true'}}),/CAZE_DATA_MODE/)
  assert.throws(()=>resolveDataStorage({env:{RENDER:'true',CAZE_DATA_MODE:'local'}}),/CAZE_DATA_MODE/)
  assert.deepEqual(resolveDataStorage({env:{RENDER:'true',CAZE_DATA_MODE:'temporary'}}),{mode:'temporary',path:'/tmp/caze-alpha'})
  assert.equal(resolveDataStorage({env:{ROOM_STATE_DIR:'/tmp/test'}}).mode,'local')
})
test('a writable disk mount is distinct from an ordinary directory or RAM disk',()=>{
  const listing='1 0 0:80 / / rw - overlay overlay rw\n2 1 32:1 / /var/data rw - ext4 /dev/vol rw\n3 1 32:2 / /drive\\040space ro - ext4 /dev/other ro\n4 1 0:4 / /ram rw - tmpfs tmpfs rw'
  assert.equal(mountedStorage('/var/data',listing),true)
  for(const path of ['/','/var/data/caze','/ram','/drive space'])assert.equal(mountedStorage(path,listing),false)
})
test('persistent mode refuses a missing or unmounted disk before creating any database path',()=>{
  const mount=mkdtempSync(join(tmpdir(),'caze-no-mount-'))
  try{
    for(const state of [join(mount,'accounts'),'/tmp/caze-other-volume']){
      assert.throws(()=>resolveDataStorage({env:{RENDER:'true',CAZE_DATA_MODE:'persistent',CAZE_DATA_MOUNT:mount,ROOM_STATE_DIR:state}}),/Persistent storage/)
    }
    assert.equal(existsSync(join(mount,'accounts')),false)
  }finally{rmSync(mount,{recursive:true,force:true})}
})
