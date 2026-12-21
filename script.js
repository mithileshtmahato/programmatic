document.addEventListener('DOMContentLoaded',()=>{
const nav=document.getElementById('mainNav'),menuToggle=document.getElementById('menuToggle'),navLinks=document.getElementById('navLinks'),menuIcon=document.getElementById('menuIcon');
const setIcon=o=>{if(menuIcon)menuIcon.textContent=o?'✕':'☰'};
const closeMenu=()=>{if(!navLinks||!menuToggle)return;navLinks.classList.remove('open');menuToggle.setAttribute('aria-expanded','false');setIcon(false)};
if(menuToggle&&navLinks){
menuToggle.addEventListener('click',()=>{const o=navLinks.classList.toggle('open');menuToggle.setAttribute('aria-expanded',String(o));setIcon(o)});
document.addEventListener('keydown',e=>{if(e.key==='Escape')closeMenu()});
document.addEventListener('click',e=>{if(navLinks.classList.contains('open')&&!navLinks.contains(e.target)&&!menuToggle.contains(e.target))closeMenu()});}
const sections=Array.from(document.querySelectorAll('section[id]')),navAnchors=Array.from(document.querySelectorAll('.nav-links a[href^="#"]'));
const onScroll=()=>{if(nav)nav.classList.toggle('scrolled',window.scrollY>40);const pos=window.scrollY+140;let cur='';
for(const s of sections){if(s.offsetTop<=pos)cur=s.id}
navAnchors.forEach(l=>l.classList.toggle('active',l.getAttribute('href')==='#'+cur))};
window.addEventListener('scroll',onScroll,{passive:true});onScroll();
document.querySelectorAll('a[href^="#"]').forEach(a=>a.addEventListener('click',function(e){
const id=this.getAttribute('href');if(!id||id==='#')return;const t=document.querySelector(id);if(!t)return;
e.preventDefault();closeMenu();t.scrollIntoView({behavior:'smooth',block:'start'})}));
const rev=document.querySelectorAll('.reveal');
if('IntersectionObserver' in window){const ob=new IntersectionObserver((es,o)=>{es.forEach(en=>{if(en.isIntersecting){en.target.classList.add('active');o.unobserve(en.target)}})},{threshold:.06,rootMargin:'0px 0px -30px 0px'});rev.forEach(el=>ob.observe(el))}else rev.forEach(el=>el.classList.add('active'));
const fb=document.querySelectorAll('.filter-btn'),rows=document.querySelectorAll('#pacingTableBody tr');
fb.forEach(b=>b.addEventListener('click',()=>{const f=b.getAttribute('data-filter');fb.forEach(x=>x.classList.remove('active'));b.classList.add('active');
rows.forEach(r=>r.classList.toggle('hidden-row',!(f==='all'||r.getAttribute('data-channel')===f)))}));
const qaList=document.getElementById('qaList'),qaCount=document.getElementById('qaCount'),qaFill=document.getElementById('qaFill');
const upd=()=>{if(!qaList||!qaCount||!qaFill)return;const bs=qaList.querySelectorAll('input[type="checkbox"]');let c=0;bs.forEach(b=>{if(b.checked)c++});qaCount.textContent=c+' / '+bs.length+' Ready';qaFill.style.width=(bs.length?c/bs.length*100:0)+'%'};
if(qaList){qaList.addEventListener('change',upd);upd()}
const toast=document.getElementById('toast');let tt=null;
const show=m=>{if(!toast)return;toast.textContent=m;toast.classList.add('show');clearTimeout(tt);tt=setTimeout(()=>toast.classList.remove('show'),2200)};
document.querySelectorAll('.copy-btn').forEach(btn=>btn.addEventListener('click',async e=>{
e.preventDefault();e.stopPropagation();const v=btn.getAttribute('data-copy');if(!v)return;
try{await navigator.clipboard.writeText(v);const p=btn.textContent;btn.textContent='Copied';btn.classList.add('copied');show('Copied '+v);setTimeout(()=>{btn.textContent=p;btn.classList.remove('copied')},1800)}catch(_){show(v)}}));
});

