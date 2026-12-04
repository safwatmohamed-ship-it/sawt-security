var p1 = "https://" + "script" + "." + "google" + "." + "com";
var p2 = "/macros" + "/s/";
var p3 = "AKfycbzhvcvXHO78nrc37EfYbX4BPWLVtsbIW6Oyzrqw-V20Pkt5k8gT9pTw0dNi3KXBrTkavQ/exec";
var API_URL = p1 + p2 + p3;

let carsDB = {}, records = [], currentUser = null;
let branchesDB = ["القاهرة ATM","القاهرة نقل اموال","المنصورة ATM","المنصورة نقل اموال","اسكندرية ATM","اسكندرية نقل اموال","اسيوط ATM","اسيوط نقل اموال","المعادي ATM","المعادي نقل اموال","المنيا ATM","المنيا نقل اموال","قنا ATM","قنا نقل اموال","الغردقة ATM","الغردقة نقل اموال","السويس ATM","السويس نقل اموال","اكتوبر"];
let usersDB = [{ username: "admin", password: "123456", name: "مدير الأسطول", role: "admin", branch: "الكل" }];

async function doLogin() {
    const u = document.getElementById('login-user').value.trim().toLowerCase();
    const p = document.getElementById('login-pass').value.trim();
    const msg = document.getElementById('login-msg');
    if (u === "admin" && p === "123456") {
        currentUser = usersDB[0];
        sessionStorage.setItem('swat_user', JSON.stringify(currentUser));
        startApp(); syncOnline(); return;
    }
    msg.innerText = "جاري التحقق...";
    await syncOnline();
    const found = usersDB.find(x => String(x.username).trim().toLowerCase() === u && String(x.password).trim() === p);
    if (found) { currentUser = found; sessionStorage.setItem('swat_user', JSON.stringify(found)); startApp(); }
    else msg.innerText = "خطأ في اسم المستخدم أو كلمة المرور!";
}

async function syncOnline() {
    const st = document.getElementById('sync-status');
    if (st) st.innerText = "جاري المزامنة...";
    try {
        const res = await fetch(API_URL);
        const data = await res.json();
        if (data.records) records = data.records;
        if (data.extraCars) Object.assign(carsDB, data.extraCars);
        if (data.extraBranches) data.extraBranches.forEach(b => { if (!branchesDB.includes(b)) branchesDB.push(b); });
        if (data.users && data.users.length) usersDB = data.users;
        if (st) st.innerText = "متصل أونلاين ✓ (" + Object.keys(carsDB).length + " سيارة)";
        updateBranchesUI(); renderTable(); renderCarsDirectory(); renderUsersTable(); checkOilAlerts();
    } catch (e) { if (st) st.innerText = "خطأ في الاتصال بالسيرفر"; }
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
    const bLabel = (currentUser.branch && currentUser.branch !== 'الكل') ? ' — ' + currentUser.branch : '';
    document.getElementById('user-badge').innerText = currentUser.name + bLabel;
    document.querySelectorAll('.admin-only').forEach(el => el.style.display = isAdmin ? 'inline-block' : 'none');
    updateBranchesUI(); renderTable(); renderCarsDirectory();
}

function logout() { sessionStorage.removeItem('swat_user'); location.reload(); }

function openPanel(id) {
    ['add-form','cars-list-panel','add-car-form','add-branch-form','users-panel'].forEach(p => {
        const el = document.getElementById(p);
        if (el) el.style.display = (p === id && el.style.display !== 'block') ? 'block' : 'none';
    });
}

function closePanels() {
    ['add-form','cars-list-panel','add-car-form','add-branch-form','users-panel'].forEach(p => {
        const el = document.getElementById(p);
        if (el) el.style.display = 'none';
    });
    const fm = document.getElementById('form-maint'); if (fm) fm.reset();
    const dt = document.getElementById('in-date'); if (dt) dt.valueAsDate = new Date();
    const ed = document.getElementById('edit-record-id'); if (ed) ed.value = "";
}

function updateBranchesUI() {
    const userBranch = currentUser && currentUser.branch && currentUser.branch !== 'الكل' ? currentUser.branch : null;
    const allowedBranches = userBranch ? [userBranch] : branchesDB;
    const opts = allowedBranches.map(b => '<option value="' + b + '">' + b + '</option>').join('');
    document.querySelectorAll('.branch-select').forEach(s => s.innerHTML = opts);
    const fb = document.getElementById('filter-branch');
    if (fb) fb.innerHTML = userBranch ? opts : '<option value="">كل الفروع</option>' + opts;
    const ub = document.getElementById('u-branch');
    if (ub) ub.innerHTML = '<option value="الكل">كل الفروع</option>' + branchesDB.map(b => '<option value="' + b + '">' + b + '</option>').join('');
}

