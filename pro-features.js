(function(){
  const st = document.createElement('style');
  st.textContent = 'header,.header,.top-bar{display:flex!important;flex-wrap:wrap!important;align-items:center!important;justify-content:space-between!important;gap:8px!important;padding:12px 16px!important}header button,header a,.header button,.header a{margin:2px!important;white-space:nowrap!important}';
  document.head.appendChild(st);
})();

function showProModal(h){
  let m = document.getElementById('pro-modal');
  if(!m){
    m = document.createElement('div');
    m.id = 'pro-modal';
    m.style.cssText = 'position:fixed;inset:0;background:rgba(15,23,42,.75);z-index:9999;display:flex;align-items:center;justify-content:center;padding:15px';
    document.body.appendChild(m);
  }
  m.style.display = 'flex';
  m.innerHTML = '<div style="background:#fff;width:100%;max-width:960px;max-height:90vh;overflow-y:auto;border-radius:14px;padding:20px;direction:rtl"><button onclick="document.getElementById(\'pro-modal\').style.display=\'none\'" style="float:left;background:#dc2626;color:#fff;border:none;border-radius:8px;padding:5px 12px;font-weight:bold;cursor:pointer">✕ إغلاق</button>' + h + '</div>';
}

window.openFuelAuditModal = function(){
  const fL = window.fuelRecords || [];
  if(!fL.length) return alert('لا توجد بيانات وقود');
  const byC = {};
  fL.forEach(f => { if(f.car) (byC[f.car] = byC[f.car] || []).push(f); });
  const rows = Object.keys(byC).map(c => {
    const l = byC[c].sort((a,b) => (+a.km||0) - (+b.km||0));
    const fO = +l.find(x => +x.km > 0)?.km || 0;
    const lO = +[...l].reverse().find(x => +x.km > 0)?.km || 0;
    const lit = l.reduce((s,x) => s + (+x.liters||0), 0);
    const cost = l.reduce((s,x) => s + (+x.total||0), 0);
    return { c, p: l[0].plate||'-', b: l[0].branch||'-', cnt: l.length, fO, lO, dist: lO > fO ? lO - fO : 0, lit, cost };
  }).sort((a,b) => b.dist - a.dist);
  showProModal('<h2>⛽ رقابة الوقود والمسافات المقطوعة</h2><table border="1" style="width:100%;border-collapse:collapse;text-align:right;margin-top:10px"><tr style="background:#0f172a;color:#fff"><th>الكود</th><th>اللوحة</th><th>الفرع</th><th>التفويلات</th><th>أول عداد</th><th>آخر عداد</th><th>المسافة</th><th>اللترات</th><th>التكلفة</th></tr>' + rows.map(r => '<tr><td><b>'+r.c+'</b></td><td>'+r.p+'</td><td>'+r.b+'</td><td>'+r.cnt+'</td><td>'+r.fO+'</td><td>'+r.lO+'</td><td style="color:#16a34a"><b>'+r.dist.toLocaleString()+' كم</b></td><td>'+Math.round(r.lit)+'</td><td>'+Math.round(r.cost).toLocaleString()+'</td></tr>').join('') + '</table>');
};

window.openExecutiveSummaryModal = window.openExecutiveSummary = function(){
  const R = window.records || [], F = window.fuelRecords || [];
  let m = 0, f = 0;
  R.forEach(r => m += (+r.oil||0) + (+r.parts||0) + (+r.labor||0));
  F.forEach(x => f += (+x.total||0));
  showProModal('<h2>📑 الملخص التنفيذي</h2><p><b>الصيانة:</b> ' + Math.round(m).toLocaleString() + ' ج.م | <b>الوقود:</b> ' + Math.round(f).toLocaleString() + ' ج.م | <b>الإجمالي:</b> ' + Math.round(m+f).toLocaleString() + ' ج.م</p>');
};

window.openAnomalyHunter = function(){
  const R = window.records || [], ct = {};
  R.forEach(r => {
    const s = (+r.oil||0) + (+r.parts||0) + (+r.labor||0);
    (ct[r.car] = ct[r.car] || { c: r.car, p: r.plate, b: r.branch, t: 0, n: 0 }).t += s;
    ct[r.car].n++;
  });
  const arr = Object.values(ct).sort((a,b) => b.t - a.t).slice(0,15);
  showProModal('<h2 style="color:#dc2626">🕵️ أعلى 15 سيارة استنزافاً</h2><table border="1" style="width:100%;border-collapse:collapse;text-align:right;margin-top:10px"><tr style="background:#dc2626;color:#fff"><th>الكود</th><th>اللوحة</th><th>الفرع</th><th>الصيانات</th><th>الإجمالي</th></tr>' + arr.map(x => '<tr><td><b>'+x.c+'</b></td><td>'+x.p+'</td><td>'+x.b+'</td><td>'+x.n+'</td><td style="color:#dc2626"><b>'+Math.round(x.t).toLocaleString()+' ج.م</b></td></tr>').join('') + '</table>');
};

setInterval(() => {
  const w = document.getElementById('alerts-wrapper');
  if(w) w.querySelectorAll('div').forEach(d => {
    if(d.textContent.includes('تنبيه صيانة الزيوت') || d.textContent.includes('قطعت')) d.style.display = 'none';
  });
}, 500);
