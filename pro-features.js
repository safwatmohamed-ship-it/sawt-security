(function(){
  ["npm/xlsx@0.18.5/dist/xlsx.full.min.js","npm/html2pdf.js@0.10.1/dist/html2pdf.bundle.min.js"].forEach(p=>{
    var s=document.createElement("script");s.src="https://"+"cdn"+"."+"jsdelivr"+".net/"+p;document.head.appendChild(s);
  });
  const st=document.createElement('style');
  st.textContent='header,.header,.top-bar{display:flex!important;flex-wrap:wrap!important;align-items:center!important;justify-content:space-between!important;gap:8px!important;padding:12px 16px!important}header button,header a,.header button,.header a{margin:2px!important;white-space:nowrap!important}';
  document.head.appendChild(st);
})();

function getRecs(){return(typeof records!=='undefined')?records:[];}
function getFuel(){return(typeof fuelRecords!=='undefined')?fuelRecords:[];}
function getCars(){return(typeof carsDB!=='undefined')?carsDB:{};}

function showProModal(h){
  let m=document.getElementById('pro-modal');
  if(!m){m=document.createElement('div');m.id='pro-modal';m.style.cssText='position:fixed;inset:0;background:rgba(15,23,42,.75);z-index:9999;display:flex;align-items:center;justify-content:center;padding:15px';document.body.appendChild(m);}
  m.style.display='flex';
  m.innerHTML='<div style="background:#fff;width:100%;max-width:980px;max-height:92vh;overflow-y:auto;border-radius:14px;padding:20px;direction:rtl"><button onclick="document.getElementById(\'pro-modal\').style.display=\'none\'" style="position:sticky;top:0;float:left;background:#dc2626;color:#fff;border:none;border-radius:8px;padding:5px 12px;font-weight:bold;cursor:pointer;z-index:10">✕ إغلاق</button>'+h+'</div>';
}

