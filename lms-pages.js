(async()=>{
'use strict';
const LMS=window.AcademyLMS,M=window.AcademyLMSModel,$=id=>document.getElementById(id);
const element=(tag,cls,text)=>{let e=document.createElement(tag);if(cls)e.className=cls;if(text!==undefined)e.textContent=String(text);return e};
const theme=$('lms-theme');
if(theme){function themeLabel(){theme.textContent=document.documentElement.dataset.pfTheme==='light'?'Dark mode':'Light mode'};themeLabel();theme.onclick=()=>{const v=document.documentElement.dataset.pfTheme==='light'?'dark':'light';document.documentElement.dataset.pfTheme=v;try{localStorage.setItem('mithilesh.portfolio.theme.v1',v)}catch{}themeLabel()}}
const humanError=e=>{switch(e?.code){
 case 'auth/popup-blocked':return 'Popup blocked. Allow popups and try again.';
 case 'auth/popup-closed-by-user':case 'auth/cancelled-popup-request':return 'Google sign-in cancelled. You can retry.';
 case 'auth/unauthorized-domain':return 'This website is not authorized in Firebase Authentication.';
 case 'auth/operation-not-allowed':return 'This sign-in method is not enabled yet. Try Google or contact the Academy administrator.';
 case 'auth/network-request-failed':return 'Network blocked or unavailable. Check your connection.';
 case 'auth/invalid-email':return 'Enter a valid email address.';
 case 'auth/invalid-credential':case 'auth/invalid-login-credentials':case 'auth/wrong-password':case 'auth/user-not-found':case 'auth/user-disabled':return 'Could not sign in with those details. Try again, use Google, or reset your password.';
 case 'auth/email-already-in-use':case 'auth/account-exists-with-different-credential':case 'auth/credential-already-in-use':return 'Could not create or connect this account. If you already have an account, use your original sign-in method or try password reset.';
 case 'auth/weak-password':case 'auth/password-does-not-meet-requirements':return 'Choose a stronger password that meets the password requirements.';
 case 'auth/too-many-requests':return 'Too many attempts. Please wait before trying again.';
 case 'auth/quota-exceeded':return 'Email or authentication limits have been reached. Try again later.';
 default:return 'Could not complete the request. Check your connection and try again.';
}};
await LMS.ready;
if($('google-login')){
 const google=$('google-login'),form=$('email-form'),email=$('auth-email'),password=$('auth-password'),confirmation=$('auth-confirm'),submit=$('email-submit'),error=$('login-error'),success=$('login-success');
 let mode='login',busy=false,attemptError='',notice='';
 function paint(){
  const s=LMS.status(),available=s.configured&&!['setup','loading','unavailable'].includes(s.mode),disabled=busy||!available||s.locked,account=!!s.user,reset=mode==='reset',register=mode==='register';
  $('login-status').textContent=s.message;
  $('signed-out-actions').hidden=account;$('signed-in-actions').hidden=!account;
  $('sign-title').textContent=account?'Your Academy account':mode==='reset'?'Reset password':mode==='register'?'Create your Academy account':'Welcome to the Academy';
  $('sign-description').textContent=account?('Signed in as '+(s.user.email||s.user.name)):mode==='reset'?'Request a secure password reset link.':'Choose how to continue learning.';
  google.disabled=disabled;submit.disabled=disabled;email.disabled=disabled;password.disabled=disabled||reset;confirmation.disabled=disabled||!register;$('remember').disabled=disabled||reset;
  for(const id of ['email-mode-login','email-mode-register','forgot-password','back-to-login','show-password'])$(id).disabled=busy;
  $('email-mode-login').setAttribute('aria-pressed',String(!register));$('email-mode-register').setAttribute('aria-pressed',String(register));
  $('password-field').hidden=reset;$('password-options').hidden=reset;$('confirm-field').hidden=!register;$('reset-description').hidden=!reset;$('back-to-login').hidden=!reset;$('forgot-password').hidden=register;$('remember-label').hidden=reset;
  password.required=!reset;confirmation.required=register;password.minLength=register?8:0;password.autocomplete=register?'new-password':'current-password';
  password.placeholder=register?'At least 8 characters':'Your password';
  submit.textContent=busy?'Please wait…':reset?'Send password reset link':register?'Create account':'Log in with email';
  $('verify-panel').hidden=!(account&&s.user.passwordAccount&&!s.user.emailVerified);
  for(const id of ['resend-verification','refresh-verification','login-signout'])$(id).disabled=busy;
  error.hidden=!attemptError;error.textContent=attemptError;
  success.hidden=!notice;success.textContent=notice;
 }
 function clearPasswords(){password.value='';confirmation.value='';$('show-password').checked=false;password.type=confirmation.type='password'}
 function changeMode(next){if(busy)return;mode=next;attemptError='';notice='';clearPasswords();paint()}
 async function run(action){if(busy)return;busy=true;attemptError='';notice='';paint();try{await action()}catch(e){attemptError=humanError(e)}finally{busy=false;paint()}}
 $('email-mode-login').onclick=()=>changeMode('login');$('email-mode-register').onclick=()=>changeMode('register');$('forgot-password').onclick=()=>changeMode('reset');$('back-to-login').onclick=()=>changeMode('login');
 $('show-password').onchange=()=>{password.type=confirmation.type=$('show-password').checked?'text':'password'};
 google.onclick=()=>run(()=>LMS.signIn($('remember').checked));
 form.onsubmit=event=>{
  event.preventDefault();if(busy||submit.disabled||!form.reportValidity())return;
  const address=email.value.trim(),pwd=password.value,remember=$('remember').checked;
  if(mode==='register'&&(pwd.length<8||pwd!==confirmation.value)){attemptError=pwd.length<8?'Use at least 8 characters.':'Passwords do not match.';notice='';paint();return}
  const requestedMode=mode;
  run(async()=>{
   if(requestedMode==='reset'){await LMS.resetPassword(address);notice='If an eligible account exists for that email, a password reset link will be sent. Check your inbox and spam folder.'}
   else if(requestedMode==='register')await LMS.registerEmail(address,pwd,remember);
   else await LMS.signInEmail(address,pwd,remember);
  }).finally(clearPasswords);
 };
 $('login-signout').onclick=()=>run(()=>LMS.signOut());
 $('resend-verification').onclick=()=>run(async()=>{await LMS.resendVerification();notice='Verification email requested. Check your inbox and spam folder.'});
 $('refresh-verification').onclick=()=>run(async()=>{notice=await LMS.refreshVerification()?'Your email is verified.':'Your email is not yet verified. Open the verification link in your inbox, then try again.'});
 window.addEventListener('academy-lms-change',paint);paint();return;
}
if(!$('learning-dashboard'))return;
const catalog=window.ACADEMY_LMS_CATALOG||[];
const pct=(n,d)=>d?Math.round(n/d*100):0;
function readCourse(c){
 const v=LMS.get(c.key);
 const passed=l=>c.type==='roadmap'?v.done?.[l.id]===true:c.type==='main'?typeof v.quiz?.[l.id]==='number'&&v.quiz[l.id]>=l.threshold:c.type==='dv360'?Array.isArray(v.completed)&&v.completed.includes(l.id):Array.isArray(v)&&v.includes(l.id);
 const completed=c.lessons.filter(passed),done=completed.length,rem=c.lessons.find(l=>!passed(l));
 return {...c,done,completed,total:c.lessons.length,next:rem,percent:pct(done,c.lessons.length),value:v};
}
function history(){
 const local=LMS.get('mm-academy-assessment-v1').map(a=>({...a,track:'Assessment Center · '+String(a.track||'all')}));
 const other=LMS.get('lms-attempts-v1');
 return [...local,...other].filter(a=>a&&typeof a.date==='string'&&Number.isInteger(a.correct)&&Number.isInteger(a.total)&&a.total>0&&a.correct>=0&&a.correct<=a.total).sort((a,b)=>String(b.date).localeCompare(String(a.date)));
}
const fmtDate=s=>{const d=new Date(s);return Number.isNaN(d.getTime())?'Unknown date':d.toLocaleString(undefined,{dateStyle:'medium',timeStyle:'short'})};
function stat(label,value,desc){const n=element('article','lms-stat');n.append(element('small','',label),element('strong','',value),element('small','',desc));return n}
function getLink(c,l){return new URL(c.path+(l?.hash||''),LMS.base).href}
function courseCard(c){const x=element('article','lms-course'),row=element('div','lms-course-progress'),bar=element('div','lms-progress'),fill=element('span');row.append(element('span','',c.done+' / '+c.total+' complete'),element('strong','',c.percent+'%'));bar.setAttribute('role','progressbar');bar.setAttribute('aria-label',c.title+' progress');bar.setAttribute('aria-valuemin','0');bar.setAttribute('aria-valuemax','100');bar.setAttribute('aria-valuenow',String(c.percent));fill.style.width=c.percent+'%';bar.append(fill);const a=element('a','lms-btn',c.done===c.total?'Review course':c.done?'Continue course':'Start course');a.href=getLink(c,c.next);x.append(element('span','lms-kicker',c.level),element('h3','',c.title),element('p','',c.desc),row,bar,a);return x}
function renderHistory(){
 const data=history(),sel=$('attempt-filter'),old=sel.value;sel.replaceChildren(new Option('All assessments','all'));[...new Set(data.map(x=>x.track))].forEach(t=>sel.append(new Option(t,t)));if([...sel.options].some(o=>o.value===old))sel.value=old;
 const results=data.filter(x=>sel.value==='all'||x.track===sel.value),host=$('attempt-history');host.replaceChildren();
 if(!results.length){host.append(element('p','lms-empty','No recorded attempts yet. Complete a final assessment to see your results here.'));return}
 const table=element('table','lms-table'),thead=element('thead'),tr=element('tr'),tbody=element('tbody');
 ['Date','Assessment','Correct','Score','Result'].forEach(s=>tr.append(element('th','',s)));thead.append(tr);
 for(const a of results){let r=element('tr');for(const val of [fmtDate(a.date),a.track,a.correct+' / '+a.total,pct(a.correct,a.total)+'%',a.correct/a.total>=.8?'Passed':'Review'])r.append(element('td','',val));tbody.append(r)}
 table.append(thead,tbody);host.append(table);
}
function render(){
 const s=LMS.status(),courses=catalog.map(readCourse),all=courses.reduce((n,c)=>n+c.total,0),done=courses.reduce((n,c)=>n+c.done,0),road=courses.find(c=>c.id==='roadmap'),hist=history(),latest=LMS.get('lms-resume-v1');
 $('greeting').textContent=s.user?'Welcome back, '+s.user.name+'!':'Your learning workspace';
 $('profile-line').textContent=s.user?(s.user.email||'Signed in')+' · Private learning record'+(s.user.passwordAccount&&!s.user.emailVerified?' · Email not verified (see Account settings)':''):'Guest mode — sign in to resume on another device.';
 $('sync-badge').textContent=s.user?({synced:'Synced',syncing:'Syncing…',pending:'Pending sync',offline:'Cloud unavailable',loading:'Connecting…'}[s.mode]||s.mode):'Guest';
 $('sync-badge').classList.toggle('good',s.mode==='synced');$('sync-detail').textContent=s.message;
 $('sign-in-link').hidden=!!s.user;$('sync-button').hidden=!s.user;$('sign-out-button').hidden=!s.user;$('guest-import').hidden=!(s.user&&LMS.hasGuest());
 const level=road?.next?.level||'Roadmap complete',best=hist.length?Math.max(...hist.map(a=>pct(a.correct,a.total)))+'%':'—';
 $('lms-stats').replaceChildren(stat('Overall progress',pct(done,all)+'%',done+' / '+all+' modules across 8 courses'),stat('Roadmap level',level,road?.next?.stage||'All stages completed'),stat('Assessment attempts',hist.length,'Recorded full assessments'),stat('Best recorded score',best,'Across recorded attempts'));
 let recent=Object.entries(latest).filter(([k,v])=>courses.some(c=>c.id===k)&&v&&typeof v.hash==='string').sort((a,b)=>String(b[1].at).localeCompare(String(a[1].at)))[0];
 let course=recent?courses.find(c=>c.id===recent[0]):(road||courses[0]);
 let lesson=recent?course.lessons.find(l=>l.hash===recent[1].hash):null;
 if(!lesson||course.completed.some(l=>l.id===lesson.id))lesson=course.next||lesson||course.lessons[0];
 if(course&&lesson){$('resume-panel').hidden=false;$('resume-title').textContent=lesson.title;$('resume-desc').textContent=course.title+' · '+course.done+' of '+course.total+' completed';$('resume-link').href=getLink(course,lesson)}
 const filter=$('course-filter').value,list=courses.filter(c=>filter==='all'||filter==='active'&&c.done>0&&c.done<c.total||filter==='done'&&c.done===c.total||filter==='new'&&c.done===0);
 $('course-cards').replaceChildren(...list.map(courseCard));if(!list.length)$('course-cards').append(element('p','lms-empty','No courses match this filter.'));
 renderHistory();
 const oldMain=LMS.get('programmatic-academy-v1'),oldDV=LMS.get('dv360-deep-dive-v2');
 const legacy=[typeof oldMain.bestExam==='number'?'Programmatic Academy saved best: '+oldMain.bestExam+'/'+courses.find(c=>c.id==='programmatic').total:null,typeof oldDV.best==='number'?'DV360 saved best: '+oldDV.best+'%':null].filter(Boolean);
 $('legacy-scores').textContent=legacy.length?'Existing best scores: '+legacy.join(' · ')+'. Older attempts without individual records remain as best scores.':'';
}
$('course-filter').onchange=render;$('attempt-filter').onchange=renderHistory;
$('sync-button').onclick=async()=>{const b=$('sync-button');b.disabled=true;try{await LMS.syncNow();location.reload()}finally{b.disabled=false}};
$('sign-out-button').onclick=()=>LMS.signOut().catch(e=>{$('sync-detail').textContent=humanError(e)});
$('import-button').onclick=async()=>{const b=$('import-button');b.disabled=true;try{const ok=await LMS.importGuest();if(ok){render();$('sync-detail').textContent='Guest progress imported and synced. You may remove the guest copy if it is yours.'}}catch(e){$('sync-detail').textContent='Import could not sync. Try again after checking your connection.'}finally{b.disabled=false}};
$('clear-guest').onclick=()=>{LMS.clearGuest();render()};
$('export-learning').onclick=()=>LMS.exportData();
$('export-attempts').onclick=()=>{const esc=v=>'"'+String(v??'').replace(/^[=+@\-\t\r]/,"'$&").replace(/"/g,'""')+'"';const lines=[['Date','Assessment','Correct','Total','Score %','Result'],...history().map(a=>[a.date,a.track,a.correct,a.total,pct(a.correct,a.total),a.correct/a.total>=.8?'Passed':'Review'])].map(r=>r.map(esc).join(',')).join('\r\n');const url=URL.createObjectURL(new Blob([lines],{type:'text/csv;charset=utf-8'}));const a=element('a');a.href=url;a.download='academy-assessment-history.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)};
window.addEventListener('academy-lms-change',render);render();
})();
