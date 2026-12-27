/* DealScope: deterministic offline programmatic deal and inventory analysis. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.DealScope=api})(typeof globalThis!=='undefined'?globalThis:this,function(){
'use strict';
const VERSION=1,MAX_ROWS=3000,MAX_NUM=1e12,DAY=86400000;
const TYPES=['PG','Preferred Deal','PMP','Open Auction','Direct / Other'],PHASE=['Draft','Live','Paused','Completed','Cancelled'],AUTH=['Authorized','Unauthorized','Unknown','Not applicable'],SELLER=['Direct','Intermediary','Unknown'],DEVICES=['CTV','Mobile','Desktop','Tablet','Audio','Other','Unspecified'];
const POLICY={pacingLow:90,pacingHigh:110,overDelivery:105,discrepancy:5,viewability:70,ivt:2,unsuitable:1,coverage:50,winRate:10,staleDays:3,minSample:1000};
const FIELDS={
 id:['Workspace Unit ID','Workspace Unit ID|Unit ID|Placement ID|TTD Ad Group ID|Line Item ID|Ad Group ID|DV360 Line Item ID'],
 deal:['Deal ID','Deal ID|Marketplace Deal ID|Deal Identifier|Inventory Deal ID'],
 name:['Deal / Line Name','Deal / Line Name|Deal Name|Placement|Line Item Name|Ad Group Name|Campaign Name'],
 advertiser:['Advertiser','Advertiser|Advertiser Name|Client'],
 brand:['UNCC Brand','UNCC Brand|Brand|Brand Name'],
 campaign:['Campaign Name','Campaign Name|Campaign|Global Campaign Name'],
 io:['IO Name (Unique Campaign ID)','IO Name (Unique Campaign ID)|IO Name|Insertion Order Name'],
 platform:['Platform','Platform|DSP|Buying Platform'],publisher:['Publisher','Publisher|Publisher Name|Supply Vendor|Inventory Source'],
 exchange:['SSP / Exchange','SSP / Exchange|SSP|Exchange|Supply Platform'],seller:['Seller ID','Seller ID|Seller Account ID|SSP Seller ID'],
 sellerType:['Seller relationship','Seller relationship|Seller Type|Direct / Intermediary'],auth:['Authorization status','Authorization status|Ads.txt Status|App-ads.txt Status|Supply Authorization'],
 inventory:['Inventory / Placement','Inventory / Placement|Inventory|Inventory Name|Placement|Ad Unit'],
 device:['Device','Device|Device Type|Screen|Environment'],format:['Format','Format|Ad Format|Media Type'],market:['Market','Market|Geo|Region|Country'],
 type:['Buy Type','Buy Type|Deal Type|Buying Type'],phase:['Workflow Status','Workflow Status|Lifecycle'],
 paid:['Bonus/Paid','Bonus/Paid|Paid/Bonus'],start:['Actual Start Date','Actual Start Date|Start Date|Flight Start'],
 end:['End Date','End Date|Flight End'],reportDate:['Report Date','Report Date|Date|As Of Date|As of|Data Through'],
 budget:['Booked Budget','Booked Budget|Planned Budget|Budget Goal|Booked Revenue'],
 booked:['Booked Impressions','Booked Impressions|Planned Impressions|Impression Goal|Target Impressions'],
 fixedCPM:['Contract CPM','Contract CPM|Booked CPM|Planned CPM|CPM'],
 floor:['Floor CPM','Floor CPM|Floor Price|Bid Floor|Minimum CPM'],
 spend:['TTD Delivered Budget','TTD Delivered Budget|Actual Spend|Delivered Spend|Delivered Revenue|Delivered Budget|Spend|Cost'],
 imps:['TTD Impressions','TTD Impressions|DSP Impressions|DV360 Impressions|Delivered Impressions|Impressions'],
 pub:['Publisher Impressions','Publisher Impressions|Publisher Delivered Impressions|Publisher Imp'],
 dcm:['DCM Impressions','DCM Impressions|CM360 Impressions|Ad Server Impressions'],
 requests:['Eligible Bid Requests','Eligible Bid Requests|Bid Requests|Eligible Auction Requests'],
 bids:['Bid Responses','Bid Responses|Bids|Bid Count'],wins:['Auction Wins','Auction Wins|Wins|Won Bids'],
 meas:['Measurable Impressions','Measurable Impressions|Viewability Measurable Impressions'],
 view:['Viewable Impressions','Viewable Impressions|Viewable Imps'],
 ivtBase:['IVT Measured Impressions','IVT Measured Impressions|IVT Eligible Impressions|IVT Monitored Impressions'],
 ivt:['Invalid Impressions','Invalid Impressions|IVT Impressions|Invalid Traffic Impressions'],
 safetyBase:['Suitability Measured Impressions','Suitability Measured Impressions|Brand Safety Measured Impressions|Brand Suitability Monitored Impressions'],
 unsafe:['Unsuitable Impressions','Unsuitable Impressions|Unsafe Impressions|Brand Safety Violations'],
 clicks:['TTD Clicks','TTD Clicks|Clicks|Delivered Clicks'],
 starts:['Video Starts','Video Starts|Starts'],completed:['TTD Completed Views','TTD Completed Views|Completed Views|100% Views|Video Completions'],
 reason:['UD/OD Reason','UD/OD Reason|Under/Over Delivery Reason|Pacing Reason'],
 owner:['Owner','Owner|Campaign Owner|Assigned To'],notes:['Comments','Comments|Notes']
};
const ACT=['spend','imps','pub','dcm','requests','bids','wins','meas','view','ivtBase','ivt','safetyBase','unsafe','clicks','starts','completed'];
const finite=Number.isFinite,blank=v=>v==null||String(v).trim()==='',txt=(v,n=200)=>String(v??'').trim().slice(0,n),clone=v=>JSON.parse(JSON.stringify(v)),ratio=(a,b)=>finite(a)&&finite(b)&&b>0?a/b:null,clamp=(n,a,b)=>Math.min(b,Math.max(a,n));
function today(){let d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')}
function validDate(s){return typeof s==='string'&&/^\d{4}-\d\d-\d\d$/.test(s)&&finite(Date.parse(s))&&new Date(s+'T00:00:00Z').toISOString().slice(0,10)===s}
function date(v){if(blank(v))return '';if(v instanceof Date)return !isNaN(v)?v.toISOString().slice(0,10):'';if(typeof v==='number'&&Number.isInteger(v)&&v>0&&v<2958466&&v!==60)return new Date(Date.UTC(1899,11,v<60?31:30)+v*DAY).toISOString().slice(0,10);let s=txt(v);if(validDate(s))return s;let m=s.match(/^(\d{1,2})[\/-](\d{1,2})[\/-](\d{4})$/);if(m){let d=m[3]+'-'+m[2].padStart(2,'0')+'-'+m[1].padStart(2,'0');return validDate(d)?d:''}return ''}
const shift=(s,n)=>new Date(Date.parse(s)+n*DAY).toISOString().slice(0,10),days=(a,b)=>Math.round((Date.parse(b)-Date.parse(a))/DAY)+1;
function number(v,label,{min=0,max=MAX_NUM,integer=false,optional=false}={}){
 if(blank(v)){if(optional)return null;throw Error(label+' is required.')}
 if(typeof v!=='number'&&typeof v!=='string')throw Error(label+' must be numeric.');
 let s=String(v).trim().replace(/^₹\s*/,'').replace(/,/g,'').trim();
 if(typeof v==='string'&&!/^[+]?(?:\d+(?:\.\d*)?|\.\d+)$/.test(s))throw Error(label+' must be a non-negative number (not a percentage).');
 let n=Number(s);if(!finite(n)||n<min||n>max||integer&&!Number.isInteger(n))throw Error(label+' must be '+(integer?'a whole number ':'')+'between '+min+' and '+max+'.');return n
}
function choice(v,arr,def){if(blank(v))return def;let x=arr.find(a=>a.toLowerCase()===txt(v).toLowerCase());if(!x)throw Error('Choose '+arr.join(' / '));return x}
function dealType(v){let a=txt(v).toLowerCase();if(['pg','guaranteed','programmatic guaranteed'].includes(a))return 'PG';if(['pd','preferred','preferred deal','preferred deals'].includes(a))return 'Preferred Deal';if(['pmp','private auction','private marketplace'].includes(a))return 'PMP';if(['open','open auction','open exchange','open market'].includes(a))return 'Open Auction';return choice(v,TYPES,'PG')}
function row(raw,defaults={}){
 let r={};for(let k in FIELDS)r[k]=txt(raw[k],['notes','reason'].includes(k)?1800:200);
 for(let k of ['id','name','advertiser'])if(!r[k])throw Error(FIELDS[k][0]+' is required.');
 r.type=dealType(raw.type||defaults.type);r.phase=choice(raw.phase,PHASE,'Live');r.paid=choice(raw.paid,['Paid','Bonus'],'Paid');r.sellerType=choice(raw.sellerType,SELLER,'Unknown');r.auth=choice(raw.auth,AUTH,'Unknown');r.device=choice(raw.device||defaults.device,DEVICES,'Unspecified');
 for(let k of ['publisher','platform','exchange','inventory','market','format'])r[k]=r[k]||txt(defaults[k])||'Unspecified';
 for(let k of ['start','end']){r[k]=date(raw[k]);if(!r[k])throw Error('Invalid '+FIELDS[k][0]+'. Use YYYY-MM-DD or DD/MM/YYYY.')}if(r.end<r.start)throw Error('End date precedes start date.');
 for(let k of ['budget','booked','fixedCPM','floor',...ACT])r[k]=number(raw[k],FIELDS[k][0],{integer:!['budget','fixedCPM','floor','spend'].includes(k),optional:true});
 // A contracted budget can derive a volume only for paid PG at positive fixed CPM. Never derive missing actual spend.
 r.derivedBooked=false;r.derivedBudget=false;
 if(r.type==='PG'&&r.paid==='Paid'&&r.fixedCPM>0){if(r.booked===null&&r.budget>0){r.booked=Math.floor(r.budget*1000/r.fixedCPM);r.derivedBooked=true}if(r.budget===null&&r.booked>0){r.budget=r.booked*r.fixedCPM/1000;r.derivedBudget=true}}
 if(r.booked!==null&&!(r.booked>0))throw Error('Booked impressions must be positive or blank.');
 if(r.booked!==null&&r.booked>MAX_NUM||r.budget!==null&&r.budget>MAX_NUM)throw Error('Derived target exceeds supported range.');
 if(r.type==='PG'&&r.booked===null&&!(r.budget>0))throw Error('PG requires a booked impression goal or budget goal.');
 let has=ACT.some(k=>r[k]!==null);r.reportDate=date(blank(raw.reportDate)&&has?defaults.reportDate:raw.reportDate);if((has||!blank(raw.reportDate))&&!r.reportDate)throw Error('Report date required for cumulative actuals.');
 if(r.reportDate&&r.reportDate<r.start)throw Error('Cumulative report date is before flight start.');
 return r
}
function policy(raw){let p={};for(let k of Object.keys(POLICY)){let bounds=k==='staleDays'?{max:60,integer:true}:k==='minSample'?{min:1,max:MAX_NUM,integer:true}:['pacingLow','pacingHigh','overDelivery'].includes(k)?{min:1,max:500}:{max:100};p[k]=number(raw[k]??POLICY[k],k,bounds)}
 if(p.pacingLow>100||p.pacingHigh<100||p.overDelivery<100)throw Error('Pacing low must be ≤100; pacing high and over-delivery must be ≥100.');return p}