function exportElementToPDF(id,f,t){
  const el=document.getElementById(id);if(!el)return;
  if(typeof html2pdf==='undefined'){window.print();return;}
  const cl=el.cloneNode(true);cl.querySelectorAll('.no-print,button').forEach(b=>b.remove());
  const w=document.createElement('div');w.style.cssText='direction:rtl;font-family:Tahoma;padding:15px;background:#fff;color:#0f172a;width:1050px';
  w.innerHTML='<div style="border-bottom:3px solid #0f172a;padding-bottom:8px;margin-bottom:12px"><h2>شركة سوات للأمن والحراسة ونقل الأموال</h2><p><b>'+t+'</b> — '+new Date().toLocaleDateString('ar-EG')+'</p></div>';
  w.appendChild(cl);
  html2pdf().set({margin:8,filename:f+'.pdf',html2canvas:{scale:2,scrollY:0},jsPDF:{unit:'mm',format:'a4',orientation:'landscape'}}).from(w).save();
}
window.exportMainTablePDF=()=>exportElementToPDF('main-records-wrap','سجل_الصيانات_سوات','سجل صيانات أسطول شركة سوات');
window.openCarHistoryCard=function(carCode){
  const code=String(carCode).trim(),car=getCars()[code]||{};
  const cM=getRecs().filter(r=>String(r.car).trim()===code);
  const cF=getFuel().filter(f=>String(f.car).trim()===code);
  let tOil=0,tParts=0,tLab=0;cM.forEach(r=>{tOil+=+r.oil||0;tParts+=+r.parts||0;tLab+=+r.labor||0});
  let tFC=0,tLit=0,kSum=0,kCnt=0;cF.forEach(f=>{tFC+=+f.total||0;tLit+=+f.liters||0;if(+f.kmPerLiter>0){kSum+=+f.kmPerLiter;kCnt++}});
  const sF=[...cF].sort((a,b)=>String(a.date||'').localeCompare(String(b.date||''))||(+a.km||0)-(+b.km||0));
  let totDist=0;
  const fDist=sF.map((f,i)=>{const cK=+f.km||0,pK=i>0?(+sF[i-1].km||0):0,d=(i>0&&cK>pK&&pK>0)?(cK-pK):0;totDist+=d;return{...f,pK,cK,d};});
  const mRows=cM.map(r=>'<tr><td style="padding:6px;border:1px solid #e2e8f0">'+(r.date||'-')+'</td><td style="padding:6px;border:1px solid #e2e8f0">'+(r.km||'-')+'</td><td style="padding:6px;border:1px solid #e2e8f0">'+(r.desc||'-')+'</td><td style="padding:6px;border:1px solid #e2e8f0">'+(r.oil||0)+'</td><td style="padding:6px;border:1px solid #e2e8f0">'+(r.parts||0)+'</td><td style="padding:6px;border:1px solid #e2e8f0">'+(r.labor||0)+'</td><td style="padding:6px;border:1px solid #e2e8f0"><b>'+((+r.oil||0)+(+r.parts||0)+(+r.labor||0)).toLocaleString()+'</b></td></tr>').join('')||'<tr><td colspan="7" style="text-align:center;padding:8px">لا توجد صيانات</td></tr>';
  const fRows=fDist.map(f=>'<tr><td style="padding:6px;border:1px solid #e2e8f0">'+(f.date||'-')+'</td><td style="padding:6px;border:1px solid #e2e8f0">'+(f.pK||'-')+'</td><td style="padding:6px;border:1px solid #e2e8f0">'+(f.cK||'-')+'</td><td style="padding:6px;border:1px solid #e2e8f0;color:#16a34a"><b>'+(f.d>0?f.d.toLocaleString()+' كم':'-')+'</b></td><td style="padding:6px;border:1px solid #e2e8f0">'+(f.liters||0)+'</td><td style="padding:6px;border:1px solid #e2e8f0">'+(f.kmPerLiter||'-')+'</td><td style="padding:6px;border:1px solid #e2e8f0;color:#0284c7"><b>'+Number(f.total||0).toLocaleString()+'</b></td></tr>').join('')||'<tr><td colspan="7" style="text-align:center;padding:8px">لا توجد تفويلات</td></tr>';
  showProModal('<div id="car-profile-print"><div style="display:flex;justify-content:space-between;align-items:center;border-bottom:2px solid #0f172a;padding-bottom:10px;margin-bottom:12px;flex-wrap:wrap;gap:8px"><div><h2 style="margin:0">🗂️ السجل التاريخي للسيارة ('+code+')</h2><p style="margin:4px 0 0;color:#475569;font-size:.85rem">اللوحة: <b>'+(car.plate||'-')+'</b> | الفرع: <b>'+(car.branch||'-')+'</b> | الرخصة: <b>'+(car.licenseExpiry||'-')+'</b></p></div><div class="no-print"><button class="btn btn-red" onclick="exportElementToPDF(\'car-profile-print\',\'سجل_سيارة_'+code+'\',\'سجل السيارة '+code+'\')">📄 PDF</button></div></div><div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(145px,1fr));gap:10px;margin-bottom:14px"><div style="background:#f8fafc;padding:9px;border-radius:8px;border-right:4px solid #2563eb"><small>الإجمالي الكلي</small><div style="font-weight:800">'+(tOil+tParts+tLab+tFC).toLocaleString()+' ج.م</div></div><div style="background:#f8fafc;padding:9px;border-radius:8px;border-right:4px solid #ea580c"><small>الصيانات ('+cM.length+')</small><div style="font-weight:800;color:#ea580c">'+(tOil+tParts+tLab).toLocaleString()+' ج.م</div></div><div style="background:#f8fafc;padding:9px;border-radius:8px;border-right:4px solid #0284c7"><small>الوقود ('+Math.round(tLit)+' لتر)</small><div style="font-weight:800;color:#0284c7">'+tFC.toLocaleString()+' ج.م</div></div><div style="background:#f8fafc;padding:9px;border-radius:8px;border-right:4px solid #16a34a"><small>المسافة / المعدل</small><div style="font-weight:800;color:#16a34a">'+totDist.toLocaleString()+' كم ('+(kCnt?(kSum/kCnt).toFixed(1):'-')+')</div></div></div><h4>🛠️ سجل الصيانات:</h4><div style="max-height:200px;overflow-y:auto;border:1px solid #cbd5e1;border-radius:8px;margin-bottom:12px"><table style="width:100%;border-collapse:collapse;text-align:right;font-size:.82rem"><thead style="background:#0f172a;color:#fff;position:sticky;top:0"><tr><th>التاريخ</th><th>العداد</th><th>البيان</th><th>زيوت</th><th>قطع</th><th>مصنعية</th><th>الإجمالي</th></tr></thead><tbody>'+mRows+'</tbody></table></div><h4>⛽ سجل الوقود والمسافات:</h4><div style="max-height:200px;overflow-y:auto;border:1px solid #cbd5e1;border-radius:8px"><table style="width:100%;border-collapse:collapse;text-align:right;font-size:.82rem"><thead style="background:#0284c7;color:#fff;position:sticky;top:0"><tr><th>التاريخ</th><th>السابق</th><th>الحالي</th><th>المسافة</th><th>اللترات</th><th>كم/لتر</th><th>التكلفة</th></tr></thead><tbody>'+fRows+'</tbody></table></div></div>');
};

