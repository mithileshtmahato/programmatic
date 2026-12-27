/* LMS data model: JSON patches are scoped to a course, and changes to independent
   lessons merge instead of replacing the entire course. Exports are also testable in Node. */
(function(root,factory){const x=factory();if(typeof module==='object'&&module.exports)module.exports=x;else root.AcademyLMSModel=x})(globalThis,function(){
'use strict';
const KEYS=['programmatic-academy-v1','mithilesh.programmatic.roadmap.v1','dv360-deep-dive-v2','mm-academy-v1-ttd','mm-academy-v1-cm360','mm-academy-v1-gam','mm-academy-v1-sql','mm-academy-v1-api','mm-academy-assessment-v1','lms-attempts-v1','lms-resume-v1'];
const clone=v=>v===undefined?undefined:JSON.parse(JSON.stringify(v));
const equal=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const safe=k=>typeof k==='string'&&!['__proto__','constructor','prototype'].includes(k);
const obj=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
const id=x=>obj(x)?(typeof x.id==='string'?'id:'+x.id:'legacy:'+JSON.stringify(x)):typeof x+':'+String(x);
const uuid=()=>globalThis.crypto?.randomUUID?.()||Date.now().toString(36)+'-'+Math.random().toString(36).slice(2)+'-'+Math.random().toString(36).slice(2);
const defaultValue=k=>['mm-academy-assessment-v1','lms-attempts-v1'].includes(k)||k.startsWith('mm-academy-v1-')?[]:{};
function parse(k,s){try{const v=JSON.parse(s);return Array.isArray(defaultValue(k))?(Array.isArray(v)?v:[]):(obj(v)?v:{})}catch{return defaultValue(k)}}
function diff(a,b,path=[],out=[]){
 if(equal(a,b)||(a===undefined&&b===null))return out;
 if(Array.isArray(b)&&(Array.isArray(a)||a===undefined)){
  const old=new Map((a||[]).map(v=>[id(v),v])),next=new Map(b.map(v=>[id(v),v]));
  for(const [k,v] of old)if(!next.has(k))out.push({t:'remove',p:path,v:k});
  for(const [k,v] of next)if(!equal(old.get(k),v))out.push({t:'add',p:path,v:clone(v)});
 }else if(obj(b)&&(obj(a)||a===undefined)){
  for(const k of Object.keys(a||{}))if(safe(k)&&!Object.hasOwn(b,k))out.push({t:'del',p:[...path,k]});
  for(const k of Object.keys(b))if(safe(k))diff(a?.[k],b[k],[...path,k],out);
 }else if(b===undefined)out.push({t:'del',p:path});
 else{
  const max=typeof b==='number'&&Number.isFinite(b)&&(path[0]==='quiz'||['bestExam','best','examAttempts'].includes(path.at(-1)));
  out.push({t:max?'max':'set',p:path,v:clone(b)});
 }
 return out;
}
function apply(initial,ops){
 let root=clone(initial);
 for(const op of ops){
  if(!Array.isArray(op.p)||op.p.some(k=>!safe(k)))continue;
  const p=op.p;
  if(!p.length){if(op.t==='replace'||op.t==='set')root=clone(op.v);
   else if(op.t==='add'){const list=Array.isArray(root)?root:[];root=list.filter(x=>id(x)!==id(op.v));root.push(clone(op.v))}
   else if(op.t==='remove')root=(Array.isArray(root)?root:[]).filter(x=>id(x)!==op.v);
   continue;
  }
  if(!obj(root))root={};
  let node=root;for(const k of p.slice(0,-1)){if(!obj(node[k]))node[k]={};node=node[k]}
  const k=p.at(-1);
  if(op.t==='del')delete node[k];
  else if(op.t==='max'){node[k]=Math.max(typeof node[k]==='number'?node[k]:-Infinity,op.v)}
  else if(op.t==='add'){node[k]=(Array.isArray(node[k])?node[k]:[]).filter(x=>id(x)!==id(op.v));node[k].push(clone(op.v))}
  else if(op.t==='remove')node[k]=(Array.isArray(node[k])?node[k]:[]).filter(x=>id(x)!==op.v);
  else if(op.t==='set'||op.t==='replace')node[k]=clone(op.v);
 }
 return root;
}
function mergeGuest(key,cloud,guest){
 // Import only existing affirmative progress; preserve existing account notes and answers.
 if(Array.isArray(cloud)){const m=new Map(cloud.map(x=>[id(x),x]));for(const x of guest)if(!m.has(id(x)))m.set(id(x),x);return [...m.values()]}
 function merge(a,b,path=[]){if(Array.isArray(a)&&Array.isArray(b)){const m=new Map(a.map(x=>[id(x),x]));for(const v of b)if(!m.has(id(v)))m.set(id(v),v);return [...m.values()]}
  if(obj(a)&&obj(b)){const n=clone(a);for(const k of Object.keys(b))if(safe(k))n[k]=Object.hasOwn(a,k)?merge(a[k],b[k],[...path,k]):clone(b[k]);return n}
  if(typeof a==='number'&&typeof b==='number'&&(path[0]==='quiz'||['bestExam','best','examAttempts'].includes(path.at(-1))))return Math.max(a,b);
  if(a===true||b===true)return true;return a===undefined||a===null?clone(b):a;
 }return merge(cloud,guest);
}
function compact(key,v){if(key==='lms-attempts-v1'||key==='mm-academy-assessment-v1'){return (Array.isArray(v)?v:[]).sort((a,b)=>String(a.date).localeCompare(String(b.date))).slice(key==='lms-attempts-v1'?-200:-100)}return v}
function commit(key,old,events){
 const receipts=new Set(Array.isArray(old?.applied)?old.applied:[]);let value=parse(key,old?.payload);
 for(const e of events){if(!receipts.has(e.id)){value=apply(value,e.ops);receipts.add(e.id)}}
 value=compact(key,value);
 const payload=JSON.stringify(value);
 if(new TextEncoder().encode(payload).length>350000)throw new Error('Course data is too large. Export or shorten notes before syncing.');
 return {payload,applied:[...receipts].slice(-512)};
}
return {KEYS,clone,equal,defaultValue,parse,diff,apply,mergeGuest,compact,commit,uuid};
});