function empty(asof=today()){return {version:VERSION,asof,mode:'Personal workspace',rows:[],policy:clone(POLICY)}}
function restore(raw){if(!raw||raw.version!==VERSION||!validDate(raw.asof)||!Array.isArray(raw.rows)||raw.rows.length>MAX_ROWS)throw Error('Invalid DealScope backup or workspace capacity exceeded.');let seen=new Set();return {version:VERSION,asof:raw.asof,mode:raw.mode==='Synthetic demo'?'Synthetic demo':'Personal workspace',policy:policy(raw.policy||{}),rows:raw.rows.map(x=>{let v=row(x);if(seen.has(v.id))throw Error('Duplicate workspace unit ID: '+v.id);seen.add(v.id);v.derivedBooked=!!x.derivedBooked;v.derivedBudget=!!x.derivedBudget;return v})}}
function quality(r,p){
 let flags=[],checks=[],coverage=[],metrics={};
 function check(key,base,num,threshold,less,denomLabel){let b=r[base],n=r[num],bad=finite(b)&&finite(n)&&n>b||finite(r.imps)&&finite(b)&&b>r.imps,rate=bad?null:ratio(n,b),cov=finite(r.imps)&&r.imps>0&&!bad?ratio(b,r.imps):null,lowCoverage=cov!==null&&cov*100<p.coverage,breach=rate!==null&&(less?rate*100<threshold:rate*100>threshold),state=bad?'QC error':rate===null?'Missing':lowCoverage||cov===null?'Coverage limited':breach?'Breach':'Pass';
 if(bad)flags.push({level:'Critical',text:key+' counts inconsistent with denominator / DSP impressions'});if(breach)flags.push({level:'Review',text:key+' crosses configured threshold'+(lowCoverage||cov===null?' · limited coverage':'')});if(lowCoverage)flags.push({level:'Review',text:key+' measurement coverage below threshold'});
 metrics[key]={base:b,count:n,rate,coverage:cov,state,breach,valid:!bad&&rate!==null,denomLabel};checks.push(state);coverage.push(cov)
 }
 check('Viewability','meas','view',p.viewability,true,'Measurable impressions');
 check('IVT','ivtBase','ivt',p.ivt,false,'IVT-measured impressions');
 check('Unsuitable','safetyBase','unsafe',p.unsuitable,false,'Suitability-measured impressions');
 return {metrics,flags,state:checks.includes('QC error')?'QC error':checks.includes('Breach')||Object.values(metrics).some(m=>m.breach)?'Breach':checks.every(x=>x==='Pass')?'Pass':'Incomplete'}
}
function funnel(r,p){let a=r.requests,b=r.bids,w=r.wins,i=r.imps,applicable=['PMP','Open Auction'].includes(r.type),flags=[];
 if(!applicable)return {applicable:false,flags,state:'Not applicable',bidRate:null,winRate:null,renderRate:null,fillRate:null};
 let all=[a,b,w,i],bad=false;for(let j=1;j<all.length;j++)for(let k=0;k<j;k++)if(finite(all[j])&&finite(all[k])&&all[j]>all[k])bad=true;
 if(bad)flags.push({level:'Critical',text:'Auction counts violate one eligible request → bid → win → render assumption; confirm scope.'});
 let bidRate=bad?null:ratio(b,a),winRate=bad?null:ratio(w,b),renderRate=bad?null:ratio(i,w),fillRate=bad?null:ratio(i,a);
 if(winRate!==null&&winRate*100<p.winRate&&b>=p.minSample)flags.push({level:'Review',text:'Low auction win rate at configured sample threshold'});
 return {applicable:true,flags,state:bad?'QC error':all.every(finite)?'Complete':'Incomplete',bidRate,winRate,renderRate,fillRate}
}
function pacing(r,asof,p){
 const has=ACT.some(k=>r[k]!==null),usable=has&&!!r.reportDate&&r.reportDate<=asof,actual=Object.fromEntries(ACT.map(k=>[k,usable?r[k]:null]));
 let v={...r,...actual},flight=days(r.start,r.end),cutoff=usable?(r.reportDate<r.end?r.reportDate:r.end):null,current=asof<r.start?0:Math.min(flight,days(r.start,asof)),elapsed=cutoff?clamp(days(r.start,cutoff),0,flight):0,remaining=flight-elapsed,nowRemaining=flight-current,expected=elapsed/flight,asofExpected=current/flight,
 delivery=ratio(v.imps,r.booked),budgetDelivery=ratio(v.spend,r.budget),basis=delivery!==null?'Impressions':budgetDelivery!==null?'Budget':r.booked>0?'Impressions':r.budget>0?'Budget':'No target',goal=basis==='Impressions'?delivery:basis==='Budget'?budgetDelivery:null,pace=expected>0?ratio(goal,expected):null;
 // If booked impressions exist but actual DSP impressions are missing, do not substitute spend as delivery.
 if(r.booked>0){basis='Impressions';goal=delivery;pace=expected>0?ratio(goal,expected):null}
 let stale=usable&&r.reportDate<(asof<r.end?asof:r.end)&&days(r.reportDate,asof<r.end?asof:r.end)-1>p.staleDays,status;
 if(asof<r.start)status='Upcoming';else if(!usable)status='No report';else if(goal===null)status=basis==='No target'?'No target':'Incomplete';else if(stale)status='Stale report';else if(goal*100>p.overDelivery)status='Over-delivered';else if(goal>=1)status='Delivered';else if(r.reportDate>=r.end)status='Ended short';else if(current===flight)status='Awaiting final report';else if(pace!==null&&pace*100<p.pacingLow)status='Underpacing';else if(pace!==null&&pace*100>p.pacingHigh)status='Ahead';else status='On track';
 let flags=[],flag=(level,text)=>flags.push({level,text});
 if(r.phase==='Paused'||r.phase==='Cancelled')flag('Review','Workflow '+r.phase.toLowerCase()+' · confirm delivery/booking status');
 if(['PG','Preferred Deal','PMP'].includes(r.type)&&!r.deal)flag('Review','Deal ID missing');
 if(r.type==='PG'&&r.paid==='Paid'&&r.fixedCPM>0&&r.booked>0&&finite(r.budget)&&Math.abs(r.budget-r.booked*r.fixedCPM/1000)>Math.max(1,r.budget*.01))flag('Review','Booked budget differs from booked impressions × fixed CPM');
 if(r.type==='PG'&&r.paid==='Paid'&&r.fixedCPM===null)flag('Review','Contract CPM not specified');
 if(usable&&r.reportDate>r.end)flag('Review','Post-flight cumulative report · confirm totals remain in booked scope');
 if(has&&r.reportDate>asof)flag('Review','Report date is after selected analysis date; actuals excluded');
 if(stale)flag('Review','Report is stale vs selected date / flight end');
 if(['Underpacing','Ended short','Over-delivered'].includes(status))flag(status==='Ended short'?'Critical':'Review',status+' against '+basis.toLowerCase()+' goal');
 if(status==='Awaiting final report')flag('Review','Final in-flight report not yet available');if(status==='Incomplete'||status==='No report'&&current>0)flag('Review','Delivery actuals missing for pacing');
 if(budgetDelivery!==null&&budgetDelivery>1.05)flag('Review','Spend above booked budget by more than 5%');
 if(r.paid==='Bonus'&&v.spend>0)flag('Review','Reported spend on bonus line · verify billing');
 if(r.auth==='Unauthorized')flag('Critical','Supply authorization marked Unauthorized by user');else if(r.auth==='Unknown')flag('Review','Supply authorization not verified');
 const q=quality(v,p),f=funnel(v,p);flags.push(...q.flags,...f.flags);
 const cpm=ratio(finite(v.spend)?v.spend*1000:null,v.imps),estContract=r.type==='PG'&&r.paid==='Paid'&&r.fixedCPM>0&&finite(v.imps)?v.imps*r.fixedCPM/1000:null,
 dcmDelta=finite(v.dcm)&&finite(v.imps)?v.dcm-v.imps:null,pubDelta=finite(v.pub)&&finite(v.imps)?v.pub-v.imps:null,dcmPct=ratio(dcmDelta,v.imps),pubPct=ratio(pubDelta,v.imps);
 if(v.imps===0&&(v.dcm>0||v.pub>0))flag('Review','Zero DSP reference with positive comparison imps');
 if(dcmPct!==null&&Math.abs(dcmPct)*100>p.discrepancy)flag('Review','DCM vs DSP discrepancy exceeds tolerance');if(pubPct!==null&&Math.abs(pubPct)*100>p.discrepancy)flag('Review','Publisher vs DSP discrepancy exceeds tolerance');
 let completionBad=finite(v.completed)&&finite(v.starts)&&v.completed>v.starts;if(completionBad)flag('Review','Completed views exceed video starts');
 if(finite(v.completed)&&finite(v.imps)&&v.completed>v.imps)flag('Review','Completed views exceed DSP impressions; verify event definitions');
 if(usable&&q.state==='Incomplete')flag('Info','Quality measurement incomplete; not a quality pass');
 if(usable&&f.applicable&&f.state==='Incomplete')flag('Info','Auction telemetry incomplete');
 let health=flags.some(x=>x.level==='Critical')?'Critical':flags.some(x=>x.level==='Review')?'Review':!usable||q.state!=='Pass'||f.applicable&&f.state!=='Complete'?'Not assessed':'Healthy';
 if(status==='Upcoming'&&!usable&&health!=='Critical'&&health!=='Review')health='Not assessed';
 let forecast=usable&&finite(v.imps)&&elapsed>0?v.imps/elapsed*flight:null,need=remaining>0&&r.booked>0&&finite(v.imps)?Math.max(0,r.booked-v.imps)/remaining:null,unrecovered=r.booked>0&&finite(v.imps)?Math.max(0,r.booked-v.imps):null;
 return {...v,raw:r,has,usable,stale,flight,elapsed,current,remaining,nowRemaining,expected,asofExpected,basis,goal,pace,status,delivery,budgetDelivery,health,flags,quality:q,funnel:f,cpm,estContract,dcmDelta,dcmPct,pubDelta,pubPct,ctr:ratio(v.clicks,v.imps),vtr:ratio(v.completed,v.imps),completion:completionBad?null:ratio(v.completed,v.starts),forecast,need,unrecovered}
}
const rows=st=>st.rows.map(r=>pacing(r,st.asof,st.policy));
function total(rs,k){let x=rs.map(r=>r[k]).filter(finite);return {value:x.length?x.reduce((a,b)=>a+b,0):null,known:x.length,total:rs.length}}
function weighted(rs,n,d,test=()=>true,scale=1){let a=rs.filter(r=>test(r)&&finite(r[n])&&finite(r[d])&&r[d]>0),num=a.reduce((s,r)=>s+r[n],0),den=a.reduce((s,r)=>s+r[d],0);return {value:ratio(num*scale,den),n:a.length,total:rs.length,num,den}}
function aggregate(rs,p){let qualityMetrics={};for(let [key,n,d] of [['Viewability','view','meas'],['IVT','ivt','ivtBase'],['Unsuitable','unsafe','safetyBase']])qualityMetrics[key]=weighted(rs,n,d,r=>r.quality.metrics[key].valid);
 let auc=rs.filter(r=>r.funnel.applicable&&r.funnel.state!=='QC error'),dis=(key)=>{let a=rs.filter(r=>finite(r[key])&&finite(r.imps)&&r.imps>0);let d=a.reduce((n,r)=>n+r.imps,0),c=a.reduce((n,r)=>n+r[key],0);return {value:ratio(c-d,d),n:a.length,total:rs.length,ref:d,comp:c}};
 return {n:rs.length,booked:total(rs,'booked'),imps:total(rs,'imps'),budget:total(rs,'budget'),spend:total(rs,'spend'),cpm:weighted(rs,'spend','imps',()=>true,1000),ctr:weighted(rs,'clicks','imps'),vtr:weighted(rs,'completed','imps',r=>r.completed<=r.imps),quality:qualityMetrics,winRate:weighted(auc,'wins','bids'),bidRate:weighted(auc,'bids','requests'),renderRate:weighted(auc,'imps','wins'),dcm:dis('dcm'),publisher:dis('pub'),critical:rs.filter(r=>r.health==='Critical').length,review:rs.filter(r=>r.health==='Review').length,notAssessed:rs.filter(r=>r.health==='Not assessed').length,healthy:rs.filter(r=>r.health==='Healthy').length}
}
function group(rs,k,p){let m=new Map;for(let r of rs){let v=r[k]||'Unspecified';if(!m.has(v))m.set(v,[]);m.get(v).push(r)}return [...m].map(([name,units])=>({name,...aggregate(units,p)})).sort((a,b)=>(b.spend.value??-1)-(a.spend.value??-1)||a.name.localeCompare(b.name))}
function pathGroups(rs,p){
 let groups=new Map;
 for(let r of rs){let scope=[r.publisher,r.inventory,r.market,r.device,r.format,r.type,r.paid,r.start+' → '+r.end+'; data through '+(r.reportDate||'No report date'),r.advertiser,r.campaign].join(' · '),key=JSON.stringify([r.publisher,r.inventory,r.market,r.device,r.format,r.type,r.paid,r.start,r.end,r.reportDate,r.advertiser,r.campaign]),path=[r.exchange,r.seller||'Seller unknown',r.sellerType,r.platform].join(' / ');if(!groups.has(key))groups.set(key,{key,name:scope,paths:new Map});let g=groups.get(key);if(!g.paths.has(path))g.paths.set(path,[]);g.paths.get(path).push(r)}
 return [...groups.values()].map(g=>{let paths=[...g.paths].map(([name,x])=>{let a=aggregate(x,p),scopeKnown=x.every(r=>['publisher','inventory','market','format','device','exchange','platform'].every(k=>r[k]&&r[k]!=='Unspecified')&&r.campaign&&r.seller&&r.sellerType!=='Unknown'),eligible=scopeKnown&&x.every(r=>r.phase==='Live'&&r.paid==='Paid'&&r.auth==='Authorized'&&r.usable&&!r.stale&&r.quality.state==='Pass'&&r.imps>0&&finite(r.spend))&&a.imps.value>=p.minSample&&a.cpm.value>0&&a.quality.Viewability.value!==null&&a.quality.Viewability.value>0,cpv=eligible?ratio(a.spend.value*1000,a.quality.Viewability.num):null;return {name,units:x.length,ids:x.map(r=>r.id),...a,eligible,cpv,authorization:x.every(r=>r.auth==='Authorized')?'All authorized':x.some(r=>r.auth==='Unauthorized')?'Unauthorized present':'Not fully verified',scopeKnown}}).sort((a,b)=>(a.cpv??Infinity)-(b.cpv??Infinity)||a.name.localeCompare(b.name));
 let eligible=paths.filter(x=>x.eligible);return {key:g.key,name:g.name,paths,best:eligible.length>=2?eligible[0].name:null,comparable:eligible.length}}
 )
}
function recommendation(r){let a=[];let add=(priority,task,why)=>a.push({priority,task,why});if(r.status==='Underpacing'||r.status==='Ended short')add('High',r.type==='PG'?'Confirm publisher recovery plan':'Investigate eligible supply and bidding','Check flight, creative approval, deal targeting, inventory capacity and confirmed recovery. Do not increase budget automatically.');if(r.status==='Over-delivered'||r.budgetDelivery>1.05)add('High','Review contract and billing','Reconcile paid vs bonus volume, booked amount, billable counts and approvals.');if(r.flags.some(f=>f.text.includes('authorization')))add('High','Verify supply authorization','Confirm seller IDs and current authorization using approved platform / publisher evidence.');if(r.stale||!r.usable)add('High','Refresh cumulative report','Validate report scope, date and aligned source metrics.');if(r.quality.state!=='Pass')add('Medium','Review inventory measurement','Check denominators, measurement coverage, unsuitable / IVT / viewability exceptions; unknown is not a pass.');if(r.funnel.applicable&&r.funnel.state!=='Complete')add('Medium','Validate auction stages','Align eligible requests, one response per request, wins and renders.');if(r.funnel.winRate!==null&&r.flags.some(f=>f.text.includes('Low auction win')))add('Medium','Review bid competitiveness','Check floor, bid strategy, publisher availability, targeting and losses in platform reporting.');if(r.flags.some(f=>f.text.includes('discrepancy')))add('Medium','Reconcile source reports','Match date range, timezone, IDs and event definitions.');if(!a.length)add('Low','Monitor deal','Continue routine delivery, quality and contracted-scope checks.');return a}
function simulate(raw){
 let req=number(raw.requests,'Eligible opportunities',{integer:true,max:1e10}),response=number(raw.response,'Bid response %',{max:100})/100,bid=number(raw.bid,'Bid CPM',{max:1e6}),floor=number(raw.floor,'Floor CPM',{max:1e6}),lo=number(raw.low,'Competitor low CPM',{max:1e6}),hi=number(raw.high,'Competitor high CPM',{min:.01,max:1e6}),render=number(raw.render,'Render %',{max:100})/100,fee=number(raw.fee,'Fee on media cost %',{max:100})/100,budget=number(raw.budget,'Gross budget (INR)',{max:1e10}),auction=choice(raw.auction,['First price','Stylized second price'],'First price');if(hi<=lo)throw Error('Competitor high CPM must exceed low CPM.');
 let p=bid<floor?0:clamp((Math.min(hi,bid)-lo)/(hi-lo),0,1),bids=req*response,wins=bids*p,uncapped=wins*render,clearing=null;
 if(p>0){if(auction==='First price')clearing=bid;else{let b=Math.min(hi,bid),a=lo,cut=clamp(floor,a,b),integral=floor*(cut-a)+(b*b-cut*cut)/2;clearing=integral/(b-a)}}
 let grossCPM=clearing===null?null:clearing*(1+fee),imps=grossCPM>0?Math.min(Math.floor(uncapped),Math.floor(budget*1000/grossCPM)):0,media=clearing===null?0:imps*clearing/1000,gross=media*(1+fee);
 return {req,bids,wins,winRate:p,uncapped,imps,clearing,grossCPM,media,feeCost:gross-media,gross,remaining:Math.max(0,budget-gross),loss:Math.max(0,bids-wins),budgetLimited:grossCPM>0&&imps<Math.floor(uncapped),auction,assumptions:'Uniform simulated competing highest bid; win only above floor; charged only on modeled rendered impressions; fee is added to media cost.'}
}
function sensitivity(raw){let bid=number(raw.bid,'Bid CPM',{max:1e6});return [.5,.75,1,1.25,1.5,2].map(k=>{let b=Math.min(1e6,bid*k);return {factor:k,bid:b,...simulate({...raw,bid:b})}})}
function recovery(r,capacity,scenarioDays){let cap=number(capacity,'Available impressions / day',{integer:true}),n=number(scenarioDays,'Scenario days',{integer:true,max:r.remaining});if(!r.usable||!finite(r.imps)||!(r.booked>0))throw Error('Requires dated DSP impressions and booked impressions.');let left=Math.max(0,r.booked-r.imps),additional=Math.min(left,cap*n),cost=r.type==='PG'&&r.paid==='Paid'&&r.fixedCPM>0?additional*r.fixedCPM/1000:null;return {left,required:ratio(left,n),additional,projected:r.imps+additional,gap:left-additional,estimatedCost:cost,delivery:(r.imps+additional)/r.booked}}
const normalize=s=>String(s??'').normalize('NFKC').toLowerCase().replace(/[^a-z0-9+]+/g,' ').trim();
function suggest(headers){return Object.fromEntries(Object.entries(FIELDS).map(([k,[_,aliases]])=>{let n=-1;for(let a of aliases.split('|')){n=headers.findIndex(h=>normalize(h)===normalize(a));if(n>=0)break}return [k,n]}))}
function preview(st,grid,map,mode='append',defaults={}){
 if(!['append','replace','upsert'].includes(mode))throw Error('Invalid import mode.');if(grid.length>MAX_ROWS*2)throw Error('Source row limit exceeded.');let existing=new Map(st.rows.map(r=>[r.id,r])),counts=new Map(),good=[],errors=[];
 grid.forEach((v,i)=>{if(!v.some(x=>!blank(x)))return;let a={};for(let k in FIELDS)if(map[k]>=0)a[k]=v[map[k]];let id=txt(a.id);counts.set(id,(counts.get(id)||0)+1);try{let r=row(a,defaults),old=existing.get(r.id);if(mode==='append'&&old)throw Error('ID already exists. Choose explicit upsert or replace.');if(mode==='upsert'&&old&&(old.advertiser!==r.advertiser||old.deal&&r.deal&&old.deal!==r.deal))throw Error('ID collides with another advertiser or deal. Use a distinct stable unit ID.');good.push({line:i+1,row:r})}catch(e){errors.push({line:i+1,error:e.message})}});
 good=good.filter(x=>{if(counts.get(x.row.id)>1){errors.push({line:x.line,error:'Duplicate unit ID in file. Consolidate cumulative records; do not repeat booked totals.'});return false}return true});
 let finalCount=mode==='replace'?good.length:new Set([...existing.keys(),...good.map(x=>x.row.id)]).size;if(finalCount>MAX_ROWS)throw Error('Workspace supports at most '+MAX_ROWS+' units.');return {mode,good,errors:errors.sort((a,b)=>a.line-b.line)}
}
function apply(st,p){let m=new Map(p.mode==='replace'?[]:st.rows.map(r=>[r.id,r]));for(let v of p.good)m.set(v.row.id,v.row);st.rows=[...m.values()];st.mode='Personal workspace'}
function demo(asof=today()){
 let st=empty(asof);st.mode='Synthetic demo';
 const cfg=[
 ['D-101','DEMO-PG-01','Premium CTV launch','Aster Home','StreamSphere','DV360','StreamExchange','S-01','Direct','Authorized','CTV','CTV video','India','PG',1500000,220,12,18,.62,.96,0,0,0,.83,.006,.003],
 ['D-102','DEMO-PG-02','Mobile video awareness','Aster Home','ViewCloud','TTD','ViewExchange','V-01','Direct','Authorized','Mobile','Video','West','PG',1000000,120,15,15,1.01,1.03,0,0,0,.78,.008,.005],
 ['D-103','DEMO-PG-03','CTV festival burst','Meridian Foods','StreamSphere','DV360','StreamExchange','S-02','Direct','Authorized','CTV','CTV video','South','PG',900000,190,20,0,.83,.90,0,0,0,.86,.009,.004],
 ['D-104','DEMO-PG-04','Premium mobile bonus','Meridian Foods','PrimeScreen','TTD','PrimeSSP','P-01','Direct','Unknown','Mobile','Video','India','PG',450000,110,20,0,1.12,.98,0,0,0,.79,.007,.005],
 ['D-201','DEMO-PMP-01','Premium news display','Cedar Retail','NewsVista','DV360','DirectSupply','N-101','Direct','Authorized','Desktop','Display','India','PMP',null,68,15,15,0,.98,2000000,960000,310000,.84,.006,.004],
 ['D-202','DEMO-PMP-02','Premium news display','Cedar Retail','NewsVista','DV360','RouteBridge','N-205','Intermediary','Authorized','Desktop','Display','India','PMP',null,92,15,15,0,1.03,2300000,1100000,300000,.76,.009,.006],
 ['D-203','DEMO-PMP-03','Premium news display','Cedar Retail','NewsVista','DV360','BrokerMesh','N-307','Intermediary','Unauthorized','Desktop','Display','India','PMP',null,42,15,15,0,.88,2500000,1250000,75000,.55,.06,.025],
 ['D-301','','Lifestyle prospecting','Cedar Retail','OpenVista','TTD','OpenMarket','O-001','Intermediary','Unknown','Mobile','Display','India','Open Auction',null,55,8,22,0,.97,3500000,2100000,550000,.72,.014,.004],
 ['D-401','DEMO-PD-01','Audio preferred access','Meridian Foods','AudioWave','DV360','AudioDirect','A-001','Direct','Authorized','Audio','Audio','India','Preferred Deal',null,140,8,22,0,1,0,0,0,.0,.0,.0],
 ['D-501','DEMO-PG-05','Upcoming CTV reservation','Aster Home','PrimeScreen','DV360','PrimeSSP','P-002','Direct','Authorized','CTV','CTV video','India','PG',600000,210,-3,24,0,1,0,0,0,.0,.0,.0]
 ];
 for(let [id,deal,name,advertiser,publisher,platform,exchange,seller,sellerType,auth,device,format,market,type,booked,cpm,age,left,speed,dc,req,bids,wins,view,ivt,unsafe] of cfg){
  let start=shift(asof,-age+1),end=shift(asof,left),paid=id==='D-104'?'Bonus':'Paid',budget=booked?paid==='Bonus'?0:booked*cpm/1000:id==='D-401'?70000:60000,reportDate=age>0?asof:'',imp=age>0?(booked?Math.round(booked*age/days(start,end)*speed):wins?Math.round(wins*.92):110000):null,meas=imp!==null&&device!=='Audio'?Math.round(imp*.91):null,ivb=imp!==null&&device!=='Audio'?Math.round(imp*.94):null,safe=imp!==null&&device!=='Audio'?Math.round(imp*.89):null,video=format.toLowerCase().includes('video');
  st.rows.push(row({id,deal,name,advertiser,brand:'Synthetic brand',campaign:'Demo multi-channel campaign',platform,publisher,exchange,seller,sellerType,auth,inventory:id.startsWith('D-20')?'News premium display':'Synthetic inventory '+device,device,format,market,type,phase:age<0?'Draft':left===0?'Completed':'Live',paid,start,end,reportDate,budget,booked,fixedCPM:['PG','Preferred Deal'].includes(type)?cpm:null,floor:['PMP','Open Auction'].includes(type)?Math.round(cpm*.75):null,spend:imp!==null?paid==='Bonus'?0:Math.round(imp*cpm/1000*100)/100:null,imps:imp,pub:imp!==null?Math.round(imp*1.01):null,dcm:imp!==null?Math.round(imp*dc):null,requests:req||null,bids:bids||null,wins:wins||null,meas,view:meas?Math.round(meas*view):null,ivtBase:ivb,ivt:ivb?Math.round(ivb*ivt):null,safetyBase:safe,unsafe:safe?Math.round(safe*unsafe):null,clicks:imp!==null&&device!=='CTV'?Math.round(imp*.002):null,starts:imp!==null&&video?Math.round(imp*.92):null,completed:imp!==null&&video?Math.round(imp*.79):null,owner:'Demo operations',reason:id==='D-101'?'Publisher capacity below linear plan (synthetic)':'',notes:'Synthetic training example; authorization labels are fictional.'}))
 }
 return st
}
return {VERSION,MAX_ROWS,TYPES,PHASE,AUTH,SELLER,DEVICES,POLICY,FIELDS,ACT,today,date,validDate,shift,days,number,row,policy,empty,restore,rows,pacing,aggregate,group,pathGroups,recommendation,simulate,sensitivity,recovery,suggest,preview,apply,demo,clone,ratio}
});