window.openFuelAuditModal=function(){
  const fL=getFuel();if(!fL.length)return alert('لا توجد بيانات وقود');
  const byC={};fL.forEach(f=>{const c=String(f.car||'').trim();if(c)(byC[c]=byC[c]||[]).push(f);});
  const sumL=[],anom=[];
  Object.keys(byC).forEach(code=>{
    const l=byC[code].sort((a,b)=>String(a.date||'').localeCompare(String(b.date||''))||(+a.km||0)-(+b.km||0));
    let tLit=0,tCost=0,tDist=0,ks=0,kc=0;
    l.forEach((f,i)=>{
      const cK=+f.km||0,pK=i>0?(+l[i-1].km||0):0,lit=+f.liters||0,cost=+f.total||0;let d=0;
      if(i>0&&pK>0&&cK>0){d=cK-pK;if(d<0){anom.push({c:code,p:f.plate,b:f.branch,dt:f.date,r:'تراجع العداد ('+pK+' -> '+cK+')'});d=0;}else if(d===0&&lit>=15){anom.push({c:code,p:f.plate,b:f.branch,dt:f.date,r:'تفويل '+lit+' لتر والعداد ثابت عند '+cK});}}
      const kpl=(d>0&&lit>0)?(d/lit).toFixed(1):(+f.kmPerLiter>0?(+f.kmPerLiter).toFixed(1):'-');
      if(+kpl>0){ks+=+kpl;kc++;}tLit+=lit;tCost+=cost;tDist+=d;
    });
    const fO=+l.find(x=>+x.km>0)?.km||0,lO=+[...l].reverse().find(x=>+x.km>0)?.km||0;
    sumL.push({c:code,p:l[0].plate||'-',b:l[0].branch||'-',cnt:l.length,fO,lO,dist:lO>fO?lO-fO:tDist,lit:tLit,avg:kc?(ks/kc).toFixed(1):'-',cost:tCost});
  });
  sumL.sort((a,b)=>b.dist-a.dist);
  showProModal('<div id="fuel-audit-print"><div style="display:flex;justify-content:space-between;align-items:center;border-bottom:2px solid #0284c7;padding-bottom:8px;margin-bottom:12px"><h2 style="margin:0;color:#0284c7">⛽ الرقابة الذكية على الوقود والمسافات</h2><div class="no-print"><button class="btn btn-red" onclick="exportElementToPDF(\'fuel-audit-print\',\'رقابة_الوقود\',\'تقرير رقابة الوقود والمسافات\')">📄 PDF</button></div></div><div style="max-height:260px;overflow-y:auto;border:1px solid #cbd5e1;border-radius:8px;margin-bottom:12px"><table style="width:100%;border-collapse:collapse;text-align:right;font-size:.82rem"><thead style="background:#0f172a;color:#fff;position:sticky;top:0"><tr><th>الكود</th><th>اللوحة</th><th>الفرع</th><th>التفويلات</th><th>أول عداد</th><th>آخر عداد</th><th>المسافة</th><th>اللترات</th><th>كم/لتر</th><th>التكلفة</th></tr></thead><tbody>'+sumL.map(c=>'<tr><td><a href="javascript:void(0)" onclick="openCarHistoryCard(\''+c.c+'\')" style="color:#2563eb;font-weight:bold">'+c.c+'</a></td><td>'+c.p+'</td><td>'+c.b+'</td><td>'+c.cnt+'</td><td>'+c.fO.toLocaleString()+'</td><td>'+c.lO.toLocaleString()+'</td><td style="color:#16a34a"><b>'+c.dist.toLocaleString()+' كم</b></td><td>'+Math.round(c.lit).toLocaleString()+'</td><td>'+c.avg+'</td><td style="color:#0284c7"><b>'+Math.round(c.cost).toLocaleString()+'</b></td></tr>').join('')+'</tbody></table></div><h4 style="color:#dc2626">🚨 مخالفات العداد ('+anom.length+'):</h4><div style="max-height:140px;overflow-y:auto;border:1px solid #fecaca;border-radius:8px"><table style="width:100%;border-collapse:collapse;text-align:right;font-size:.82rem"><thead style="background:#dc2626;color:#fff"><tr><th>السيارة</th><th>الفرع</th><th>التاريخ</th><th>السبب</th></tr></thead><tbody>'+(anom.map(a=>'<tr><td><b>'+a.c+' ('+a.p+')</b></td><td>'+a.b+'</td><td>'+a.dt+'</td><td style="color:#dc2626"><b>'+a.r+'</b></td></tr>').join('')||'<tr><td colspan="4" style="text-align:center;padding:8px;color:#16a34a">✓ لا توجد مخالفات</td></tr>')+'</tbody></table></div></div>');
};
window.openExecutiveSummaryModal=window.openExecutiveSummary=function(){
  const R=getRecs(),F=getFuel();
  let m=0,f=0,lit=0;R.forEach(r=>m+=(+r.oil||0)+(+r.parts||0)+(+r.labor||0));F.forEach(x=>{f+=(+x.total||0);lit+=(+x.liters||0)});
  const bm={};R.forEach(r=>{const b=r.branch||'-';if(!bm[b])bm[b]={b,cars:new Set(),t:0};if(r.car)bm[b].cars.add(r.car);bm[b].t+=(+r.oil||0)+(+r.parts||0)+(+r.labor||0)});F.forEach(x=>{const b=x.branch||'-';if(!bm[b])bm[b]={b,cars:new Set(),t:0};if(x.car)bm[b].cars.add(x.car);bm[b].t+=+x.total||0});
  const bR=Object.values(bm).map(x=>({b:x.b,cars:x.cars.size,t:x.t,avg:Math.round(x.t/(x.cars.size||1))})).sort((a,b)=>a.avg-b.avg);
  const cm={};R.forEach(r=>{if(!cm[r.car])cm[r.car]={car:r.car,plate:r.plate,b:r.branch,t:0};cm[r.car].t+=(+r.oil||0)+(+r.parts||0)+(+r.labor||0)});F.forEach(x=>{if(!cm[x.car])cm[x.car]={car:x.car,plate:x.plate,b:x.branch,t:0};cm[x.car].t+=+x.total||0});
  const t5=Object.values(cm).sort((a,b)=>b.t-a.t).slice(0,5);
  showProModal('<div id="exec-summary-print"><div style="display:flex;justify-content:space-between;align-items:center;border-bottom:2px solid #0f172a;padding-bottom:10px;margin-bottom:14px"><h2 style="margin:0">📑 الملخص التنفيذي — شركة سوات</h2><div class="no-print"><button class="btn btn-red" onclick="exportElementToPDF(\'exec-summary-print\',\'الملخص_التنفيذي\',\'الملخص التنفيذي\')">📄 PDF</button></div></div><div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:10px;margin-bottom:14px"><div style="background:#f8fafc;padding:10px;border-radius:8px;border-right:4px solid #2563eb"><small>الإجمالي الشامل</small><div style="font-weight:800">'+Math.round(m+f).toLocaleString()+' ج.م</div></div><div style="background:#f8fafc;padding:10px;border-radius:8px;border-right:4px solid #ea580c"><small>الصيانة ('+R.length+')</small><div style="font-weight:800;color:#ea580c">'+Math.round(m).toLocaleString()+' ج.م</div></div><div style="background:#f8fafc;padding:10px;border-radius:8px;border-right:4px solid #0284c7"><small>الوقود ('+Math.round(lit).toLocaleString()+' لتر)</small><div style="font-weight:800;color:#0284c7">'+Math.round(f).toLocaleString()+' ج.م</div></div></div><div style="display:grid;grid-template-columns:1fr 1fr;gap:12px"><div><h4>🏆 كفاءة الفروع:</h4><table style="width:100%;border-collapse:collapse;font-size:.82rem"><thead style="background:#16a34a;color:#fff"><tr><th>الفرع</th><th>السيارات</th><th>متوسط السيارة</th><th>الإجمالي</th></tr></thead><tbody>'+bR.map(b=>'<tr><td style="padding:5px;border:1px solid #e2e8f0"><b>'+b.b+'</b></td><td style="padding:5px;border:1px solid #e2e8f0">'+b.cars+'</td><td style="padding:5px;border:1px solid #e2e8f0;color:#16a34a"><b>'+b.avg.toLocaleString()+'</b></td><td style="padding:5px;border:1px solid #e2e8f0">'+Math.round(b.t).toLocaleString()+'</td></tr>').join('')+'</tbody></table></div><div><h4>🔥 أعلى 5 سيارات تكلفة:</h4><table style="width:100%;border-collapse:collapse;font-size:.82rem"><thead style="background:#dc2626;color:#fff"><tr><th>الكود</th><th>اللوحة</th><th>الفرع</th><th>الإجمالي</th></tr></thead><tbody>'+t5.map(c=>'<tr><td style="padding:5px;border:1px solid #e2e8f0"><b>'+c.car+'</b></td><td style="padding:5px;border:1px solid #e2e8f0">'+c.plate+'</td><td style="padding:5px;border:1px solid #e2e8f0">'+c.b+'</td><td style="padding:5px;border:1px solid #e2e8f0;color:#dc2626"><b>'+Math.round(c.t).toLocaleString()+'</b></td></tr>').join('')+'</tbody></table></div></div></div>');
};