document.getElementById('in-car')?.addEventListener('input', function() {
    const c = carsDB[this.value.trim()];
    document.getElementById('in-plate').value = c ? c.plate : 'غير مسجل';
    document.getElementById('in-model').value = c ? (c.type + (c.year ? ' (' + c.year + ')' : '')) : 'غير مسجل';
    if (c && branchesDB.includes(c.branch)) {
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
    if (currentUser.branch && currentUser.branch !== 'الكل' && selectedBranch !== currentUser.branch) {
        alert('غير مسموح لك بتسجيل صيانة لفرع آخر غير: ' + currentUser.branch); return;
    }
    const rec = {
        id: editId || Date.now(), car: code, plate: c.plate, type: c.type, branch: selectedBranch,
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

document.getElementById('form-car')?.addEventListener('submit', function(e) {
    e.preventDefault();
    const code = document.getElementById('new-car-code').value.trim();
    const car = {
        plate: document.getElementById('new-car-plate').value, branch: document.getElementById('new-car-branch').value,
        type: document.getElementById('new-car-type').value, year: document.getElementById('new-car-year').value,
        chassis: document.getElementById('new-car-chassis').value, motor: document.getElementById('new-car-motor').value
    };
    carsDB[code] = car; sendToServer({ action: "add_car", code: code, car: car }); closePanels(); renderCarsDirectory();
});

document.getElementById('form-branch')?.addEventListener('submit', function(e) {
    e.preventDefault();
    const b = document.getElementById('new-branch-name').value.trim();
    if (!branchesDB.includes(b)) { branchesDB.push(b); updateBranchesUI(); sendToServer({ action: "add_branch", branch: b }); }
    closePanels();
});

document.getElementById('form-user')?.addEventListener('submit', function(e) {
    e.preventDefault();
    const u = {
        name: document.getElementById('u-name').value, username: document.getElementById('u-user').value.trim(),
        password: document.getElementById('u-pass').value.trim(), role: document.getElementById('u-role').value,
        branch: document.getElementById('u-branch').value
    };
    usersDB.push(u); renderUsersTable(); sendToServer({ action: "add_user", user: u }); this.reset();
});

function deleteUser(username) {
    if (confirm('حذف هذا الموظف؟')) {
        usersDB = usersDB.filter(u => u.username !== username);
        renderUsersTable(); sendToServer({ action: "delete_user", username: username });
    }
}

function renderUsersTable() {
    const ub = document.getElementById('users-body'); if (!ub) return;
    ub.innerHTML = usersDB.map(u => {
        const btn = u.username !== 'admin' ? '<button class="btn btn-danger" onclick="deleteUser(\'' + u.username + '\')">حذف</button>' : '-';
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

document.getElementById('form-car')?.addEventListener('submit', function(e) {
    e.preventDefault();
    const code = document.getElementById('new-car-code').value.trim();
    const car = {
        plate: document.getElementById('new-car-plate').value, branch: document.getElementById('new-car-branch').value,
        type: document.getElementById('new-car-type').value, year: document.getElementById('new-car-year').value,
        chassis: document.getElementById('new-car-chassis').value, motor: document.getElementById('new-car-motor').value
    };
    carsDB[code] = car; sendToServer({ action: "add_car", code: code, car: car }); closePanels(); renderCarsDirectory();
});

document.getElementById('form-branch')?.addEventListener('submit', function(e) {
    e.preventDefault();
    const b = document.getElementById('new-branch-name').value.trim();
    if (!branchesDB.includes(b)) { branchesDB.push(b); updateBranchesUI(); sendToServer({ action: "add_branch", branch: b }); }
    closePanels();
});

document.getElementById('form-user')?.addEventListener('submit', function(e) {
    e.preventDefault();
    const u = {
        name: document.getElementById('u-name').value, username: document.getElementById('u-user').value.trim(),
        password: document.getElementById('u-pass').value.trim(), role: document.getElementById('u-role').value,
        branch: document.getElementById('u-branch').value
    };
    usersDB.push(u); renderUsersTable(); sendToServer({ action: "add_user", user: u }); this.reset();
});

function deleteUser(username) {
    if (confirm('حذف هذا الموظف؟')) {
        usersDB = usersDB.filter(u => u.username !== username);
        renderUsersTable(); sendToServer({ action: "delete_user", username: username });
    }
}

function renderUsersTable() {
    const ub = document.getElementById('users-body'); if (!ub) return;
    ub.innerHTML = usersDB.map(u => {
        const btn = u.username !== 'admin' ? '<button class="btn btn-danger" onclick="deleteUser(\'' + u.username + '\')">حذف</button>' : '-';
        return '<tr><td>' + u.name + '</td><td>' + u.username + '</td><td>' + u.password + '</td><td>' + (u.role === 'admin' ? 'مدير' : 'موظف') + '</td><td>' + u.branch + '</td><td>' + btn + '</td></tr>';
    }).join('');
}

function renderCarsDirectory() {
    const q = (document.getElementById('car-dir-search')?.value || '').toLowerCase();
    const cb = document.getElementById('cars-dir-body'); if (!cb) return;
    const userBranch = currentUser && currentUser.branch && currentUser.branch !== 'الكل' ? currentUser.branch : null;
    cb.innerHTML = Object.keys(carsDB)
        .filter(k => (!userBranch || carsDB[k].branch === userBranch) && (k.includes(q) || (carsDB[k].plate && carsDB[k].plate.toLowerCase().includes(q))))
        .map(k => '<tr><td>' + k + '</td><td>' + (carsDB[k].plate || '') + '</td><td>' + (carsDB[k].branch || '') + '</td><td>' + (carsDB[k].type || '') + '</td><td>' + (carsDB[k].year || '') + '</td><td>' + (carsDB[k].chassis || '') + '</td><td>' + (carsDB[k].motor || '') + '</td></tr>')
        .join('');
}

function renderTable() {
    const s = (document.getElementById('filter-search')?.value || '').toLowerCase();
    const b = document.getElementById('filter-branch')?.value || '';
    const f = document.getElementById('filter-from')?.value || '';
    const t = document.getElementById('filter-to')?.value || '';
    const isAdmin = currentUser && currentUser.role === 'admin';
    const userBranch = currentUser && currentUser.branch && currentUser.branch !== 'الكل' ? currentUser.branch : null;
    let o = 0, p = 0, l = 0;

    const rows = records.filter(r =>
        (!userBranch || r.branch === userBranch) && (!b || r.branch === b) && (!f || r.date >= f) && (!t || r.date <= t) &&
        (String(r.car).toLowerCase().includes(s) || (r.plate && r.plate.toLowerCase().includes(s)) || (r.desc && r.desc.toLowerCase().includes(s)))
    );

    const rb = document.getElementById('records-body');
    if (rb) {
        rb.innerHTML = rows.map(r => {
            o += (+r.oil || 0); p += (+r.parts || 0); l += (+r.labor || 0);
            const ctrl = isAdmin ? '<td><button class="btn btn-edit" onclick="startEditRecord(\'' + r.id + '\')">تعديل</button> <button class="btn btn-danger" onclick="deleteRecord(\'' + r.id + '\')">حذف</button></td>' : '';
            return '<tr><td>' + r.date + '</td><td><span class="badge">' + r.car + '</span></td><td>' + r.plate + '</td><td>' + r.type + '</td><td>' + r.branch + '</td><td>' + r.km + '</td><td>' + r.desc + '</td><td>' + r.oil + '</td><td>' + r.parts + '</td><td>' + r.labor + '</td><td><b>' + ((+r.oil||0) + (+r.parts||0) + (+r.labor||0)) + '</b></td><td>' + (r.by || '') + '</td>' + ctrl + '</tr>';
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
    const userBranch = currentUser && currentUser.branch && currentUser.branch !== 'الكل' ? currentUser.branch : null;
    const lastOil = {}, maxKm = {};
    records.forEach(r => {
        if (userBranch && r.branch !== userBranch) return;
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
    const lines = records.map(r => [r.date, r.car, r.plate, r.type, r.branch, r.km, r.desc, r.oil, r.parts, r.labor, ((+r.oil||0) + (+r.parts||0) + (+r.labor||0))].map(v => '"' + v + '"').join(","));
    const csv = "\uFEFF" + [header, ...lines].join("\n");
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8;' })); a.download = 'swat.csv'; a.click();
}

if (sessionStorage.getItem('swat_user')) { currentUser = JSON.parse(sessionStorage.getItem('swat_user')); startApp(); syncOnline(); }
