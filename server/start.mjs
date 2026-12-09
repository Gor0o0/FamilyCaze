import {createServer} from 'node:http'
import {createReadStream,existsSync} from 'node:fs'
import {stat} from 'node:fs/promises'
import {fileURLToPath} from 'node:url'
import {resolve,extname,sep} from 'node:path'
import {roomMiddleware} from './rooms.mjs'
import {openRoomStore} from './store.mjs'

const dist=fileURLToPath(new URL('../dist/',import.meta.url))
if(!existsSync(resolve(dist,'index.html')))throw new Error('Build the client with npm run build first')
const store=openRoomStore()
const api=roomMiddleware(store,{background:true})
const types={'.html':'text/html; charset=utf-8','.js':'text/javascript','.css':'text/css','.png':'image/png','.svg':'image/svg+xml','.jpg':'image/jpeg','.webp':'image/webp','.ico':'image/x-icon','.woff2':'font/woff2','.ttf':'font/ttf','.mp3':'audio/mpeg'}
const server=createServer((req,res)=>api(req,res,async()=>{
  if(!['GET','HEAD'].includes(req.method)){res.writeHead(405).end();return}
  try{
    const path=decodeURIComponent(new URL(req.url,'http://localhost').pathname)
    const root=resolve(dist)
    const requested=resolve(root,'.'+path)
    if(requested!==root && !requested.startsWith(root+sep)){res.writeHead(404).end();return}
    const file=extname(requested)?requested:resolve(root,'index.html')
    const info=await stat(file)
    if(!info.isFile()){res.writeHead(404).end();return}
    res.writeHead(200,{'Content-Type':types[extname(file)]??'application/octet-stream','Content-Length':info.size,'X-Content-Type-Options':'nosniff'})
    if(req.method==='HEAD'){res.end();return}
    createReadStream(file).on('error',()=>res.destroy()).pipe(res)
  }catch{res.writeHead(404).end()}
}))
server.listen(Number(process.env.PORT??4173),'127.0.0.1',()=>{
  console.log('Game Rooms listening at http://127.0.0.1:'+server.address().port)
})
function stop(){api.stop();server.close(()=>{store.close();process.exit(0)})}
process.once('SIGINT',stop)
process.once('SIGTERM',stop)