window.openAnomalyHunter=function(){
  const R=getRecs();if(!R.length)return alert('لا توجد بيانات');
  const ct={};R.forEach(r=>{const s=(+r.oil||0)+(+r.parts||0)+(+r.labor||0);if(!ct[r.car])ct[r.car]={car:r.car,plate:r.plate,b:r.branch,t:0,c:0};ct[r.car].t+=s;ct[r.car].c++});
  const sC=Object.values(ct).sort((a,b)=>b.t-a.t),avg=sC.reduce((a,c)=>a+c.t,0)/(sC.length||1),hi=sC.filter(c=>c.t>avg*1.8).slice(0,15);
  const rep=[],byC={};R.forEach(r=>{if(r.date&&String(r.date).length>=10){if(!byC[r.car])byC[r.car]=[];byC[r.car].push(r);}});
  Object.keys(byC).forEach(code=>{const l=byC[code].sort((a,b)=>String(a.date).localeCompare(String(b.date)));for(let i=1;i<l.length;i++){const days=Math.round((new Date(l[i].date)-new Date(l[i-1].date))/86400000),c2=(+l[i].oil||0)+(+l[i].parts||0)+(+l[i].labor||0);if(days>=0&&days<=10&&c2>=500)rep.push({car:code,plate:l[i].plate,days,d1:l[i-1].date+': '+l[i-1].desc,d2:l[i].date+': '+l[i].desc,c2});}});
  showProModal('<div id="anomaly-print-area"><div style="display:flex;justify-content:space-between;align-items:center;border-bottom:2px solid #dc2626;padding-bottom:8px;margin-bottom:12px"><h2 style="margin:0;color:#dc2626">🕵️ رادار كشف الشذوذ (متوسط السيارة: '+Math.round(avg).toLocaleString()+' ج.م)</h2><div class="no-print"><button class="btn btn-red" onclick="exportElementToPDF(\'anomaly-print-area\',\'كشف_الشذوذ\',\'تقرير كشف الشذوذ\')">📄 PDF</button></div></div><h4>🔥 1. سيارات تخطت 180% من المتوسط:</h4><div style="max-height:190px;overflow-y:auto;border:1px solid #cbd5e1;border-radius:8px;margin-bottom:12px"><table style="width:100%;border-collapse:collapse;font-size:.82rem"><thead style="background:#dc2626;color:#fff"><tr><th>الكود</th><th>اللوحة</th><th>الفرع</th><th>الصيانات</th><th>الإجمالي</th></tr></thead><tbody>'+hi.map(c=>'<tr><td style="padding:5px;border:1px solid #e2e8f0"><b>'+c.car+'</b></td><td style="padding:5px;border:1px solid #e2e8f0">'+c.plate+'</td><td style="padding:5px;border:1px solid #e2e8f0">'+c.b+'</td><td style="padding:5px;border:1px solid #e2e8f0">'+c.c+'</td><td style="padding:5px;border:1px solid #e2e8f0;color:#dc2626"><b>'+c.t.toLocaleString()+'</b></td></tr>').join('')+'</tbody></table></div><h4>⚠️ 2. صيانات متكررة خلال 10 أيام:</h4><div style="max-height:190px;overflow-y:auto;border:1px solid #cbd5e1;border-radius:8px"><table style="width:100%;border-collapse:collapse;font-size:.82rem"><thead style="background:#ea580c;color:#fff"><tr><th>السيارة</th><th>الفاصل</th><th>الأولى</th><th>الثانية</th></tr></thead><tbody>'+rep.slice(0,25).map(a=>'<tr><td style="padding:5px;border:1px solid #e2e8f0"><b>'+a.car+'</b></td><td style="padding:5px;border:1px solid #e2e8f0">'+a.days+' أيام</td><td style="padding:5px;border:1px solid #e2e8f0">'+a.d1+'</td><td style="padding:5px;border:1px solid #e2e8f0">'+a.d2+' (<b>'+a.c2+'</b>)</td></tr>').join('')+'</tbody></table></div></div>');
};

