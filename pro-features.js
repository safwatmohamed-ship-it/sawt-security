// =========================================================
// حزمة المميزات الاحترافية الذكية - شركة سوات (الإصدار النهائي)
// =========================================================
(function(){
  if(typeof XLSX==='undefined'){const s=document.createElement('script');s.src='https://jsdelivr.net;}
  if(typeof html2pdf==='undefined'){const s=document.createElement('script');s.src='https://jsdelivr.net;}
})();

function exportDataToExcel(sheets,file){
  if(typeof XLSX==='undefined'){alert('مكتبة الإكسل قيد التحميل...');return;}
  const wb=XLSX.utils.book_new();
  sheets.forEach(s=>XLSX.utils.book_append_sheet(wb,XLSX.utils.json_to_sheet(s.rows),s.name.slice(0,31)));
  XLSX.writeFile(wb,file+'_'+new Date().toISOString().slice(0,10)+'.xlsx');
}

function exportElementToPDF(id,file,title){
  const el=document.getElementById(id);if(!el)return;
  if(typeof html2pdf==='undefined'){window.print();return;}
  const cl=el.cloneNode(true);cl.querySelectorAll('.no-print,button').forEach(b=>b.remove());
  const w=document.createElement('div');w.style.cssText='direction:rtl;font-family:Tahoma,sans-serif;padding:14px;background:#fff;color:#0f172a';
  w.innerHTML=`<div style="display:flex;justify-content:space-between;align-items:center;border-bottom:3px solid #0f172a;padding-bottom:8px;margin-bottom:12px"><div><h2 style="margin:0;font-size:17px">شركة سوات للأمن والحراسة ونقل الأموال</h2><p style="margin:3px 0 0;font-size:13px;font-weight:bold">${title}</p><p style="margin:2px 0 0;font-size:11px;color:#64748b">تاريخ الاستخراج: ${new Date().toLocaleDateString('ar-EG')}</p></div><img src="logo.png" onerror="this.style.display='none'" style="height:50px"></div>`;
  w.appendChild(cl);document.body.appendChild(w);
  html2pdf().set({margin:8,filename:file+'_'+new Date().toISOString().slice(0,10)+'.pdf',html2canvas:{scale:2},jsPDF:{unit:'mm',format:'a4',orientation:'landscape'}}).from(w).save().then(()=>document.body.removeChild(w));
}

function showProModal(html){
  let m=document.getElementById('pro-feature-modal');
  if(!m){m=document.createElement('div');m.id='pro-feature-modal';m.style.cssText='position:fixed;inset:0;background:rgba(15,23,42,.75);z-index:9999;display:flex;align-items:center;justify-content:center;padding:15px';document.body.appendChild(m);}
  m.style.display='flex';
  m.innerHTML=`<div style="background:#fff;width:100%;max-width:980px;max-height:92vh;overflow-y:auto;border-radius:14px;padding:20px;position:relative"><button onclick="document.getElementById('pro-feature-modal').style.display='none'" style="position:sticky;top:0;float:left;background:#dc2626;color:#fff;border:none;border-radius:8px;padding:5px 12px;font-weight:bold;cursor:pointer;z-index:10">✕ إغلاق</button>${html}</div>`;
}

function printProSection(id){
  const pa=document.getElementById('print-area');pa.style.display='block';pa.innerHTML=document.getElementById(id).innerHTML;window.print();pa.style.display='none';
}

function openCarHistoryCard(carCode){
  const code=String(carCode).trim(),car=(typeof carsDB!=='undefined'&&carsDB[code])?carsDB[code]:{};
  const cM=(typeof records!=='undefined')?records.filter(r=>String(r.car).trim()===code):[];
  const cF=(typeof fuelRecords!=='undefined')?fuelRecords.filter(f=>String(f.car).trim()===code):[];
  let tOil=0,tParts=0,tLab=0;cM.forEach(r=>{tOil+=+r.oil||0;tParts+=+r.parts||0;tLab+=+r.labor||0});
  let tFC=0,tLit=0,kSum=0,kCnt=0;cF.forEach(f=>{tFC+=+f.total||0;tLit+=+f.liters||0;if(+f.kmPerLiter>0){kSum+=+f.kmPerLiter;kCnt++}});
  const sF=[...cF].sort((a,b)=>String(a.date||'').localeCompare(String(b.date||''))||(+a.km||0)-(+b.km||0));
  let totDist=0;
  const fDist=sF.map((f,i)=>{const cK=+f.km||0,pK=i>0?(+sF[i-1].km||0):0,d=(i>0&&cK>pK&&pK>0)?(cK-pK):0;totDist+=d;return{...f,pK,cK,d};});
  window._lastCarExport={code,cM,fDist};
  const mRows=cM.map(r=>`<tr><td style="padding:6px;border:1px solid #e2e8f0">${r.date||'-'}</td><td style="padding:6px;border:1px solid #e2e8f0">${r.km||'-'}</td><td style="padding:6px;border:1px solid #e2e8f0">${r.desc||'-'}</td><td style="padding:6px;border:1px solid #e2e8f0">${r.oil||0}</td><td style="padding:6px;border:1px solid #e2e8f0">${r.parts||0}</td><td style="padding:6px;border:1px solid #e2e8f0">${r.labor||0}</td><td style="padding:6px;border:1px solid #e2e8f0"><b>${((+r.oil||0)+(+r.parts||0)+(+r.labor||0)).toLocaleString()}</b></td></tr>`).join('')||'<tr><td colspan="7" style="text-align:center;padding:8px">لا توجد صيانات</td></tr>';
  const fRows=fDist.map(f=>`<tr><td style="padding:6px;border:1px solid #e2e8f0">${f.date||'-'}</td><td style="padding:6px;border:1px solid #e2e8f0">${f.pK||'-'}</td><td style="padding:6px;border:1px solid #e2e8f0">${f.cK||'-'}</td><td style="padding:6px;border:1px solid #e2e8f0;color:#16a34a"><b>${f.d>0?f.d.toLocaleString()+' كم':'-'}</b></td><td style="padding:6px;border:1px solid #e2e8f0">${f.liters||0}</td><td style="padding:6px;border:1px solid #e2e8f0">${f.kmPerLiter||'-'}</td><td style="padding:6px;border:1px solid #e2e8f0;color:#0284c7"><b>${Number(f.total||0).toLocaleString()}</b></td></tr>`).join('')||'<tr><td colspan="7" style="text-align:center;padding:8px">لا توجد تفويلات</td></tr>';
  showProModal(`<div id="car-profile-print" style="direction:rtl"><div style="display:flex;justify-content:space-between;align-items:center;border-bottom:2px solid #0f172a;padding-bottom:10px;margin-bottom:12px;flex-wrap:wrap;gap:8px"><div><h2 style="margin:0">🗂️ السجل التاريخي للسيارة (${code})</h2><p style="margin:4px 0 0;color:#475569;font-size:.85rem">اللوحة: <b>${car.plate||'-'}</b> | الفرع: <b>${car.branch||'-'}</b> | الرخصة: <b>${car.licenseExpiry||'-'}</b></p></div><div class="no-print" style="display:flex;gap:6px"><button class="btn btn-green" onclick="exportCarHistoryExcel()">📊 Excel</button><button class="btn btn-red" onclick="exportElementToPDF('car-profile-print','سجل_سيارة_${code}','سجل السيارة ${code}')">📄 PDF</button><button class="btn btn-blue" onclick="printProSection('car-profile-print')">🖨️ طباعة</button></div></div><div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(145px,1fr));gap:10px;margin-bottom:14px"><div style="background:#f8fafc;padding:9px;border-radius:8px;border-right:4px solid #2563eb"><small>الإجمالي الكلي</small><div style="font-weight:800">${(tOil+tParts+tLab+tFC).toLocaleString()} ج.م</div></div><div style="background:#f8fafc;padding:9px;border-radius:8px;border-right:4px solid #ea580c"><small>الصيانات (${cM.length})</small><div style="font-weight:800;color:#ea580c">${(tOil+tParts+tLab).toLocaleString()} ج.م</div></div><div style="background:#f8fafc;padding:9px;border-radius:8px;border-right:4px solid #0284c7"><small>الوقود (${Math.round(tLit)} لتر)</small><div style="font-weight:800;color:#0284c7">${tFC.toLocaleString()} ج.م</div></div><div style="background:#f8fafc;padding:9px;border-radius:8px;border-right:4px solid #16a34a"><small>المسافة / المعدل</small><div style="font-weight:800;color:#16a34a">${totDist.toLocaleString()} كم (${kCnt?(kSum/kCnt).toFixed(1):'-'})</div></div></div><h4>🛠️ سجل الصيانات:</h4><div style="max-height:200px;overflow-y:auto;border:1px solid #cbd5e1;border-radius:8px;margin-bottom:12px"><table style="width:100%;border-collapse:collapse;text-align:right;font-size:.82rem"><thead style="background:#0f172a;color:#fff;position:sticky;top:0"><tr><th>التاريخ</th><th>العداد</th><th>البيان</th><th>زيوت</th><th>قطع</th><th>مصنعية</th><th>الإجمالي</th></tr></thead><tbody>${mRows}</tbody></table></div><h4>⛽ سجل الوقود والمسافات:</h4><div style="max-height:200px;overflow-y:auto;border:1px solid #cbd5e1;border-radius:8px"><table style="width:100%;border-collapse:collapse;text-align:right;font-size:.82rem"><thead style="background:#0284c7;color:#fff;position:sticky;top:0"><tr><th>التاريخ</th><th>السابق</th><th>الحالي</th><th>المسافة</th><th>اللترات</th><th>كم/لتر</th><th>التكلفة</th></tr></thead><tbody>${fRows}</tbody></table></div></div>`);
}
function exportCarHistoryExcel(){const d=window._lastCarExport;if(!d)return;exportDataToExcel([{name:'الصيانات',rows:d.cM.map(r=>({التاريخ:r.date,العداد:r.km,البيان:r.desc,زيوت:r.oil,قطع:r.parts,مصنعية:r.labor}))},{name:'الوقود',rows:d.fDist.map(f=>({التاريخ:f.date,السابق:f.pK,الحالي:f.cK,المسافة:f.d,اللترات:f.liters,التكلفة:f.total}))}],'سجل_سيارة_'+d.code);}
function openFuelAuditModal(){
  const fL=(typeof fuelRecords!=='undefined')?fuelRecords:[];
  if(!fL.length){alert('لا توجد بيانات وقود (PetroApp) مسجلة بعد.');return;}
  const byC={};fL.forEach(f=>{const c=String(f.car||'').trim();if(c){if(!byC[c])byC[c]=[];byC[c].push(f);}});
  const sumL=[],logs=[],anom=[];
  Object.keys(byC).forEach(code=>{
    const list=byC[code].sort((a,b)=>String(a.date||'').localeCompare(String(b.date||''))||(+a.km||0)-(+b.km||0));
    let tLit=0,tCost=0,tDist=0,ks=0,kc=0;
    list.forEach((f,i)=>{
      const cK=+f.km||0,pK=i>0?(+list[i-1].km||0):0,lit=+f.liters||0,cost=+f.total||0;let dist=0,st='طبيعي ✓';
      if(i>0&&pK>0&&cK>0){
        dist=cK-pK;
        if(dist<0){st='🚨 تراجع عداد';anom.push({car:code,plate:f.plate,branch:f.branch,date:f.date,lit,cost,reason:'تراجع العداد ('+pK+' -> '+cK+')'});dist=0;}
        else if(dist===0&&lit>=15){st='⚠️ عداد ثابت';anom.push({car:code,plate:f.plate,branch:f.branch,date:f.date,lit,cost,reason:'تفويل '+lit+' لتر والعداد ثابت عند '+cK});}
        else if(list[i-1].date===f.date){st='⚠️ مكرر نفس اليوم';anom.push({car:code,plate:f.plate,branch:f.branch,date:f.date,lit,cost,reason:'تفويل مرتين في '+f.date});}
      }
      const kpl=(dist>0&&lit>0)?(dist/lit).toFixed(1):(+f.kmPerLiter>0?(+f.kmPerLiter).toFixed(1):'-');
      if(+kpl>0){ks+=+kpl;kc++;} tLit+=lit;tCost+=cost;tDist+=dist;
      logs.push({car:code,plate:f.plate||'-',branch:f.branch||'-',date:f.date||'-',pK:pK||'-',cK:cK||'-',dist,lit,kpl,cost,st});
    });
    const fO=list.find(x=>+x.km>0)?.km||0,lO=[...list].reverse().find(x=>+x.km>0)?.km||0;
    const netD=(lO>fO&&fO>0)?(lO-fO):tDist;
    sumL.push({car:code,plate:list[0].plate||'-',branch:list[0].branch||'-',cnt:list.length,fO,lO,dist:netD,lit:tLit,avg:kc?(ks/kc).toFixed(1):'-',cost:tCost});
  });
  sumL.sort((a,b)=>b.dist-a.dist);window._lastFuelAuditExport={sumL,logs,anom};
  const sH=sumL.map(c=>`<tr><td style="padding:6px;border:1px solid #e2e8f0"><a href="javascript:void(0)" onclick="openCarHistoryCard('${c.car}')" style="color:#2563eb;font-weight:bold">${c.car}</a></td><td style="padding:6px;border:1px solid #e2e8f0">${c.plate}</td><td style="padding:6px;border:1px solid #e2e8f0">${c.branch}</td><td style="padding:6px;border:1px solid #e2e8f0">${c.cnt}</td><td style="padding:6px;border:1px solid #e2e8f0">${Number(c.fO).toLocaleString()}</td><td style="padding:6px;border:1px solid #e2e8f0">${Number(c.lO).toLocaleString()}</td><td style="padding:6px;border:1px solid #e2e8f0;color:#16a34a"><b>${Number(c.dist).toLocaleString()} كم</b></td><td style="padding:6px;border:1px solid #e2e8f0">${Math.round(c.lit).toLocaleString()}</td><td style="padding:6px;border:1px solid #e2e8f0">${c.avg}</td><td style="padding:6px;border:1px solid #e2e8f0;color:#0284c7"><b>${Math.round(c.cost).toLocaleString()}</b></td></tr>`).join('');
  const aH=anom.map(a=>`<tr><td style="padding:6px;border:1px solid #e2e8f0"><b>${a.car} (${a.plate})</b></td><td style="padding:6px;border:1px solid #e2e8f0">${a.branch}</td><td style="padding:6px;border:1px solid #e2e8f0">${a.date}</td><td style="padding:6px;border:1px solid #e2e8f0">${a.lit} لتر (${a.cost} ج.م)</td><td style="padding:6px;border:1px solid #e2e8f0;color:#dc2626"><b>${a.reason}</b></td></tr>`).join('')||'<tr><td colspan="5" style="text-align:center;padding:8px;color:#16a34a">✓ لا توجد مخالفات</td></tr>';
  const lH=logs.slice().reverse().slice(0,120).map(l=>`<tr><td style="padding:5px;border:1px solid #e2e8f0"><b>${l.car}</b></td><td style="padding:5px;border:1px solid #e2e8f0">${l.date}</td><td style="padding:5px;border:1px solid #e2e8f0">${l.pK}</td><td style="padding:5px;border:1px solid #e2e8f0">${l.cK}</td><td style="padding:5px;border:1px solid #e2e8f0;color:#16a34a"><b>${l.dist>0?l.dist.toLocaleString()+' كم':'0'}</b></td><td style="padding:5px;border:1px solid #e2e8f0">${l.lit}</td><td style="padding:5px;border:1px solid #e2e8f0">${l.kpl}</td><td style="padding:5px;border:1px solid #e2e8f0">${l.cost}</td><td style="padding:5px;border:1px solid #e2e8f0">${l.st}</td></tr>`).join('');
  showProModal(`<div id="fuel-audit-print" style="direction:rtl"><div style="display:flex;justify-content:space-between;align-items:center;border-bottom:2px solid #0284c7;padding-bottom:8px;margin-bottom:12px;flex-wrap:wrap;gap:8px"><h2 style="margin:0;color:#0284c7">⛽ الرقابة الذكية على الوقود والمسافات (PetroApp)</h2><div class="no-print" style="display:flex;gap:6px"><button class="btn btn-green" onclick="exportFuelAuditExcel()">📊 Excel</button><button class="btn btn-red" onclick="exportElementToPDF('fuel-audit-print','رقابة_الوقود','تقرير رقابة الوقود والمسافات')">📄 PDF</button></div></div><h4>🚗 1. ملخص المسافات المقطوعة واستهلاك كل سيارة:</h4><div style="max-height:210px;overflow-y:auto;border:1px solid #cbd5e1;border-radius:8px;margin-bottom:12px"><table style="width:100%;border-collapse:collapse;text-align:right;font-size:.8rem"><thead style="background:#0f172a;color:#fff;position:sticky;top:0"><tr><th>الكود</th><th>اللوحة</th><th>الفرع</th><th>التفويلات</th><th>أول عداد</th><th>آخر عداد</th><th>المسافة</th><th>اللترات</th><th>كم/لتر</th><th>التكلفة</th></tr></thead><tbody>${sH}</tbody></table></div><h4 style="color:#dc2626">🚨 2. تنبيهات ومخالفات العداد (${anom.length}):</h4><div style="max-height:150px;overflow-y:auto;border:1px solid #fecaca;border-radius:8px;margin-bottom:12px"><table style="width:100%;border-collapse:collapse;text-align:right;font-size:.8rem"><thead style="background:#dc2626;color:#fff;position:sticky;top:0"><tr><th>السيارة</th><th>الفرع</th><th>التاريخ</th><th>التفويلة</th><th>السبب</th></tr></thead><tbody>${aH}</tbody></table></div><h4>📏 3. سجل المسافة بين كل تفويلة وأخرى:</h4><div style="max-height:200px;overflow-y:auto;border:1px solid #cbd5e1;border-radius:8px"><table style="width:100%;border-collapse:collapse;text-align:right;font-size:.8rem"><thead style="background:#0284c7;color:#fff;position:sticky;top:0"><tr><th>الكود</th><th>التاريخ</th><th>السابق</th><th>الحالي</th><th>المسافة</th><th>اللترات</th><th>كم/لتر</th><th>التكلفة</th><th>الحالة</th></tr></thead><tbody>${lH}</tbody></table></div></div>`);
}
function exportFuelAuditExcel(){const d=window._lastFuelAuditExport;if(!d)return;exportDataToExcel([{name:'ملخص_السيارات',rows:d.sumL.map(c=>({الكود:c.car,اللوحة:c.plate,الفرع:c.branch,اول_عداد:c.fO,اخر_عداد:c.lO,المسافة_كم:c.dist,اللترات:c.lit,كم_لتر:c.avg,التكلفة:c.cost}))},{name:'سجل_المسافات',rows:d.logs.map(l=>({الكود:l.car,التاريخ:l.date,السابق:l.pK,الحالي:l.cK,المسافة:l.dist,اللترات:l.lit,التكلفة:l.cost,الحالة:l.st}))},{name:'المخالفات',rows:d.anom.map(a=>({الكود:a.car,التاريخ:a.date,السبب:a.reason}))}],'رقابة_الوقود');}

function openExecutiveSummary(){
  const aR=(typeof records!=='undefined')?records:[],aF=(typeof fuelRecords!=='undefined')?fuelRecords:[];
  const ms=new Set();aR.forEach(r=>{if(r.date)ms.add(String(r.date).slice(0,7))});aF.forEach(f=>{if(f.date)ms.add(String(f.date).slice(0,7))});
  const sM=Array.from(ms).filter(m=>/^\d{4}-\d{2}$/.test(m)).sort(),cM=sM[sM.length-1]||'',pM=sM[sM.length-2]||'';
  const calc=ym=>{let m=0,f=0,c=0,l=0;aR.filter(r=>String(r.date).startsWith(ym)).forEach(r=>{m+=(+r.oil||0)+(+r.parts||0)+(+r.labor||0);c++});aF.filter(x=>String(x.date).startsWith(ym)).forEach(x=>{f+=+x.total||0;l+=+x.liters||0});return{m,f,t:m+f,c,l};};
  const cd=calc(cM),pd=pM?calc(pM):{m:0,f:0,t:0,c:0,l:0},pct=pd.t>0?(((cd.t-pd.t)/pd.t)*100).toFixed(1):0;
  const bm={};aR.forEach(r=>{const b=r.branch||'-';if(!bm[b])bm[b]={b,cars:new Set(),t:0};if(r.car)bm[b].cars.add(r.car);bm[b].t+=(+r.oil||0)+(+r.parts||0)+(+r.labor||0)});aF.forEach(f=>{const b=f.branch||'-';if(!bm[b])bm[b]={b,cars:new Set(),t:0};if(f.car)bm[b].cars.add(f.car);bm[b].t+=+f.total||0});
  const bR=Object.values(bm).map(x=>({b:x.b,cars:x.cars.size,t:x.t,avg:Math.round(x.t/(x.cars.size||1))})).sort((a,b)=>a.avg-b.avg);
  const cm={};aR.forEach(r=>{if(!cm[r.car])cm[r.car]={car:r.car,plate:r.plate,b:r.branch,t:0};cm[r.car].t+=(+r.oil||0)+(+r.parts||0)+(+r.labor||0)});aF.forEach(f=>{if(!cm[f.car])cm[f.car]={car:f.car,plate:f.plate,b:f.branch,t:0};cm[f.car].t+=+f.total||0});
  const t5=Object.values(cm).sort((a,b)=>b.t-a.t).slice(0,5);window._lastExecExport={cM,bR,t5};
