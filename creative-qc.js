(function(){
const $=id=>document.getElementById(id),API=()=>(window.CREATIVE_CHECK_API||window.CC_API||'').trim().replace(/\/+$/,'');let last=null,busy=false,online=false,checking=false;
const CLS={PASS:'sg',FAIL:'sr',REVIEW:'sy','ACCESS ERROR':'sn',ERROR:'sr',SAMPLE:'sp'};
async function health(retry=true){
 if(checking||busy)return;
 checking=true;online=false;$('ccGo').disabled=true;$('ccRetry').disabled=true;
 const configured=API();
 try{
  if(!configured||!/^https:\/\//i.test(configured))throw new Error('Set your HTTPS backend URL in config.js.');
  $('ccDot').className='dot';$('ccSt').textContent='Connecting · free service may take about a minute';$('ccOff').hidden=true;
  let j=null;
  for(let attempt=0;attempt<(retry?2:1);attempt++){
   const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),75000);
   try{
    const r=await fetch(configured+'/api/health',{cache:'no-store',signal:controller.signal});
    if(!r.ok)throw new Error('Backend not ready');
    j=await r.json();
    if(j.status!=='ok'||!j.ffprobe||!j.ffmpeg)throw new Error('Media engine not ready');
    break;
   }catch(e){j=null;if(attempt===0&&retry)await new Promise(resolve=>setTimeout(resolve,5000));}
   finally{clearTimeout(timer);}
  }
  if(!j)throw new Error('Could not reach the media API. Check the deployment URL and Render logs; a free service may still be waking up.');
  online=true;$('ccDot').className='dot on';$('ccSt').textContent='Backend connected · FFprobe ready';$('ccOff').hidden=true;$('ccGo').disabled=false;
 }catch(e){$('ccDot').className='dot off';$('ccSt').textContent='Backend offline';$('ccOff').hidden=false;$('ccOffMessage').textContent=e.message;}
 finally{checking=false;$('ccRetry').disabled=false;}
}
function checkedResult(r){
 if(!r||!['PASS','FAIL','REVIEW','ACCESS ERROR','ERROR'].includes(r.overall))return {overall:'ERROR',inspected:false,message:'The API did not return a valid inspection result.',validated_at:new Date().toISOString()};
 if(['PASS','FAIL','REVIEW'].includes(r.overall)&&(!r.inspected||!r.file||!r.totals||!Array.isArray(r.checks)))return {overall:'ERROR',inspected:false,message:'Incomplete inspection result. No validation performed.',validated_at:new Date().toISOString()};
 return r;
}
function prog(p,m){$('ccProg').hidden=p==null;if(p!=null){$('ccBar').style.width=p+'%';$('ccMsg').textContent=m||''}}
function render(r,sample){last=r;last.sample=!!sample;const ov=sample?'SAMPLE':r.overall;let h='';
 if(sample)h+='<div class="banner"><b>SAMPLE – synthetic metadata.</b> No file was inspected. This is not a validation result.</div>';
 if(r.overall==='ACCESS ERROR'||r.overall==='ERROR'){h+=`<div class="panel"><h2><span class="st ${CLS[r.overall]}">${r.overall}</span></h2><p class="err">${TL.esc(r.message||'The file could not be validated.')}</p><p class="note2">No validation was performed, so no PASS is shown.</p>${btns()}</div>`;$('ccRes').innerHTML=h;wire();return}
 const t=r.totals;h+=`<div class="panel"><h2>${TL.esc((r.file&&r.file.name)||'Creative')}</h2><p class="note2">${r.file.size_mb} MB · ${TL.esc(r.file.container||'')} · ${r.file.duration_s||0}s · validated ${r.validated_at}${r.inspected?' · <b>actual file inspected</b>':''}</p>
 <div class="res-top"><div class="kp"><span>Overall QC result</span><b><span class="st ${CLS[ov]}" style="font-size:1rem">${sample?'SAMPLE ('+r.overall+')':r.overall}</span></b></div><div class="kp"><span>Total checks</span><b>${t.checks}</b></div><div class="kp"><span>Passed</span><b class="ok">${t.passed}</b></div><div class="kp"><span>Failed</span><b class="err">${t.failed}</b></div><div class="kp"><span>Review required</span><b class="warn">${t.review}</b></div></div>
 <div class="tw2"><table><thead><tr><th>Parameter</th><th>Required</th><th>Detected</th><th>Status</th></tr></thead><tbody>${r.checks.map(c=>`<tr><td>${c.parameter}</td><td>${TL.esc(c.required)}</td><td class="wrap">${TL.esc(c.detected)}</td><td><span class="st ${CLS[c.status]}">${c.status}</span></td></tr>`).join('')}</tbody></table></div>
 ${r.checks.some(c=>c.message)?`<h3 style="margin-top:1rem">Issues</h3><ul>${r.checks.filter(c=>c.message).map(c=>`<li class="${c.status==='FAIL'?'err':'warn'}"><b>${c.parameter}:</b> ${TL.esc(c.message)}</li>`).join('')}</ul>`:''}${r.note?`<p class="note2">${TL.esc(r.note)}</p>`:''}
 <p><b>Recommendation:</b> ${rec(r,sample)}</p>${btns()}</div>`;$('ccRes').innerHTML=h;wire()}
const rec=(r,s)=>s?'Sample only – validate a real file to get a recommendation.':r.overall==='PASS'?'All implemented QC checks passed. Confirm publisher-specific requirements and approval before launch.':r.overall==='FAIL'?'Do not deliver this file. Fix the failed parameters and re-export, then validate again.':'Manual review needed: one or more properties could not be verified.';
const btns=()=>'<div class="bar2" style="margin-top:1rem"><button class="bt p" id="ccPdf">Download QC Report (PDF)</button><button class="bt" id="ccCsv">Download QC Report (CSV)</button><button class="bt" id="ccCopy">Copy QC Summary</button><button class="bt d" id="ccAgain">Validate Another Creative</button></div>';
const summary=()=>{const r=last,t=r.totals||{};return (r.sample?'[SAMPLE – not an inspected file] ':'')+`CreativeCheck: ${(r.file&&r.file.name)||'creative'} – ${r.overall}`+(r.checks&&r.checks.length?` (${t.passed} passed, ${t.failed} failed, ${t.review} review). `+r.checks.filter(c=>c.status!=='PASS').map(c=>c.parameter+': '+(c.message||c.status)).join(' | '):'. '+(r.message||''))};
function safeCsv(rows){return TL.csv(rows.map(row=>row.map(v=>typeof v==='string'&&/^[=+@\-\t\r]/.test(v)?"'"+v:v)))}
function wire(){const g=i=>$(i);g('ccAgain').onclick=clear;g('ccCopy').onclick=()=>TL.copy(summary());
 if(g('ccCsv'))g('ccCsv').onclick=()=>{const r=last;TL.save('creative_qc_report.csv',safeCsv([['Creative',(r.file&&r.file.name)||''],['Sample result',r.sample?'YES – synthetic':'No'],['Overall',r.overall],['Validated',r.validated_at],['Inspection note',r.note||r.message||''],[],['Parameter','Required','Detected','Status','Message']].concat((r.checks||[]).map(c=>[c.parameter,c.required,c.detected,c.status,c.message||'']))),'text/csv')};
 if(g('ccPdf'))g('ccPdf').onclick=()=>{const r=last;if(!window.jspdf||!window.jspdf.jsPDF||!window.jspdf.jsPDF.API.autoTable){printReport(r);return;}TL.pdf('CreativeCheck – Video Creative QC Report',[(r.sample?'SAMPLE – SYNTHETIC METADATA, NOT AN INSPECTED FILE':(r.inspected?'Actual file inspected with FFprobe':'No file was successfully inspected')),'File: '+((r.file&&r.file.name)||'-')+' · '+((r.file&&r.file.size_mb)||0)+' MB','Validated: '+r.validated_at],[{h:'Overall QC result',p:r.overall+'. '+(['ERROR','ACCESS ERROR'].includes(r.overall)?r.message:rec(r,r.sample))},{h:'Required vs detected',t:[['Parameter','Required','Detected','Status']].concat((r.checks||[]).map(c=>[c.parameter,c.required,c.detected,c.status]))},{h:'Failure and review reasons',p:(r.checks||[]).filter(c=>c.message).map(c=>'• '+c.parameter+': '+c.message).join('\n')||'None.'},{h:'Inspection method and limits',p:r.note||r.message||(r.sample?'Synthetic example only.':'—')}],'creative_qc_report.pdf')}}
function printReport(r){
 const w=window.open('','_blank');if(!w){TL.toast('Allow pop-ups to print or use CSV export.');return}
 const d=w.document;d.title='CreativeCheck QC Report';const css=d.createElement('style');css.textContent='body{font:14px system-ui;margin:36px;color:#111}table{border-collapse:collapse;width:100%}td,th{border:1px solid #ddd;padding:8px;text-align:left}h1{font-size:22px}button{margin:12px 0;padding:8px}@media print{button{display:none}}';d.head.append(css);
 const add=(tag,value,parent=d.body)=>{const el=d.createElement(tag);el.textContent=value;parent.append(el);return el};
 add('h1','CreativeCheck QC Report');add('p',r.sample?'SAMPLE – synthetic data; not inspected':r.inspected?'Actual file inspected with FFprobe':'No file successfully inspected');add('p','File: '+((r.file&&r.file.name)||'—')+' | '+r.overall);add('p',r.message||r.note||'');
 if(r.checks&&r.checks.length){const tab=d.createElement('table');d.body.append(tab);const hr=d.createElement('tr');tab.append(hr);['Parameter','Required','Detected','Status','Message'].forEach(v=>add('th',v,hr));r.checks.forEach(c=>{const tr=d.createElement('tr');tab.append(tr);[c.parameter,c.required,c.detected,c.status,c.message||''].forEach(v=>add('td',v,tr))})}
 const b=add('button','Print / Save as PDF');b.onclick=()=>w.print();
}
function clear(){last=null;$('ccRes').innerHTML='';$('ccUrl').value='';$('ccFile').value='';prog(null)}
async function go(){if(busy||!online)return;const url=$('ccUrl').value.trim(),f=$('ccFile').files[0],tol=$('ccTol').value||5;if(!url&&!f){TL.toast('Paste a Google Drive link or choose an MP4 file');return}if(url&&f){TL.toast('Use either a link or a file, not both');return}if(f&&f.size>220000000){TL.toast('File exceeds 220 MB upload limit');return}if(!Number.isFinite(+tol)||+tol<0||+tol>25){TL.toast('Tolerance must be between 0 and 25%');return}
 busy=true;$('ccGo').disabled=true;$('ccRes').innerHTML='';
 try{let r;if(f){r=await new Promise((res,rej)=>{const x=new XMLHttpRequest(),fd=new FormData();fd.append('file',f);fd.append('tolerance_pct',tol);x.open('POST',API()+'/api/qc/upload');x.timeout=240000;x.upload.onprogress=e=>e.lengthComputable&&prog(Math.round(e.loaded/e.total*100),'Uploading '+Math.round(e.loaded/e.total*100)+'%');x.upload.onload=()=>prog(100,'Inspecting the video with FFprobe…');x.onload=()=>{try{res(JSON.parse(x.responseText))}catch(e){rej(e)}};x.onerror=()=>rej(new Error('network'));x.ontimeout=()=>rej(new Error('timeout'));x.send(fd)})}
  else{prog(30,'Downloading from Google Drive and inspecting…');const q=await fetch(API()+'/api/qc/drive',{method:'POST',headers:{'Content-Type':'application/json'},credentials:'omit',body:JSON.stringify({url,tolerance_pct:+tol})});r=await q.json()}
  render(checkedResult(r),false)}catch(e){render({overall:'ACCESS ERROR',message:'Could not reach the CreativeCheck backend. Check that it is running and that config.js points to it.',inspected:false,validated_at:new Date().toISOString()},false)}
 busy=false;prog(null);$('ccGo').disabled=!online}
const SAMPLE={overall:'FAIL',inspected:false,file:{name:'sample_creative_synthetic.mp4',size_mb:142.7,container:'MP4 (brand isom)',duration_s:30,streams:2},totals:{checks:9,passed:6,failed:2,review:1},validated_at:'(sample)',checks:[{parameter:'File Format',required:'MP4',detected:'MP4 (brand isom)',status:'PASS',message:''},{parameter:'Dimensions',required:'1920 × 1080',detected:'1280 × 720',status:'FAIL',message:'Incorrect video dimensions. Expected 1920 × 1080.'},{parameter:'Codec',required:'H.264 / AVC',detected:'H264 (High)',status:'PASS',message:''},{parameter:'Bitrate',required:'50 Mbit/s CBR (±5%)',detected:'49.8 Mbit/s, mode not signalled',status:'REVIEW',message:'CBR could not be conclusively verified.'},{parameter:'Frame Rate',required:'25 fps',detected:'25.000 fps',status:'PASS',message:''},{parameter:'Color Primaries',required:'BT.709',detected:'BT.709',status:'PASS',message:''},{parameter:'Transfer',required:'BT.709',detected:'BT.709',status:'PASS',message:''},{parameter:'Color Space',required:'BT.709',detected:'smpte170m',status:'FAIL',message:'Color matrix coefficients do not match BT.709.'},{parameter:'File Size',required:'Maximum 200 MB',detected:'142.70 MB',status:'PASS',message:''}]};
$('ccGo').onclick=go;$('ccClear').onclick=clear;$('ccSample').onclick=()=>render(JSON.parse(JSON.stringify(SAMPLE)),true);$('ccGo').disabled=true;health();
$('ccRetry').onclick=()=>health();
})();
