var p1 = "https://" + "script" + "." + "google" + "." + "com";
var p2 = "/macros" + "/s/";
var p3 = "AKfycbzhvcvXHO78nrc37EfYbX4BPWLVtsbIW6Oyzrqw-V20Pkt5k8gT9pTw0dNi3KXBrTkavQ/exec";
var API_URL = p1 + p2 + p3;

let carsDB = {}, records = [], currentUser = null;
let localNewCars = JSON.parse(localStorage.getItem('swat_local_cars') || '{}');
let branchesDB = ["القاهرة ATM","القاهرة نقل اموال","المنصورة ATM","المنصورة نقل اموال","اسكندرية ATM","اسكندرية نقل اموال","اسيوط ATM","اسيوط نقل اموال","المعادي ATM","المعادي نقل اموال","المنيا ATM","المنيا نقل اموال","قنا ATM","قنا نقل اموال","الغردقة ATM","الغردقة نقل اموال","السويس ATM","السويس نقل اموال","اكتوبر"];
let usersDB = [{ username: "admin", password: "123456", name: "مدير الأسطول", role: "admin", branch: "الكل" }];

function getUserAllowedBranches(user) {
    if (!user || !user.branch || user.branch === 'الكل') return null;
    if (Array.isArray(user.branch)) return user.branch;
    return String(user.branch).split(',').map(s => s.trim()).filter(Boolean);
}

function isBranchAllowed(user, branchName) {
    const allowed = getUserAllowedBranches(user);
    if (!allowed) return true;
    return allowed.includes(branchName);
}

function normalizeCar(c) {
    if (!c) return { plate: '', branch: '', type: '', year: '', chassis: '', motor: '' };
    return {
        plate: c.plate || c.Plate || '',
        branch: c.branch || c.Branch || '',
        type: c.type || c.Type || c.model || c.Model || c.carType || '',
        year: c.year || c.Year || '',
        chassis: c.chassis || c.Chassis || '',
        motor: c.motor || c.Motor || ''
    };
}

async function doLogin() {
    const u = document.getElementById('login-user').value.trim().toLowerCase();
    const p = document.getElementById('login-pass').value.trim();
    const msg = document.getElementById('login-msg');
    msg.innerText = "جاري التحقق...";
    await syncOnline();
    const found = usersDB.find(x => String(x.username).trim().toLowerCase() === u && String(x.password).trim() === p);
    if (found) {
        currentUser = found;
        sessionStorage.setItem('swat_user', JSON.stringify(found));
        startApp();
    } else if (u === "admin" && p === "123456") {
        currentUser = usersDB[0];
        sessionStorage.setItem('swat_user', JSON.stringify(currentUser));
        startApp();
    } else {
        msg.innerText = "خطأ في اسم المستخدم أو كلمة المرور!";
    }
}

async function syncOnline() {
    const st = document.getElementById('sync-status');
    if (st) st.innerText = "جاري المزامنة...";
    try {
        const res = await fetch(API_URL);
        const data = await res.json();
        if (data.records) records = data.records;
        if (data.extraCars) {
            Object.keys(data.extraCars).forEach(k => {
                const norm = normalizeCar(data.extraCars[k]);
                if (!norm.type && localNewCars[k]?.type) norm.type = localNewCars[k].type;
                carsDB[k] = norm;
            });
        }
        Object.keys(localNewCars).forEach(k => {
            if (!carsDB[k]) carsDB[k] = normalizeCar(localNewCars[k]);
            else if (!carsDB[k].type && localNewCars[k].type) carsDB[k].type = localNewCars[k].type;
        });
        if (data.extraBranches) data.extraBranches.forEach(b => { if (!branchesDB.includes(b)) branchesDB.push(b); });
        if (data.users && data.users.length) {
            usersDB = data.users;
            if (currentUser) {
                const updatedMe = usersDB.find(x => x.username === currentUser.username);
                if (updatedMe) {
                    currentUser = updatedMe;
                    sessionStorage.setItem('swat_user', JSON.stringify(currentUser));
                }
            }
        }
        if (st) st.innerText = "متصل أونلاين ✓ (" + Object.keys(carsDB).length + " سيارة)";
        updateBranchesUI(); renderTable(); renderCarsDirectory(); renderUsersTable(); checkOilAlerts();
    } catch (e) {
        if (st) st.innerText = "خطأ في الاتصال بالسيرفر";
    }
}

