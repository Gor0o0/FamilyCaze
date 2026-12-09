const escape=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
const layers=Array.from({length:3},(_,layer)=>'<div class="city row-'+layer+'">'+Array.from({length:14},(_,i)=>'<i style="--height:'+(22+((i*37+layer*51)%62))+'%;--light:'+((i*13+layer*7)%29)+'s;--width:'+(4+((i*11+layer*7)%5))+'"></i>').join('')+'</div>').join('')
export function accountPage({path,next='',username='',error='',hello='',temporary=false}){
  const signup=path==='/register', account=path==='/account'
  const title=account?'Твой аккаунт':signup?'Регистрация':'Вход в игру'
  const suffix=next?'?next='+encodeURIComponent(next):''
  return `<!doctype html><html lang="ru"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>${title} • Caze.exe</title><link rel="stylesheet" href="/auth-scene.css"></head><body class="${signup?'register':'login'}">
  <div class="scene" aria-hidden="true"><div class="moon"></div><div class="stars"></div>${layers}<div class="street"><i></i><i></i></div></div>
  <div class="mast"><span aria-hidden="true">✦</span> CAZE.EXE <small>ONLINE</small></div>
  <main><section class="window" aria-labelledby="heading"><header class="titlebar"><span aria-hidden="true">${signup?'✦':'♠'}</span><b>${title}</b><span aria-hidden="true" class="window-mark">▪</span></header>
  <div class="surface"><div class="emblem" aria-hidden="true">${signup?'✦':'♠'}</div><h1 id="heading">${title}</h1>
  ${account?`<p>Ты вошёл как <b>${escape(hello)}</b>.</p><div class="account-actions"><a class="submit" href="/profile">Вернуться в игру</a><form method="post" action="/logout"><button type="submit" class="alternate">Выйти</button></form></div>`:`<p>${signup?'Создай аккаунт, чтобы занять своё место за столом.':'Город не спит. Твоё место за столом ждёт.'}</p>
  ${temporary?`<p class="temporary-notice">Тестовый сервер. Аккаунты и комнаты могут сброситься при перезапуске.</p>`:''}
  ${error?`<p class="form-error" role="alert">${escape(error)}</p>`:''}
  <form method="post" action="${path}"><input type="hidden" name="next" value="${escape(next)}">
  <label>Имя пользователя<input name="username" value="${escape(username)}" autocomplete="username" autocapitalize="off" spellcheck="false" required minlength="3" maxlength="24" pattern="[A-Za-z0-9_]{3,24}" placeholder="Например, Goro" ${error?'aria-invalid="true"':''}></label>
  ${signup?'<small class="hint">3–24 символа: латинские буквы, цифры и _.</small>':''}
  <label>Пароль<input name="password" type="password" autocomplete="${signup?'new-password':'current-password'}" required ${signup?'minlength="12"':''} maxlength="128" placeholder="${signup?'Не короче 12 символов':'Твой пароль'}"></label>
  ${signup?'<label>Повтори пароль<input name="confirm" type="password" autocomplete="new-password" required minlength="12" maxlength="128" placeholder="Ещё раз"></label>':''}
  <button class="submit" type="submit">${signup?'Создать аккаунт':'Войти'}</button></form>
  <div class="other">${signup?'Уже есть аккаунт?':'Впервые в городе?'} <a href="${signup?'/login':'/register'}${escape(suffix)}">${signup?'Войти':'Зарегистрироваться'}</a></div>`}</div></section></main>
  <footer><span><i></i> Caze.exe · Online Alpha</span><span>Только игровые фишки</span></footer></body></html>`
}