(function(){
const $=id=>document.getElementById(id);
const D={
ott:{imp:3520000,rate:5200,win:[52,58],ctr:[.03,.06],vtr:[86,92],vl:'VTR',li:46,pace:94,el:61,base:118000,rows:[['Cat-A · CTV · Metro cluster 1',97,'Hold, monitor daily'],['Cat-A · Mobile · Metro cluster 2',92,'Lift bid 5% in peak hours'],['Cat-B · CTV · Regional 1',81,'Widen geo, raise bid 8%'],['Cat-C · Mobile · Regional 3',103,'Trim daily cap to avoid overspend'],['Cat-D · Direct · Pan-India',99,'Hold, share in tracker']]},
yt:{imp:2870000,rate:4300,win:[44,50],ctr:[.3,.45],vtr:[24,31],vl:'View rate',li:61,pace:89,el:61,base:94000,rows:[['Cat-A · Non-skip · Metro',96,'Hold, monitor daily'],['Cat-B · Bumper + Shorts · Top 6 cities',88,'Check frequency cap, add inventory'],['Cat-C · Non-skip · State',79,'Review targeting overlap']]},
aud:{imp:1310000,rate:2100,win:[48,55],ctr:[.1,.18],vtr:[91,96],vl:'Completion',li:12,pace:97,el:61,base:41000,rows:[['Cat-B · Audio PG · 18–44',95,'Hold, monitor daily'],['Cat-C · Audio PMP · Retail audience',101,'Hold, near cap']]}
};
let cur='ott',live=true,t=null;
const st={};Object.keys(D).forEach(k=>{st[k]={imp:D[k].imp,pace:D[k].pace,rows:D[k].rows.map(r=>r[1]),series:null}});
const rnd=(a,b)=>a+Math.random()*(b-a);
const fmt=n=>n>=1e6?(n/1e6).toFixed(2)+'M':n>=1e3?(n/1e3).toFixed(1)+'K':String(Math.round(n));
function series(k){const d=D[k],s=[];for(let i=1;i<=19;i++){const ramp=Math.min(1,i/3),wave=1+Math.sin(i/2.3)*.08,j=rnd(-.05,.05);s.push(d.base*ramp*wave*(.95+j+(d.pace-90)/200))}return s}
function health(p){return p>=105?['status-warn','Ahead']:p>=95?['status-good','On track']:p>=85?['status-warn','Watch']:['status-alert','Under-pacing']}
function color(p){return p>=105||p<95&&p>=85?'var(--status-warn)':p>=95?'var(--status-good)':'var(--status-alert)'}
function drawChart(k){const d=D[k],s=st[k].series,W=640,H=230,L=44,B=24,T=10,R=10,max=d.base*1.35,N=31;
const x=i=>L+(i-1)/(N-1)*(W-L-R),y=v=>T+(1-v/max)*(H-T-B);
let g='';for(let i=0;i<=4;i++){const v=max*i/4,yy=y(v);g+='<line x1="'+L+'" x2="'+(W-R)+'" y1="'+yy+'" y2="'+yy+'" stroke="rgba(255,255,255,.07)"/><text x="'+(L-6)+'" y="'+(yy+3)+'" text-anchor="end">'+fmt(v)+'</text>'}
[1,8,15,22,31].forEach(i=>g+='<text x="'+x(i)+'" y="'+(H-6)+'" text-anchor="middle">Day '+i+'</text>');
const pts=s.map((v,i)=>x(i+1)+','+y(v)).join(' ');
const area='M'+x(1)+','+y(0)+' L'+pts.replace(/ /g,' L')+' L'+x(s.length)+','+y(0)+'Z';
const py=y(d.base);
g+='<line x1="'+L+'" x2="'+(W-R)+'" y1="'+py+'" y2="'+py+'" stroke="#e6c65c" stroke-dasharray="5 5" opacity=".7"/><text x="'+(W-R)+'" y="'+(py-5)+'" text-anchor="end" style="fill:#e6c65c">Daily plan</text>';
g+='<path d="'+area+'" fill="rgba(212,175,55,.12)"/><polyline points="'+pts+'" fill="none" stroke="#d4af37" stroke-width="2.2" stroke-linejoin="round"/>';
const lx=x(s.length),ly=y(s[s.length-1]);g+='<circle cx="'+lx+'" cy="'+ly+'" r="4.5" fill="#34d399"/><text x="'+lx+'" y="'+(ly-9)+'" text-anchor="middle" style="fill:#34d399">Today</text>';
$('chart').innerHTML=g}
function renderRows(k){const rows=D[k].rows;$('dRows').innerHTML=rows.map((r,i)=>{const p=st[k].rows[i],h=health(p);return '<tr><td class="platform-col">'+r[0]+'</td><td><span class="pbar"><i style="width:'+Math.min(100,p/1.1)+'%;background:'+color(p)+'"></i></span>'+Math.round(p)+'%</td><td><span class="status-badge '+h[0]+'">'+h[1]+'</span></td><td class="act">'+r[2]+'</td></tr>'}).join('')}
function paint(){const d=D[cur],s=st[cur],p=s.pace,h=health(p);
$('paceNum').textContent=Math.round(p)+'%';const b=$('paceBadge');b.className='status-badge '+h[0];b.textContent=p>=95&&p<105?'Pace evenly':h[1];
$('paceFill').style.width=Math.min(100,p/1.1)+'%';$('paceMark').style.left=d.el+'%';$('paceSub').textContent='Day 19 of 31 · flight to date';
$('kImp').textContent=fmt(s.imp);$('kBids').textContent=fmt(s.imp/rnd(.52,.56));
$('kWin').textContent=rnd(d.win[0],d.win[1]).toFixed(1)+'%';$('kCtr').textContent=rnd(d.ctr[0],d.ctr[1]).toFixed(2)+'%';
$('kVl').textContent=d.vl;$('kVtr').textContent=rnd(d.vtr[0],d.vtr[1]).toFixed(1)+'%';$('kLi').textContent=d.li;
renderRows(cur);drawChart(cur)}
function tick(){const d=D[cur],s=st[cur];s.imp+=d.rate*rnd(.7,1.3);s.pace=Math.max(70,Math.min(112,s.pace+rnd(-.35,.35)));
s.rows=s.rows.map(v=>Math.max(60,Math.min(115,v+rnd(-.6,.6))));
const last=s.series.length-1;s.series[last]=Math.max(0,s.series[last]+rnd(-d.base*.01,d.base*.015));
$('liveClock').textContent=new Date().toLocaleTimeString('en-GB');paint()}
function start(){if(t)clearInterval(t);t=setInterval(tick,2500)}
Object.keys(D).forEach(k=>st[k].series=series(k));
document.querySelectorAll('.dtab').forEach(b=>b.addEventListener('click',()=>{document.querySelectorAll('.dtab').forEach(x=>x.classList.remove('active'));b.classList.add('active');cur=b.dataset.p;$('liveClock').textContent=new Date().toLocaleTimeString('en-GB');paint()}));
$('livePause').addEventListener('click',function(){live=!live;this.textContent=live?'Pause':'Resume';document.querySelector('.dash').classList.toggle('paused',!live);if(live)start();else clearInterval(t)});
$('liveClock').textContent=new Date().toLocaleTimeString('en-GB');paint();start();
})();