function sendWhatsAppOrder(id){const r=getRecs().find(x=>String(x.id)===String(id));if(!r)return;const t=(+r.oil||0)+(+r.parts||0)+(+r.labor||0);const msg='*شركة سوات — أمر شغل* | التاريخ: '+r.date+' | السيارة: '+r.car+' ('+r.plate+') | الفرع: '+r.branch+' | العداد: '+r.km+' | البيان: '+r.desc+' | الإجمالي: *'+t+' ج.م*';window.open('https://wa.me');}

let _lastRowCount = -1;
setInterval(() => {
  const w = document.getElementById('alerts-wrapper');
  if (w && !w.dataset.cleaned) {
    w.querySelectorAll('div').forEach(d => {
      if (d.textContent.includes('تنبيه صيانة الزيوت') || d.textContent.includes('قطعت')) d.style.display = 'none';
    });
    if (w.children.length) w.dataset.cleaned = '1';
  }
  const tb = document.getElementById('records-body');
  if (!tb || tb.rows.length === _lastRowCount) return;
  _lastRowCount = tb.rows.length;
  tb.querySelectorAll('tr').forEach(tr => {
    const cs = tr.querySelectorAll('td');
    if (cs.length >= 14) {
      if (!cs[1].dataset.p) { cs[1].dataset.p = '1'; cs[1].style.cursor = 'pointer'; cs[1].onclick = () => openCarHistoryCard(cs[1].textContent.trim()); }
      if (!cs[13].querySelector('.btn-wa-pro')) {
        const pb = cs[13].querySelector('.btn-print'), m = pb ? pb.getAttribute('onclick')?.match(/printMaintenanceOrder\(['"]?([^'")]+)['"]?\)/) : null;
        if (m && m[1]) { const b = document.createElement('button'); b.className = 'btn btn-wa-pro'; b.style.cssText = 'background:#16a34a;padding:4px 7px;font-size:.75rem;margin-right:3px'; b.innerHTML = '💬'; b.onclick = () => sendWhatsAppOrder(m[1]); cs[13].appendChild(b); }
      }
    }
  });
  const db = document.getElementById('cars-dir-body');
  if (db) db.querySelectorAll('tr').forEach(tr => {
    const c = tr.querySelector('td:first-child');
    if (c && !c.dataset.p) { c.dataset.p = '1'; c.style.cssText = 'cursor:pointer;color:#2563eb;text-decoration:underline;font-weight:800'; c.onclick = () => openCarHistoryCard(c.textContent.trim()); }
  });
}, 2000);

