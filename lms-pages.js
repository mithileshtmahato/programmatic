(async()=>{
'use strict';
const LMS=window.AcademyLMS,M=window.AcademyLMSModel,$=id=>document.getElementById(id);
const element=(tag,cls,text)=>{let e=document.createElement(tag);if(cls)e.className=cls;if(text!==undefined)e.textContent=String(text);return e};
const theme=$('lms-theme');
if(theme){function themeLabel(){theme.textContent=document.documentElement.dataset.pfTheme==='light'?'Dark mode':'Light mode'};themeLabel();theme.onclick=()=>{const v=document.documentElement.dataset.pfTheme==='light'?'dark':'light';document.documentElement.dataset.pfTheme=v;try{localStorage.setItem('mithilesh.portfolio.theme.v1',v)}catch{}themeLabel()}}
const humanError=e=>{switch(e?.code){case 'auth/popup-blocked':return 'Popup blocked. Allow popups for this website and try again.';case 'auth/popup-closed-by-user':return 'Sign-in cancelled. You can retry.';case 'auth/unauthorized-domain':return 'This hostname is not authorized in Firebase Authentication.';case 'auth/operation-not-allowed':return 'Enable the Google provider in Firebase Authentication.';case 'auth/network-request-failed':return 'Network blocked or unavailable. Check the connection.';default:return 'Could not complete sign-in. Check Firebase configuration, provider and browser restrictions.'}};
await LMS.ready;
if($('google-login')){
 const button=$('google-login'),error=$('login-error');let busy=false,attemptError='';
 const paint=()=>{const s=LMS.status();$('login-status').textContent=s.message;button.disabled=busy||!s.configured||s.mode==='unavailable';button.hidden=!!s.user;$('remember-label').hidden=!!s.user;$('open-dashboard').hidden=!s.user;$('login-signout').hidden=!s.user;$('sign-title').textContent=s.user?'Signed in as '+s.user.name:'Welcome to the Academy';$('sign-description').textContent=s.user?'Your learning records are tied to this account.':'Sign in with your own Google account. We do not store your Google password.';error.hidden=!attemptError;error.textContent=attemptError};
 button.onclick=async()=>{busy=true;attemptError='';paint();try{await LMS.signIn($('remember').checked)}catch(e){attemptError=humanError(e)}finally{busy=false;paint()}};
 $('login-signout').onclick=()=>LMS.signOut().catch(e=>{attemptError=humanError(e);paint()});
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
 $('profile-line').textContent=s.user?(s.user.email||'Signed in')+' · Private learning record':'Guest mode — sign in to resume on another device.';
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
