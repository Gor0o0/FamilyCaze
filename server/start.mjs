import {createServer} from 'node:http'
import {createHash,timingSafeEqual} from 'node:crypto'
import {createReadStream,existsSync} from 'node:fs'
import {stat} from 'node:fs/promises'
import {fileURLToPath} from 'node:url'
import {resolve,extname,sep,join} from 'node:path'
import {roomMiddleware} from './rooms.mjs'
import {openRoomStore} from './store.mjs'
import {resolveDataStorage} from './data-mode.mjs'
import {openAccounts,safeReturn} from './accounts.mjs'
import {openShop} from './shop.mjs'
import {openProgression} from './progression.mjs'

const dist=fileURLToPath(new URL('../dist/',import.meta.url))
if(!existsSync(resolve(dist,'index.html')))throw new Error('Build the client with npm run build first')
const hosted=process.env.RENDER==='true'
const host=process.env.CAZE_BIND_HOST??(hosted?'0.0.0.0':'127.0.0.1')
const publiclyAccessible=hosted&&process.env.CAZE_ALPHA_PUBLIC==='true'
const alphaPassword=publiclyAccessible?undefined:process.env.CAZE_ALPHA_PASSWORD
if(((hosted&&!publiclyAccessible) || alphaPassword!==undefined) && !/^[a-zA-Z0-9_-]{24,128}$/.test(alphaPassword??'')){
  throw new Error('Set CAZE_ALPHA_PASSWORD to a 24–128 character random URL-safe secret')
}
const digest=value=>createHash('sha256').update(value).digest()
const alphaAuth=alphaPassword?digest('tester:'+alphaPassword):null
const storage=resolveDataStorage({hosted})
process.umask(0o077)
const store=openRoomStore(storage.path)
const accounts=(hosted||process.env.CAZE_ACCOUNTS==='true')?openAccounts(join(storage.path,'accounts'),{secure:hosted,temporary:storage.mode==='temporary'}):null
const shop=accounts?openShop(storage.path,{identity:accounts.identity,secure:hosted}):null
const progression=accounts?openProgression(storage.path,{identity:accounts.identity,secure:hosted}):null
const api=roomMiddleware(store,{background:true,secureCookies:hosted,accountIdentity:accounts?.identity})
const types={'.html':'text/html; charset=utf-8','.js':'text/javascript','.css':'text/css','.png':'image/png','.svg':'image/svg+xml','.jpg':'image/jpeg','.webp':'image/webp','.ico':'image/x-icon','.woff2':'font/woff2','.ttf':'font/ttf','.mp3':'audio/mpeg'}
const server=createServer(async(req,res)=>{
  if((req.method==='GET'||req.method==='HEAD') && req.url==='/healthz'){
    res.writeHead(200,{'Content-Type':'text/plain; charset=utf-8','Cache-Control':'no-store'})
    res.end(req.method==='HEAD'?undefined:'ok')
    return
  }
  if(alphaAuth){
    res.setHeader('Cache-Control','private, no-store')
    res.setHeader('Vary','Authorization')
    res.setHeader('Referrer-Policy','no-referrer')
    res.setHeader('X-Robots-Tag','noindex, nofollow')
    const match=req.headers.authorization?.match(/^Basic ([a-z0-9+/=]+)$/i)
    if(!match || !timingSafeEqual(alphaAuth,digest(Buffer.from(match[1],'base64')))){
      res.writeHead(401,{'WWW-Authenticate':'Basic realm="Caze.exe Closed Alpha", charset="UTF-8"'}).end('Closed Alpha')
      return
    }
  }
  if(accounts){
    try{
      if(await accounts.handle(req,res)||await shop.handle(req,res)||await progression.handle(req,res))return
      const pathname=new URL(req.url,'http://localhost').pathname
      const document=pathname==='/'||pathname.endsWith('.html')||!extname(pathname)
      if(!pathname.startsWith('/api/')&&document&&!accounts.identity(req)){
        const next=safeReturn(req.url)
        res.writeHead(303,{'Location':'/login'+(next?'?next='+encodeURIComponent(next):''),'Cache-Control':'no-store','Referrer-Policy':'no-referrer'}).end()
        return
      }
    }catch(error){
      console.error('Account service unavailable',error.code??error.name)
      if(!res.headersSent)res.writeHead(503,{'Cache-Control':'no-store'})
      res.end('Account service unavailable')
      return
    }
  }
  api(req,res,async()=>{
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
  })
})
server.listen(Number(process.env.PORT??4173),host,()=>{
  console.log('Game Rooms listening at http://'+host+':'+server.address().port)
})
function stop(){api.stop();server.close(()=>{store.close();accounts?.close();shop?.close();progression?.close();process.exit(0)})}
process.once('SIGINT',stop)
process.once('SIGTERM',stop)
