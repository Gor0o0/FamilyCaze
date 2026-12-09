import {createHash,randomBytes,randomUUID,scrypt,timingSafeEqual} from 'node:crypto'
import {promisify} from 'node:util'
import {DatabaseSync} from 'node:sqlite'
import {mkdirSync} from 'node:fs'
import {join} from 'node:path'
import {accountPage} from './account-pages.mjs'

const derive=promisify(scrypt)
const hashToken=secret=>createHash('sha256').update(secret).digest('hex')
const days=60*60*24*14
const routes=new Set(['/login','/register','/logout','/account'])
const usernamePattern=/^[A-Za-z0-9_]{3,24}$/
const hashOptions={N:65536,r:8,p:1,maxmem:80*1024*1024}
const dummySalt=randomBytes(16)
const invalidCredentials='Неверное имя пользователя или пароль.'
export function safeReturn(value){
  if(typeof value!=='string'||value.length>1024||!/^\/(?!\/)/.test(value)||/[\\\u0000-\u0020\u007f]/.test(value))return ''
  const u=new URL(value,'http://caze.local')
  return u.origin==='http://caze.local'&&!routes.has(u.pathname)&&!u.pathname.startsWith('/api/')?u.pathname+u.search:''
}
export function openAccounts(directory,{secure=false,temporary=false}={}){
  mkdirSync(directory,{recursive:true,mode:0o700})
  const db=new DatabaseSync(join(directory,'accounts.sqlite'))
  db.exec(`PRAGMA foreign_keys=ON;
    CREATE TABLE IF NOT EXISTS accounts (id TEXT PRIMARY KEY, login TEXT NOT NULL UNIQUE, name TEXT NOT NULL, salt BLOB NOT NULL, password_hash BLOB NOT NULL);
    CREATE TABLE IF NOT EXISTS account_sessions (token_hash TEXT PRIMARY KEY, account_id TEXT NOT NULL REFERENCES accounts(id), expires INTEGER NOT NULL);
    CREATE INDEX IF NOT EXISTS account_sessions_expiration ON account_sessions(expires);`)
  const find=db.prepare('SELECT * FROM accounts WHERE login=?')
  const insert=db.prepare('INSERT OR IGNORE INTO accounts VALUES (?,?,?,?,?)')
  const bySession=db.prepare('SELECT a.id,a.name FROM account_sessions s JOIN accounts a ON a.id=s.account_id WHERE s.token_hash=? AND s.expires>?')
  const remove=db.prepare('DELETE FROM account_sessions WHERE token_hash=?')
  const expire=db.prepare('DELETE FROM account_sessions WHERE expires<=?')
  const save=db.prepare('INSERT INTO account_sessions(token_hash,account_id,expires) VALUES (?,?,?)')
  const cookieName=secure?'__Host-caze_account':'caze_account'
  const token=req=>(req.headers.cookie??'').match(new RegExp('(?:^|; *)'+cookieName+'=([a-f0-9]{64})(?:;|$)'))?.[1]
  function identity(req){const secret=token(req);return secret?bySession.get(hashToken(secret),Date.now())??null:null}
  const cookie=(value,age)=>cookieName+'='+value+'; Path=/; HttpOnly; SameSite=Lax; Max-Age='+age+(secure?'; Secure':'')
  function createSession(req,res,id){
    const secret=randomBytes(32).toString('hex')
    const old=token(req)
    expire.run(Date.now())
    save.run(hashToken(secret),id,Date.now()+days*1000)
    if(old)remove.run(hashToken(old))
    res.setHeader('Set-Cookie',cookie(secret,days))
  }
  const redirect=(res,url)=>res.writeHead(303,{'Location':url,'Cache-Control':'no-store','Referrer-Policy':'no-referrer'}).end()
  const send=(req,res,status,model)=>res.writeHead(status,{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store','Referrer-Policy':'same-origin','X-Content-Type-Options':'nosniff','Content-Security-Policy':"default-src 'none'; style-src 'self' 'unsafe-inline'; form-action 'self'; frame-ancestors 'none'; base-uri 'none'"}).end(req.method==='HEAD'?undefined:accountPage({...model,temporary}))
  const attempts=new Map()
  let busy=0, global={count:0,ends:0}, signups={count:0,ends:0}
  const within=(entry,limit,windowMs,now)=>{
    if(!entry||entry.ends<=now)entry={count:0,ends:now+windowMs}
    return {...entry,count:Math.min(entry.count+1,limit+1)}
  }
  function throttle(login,signup){
    const now=Date.now()
    global=within(global,90,60000,now)
    if(signup)signups=within(signups,25,3600000,now)
    if(attempts.size>=1024)for(const [key,value] of attempts)if(value.ends<=now)attempts.delete(key)
    if(!attempts.has(login)&&attempts.size>=1024)return true
    const entry=within(attempts.get(login),7,600000,now);attempts.set(login,entry)
    return entry.count>7 || global.count>90 || (signup&&signups.count>25) || busy>=2
  }
  async function handle(req,res){
    const u=new URL(req.url,'http://caze.local'), path=u.pathname
    if(!routes.has(path))return false
    const current=identity(req)
    if(req.method==='GET'||req.method==='HEAD'){
      const next=safeReturn(u.searchParams.get('next'))
      if(path==='/logout')redirect(res,'/account')
      else if(path==='/account')current?send(req,res,200,{path,hello:current.name}):redirect(res,'/login')
      else if(current)redirect(res,next||'/profile')
      else send(req,res,200,{path,next})
      return true
    }
    const fail=(status,error,extra={})=>{send(req,res,status,{path,error,...extra});return true}
    if(req.method!=='POST'||path==='/account')return fail(405,'Этот способ отправки не поддерживается.')
    const origin=req.headers.origin
    if(origin!==(secure?'https://':'http://')+req.headers.host)return fail(403,'Открой форму прямо на сайте.')
    if(path==='/logout'){
      const old=token(req);if(old)remove.run(hashToken(old))
      res.setHeader('Set-Cookie',cookie('',0));redirect(res,'/login');return true
    }
    if(!/^application\/x-www-form-urlencoded(?:;|$)/i.test(req.headers['content-type']??''))return fail(415,'Открой форму прямо на сайте.')
    let raw='',size=0
    // Stop oversized form processing before password derivation.
    for await(const chunk of req){size+=chunk.length;if(size>4096)return fail(413,'Форма слишком большая.');raw+=chunk.toString()}
    const f=new URLSearchParams(raw), username=(f.get('username')??'').trim(), password=f.get('password')??'', login=username.toLowerCase(), next=safeReturn(f.get('next')), signup=path==='/register'
    const extra={username:username.slice(0,24),next}
    if(!usernamePattern.test(username))return fail(400,signup?'Имя: 3–24 латинских буквы, цифры или _.':invalidCredentials,extra)
    if(!password||Buffer.byteLength(password)>512||password.length>128)return fail(400,signup?'Пароль должен содержать от 12 до 128 символов.':invalidCredentials,extra)
    if(signup&&password.length<12)return fail(400,'Пароль должен содержать от 12 до 128 символов.',extra)
    if(signup&&password!==f.get('confirm'))return fail(400,'Пароли не совпадают.',extra)
    if(throttle(login,signup)){res.setHeader('Retry-After','60');return fail(429,'Слишком много попыток. Попробуй чуть позже.',extra)}
    busy++
    const known=signup?null:find.get(login)
    const salt=signup?randomBytes(16):known?.salt??dummySalt
    let hashed
    try{hashed=await derive(password,salt,64,hashOptions)}finally{busy--}
    let id=known?.id
    if(signup){
      id=randomUUID()
      if(!insert.run(id,login,username,salt,hashed).changes)return fail(409,'Это имя уже занято.',extra)
    }else if(!known||!timingSafeEqual(known.password_hash,hashed))return fail(401,invalidCredentials,extra)
    attempts.delete(login)
    createSession(req,res,id)
    redirect(res,next||'/profile')
    return true
  }
  return {identity,handle,close:()=>db.close()}
}