async function sendToServer(payload) {
    await fetch(API_URL, { method: "POST", mode: "no-cors", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
    setTimeout(syncOnline, 1500);
}

function startApp() {
    document.getElementById('login-screen').style.display = 'none';
    document.getElementById('app-container').style.display = 'block';
    const dt = document.getElementById('in-date'); if (dt) dt.valueAsDate = new Date();
    const isAdmin = currentUser && currentUser.role === 'admin';
    const allowed = getUserAllowedBranches(currentUser);
    const bLabel = allowed ? ' — ' + allowed.join(' / ') : '';
    document.getElementById('user-badge').innerText = currentUser.name + bLabel;
    document.querySelectorAll('.admin-only').forEach(el => el.style.display = isAdmin ? 'inline-block' : 'none');
    updateBranchesUI(); renderTable(); renderCarsDirectory();
}

function logout() { sessionStorage.removeItem('swat_user'); location.reload(); }

function openPanel(id) {
    ['add-form','cars-list-panel','add-car-form','add-branch-form','users-panel','monthly-report-panel','change-pass-panel'].forEach(p => {
        const el = document.getElementById(p);
        if (el) el.style.display = (p === id && el.style.display !== 'block') ? 'block' : 'none';
    });
}

function closePanels() {
    ['add-form','cars-list-panel','add-car-form','add-branch-form','users-panel','monthly-report-panel','change-pass-panel'].forEach(p => {
        const el = document.getElementById(p);
        if (el) el.style.display = 'none';
    });
    const fm = document.getElementById('form-maint'); if (fm) fm.reset();
    const dt = document.getElementById('in-date'); if (dt) dt.valueAsDate = new Date();
    const ed = document.getElementById('edit-record-id'); if (ed) ed.value = "";
}

function updateBranchesUI() {
    const allowed = getUserAllowedBranches(currentUser);
    const listForSelect = allowed ? allowed : branchesDB;
    const opts = listForSelect.map(b => '<option value="' + b + '">' + b + '</option>').join('');
    document.querySelectorAll('.branch-select').forEach(s => s.innerHTML = opts);

    const fb = document.getElementById('filter-branch');
    if (fb) {
        fb.innerHTML = (allowed && allowed.length === 1) ? opts : '<option value="">كل الفروع المسموحة</option>' + opts;
    }

    const ubl = document.getElementById('u-branches-list');
    if (ubl) {
        ubl.innerHTML = '<label style="font-weight:bold; color:#1e3a8a;"><input type="checkbox" value="الكل" onchange="toggleAllBranches(this)"> كل الفروع (صلاحية شاملة)</label>' +
            branchesDB.map(b => '<label><input type="checkbox" class="u-branch-chk" value="' + b + '"> ' + b + '</label>').join('');
    }
}

function toggleAllBranches(cb) {
    document.querySelectorAll('.u-branch-chk').forEach(chk => {
        chk.checked = cb.checked;
        chk.disabled = cb.checked;
    });
}

document.getElementById('in-car')?.addEventListener('input', function() {
    const c = carsDB[this.value.trim()];
    document.getElementById('in-plate').value = c ? c.plate : 'غير مسجل';
    document.getElementById('in-model').value = c ? ((c.type || '-') + (c.year ? ' (' + c.year + ')' : '')) : 'غير مسجل';
    if (c && c.branch) {
        const inB = document.getElementById('in-branch');
        if (inB && [...inB.options].some(o => o.value === c.branch)) inB.value = c.branch;
    }
});

document.getElementById('form-maint')?.addEventListener('submit', function(e) {
    e.preventDefault();
    const editId = document.getElementById('edit-record-id').value;
    const code = document.getElementById('in-car').value.trim();
    const c = carsDB[code] || { plate: 'غير مسجل', type: '-' };
    const selectedBranch = document.getElementById('in-branch').value;
    if (!isBranchAllowed(currentUser, selectedBranch)) {
        alert('غير مسموح لك بتسجيل صيانة لهذا الفرع!'); return;
    }
    const rec = {
        id: editId || Date.now(), car: code, plate: c.plate, type: c.type || '-', branch: selectedBranch,
        date: document.getElementById('in-date').value, oil: +document.getElementById('in-oil').value || 0,
        parts: +document.getElementById('in-parts').value || 0, labor: +document.getElementById('in-labor').value || 0,
        km: document.getElementById('in-km').value || '-', desc: document.getElementById('in-desc').value, by: currentUser.name
    };
    if (editId) {
        const idx = records.findIndex(r => String(r.id) === String(editId));
        if (idx > -1) records[idx] = rec;
        sendToServer({ action: "edit_record", record: rec });
    } else {
        records.unshift(rec);
        sendToServer({ action: "add_record", record: rec });
    }
    closePanels(); renderTable(); checkOilAlerts();
});

function startEditRecord(id) {
    const r = records.find(x => String(x.id) === String(id));
    if (!r) return;
    document.getElementById('add-form').style.display = 'block';
    document.getElementById('edit-record-id').value = r.id;
    document.getElementById('in-car').value = r.car;
    document.getElementById('in-plate').value = r.plate;
    document.getElementById('in-model').value = r.type;
    document.getElementById('in-branch').value = r.branch;
    document.getElementById('in-date').value = r.date;
    document.getElementById('in-oil').value = r.oil;
    document.getElementById('in-parts').value = r.parts;
    document.getElementById('in-labor').value = r.labor;
    document.getElementById('in-km').value = r.km === '-' ? '' : r.km;
    document.getElementById('in-desc').value = r.desc;
    window.scrollTo({ top: 0, behavior: 'smooth' });
}

function deleteRecord(id) {
    if (confirm('هل أنت متأكد من حذف هذه الصيانة نهائياً؟')) {
        records = records.filter(r => String(r.id) !== String(id));
        renderTable(); checkOilAlerts(); sendToServer({ action: "delete_record", id: id });
    }
}

function printMaintenanceOrder(id) {
    const r = records.find(x => String(x.id) === String(id));
    if (!r) return;
    const total = (+r.oil || 0) + (+r.parts || 0) + (+r.labor || 0);
    const pa = document.getElementById('print-area');
    pa.style.display = 'block';
    pa.innerHTML = `
        <div dir="rtl" style="font-family:'Segoe UI',Tahoma,sans-serif; border:2px solid #1e3a8a; border-radius:12px; padding:25px; max-width:750px; margin:0 auto;">
            <div style="display:flex; justify-content:space-between; align-items:center; border-bottom:2px solid #cbd5e1; padding-bottom:15px; margin-bottom:20px;">
                <div>
                    <h2 style="margin:0; color:#1e3a8a;">شركة سوات للأمن والحراسة ونقل الأموال</h2>
                    <p style="margin:5px 0 0; color:#475569; font-weight:bold;">إذن صرف / أمر شغل صيانة مركبة</p>
                </div>
                <img src="logo.png" onerror="this.style.display='none'" style="height:65px;">
            </div>
            <table style="width:100%; border-collapse:collapse; margin-bottom:20px;">
                <tr><td style="padding:8px; border:1px solid #cbd5e1; background:#f8fafc;"><b>رقم الإذن:</b> #${r.id}</td><td style="padding:8px; border:1px solid #cbd5e1; background:#f8fafc;"><b>التاريخ:</b> ${r.date}</td></tr>
                <tr><td style="padding:8px; border:1px solid #cbd5e1;"><b>كود السيارة:</b> ${r.car}</td><td style="padding:8px; border:1px solid #cbd5e1;"><b>رقم اللوحة:</b> ${r.plate}</td></tr>
                <tr><td style="padding:8px; border:1px solid #cbd5e1;"><b>النوع والموديل:</b> ${r.type || '-'}</td><td style="padding:8px; border:1px solid #cbd5e1;"><b>الفرع:</b> ${r.branch}</td></tr>
                <tr><td style="padding:8px; border:1px solid #cbd5e1;"><b>قراءة العداد:</b> ${r.km} كم</td><td style="padding:8px; border:1px solid #cbd5e1;"><b>مسؤول التسجيل:</b> ${r.by || '-'}</td></tr>
            </table>
            <div style="border:1px solid #cbd5e1; padding:12px; border-radius:8px; margin-bottom:20px; background:#f8fafc;">
                <b>بيان الأعمال المنفذة:</b><p style="margin:8px 0 0;">${r.desc}</p>
            </div>
            <table style="width:100%; border-collapse:collapse; text-align:center; margin-bottom:30px;">
                <thead><tr style="background:#1e3a8a; color:white;"><th style="padding:10px; border:1px solid #cbd5e1;">تكلفة الزيوت</th><th style="padding:10px; border:1px solid #cbd5e1;">قطع الغيار</th><th style="padding:10px; border:1px solid #cbd5e1;">المصنعية</th><th style="padding:10px; border:1px solid #cbd5e1;">الإجمالي النهائي</th></tr></thead>
                <tbody><tr><td style="padding:10px; border:1px solid #cbd5e1;">${r.oil} ج.م</td><td style="padding:10px; border:1px solid #cbd5e1;">${r.parts} ج.م</td><td style="padding:10px; border:1px solid #cbd5e1;">${r.labor} ج.م</td><td style="padding:10px; border:1px solid #cbd5e1; font-size:1.1rem;"><b>${total} ج.م</b></td></tr></tbody>
            </table>
            <div style="display:flex; justify-content:space-between; margin-top:40px; text-align:center;">
                <div><b>توقيع مشرف الحركة</b><br><br>........................</div>
                <div><b>توقيع مدير الصيانة</b><br><br>........................</div>
                <div><b>اعتماد الإدارة المالية</b><br><br>........................</div>
            </div>
        </div>
    `;
    window.print();
    pa.style.display = 'none';
}

function openMonthlyReport() {
    openPanel('monthly-report-panel');
    const rm = document.getElementById('report-month');
    if (rm && !rm.value) rm.value = new Date().toISOString().slice(0, 7);
    renderMonthlyReport();
}

function renderMonthlyReport() {
    const month = document.getElementById('report-month')?.value || '';
    const body = document.getElementById('monthly-report-body');
    if (!body) return;
    const summary = {};
    let gCount = 0, gOil = 0, gParts = 0, gLabor = 0;

    records.forEach(r => {
        if (!isBranchAllowed(currentUser, r.branch)) return;
        if (month && (!r.date || !r.date.startsWith(month))) return;
        if (!summary[r.branch]) summary[r.branch] = { count: 0, oil: 0, parts: 0, labor: 0 };
        summary[r.branch].count++;
        summary[r.branch].oil += (+r.oil || 0);
        summary[r.branch].parts += (+r.parts || 0);
        summary[r.branch].labor += (+r.labor || 0);
    });

    const rowsHtml = Object.keys(summary).map(b => {
        const s = summary[b];
        const tot = s.oil + s.parts + s.labor;
        gCount += s.count; gOil += s.oil; gParts += s.parts; gLabor += s.labor;
        return '<tr><td><b>' + b + '</b></td><td>' + s.count + '</td><td>' + s.oil + ' ج.م</td><td>' + s.parts + ' ج.م</td><td>' + s.labor + ' ج.م</td><td><b>' + tot + ' ج.م</b></td></tr>';
    }).join('');

    const grandTotal = gOil + gParts + gLabor;
    body.innerHTML = rowsHtml + '<tr style="background:#e0e7ff; font-weight:bold;"><td>الإجمالي العام</td><td>' + gCount + '</td><td>' + gOil + ' ج.م</td><td>' + gParts + ' ج.م</td><td>' + gLabor + ' ج.م</td><td>' + grandTotal + ' ج.م</td></tr>';
}

function printSection(elId) {
    const content = document.getElementById(elId)?.innerHTML || '';
    const month = document.getElementById('report-month')?.value || '';
    const pa = document.getElementById('print-area');
    pa.style.display = 'block';
    pa.innerHTML = '<div dir="rtl" style="font-family:Segoe UI,Tahoma;"><h2 style="text-align:center;">شركة سوات — التقرير الشهري لصيانة الأسطول (' + month + ')</h2>' + content + '</div>';
    window.print();
    pa.style.display = 'none';
}

document.getElementById('form-change-pass')?.addEventListener('submit', function(e) {
    e.preventDefault();
    const oldP = document.getElementById('cp-old').value.trim();
    const newP = document.getElementById('cp-new').value.trim();
    const confP = document.getElementById('cp-confirm').value.trim();
    if (oldP !== String(currentUser.password)) { alert('كلمة المرور الحالية غير صحيحة!'); return; }
    if (newP !== confP) { alert('كلمة المرور الجديدة غير متطابقة!'); return; }
    if (newP.length < 4) { alert('كلمة المرور قصيرة جداً!'); return; }

    currentUser.password = newP;
    sessionStorage.setItem('swat_user', JSON.stringify(currentUser));
    const idx = usersDB.findIndex(u => u.username === currentUser.username);
    if (idx > -1) usersDB[idx].password = newP;

    sendToServer({ action: "delete_user", username: currentUser.username });
    setTimeout(() => { sendToServer({ action: "add_user", user: currentUser }); }, 600);

    alert('تم تحديث كلمة المرور بنجاح!');
    this.reset();
    closePanels();
});

document.getElementById('form-car')?.addEventListener('submit', function(e) {
    e.preventDefault();
    const code = document.getElementById('new-car-code').value.trim();
    const car = {
        plate: document.getElementById('new-car-plate').value.trim(),
        branch: document.getElementById('new-car-branch').value,
        type: document.getElementById('new-car-type').value.trim(),
        year: document.getElementById('new-car-year').value.trim(),
        chassis: document.getElementById('new-car-chassis').value.trim(),
        motor: document.getElementById('new-car-motor').value.trim()
    };
    carsDB[code] = car;
    localNewCars[code] = car;
    localStorage.setItem('swat_local_cars', JSON.stringify(localNewCars));
    sendToServer({ action: "add_car", code: code, car: car });
    this.reset();
    closePanels();
    renderCarsDirectory();
    alert('تمت إضافة السيارة بنجاح!');
});

document.getElementById('form-branch')?.addEventListener('submit', function(e) {
    e.preventDefault();
    const b = document.getElementById('new-branch-name').value.trim();
    if (!branchesDB.includes(b)) { branchesDB.push(b); updateBranchesUI(); sendToServer({ action: "add_branch", branch: b }); }
    this.reset();
    closePanels();
});

document.getElementById('form-user')?.addEventListener('submit', function(e) {
    e.preventDefault();
    const allChk = document.querySelector('#u-branches-list input[value="الكل"]');
    let selectedBranches = "الكل";
    if (!allChk || !allChk.checked) {
        const checked = [...document.querySelectorAll('.u-branch-chk:checked')].map(c => c.value);
        if (checked.length === 0) { alert('يرجى اختيار فرع واحد على الأقل للموظف!'); return; }
        selectedBranches = checked.join(', ');
    }
    const u = {
        name: document.getElementById('u-name').value.trim(),
        username: document.getElementById('u-user').value.trim(),
        password: document.getElementById('u-pass').value.trim(),
        role: document.getElementById('u-role').value,
        branch: selectedBranches
    };
    usersDB = usersDB.filter(x => x.username !== u.username);
    usersDB.push(u);
    renderUsersTable();
    sendToServer({ action: "add_user", user: u });
    this.reset();
    updateBranchesUI();
});

function deleteUser(username) {
    if (username === 'admin') return;
    if (confirm('هل أنت متأكد من حذف هذا الموظف نهائياً؟')) {
        usersDB = usersDB.filter(u => u.username !== username);
        renderUsersTable();
        sendToServer({ action: "delete_user", username: username });
    }
}

function renderUsersTable() {
    const ub = document.getElementById('users-body'); if (!ub) return;
    ub.innerHTML = usersDB.map(u => {
        const btn = u.username !== 'admin' ? '<button class="btn btn-danger" onclick="deleteUser('' + u.username + '')">حذف</button>' : '<span style="color:#64748b;">أساسي</span>';
        return '<tr><td>' + u.name + '</td><td>' + u.username + '</td><td>' + u.password + '</td><td>' + (u.role === 'admin' ? 'مدير' : 'موظف') + '</td><td>' + u.branch + '</td><td>' + btn + '</td></tr>';
    }).join('');
}

function renderCarsDirectory() {
    const q = (document.getElementById('car-dir-search')?.value || '').toLowerCase();
    const cb = document.getElementById('cars-dir-body'); if (!cb) return;
    cb.innerHTML = Object.keys(carsDB)
        .filter(k => isBranchAllowed(currentUser, carsDB[k].branch) && (k.includes(q) || (carsDB[k].plate && carsDB[k].plate.toLowerCase().includes(q)) || (carsDB[k].type && carsDB[k].type.toLowerCase().includes(q))))
        .map(k => '<tr><td>' + k + '</td><td>' + (carsDB[k].plate || '') + '</td><td>' + (carsDB[k].branch || '') + '</td><td>' + (carsDB[k].type || '-') + '</td><td>' + (carsDB[k].year || '') + '</td><td>' + (carsDB[k].chassis || '') + '</td><td>' + (carsDB[k].motor || '') + '</td></tr>')
        .join('');
}

function renderTable() {
    const s = (document.getElementById('filter-search')?.value || '').toLowerCase();
    const b = document.getElementById('filter-branch')?.value || '';
    const f = document.getElementById('filter-from')?.value || '';
    const t = document.getElementById('filter-to')?.value || '';
    const isAdmin = currentUser && currentUser.role === 'admin';
    let o = 0, p = 0, l = 0;

    const rows = records.filter(r =>
        isBranchAllowed(currentUser, r.branch) && (!b || r.branch === b) && (!f || r.date >= f) && (!t || r.date <= t) &&
        (String(r.car).toLowerCase().includes(s) || (r.plate && r.plate.toLowerCase().includes(s)) || (r.desc && r.desc.toLowerCase().includes(s)))
    );

    const rb = document.getElementById('records-body');
    if (rb) {
        rb.innerHTML = rows.map(r => {
            o += (+r.oil || 0); p += (+r.parts || 0); l += (+r.labor || 0);
            const printBtn = '<button class="btn btn-print" onclick="printMaintenanceOrder('' + r.id + '')">طباعة إذن</button>';
            const adminBtns = isAdmin ? ' <button class="btn btn-edit" onclick="startEditRecord('' + r.id + '')">تعديل</button> <button class="btn btn-danger" onclick="deleteRecord('' + r.id + '')">حذف</button>' : '';
            return '<tr><td>' + r.date + '</td><td><span class="badge">' + r.car + '</span></td><td>' + r.plate + '</td><td>' + (r.type || '-') + '</td><td>' + r.branch + '</td><td>' + r.km + '</td><td>' + r.desc + '</td><td>' + r.oil + '</td><td>' + r.parts + '</td><td>' + r.labor + '</td><td><b>' + ((+r.oil||0) + (+r.parts||0) + (+r.labor||0)) + '</b></td><td>' + (r.by || '') + '</td><td style="white-space:nowrap;">' + printBtn + adminBtns + '</td></tr>';
        }).join('');
    }

    document.getElementById('stat-total').innerText = (o + p + l) + ' ج.م';
    document.getElementById('stat-oils').innerText = o + ' ج.م';
    document.getElementById('stat-parts').innerText = p + ' ج.م';
    document.getElementById('stat-labor').innerText = l + ' ج.م';
    document.getElementById('stat-count').innerText = rows.length;
}

function checkOilAlerts() {
    let alertBox = document.getElementById('oil-alerts-box');
    if (!alertBox) {
        alertBox = document.createElement('div');
        alertBox.id = 'oil-alerts-box';
        const stats = document.querySelector('.stats-grid');
        if (stats) stats.parentNode.insertBefore(alertBox, stats.nextSibling);
    }
    const lastOil = {}, maxKm = {};
    records.forEach(r => {
        if (!isBranchAllowed(currentUser, r.branch)) return;
        const km = parseInt(r.km);
        if (!isNaN(km)) {
            if (!maxKm[r.car] || km > maxKm[r.car]) maxKm[r.car] = km;
            if ((+r.oil > 0 || (r.desc && r.desc.includes('زيت'))) && (!lastOil[r.car] || km > lastOil[r.car])) lastOil[r.car] = km;
        }
    });
    const due = [];
    Object.keys(lastOil).forEach(car => {
        const diff = (maxKm[car] || 0) - lastOil[car];
        if (diff >= 4500) due.push('سيارة <b>' + car + '</b> (' + (carsDB[car] ? carsDB[car].plate : '') + ') قطعت <b>' + diff + ' كم</b> منذ آخر تغيير زيت');
    });
    alertBox.innerHTML = due.length > 0 ? '<div style="background:#fef2f2; border:1px solid #ef4444; border-right:5px solid #ef4444; color:#991b1b; padding:12px 16px; border-radius:10px; margin-bottom:15px; font-size:0.9rem;">⚠️ <b>تنبيه صيانة الزيوت:</b> ' + due.join(' &nbsp;|&nbsp; ') + '</div>' : '';
}

function exportToCSV() {
    const header = ["التاريخ","الكود","اللوحة","النوع","الفرع","العداد","البيان","زيوت","قطع غيار","مصنعية","الإجمالي"].join(",");
    const lines = records.filter(r => isBranchAllowed(currentUser, r.branch)).map(r => [r.date, r.car, r.plate, r.type, r.branch, r.km, r.desc, r.oil, r.parts, r.labor, ((+r.oil||0) + (+r.parts||0) + (+r.labor||0))].map(v => '"' + v + '"').join(","));
    const csv = "﻿" + [header, ...lines].join("
");
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8;' })); a.download = 'swat.csv'; a.click();
}

if (sessionStorage.getItem('swat_user')) { currentUser = JSON.parse(sessionStorage.getItem('swat_user')); startApp(); syncOnline(); }