/* ===== Programmatic KPI Lab ===== */
(function(){
const box=document.getElementById('kpiLab');if(!box)return;
const $=id=>document.getElementById(id),N=v=>{const x=parseFloat(v);return isFinite(x)?x:0},Q=(a,b,k=1)=>b?a/b*k:null;
const SC={'Delivered':'#22c55e','Over-Delivered':'#a855f7','Under-Delivered':'#ef4444','Under-Pacing':'#f59e0b','On-Track':'#22d3ee','Paused-Client Request':'#64748b'};
const rd=x=>Math.round(x*1e6)/1e6;
function engine(bc,ax,av,bi){
 if(bc==='Paused - Client Request')return['Paused-Client Request','Rule 1: the campaign is paused at client request.'];
 if(ax>1.05)return['Over-Delivered','Rule 2: effective reach is above 105%.'];
 if(av>.99)return[ax>=.95?'Delivered':'Under-Delivered','Rule 3: booked reach achievement is above 99%, so effective reach (95% threshold) decides.'];
 if(bi>=.99)return[ax>=.95?'Delivered':'Under-Delivered','Rule 4: booked impression delivery is at least 99%, so effective reach (95% threshold) decides.'];
 if(ax>=.95)return['Delivered','Rule 5: effective reach is at least 95%.'];
 if(rd(bi-ax)>.05)return['Under-Pacing','Rule 6: impression delivery is more than 5 points ahead of effective reach.'];
 if(rd(av-ax)>.05)return['Under-Pacing','Rule 7: reach achievement is more than 5 points ahead of effective reach.'];
 return['On-Track','Rule 8: none of the earlier conditions applied.']}
const PL=['DV360','The Trade Desk','YouTube','OTT / CTV'];
const pin=(k,l)=>PL.map((p,i)=>[k+(i+1),p+' '+l]);
const CALC=[
{id:'basic',t:'Basic Campaign KPIs',F:['CPM = Spend ÷ Impressions × 1000','CTR = Clicks ÷ Impressions × 100','CPC = Spend ÷ Clicks · CPV = Spend ÷ Views','VTR = Views ÷ Impressions × 100 · VCR = Completions ÷ Impressions × 100','CPA = Spend ÷ Conversions · Conversion rate = Conversions ÷ Clicks × 100','Budget utilization = Spend ÷ Budget × 100 · Remaining = Budget − Spend','Average frequency = Impressions ÷ Reach · Estimated reach = Impressions ÷ Frequency'],
 in:[['imp','Total impressions'],['clk','Total clicks'],['spend','Total spend'],['views','Total views'],['comp','Video completions'],['conv','Total conversions'],['reach','Total campaign reach'],['freq','Average frequency'],['budget','Total budget']],
 S:{imp:2500000,clk:3200,spend:18750,views:410000,comp:310000,conv:240,reach:900000,freq:2.8,budget:25000},
 run:v=>[['CPM',Q(v.spend,v.imp,1e3),'n'],['CTR',Q(v.clk,v.imp),'p'],['CPC',Q(v.spend,v.clk),'n'],['CPV',Q(v.spend,v.views),'n'],['VTR',Q(v.views,v.imp),'p'],['VCR',Q(v.comp,v.imp),'p'],['CPA',Q(v.spend,v.conv),'n'],['Conversion rate',Q(v.conv,v.clk),'p'],['Budget utilization',Q(v.spend,v.budget),'p'],['Remaining budget',v.budget?v.budget-v.spend:null,'n'],['Average frequency',Q(v.imp,v.reach),'n'],['Estimated reach',Q(v.imp,v.freq),'i']]},
{id:'reach',t:'Reach & Frequency',F:['Reach achievement % = Delivered reach ÷ Booked reach','Impression delivery % = Delivered impressions ÷ Booked impressions','Effective reach % = Reach achievement % × min(Actual frequency ÷ Target frequency, 1)  (working approximation)','Gaps = Booked − Delivered · Frequency variance = Actual − Target','Status uses the Delivery Status Engine (campaign active)'],
 in:[['br','Booked reach'],['dr','Delivered reach'],['bi','Booked impressions'],['di','Delivered impressions'],['tf','Target frequency'],['af','Actual frequency']],
 S:{br:1200000,dr:1090000,bi:4000000,di:3820000,tf:3,af:2.8},
 run:v=>{const ra=Q(v.dr,v.br),id=Q(v.di,v.bi),ff=v.tf&&v.af?Math.min(v.af/v.tf,1):null,er=ra!=null&&ff!=null?ra*ff:null;const r=[['Reach achievement',ra,'p'],['Impression delivery',id,'p'],['Effective reach',er,'p'],['Reach gap',v.br?v.br-v.dr:null,'i'],['Impression gap',v.bi?v.bi-v.di:null,'i'],['Frequency variance',v.tf?v.af-v.tf:null,'n']];if(er!=null&&id!=null){const e=engine('Active',er,ra,id);r.push(['Effective reach status',e[0],'chip'],['_note',e[1]])}return r}},
{id:'status',t:'Delivery Status Engine',F:['Order of evaluation (first match wins):','1 Paused - Client Request → Paused-Client Request','2 Effective reach (AX) > 105% → Over-Delivered','3 Reach achievement (AV) > 99% → AX ≥ 95% Delivered, else Under-Delivered','4 Impression delivery (BI) ≥ 99% → AX ≥ 95% Delivered, else Under-Delivered','5 AX ≥ 95% → Delivered','6 BI − AX > 5 points → Under-Pacing · 7 AV − AX > 5 points → Under-Pacing','8 Otherwise → On-Track'],
 in:[['bc','Campaign pause status (BC)','s'],['ax','Effective reach % (AX)'],['av','Booked reach achievement % (AV)'],['bi','Booked impression delivery % (BI)']],D:{bc:'Active'},
 S:{bc:'Active',ax:92,av:97,bi:99.5},
 run:(v,raw)=>{if(!['ax','av','bi'].some(k=>String(raw[k]).trim()!==''))return[['Status','—','n']];const e=engine(v.bc,v.ax/100,v.av/100,v.bi/100);return[['Delivery status',e[0],'chip'],['_note',e[1]]]}},
{id:'pace',t:'Budget Pacing',F:['Expected spend = Budget × Days elapsed ÷ Flight days','Pacing % = Spend ÷ Expected spend (under 90% = under-pacing, over 110% = over-pacing)','Projected final spend = Spend ÷ Days elapsed × Flight days'],
 in:[['budget','Total budget'],['spend','Spend to date'],['total','Flight days'],['el','Days elapsed']],S:{budget:100000,spend:46000,total:30,el:14},
 run:v=>{const ex=v.total?v.budget*v.el/v.total:null,p=Q(v.spend,ex),r=[['Expected spend',ex,'n'],['Pacing',p,'p'],['Budget utilization',Q(v.spend,v.budget),'p'],['Remaining budget',v.budget?v.budget-v.spend:null,'n'],['Projected final spend',v.el?v.spend/v.el*v.total:null,'n']];if(p!=null)r.push(['Pacing status',p<.9?'Under-Pacing':p>1.1?'Over-Delivered':'On-Track','chip']);return r}},
{id:'dimp',t:'Daily Required Impressions',F:['Remaining = Booked − Delivered','Required per day = Remaining ÷ Days left','Uplift needed = Required per day ÷ Current daily average − 1'],
 in:[['booked','Booked impressions'],['deliv','Delivered impressions'],['total','Flight days'],['el','Days elapsed']],S:{booked:5000000,deliv:2600000,total:30,el:18},
 run:v=>{const left=v.total-v.el,rem=v.booked-v.deliv,req=left>0?Q(rem,left):null,cur=Q(v.deliv,v.el);return[['Remaining impressions',v.booked?rem:null,'i'],['Days left',v.total?left:null,'i'],['Required per day',req,'i'],['Current daily average',cur,'i'],['Uplift needed',req!=null&&cur?req/cur-1:null,'p']]}},
{id:'dspend',t:'Daily Required Spend',F:['Remaining budget = Budget − Spend','Required per day = Remaining ÷ Days left','Current daily average = Spend ÷ Days elapsed'],
 in:[['budget','Total budget'],['spend','Spend to date'],['total','Flight days'],['el','Days elapsed']],S:{budget:80000,spend:31000,total:30,el:14},
 run:v=>{const left=v.total-v.el,rem=v.budget-v.spend,req=left>0?Q(rem,left):null,cur=Q(v.spend,v.el);return[['Remaining budget',v.budget?rem:null,'n'],['Days left',v.total?left:null,'i'],['Required per day',req,'n'],['Current daily average',cur,'n'],['Change needed',req!=null&&cur?req/cur-1:null,'p']]}},
{id:'fcst',t:'Campaign Completion Forecast',F:['Daily run-rate = Delivered ÷ Days elapsed','Projected total = Run-rate × Flight days','Projected delivery % = Projected total ÷ Booked','Days to complete = Remaining ÷ Run-rate'],
 in:[['booked','Booked impressions'],['deliv','Delivered impressions'],['total','Flight days'],['el','Days elapsed']],S:{booked:6000000,deliv:2900000,total:30,el:16},
 run:v=>{const rt=Q(v.deliv,v.el),pj=rt!=null?rt*v.total:null,pd=Q(pj,v.booked),r=[['Daily run-rate',rt,'i'],['Projected total',pj,'i'],['Projected delivery',pd,'p'],['Projected shortfall / (excess)',pj!=null&&v.booked?v.booked-pj:null,'i'],['Days to complete',rt?(v.booked-v.deliv)/rt:null,'n']];if(pd!=null)r.push(['Forecast status',pd>1.05?'Over-Delivered':pd>=.95?'Delivered':pd>=.9?'On-Track':'Under-Pacing','chip']);return r}},
{id:'disc',t:'Impression Discrepancy',F:['Difference = Third-party − Platform impressions','Discrepancy % = Difference ÷ Platform impressions × 100','Within tolerance when |Discrepancy %| ≤ tolerance'],
 in:[['plat','Platform impressions'],['third','Third-party impressions'],['tol','Tolerance %']],D:{tol:5},S:{plat:1000000,third:942000,tol:5},
 run:v=>{const d=v.third-v.plat,p=Q(d,v.plat),r=[['Difference',v.plat?d:null,'i'],['Discrepancy',p,'p']];if(p!=null)r.push(['Result',Math.abs(p*100)<=v.tol?'Delivered':'Under-Delivered','chip',Math.abs(p*100)<=v.tol?'Within tolerance':'Needs review']);return r}},
{id:'cpm',t:'Platform CPM Comparison',F:['CPM = Spend ÷ Impressions × 1000 for each platform','Blended CPM = Total spend ÷ Total impressions × 1000','Spread = Highest CPM ÷ Lowest CPM − 1'],
 in:[...pin('s','spend'),...pin('i','impressions')],S:{s1:12000,s2:9000,s3:7500,s4:15000,i1:1800000,i2:900000,i3:1400000,i4:1000000},
 run:v=>{const c=PL.map((p,i)=>[p,Q(v['s'+(i+1)],v['i'+(i+1)],1e3)]),ok=c.filter(x=>x[1]!=null),ts=PL.reduce((t,_,i)=>t+v['s'+(i+1)],0),ti=PL.reduce((t,_,i)=>t+v['i'+(i+1)],0),r=c.map(x=>[x[0]+' CPM',x[1],'n']);r.push(['Blended CPM',Q(ts,ti,1e3),'n']);if(ok.length>1){const lo=ok.reduce((a,b)=>b[1]<a[1]?b:a),hi=ok.reduce((a,b)=>b[1]>a[1]?b:a);r.push(['Lowest CPM',lo[0]+' ('+lo[1].toFixed(2)+')','txt'],['Highest CPM',hi[0]+' ('+hi[1].toFixed(2)+')','txt'],['Spread',lo[1]?hi[1]/lo[1]-1:null,'p'])}return r}},
{id:'alloc',t:'Media Budget Allocation',F:['Allocated budget = Total budget × Share %','Expected impressions = Allocated budget ÷ CPM × 1000','Blended CPM = Total budget ÷ Total impressions × 1000','Shares should add up to 100%'],
 in:[['budget','Total budget'],...pin('sh','share %'),...pin('c','CPM')],S:{budget:100000,sh1:30,sh2:25,sh3:25,sh4:20,c1:6.5,c2:9.5,c3:5.5,c4:14},
 run:v=>{const sh=PL.reduce((t,_,i)=>t+v['sh'+(i+1)],0);let ti=0;const r=[];PL.forEach((p,i)=>{const a=v.budget*v['sh'+(i+1)]/100,im=Q(a,v['c'+(i+1)],1e3);ti+=im||0;r.push([p+' budget',a,'n'],[p+' impressions',im,'i'])});r.push(['Total impressions',ti||null,'i'],['Blended CPM',Q(v.budget,ti,1e3),'n'],['Share total',sh,'n'],['Allocation check',Math.abs(sh-100)<.01?'Delivered':'Under-Pacing','chip',Math.abs(sh-100)<.01?'Adds up to 100%':'Shares must total 100%']);return r}}
];
let cur=CALC[0],raw={};
const fmt=(x,t)=>x==null||(typeof x==='number'&&!isFinite(x))?'—':t==='p'?(x*100).toFixed(2)+'%':t==='i'?Math.round(x).toLocaleString('en-US'):t==='txt'?x:(typeof x==='number'?x.toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2}):x);
function vals(){const v={};cur.in.forEach(([k,,t])=>v[k]=t==='s'?raw[k]:N(raw[k]));return v}
function calc(){const res=cur.run(vals(),raw);let note='',h='';res.forEach(r=>{if(r[0]==='_note'){note=r[1];return}h+=r[2]==='chip'?`<div class="lc"><span>${r[0]}</span><span class="ch" style="background:${SC[r[1]]}">${r[3]||r[1]}</span></div>`:`<div class="lc"><span>${r[0]}</span><b>${fmt(r[1],r[2])}</b></div>`});$('labCards').innerHTML=h;$('labNote').textContent=note;cur.last=res}
function show(){$('labTitle').textContent=cur.t;$('labFormula').innerHTML=cur.F.map(x=>'<div>'+x+'</div>').join('');
 $('labForm').innerHTML=cur.in.map(([k,l,t])=>t==='s'?`<label>${l}<select data-k="${k}"><option>Active</option><option>Paused - Client Request</option></select></label>`:`<label>${l}<input type="number" inputmode="decimal" min="0" step="any" data-k="${k}" placeholder="0"></label>`).join('');
 cur.in.forEach(([k])=>{const e=$('labForm').querySelector(`[data-k="${k}"]`);e.value=raw[k]??'';});calc();
 document.querySelectorAll('#labTabs button').forEach(b=>{const on=b.dataset.i===cur.id;b.classList.toggle('on',on);b.setAttribute('aria-selected',on)})}
