/* Classic bridge is loaded before lesson scripts. Only registered learning keys are accessed.
   Account views never read legacy guest keys unless a learner explicitly imports them. */
(function(){
'use strict';
const M=window.AcademyLMSModel, script=document.currentScript, base=new URL('.',script.src), config=window.ACADEMY_FIREBASE_CONFIG||{};
const valid=!!(config.apiKey&&config.authDomain&&config.projectId&&config.appId&&!JSON.stringify(config).includes('PASTE_'));
let observedUid=null,user=null,backend=null,mode=valid?'loading':'setup',message=valid?'Connecting to learning account…':'Firebase configuration needed. Guest progress stays in this browser.',view={},cloud={},pending=new Map(),timer=null,flushing=null,persistFailed=false,locked=false,readyDone=false,stopped=false,logoutInProgress=false,authActionInProgress=false;
const safeLocal={get:k=>{try{return localStorage.getItem(k)}catch{return null}},set:(k,v)=>{try{localStorage.setItem(k,v);return true}catch{return false}},del:k=>{try{localStorage.removeItem(k)}catch{}},keys:()=>{try{return Object.keys(localStorage)}catch{return []}}};
const project=encodeURIComponent(config.projectId||'guest');
const prefix=uid=>'academy.lms.v1.outbox.'+project+'.'+encodeURIComponent(uid)+'.';
const cacheKey=uid=>'academy.lms.v1.cache.'+project+'.'+encodeURIComponent(uid);
const guest=k=>M.parse(k,safeLocal.get(k));
const eventName='academy-lms-change';
function publish(){window.dispatchEvent(new CustomEvent(eventName,{detail:status()}))}
function status(){return {user:user?{uid:user.uid,name:user.displayName||'Learner',email:user.email||'',emailVerified:!!user.emailVerified,passwordAccount:!!user.providerData?.some(p=>p.providerId==='password')}:null,mode,message,pending:pending.size,configured:valid,localRisk:persistFailed,locked}}
function setStatus(m,s){mode=m;message=s;publish()}
function assertKey(k){if(!M.KEYS.includes(k))throw Error('Unregistered learning key')}
function getItem(k){assertKey(k);if(user)return JSON.stringify(view[k]??M.defaultValue(k));return safeLocal.get(k)}
function get(k){return M.parse(k,getItem(k))}
function persistEvent(e){if(!safeLocal.set(prefix(e.uid)+e.id,JSON.stringify(e)))persistFailed=true}
function discover(uid){
 for(const k of safeLocal.keys().filter(k=>k.startsWith(prefix(uid)))){
  try{const e=JSON.parse(safeLocal.get(k));if(e?.uid===uid&&M.KEYS.includes(e.key)&&Array.isArray(e.ops)&&typeof e.id==='string'&&k===prefix(uid)+e.id)pending.set(e.id,e)}catch{}
 }
}
function cache(){if(!user)return; // cache only the account's own acknowledged cloud state; never exposed to guests
 try{sessionStorage.setItem(cacheKey(user.uid),JSON.stringify(cloud))}catch{}
}
function getAccountCache(uid){try{const x=JSON.parse(sessionStorage.getItem(cacheKey(uid))||'{}');return x&&typeof x==='object'?x:{}}catch{return {}}}
const order=(a,b)=>a.at-b.at||a.id.localeCompare(b.id);
let counter=0,lastAt=0;
function enqueue(key,ops){
 if(!ops.length)return;const now=Math.max(Date.now(),lastAt);lastAt=now;
 const e={id:now.toString(36)+'-'+String(counter++).padStart(6,'0')+'-'+M.uuid(),uid:user.uid,key,ops,at:now};
 pending.set(e.id,e);persistEvent(e);
 setStatus('pending',persistFailed?'Changes pending; browser storage unavailable. Keep this tab open until synced.':'Changes saved locally; syncing to your account…');
 schedule();
}
function setItem(k,raw,reset=false){
 assertKey(k);if(locked)throw Error('Account changed. Reload this page.');
 const next=M.parse(k,raw);
 if(!user){if(!safeLocal.set(k,JSON.stringify(next)))throw Error('Browser storage unavailable');publish();return;}
 const prev=view[k]??M.defaultValue(k),ops=reset?[{t:'replace',p:[],v:next}]:M.diff(prev,next);
 view[k]=next;enqueue(k,ops);
}
function reset(k,raw){setItem(k,raw,true)}
function schedule(){clearTimeout(timer);timer=setTimeout(()=>{syncNow().catch(()=>{})},650)}
function deadline(p,ms=12000){let t;return Promise.race([p,new Promise((_,reject)=>{t=setTimeout(()=>reject(Error('Connection timed out')),ms)})]).finally(()=>clearTimeout(t))}
function reportError(e){const c=e?.code||'';return /permission-denied/.test(c)?'Firestore denied access. Publish the supplied security rules and retry.':/quota|resource-exhausted/.test(c)?'Firebase quota reached. Your pending changes stay in this browser.':'Cloud sync unavailable. Pending changes will retry when you reconnect.'}
async function syncNow(){
 if(!user||!backend||locked)return false; if(flushing)return flushing;
 clearTimeout(timer);const uid=user.uid;
 discover(uid);if(!pending.size){if(mode!=='offline')setStatus('synced','All changes synced to your account.');return mode!=='offline'}
 flushing=(async()=>{
  setStatus('syncing','Syncing your learning progress…');
  try{
   const all=[...pending.values()].filter(e=>e.uid===uid).sort(order);
   for(const k of [...new Set(all.map(e=>e.key))]){
    const events=all.filter(e=>e.key===k);
    // Bound transaction payloads and recent receipt count.
    for(let i=0;i<events.length;i+=100){
     const batch=events.slice(i,i+100);
     const result=await backend.commit(uid,k,batch,M);
     if(user?.uid!==uid||locked)return false;
     cloud[k]=M.parse(k,result.payload);
     for(const e of batch){pending.delete(e.id);safeLocal.del(prefix(uid)+e.id)}
     cache();
    }
   }
   if(pending.size){setStatus('pending','More changes waiting to sync.');schedule()}
   else {persistFailed=false;setStatus('synced','All changes synced to your account.')}
   return pending.size===0;
  }catch(e){if(user?.uid===uid&&!locked)setStatus('offline',reportError(e));return false}
 })().finally(()=>{flushing=null});
 return flushing;
}
async function hydrate(u){
 user=u;pending=new Map();view={};cloud=getAccountCache(u.uid);discover(u.uid);
 try{
  const docs=await deadline(backend.load(u.uid));
  cloud={};for(const k of M.KEYS)if(docs[k])cloud[k]=M.parse(k,docs[k].payload);
  // A transaction's receipts prevent replay of acknowledged operations if a close interrupted cleanup.
  for(const e of [...pending.values()])if(docs[e.key]?.applied?.includes(e.id)){pending.delete(e.id);safeLocal.del(prefix(u.uid)+e.id)}
  cache();setStatus('synced','Learning progress loaded from your account.');
 }catch(e){setStatus('offline',reportError(e))}
 for(const k of M.KEYS){view[k]=M.clone(cloud[k]??M.defaultValue(k));for(const e of [...pending.values()].filter(e=>e.uid===u.uid&&e.key===k).sort(order))view[k]=M.apply(view[k],e.ops);view[k]=M.compact(k,view[k])}
 publish();if(pending.size)schedule();
}
async function init(){
 if(!valid){readyDone=true;publish();return}
 try{
  const mod=await deadline(import(new URL('lms-firebase.js?v=2',base).href),10000);
  if(stopped)return;
  backend=mod.connect(config);
  const first=await deadline(new Promise(resolve=>{backend.watch(u=>{
   if(stopped)return;
   observedUid=u?.uid||null;
   if(!readyDone){resolve(u);return}
   // No account data is left visible when the authenticated identity changes.
   if((u?.uid||null)!==(user?.uid||null)){
    if(logoutInProgress||authActionInProgress||locked)return;
    locked=true;if(u&&location.pathname.endsWith('/academy-login.html'))location.replace(new URL('my-learning.html',base).href);else location.reload();
   }
  })}),10000);
  if(first)await hydrate(first);else setStatus('guest','Guest mode — sign in to sync across devices.');
  if(observedUid!==(first?.uid||null)){locked=true;location.reload();}
 }catch(e){stopped=true;backend=null;user=null;setStatus('unavailable','Could not connect to Firebase. Guest learning is available; refresh to retry sign-in.')}
 readyDone=true;publish();
}
function redirectAfterAuth(){
 if(locked)return;locked=true;
 if(location.pathname.endsWith('/academy-login.html'))location.replace(new URL('my-learning.html',base).href);
 else location.reload();
}
async function authenticate(action){
 await ready;if(!backend)throw Error('Configure Firebase or refresh the page first.');
 if(user)return;if(authActionInProgress)throw Error('An authentication request is already in progress.');
 authActionInProgress=true;
 try{const result=await action();redirectAfterAuth();return result}
 catch(e){if(observedUid&&observedUid!==(user?.uid||null))redirectAfterAuth();throw e}
 finally{authActionInProgress=false}
}
function signIn(remember){return authenticate(()=>backend.login(!!remember))}
function signInEmail(email,password,remember){return authenticate(()=>backend.loginEmail(email,password,!!remember))}
function registerEmail(email,password,remember){return authenticate(()=>backend.registerEmail(email,password,!!remember))}
async function resetPassword(email){await ready;if(!backend)throw Error('Authentication unavailable.');if(user)throw Error('Sign out before resetting a password.');return backend.resetPassword(email)}
async function resendVerification(){await ready;if(!user||!backend||locked)throw Error('Sign in first.');await backend.sendVerification()}
async function refreshVerification(){await ready;if(!user||!backend||locked)throw Error('Sign in first.');const uid=user.uid;const fresh=await backend.refreshUser();if(!fresh||fresh.uid!==uid||locked)throw Error('Account changed.');user=fresh;publish();return !!fresh.emailVerified}
async function signOut(){
 await ready;if(!user||!backend)return;
 const uid=user.uid;
 const ok=await deadline(syncNow(),10000).catch(()=>false);
 if(!ok&&pending.size&&!confirm('Some changes have not synced. Signing out will keep a private account-scoped retry queue in this browser. On a shared device, cancel and sync first. Sign out anyway?'))return;
 logoutInProgress=true;
 try{await backend.logout();try{sessionStorage.removeItem(cacheKey(uid))}catch{}locked=true;location.href=new URL('academy-login.html',base).href}
 catch(e){logoutInProgress=false;throw e}
}
function hasGuest(){return M.KEYS.some(k=>{const x=guest(k);return Array.isArray(x)?x.length>0:Object.keys(x).length>0})}
async function importGuest(){
 await ready;if(!user||locked)throw Error('Sign in first.');
 if(!confirm('Import progress saved by the guest in THIS browser into your signed-in account? Only continue if it belongs to you. Existing account notes are preserved.'))return false;
 for(const k of M.KEYS){const existing=get(k),g=guest(k);if(Array.isArray(g)?g.length:Object.keys(g).length)setItem(k,JSON.stringify(M.mergeGuest(k,existing,g)))}
 const ok=await syncNow();return ok;
}
function clearGuest(){if(user&&!confirm('Remove guest learning progress from this browser? This does not delete your Firebase account progress.'))return;for(const k of M.KEYS)safeLocal.del(k);publish()}
function visit(course,hash,title){
 const key='lms-resume-v1',r=get(key),newHash=typeof hash==='string'?hash.slice(0,180):'',newTitle=String(title||'').slice(0,180);
 if(r[course]?.hash===newHash&&r[course]?.title===newTitle)return;
 r[course]={hash:newHash,title:newTitle,at:new Date().toISOString()};setItem(key,JSON.stringify(r));
}
function attempt(track,correct,total){if(!Number.isInteger(correct)||!Number.isInteger(total)||total<=0||correct<0||correct>total)return;const k='lms-attempts-v1',items=get(k);items.push({id:M.uuid(),date:new Date().toISOString(),track:String(track).slice(0,100),correct,total});setItem(k,JSON.stringify(items.slice(-200)))}
function safeVisit(...args){try{visit(...args)}catch{}}
function safeAttempt(...args){try{attempt(...args)}catch{}}
function exportData(){const payload={exportedAt:new Date().toISOString(),scope:user?'account':'guest',data:Object.fromEntries(M.KEYS.map(k=>[k,get(k)]))},u=URL.createObjectURL(new Blob([JSON.stringify(payload,null,2)],{type:'application/json'})),a=document.createElement('a');a.href=u;a.download='academy-learning-record.json';a.click();setTimeout(()=>URL.revokeObjectURL(u),1000)}
function mount(){
 const target=document.querySelector('[data-lms-bar]');if(!target)return;
 const box=document.createElement('div');box.className='lms-mini';
 const txt=document.createElement('span');txt.className='lms-mini-status';txt.setAttribute('role','status');
 const dash=document.createElement('a');dash.className='lms-mini-link';dash.href=new URL('my-learning.html',base).href;dash.textContent='My Learning';
 const auth=document.createElement('a');auth.className='lms-mini-link';auth.href=new URL('academy-login.html',base).href;auth.textContent='Sign in / Sign up';
 const out=document.createElement('button');out.className='lms-mini-link';out.type='button';out.textContent='Sign out';out.addEventListener('click',()=>signOut().catch(e=>setStatus('offline',e.message)));
 const cta=document.querySelector('[data-academy-account-cta]');
 // The Academy landing page has its own prominent account and dashboard links.
 if(cta)box.append(out,txt);else box.append(dash,auth,out,txt);target.append(box);
 function draw(){const s=status();if(cta){cta.textContent=s.user?'Account settings':'Sign in / Sign up';}auth.hidden=!!s.user;out.hidden=!s.user;txt.textContent=s.user?s.user.name+' · '+s.message:s.message;txt.dataset.state=s.mode}
 window.addEventListener(eventName,draw);draw();
}
const ready=init();
window.AcademyLMS={ready,status,getItem,setItem,reset,get,syncNow,signIn,signInEmail,registerEmail,resetPassword,resendVerification,refreshVerification,signOut,hasGuest,importGuest,clearGuest,visit:safeVisit,attempt:safeAttempt,exportData,base,keys:M.KEYS};
window.addEventListener('online',()=>syncNow().catch(()=>{}));
window.addEventListener('pagehide',()=>{if(pending.size)syncNow().catch(()=>{})});
window.addEventListener('storage',e=>{if(user&&e.key?.startsWith(prefix(user.uid))&&e.newValue){discover(user.uid);schedule()}});
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',mount);else mount();
})();