function setRaw(o){raw={...(cur.D||{}),...o};cur.in.forEach(([k])=>{if(raw[k]==null)raw[k]=''})}
$('labTabs').innerHTML=CALC.map(c=>`<button type="button" role="tab" data-i="${c.id}">${c.t}</button>`).join('');
$('labTabs').onclick=e=>{const b=e.target.closest('button');if(!b)return;cur=CALC.find(c=>c.id===b.dataset.i);setRaw({});show()};
$('labForm').addEventListener('input',e=>{const k=e.target.dataset.k;if(k){raw[k]=e.target.value;calc()}});
$('labSample').onclick=()=>{setRaw(cur.S);show()};$('labReset').onclick=()=>{setRaw({});show()};
const toast=m=>{const t=$('toast');if(!t)return;t.textContent=m;t.classList.add('show');clearTimeout(toast.h);toast.h=setTimeout(()=>t.classList.remove('show'),2000)};
$('labCopy').onclick=async()=>{const txt=cur.t+'\n'+(cur.last||[]).filter(r=>r[0]!=='_note').map(r=>r[0]+': '+(r[2]==='chip'?(r[3]||r[1]):fmt(r[1],r[2]))).join('\n');try{await navigator.clipboard.writeText(txt);toast('Results copied')}catch(_){const a=document.createElement('textarea');a.value=txt;document.body.appendChild(a);a.select();try{document.execCommand('copy');toast('Results copied')}catch(__){toast('Copy not available')}a.remove()}};
setRaw({});show();
})();
