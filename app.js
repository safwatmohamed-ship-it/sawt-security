var p1 = "https://" + "script" + "." + "google" + "." + "com";
var p2 = "/macros" + "/s/";
var p3 = "AKfycbzhvcvXHO78nrc37EfYbX4BPWLVtsbIW6Oyzrqw-V20Pkt5k8gT9pTw0dNi3KXBrTkavQ/exec";
var API_URL = p1 + p2 + p3;

let carsDB = {}, records = [], currentUser = null;
let branchesDB = ["القاهرة ATM","القاهرة نقل اموال","المنصورة ATM","المنصورة نقل اموال","اسكندرية ATM","اسكندرية نقل اموال","اسيوط ATM","اسيوط نقل اموال","المعادي ATM","المعادي نقل اموال","المنيا ATM","المنيا نقل اموال","قنا ATM","قنا نقل اموال","الغردقة ATM","الغردقة نقل اموال","السويس ATM","السويس نقل اموال","اكتوبر"];
let usersDB = [{ username: "admin", password: "123456", name: "مدير الأسطول", role: "admin", branch: "الكل" }];

function normalizeDate(d) {
    if (!d) return "";
    let s = String(d).trim();
    if (/^\d{4}-\d{2}-\d{2}/.test(s)) return s.substring(0, 10);
    if (s.includes('/')) {
        let parts = s.split(' ')[0].split('/');
        if (parts.length === 3) {
            if (parts[2].length === 4) {
                let p0 = parseInt(parts[0], 10), p1 = parseInt(parts[1], 10);
                let m = p0 > 12 ? p1 : (p1 > 12 ? p0 : p1);
                let day = p0 > 12 ? p0 : (p1 > 12 ? p1 : p0);
                return parts[2] + '-' + String(m).padStart(2, '0') + '-' + String(day).padStart(2, '0');
            }
            if (parts[0].length === 4) {
                return parts[0] + '-' + String(parts[1]).padStart(2, '0') + '-' + String(parts[2]).padStart(2, '0');
            }
        }
    }
    let dt = new Date(s);
    if (!isNaN(dt.getTime())) {
        return dt.getFullYear() + '-' + String(dt.getMonth() + 1).padStart(2, '0') + '-' + String(dt.getDate()).padStart(2, '0');
    }
    return s;
}

function getLocalUsers() {
    try { return JSON.parse(localStorage.getItem('swat_local_users') || '[]'); } catch(e) { return []; }
}
function saveLocalUsers(list) {
    try { localStorage.setItem('swat_local_users', JSON.stringify(list)); } catch(e) {}
}
function getDeletedUsers() {
    try { return JSON.parse(localStorage.getItem('swat_deleted_users') || '[]'); } catch(e) { return []; }
}
function addDeletedUser(u) {
    let del = getDeletedUsers();
    if (!del.includes(u)) { del.push(u); localStorage.setItem('swat_deleted_users', JSON.stringify(del)); }
}

function getLocalCars() {
    try { return JSON.parse(localStorage.getItem('swat_local_cars') || '{}'); } catch(e) { return {}; }
}
function saveLocalCar(code, carObj) {
    let lc = getLocalCars();
    lc[code] = carObj;
    try { localStorage.setItem('swat_local_cars', JSON.stringify(lc)); } catch(e) {}
}
function getDeletedCars() {
    try { return JSON.parse(localStorage.getItem('swat_deleted_cars') || '[]'); } catch(e) { return []; }
}
function addDeletedCar(code) {
    let del = getDeletedCars();
    if (!del.includes(code)) { del.push(code); localStorage.setItem('swat_deleted_cars', JSON.stringify(del)); }
}

function getUserAllowedBranches(user) {
    if (!user || !user.branch || user.branch === 'الكل') return null;
    if (Array.isArray(user.branch)) return user.branch;
    return String(user.branch).split(',').map(s => s.trim()).filter(Boolean);
}

function normalizeUserObj(raw) {
    if (!raw) return null;
    const uname = String(raw.username || raw.user || raw['اسم المستخدم'] || '').trim();
    const pass = String(raw.password || raw.pass || raw['كلمة المرور'] || '').trim();
    const name = String(raw.name || raw['الاسم'] || uname).trim();
    const role = String(raw.role || raw['الصلاحية'] || 'user').trim();
    const branch = raw.branch || raw['الفرع'] || 'الكل';
    if (!uname) return null;
    return { username: uname, password: pass, name: name, role: role, branch: branch };
}

function mergeUsers(serverUsers) {
    const deleted = getDeletedUsers().map(x => x.toLowerCase());
    const map = {};
    map['admin'] = { username: "admin", password: "123456", name: "مدير الأسطول", role: "admin", branch: "الكل" };
    if (Array.isArray(serverUsers)) {
        serverUsers.forEach(raw => {
            const u = normalizeUserObj(raw);
            if (u && !deleted.includes(u.username.toLowerCase())) {
                map[u.username.toLowerCase()] = u;
            }
        });
    }
    getLocalUsers().forEach(raw => {
        const u = normalizeUserObj(raw);
        if (u && !deleted.includes(u.username.toLowerCase())) {
            map[u.username.toLowerCase()] = u;
        }
    });
    const localPass = localStorage.getItem('swat_admin_pass');
    if (localPass && map['admin']) map['admin'].password = localPass;
    usersDB = Object.values(map);
}

async function doLogin() {
    const u = document.getElementById('login-user').value.trim().toLowerCase();
    const p = document.getElementById('login-pass').value.trim();
    const msg = document.getElementById('login-msg');
    mergeUsers([]);
    const quickFound = usersDB.find(x => x.username.toLowerCase() === u && x.password === p);
    if (quickFound) {
        currentUser = quickFound;
        sessionStorage.setItem('swat_user', JSON.stringify(quickFound));
        startApp();
        syncOnline();
        return;
    }
    msg.innerText = "جاري التحقق من السيرفر...";
    await syncOnline();
    const found = usersDB.find(x => x.username.toLowerCase() === u && x.password === p);
    if (found) {
        currentUser = found;
        sessionStorage.setItem('swat_user', JSON.stringify(found));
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
        if (data.records) {
            records = data.records.map(r => {
                r.date = normalizeDate(r.date);
                return r;
            });
        }
        const deletedCars = getDeletedCars();
        const localCars = getLocalCars();
        if (data.extraCars) {
            Object.keys(data.extraCars).forEach(code => {
                if (deletedCars.includes(String(code))) return;
                const sc = data.extraCars[code];
                const lc = localCars[code];
                carsDB[code] = {
                    plate: sc.plate || (lc && lc.plate) || '',
                    branch: sc.branch || (lc && lc.branch) || '',
                    type: sc.type || sc.model || sc.carType || (lc && lc.type) || '',
                    year: sc.year || (lc && lc.year) || '',
                    chassis: sc.chassis || (lc && lc.chassis) || '',
                    motor: sc.motor || (lc && lc.motor) || ''
                };
            });
        }
        Object.keys(localCars).forEach(code => {
            if (deletedCars.includes(String(code))) return;
            if (!carsDB[code]) {
                carsDB[code] = localCars[code];
            } else if (!carsDB[code].type && localCars[code].type) {
                carsDB[code].type = localCars[code].type;
            }
        });
        if (data.extraBranches) {
            data.extraBranches.forEach(b => { if (!branchesDB.includes(b)) branchesDB.push(b); });
        }
        mergeUsers(data.users || []);
        if (st) st.innerText = "متصل أونلاين ✓ (" + Object.keys(carsDB).length + " سيارة)";
        updateBranchesUI(); renderTable(); renderCarsDirectory(); renderUsersTable(); checkOilAlerts();
    } catch (e) {
        mergeUsers([]);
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
    const rm = document.getElementById('report-month');
    if (rm && !rm.value) {
        const now = new Date();
        rm.value = now.getFullYear() + '-' + String(now.getMonth() + 1).padStart(2, '0');
    }
    const isAdmin = currentUser && currentUser.role === 'admin';
    const allowed = getUserAllowedBranches(currentUser);
    const bLabel = allowed ? ' — ' + allowed.join('، ') : '';
    document.getElementById('user-badge').innerText = currentUser.name + bLabel;
    document.querySelectorAll('.admin-only').forEach(el => el.style.display = isAdmin ? 'inline-block' : 'none');
    updateBranchesUI(); renderTable(); renderCarsDirectory(); renderUsersTable();
}

function logout() { sessionStorage.removeItem('swat_user'); location.reload(); }

function openPanel(id) {
    ['add-form','cars-list-panel','add-car-form','add-branch-form','users-panel','monthly-report-panel','change-pass-panel'].forEach(p => {
        const el = document.getElementById(p);
        if (el) el.style.display = (p === id && el.style.display !== 'block') ? 'block' : 'none';
    });
    if (id === 'monthly-report-panel') renderMonthlyReport();
    if (id === 'users-panel') renderUsersTable();
}

function openAddCarPanel() {
    document.getElementById('form-car').reset();
    document.getElementById('edit-car-old-code').value = "";
    document.getElementById('car-form-title').innerText = "إضافة سيارة جديدة";
    openPanel('add-car-form');
}

function closePanels() {
    ['add-form','cars-list-panel','add-car-form','add-branch-form','users-panel','monthly-report-panel','change-pass-panel'].forEach(p => {
        const el = document.getElementById(p);
        if (el) el.style.display = 'none';
    });
    const fm = document.getElementById('form-maint'); if (fm) fm.reset();
    const fc = document.getElementById('form-car'); if (fc) fc.reset();
    const dt = document.getElementById('in-date'); if (dt) dt.valueAsDate = new Date();
    const ed = document.getElementById('edit-record-id'); if (ed) ed.value = "";
    const ec = document.getElementById('edit-car-old-code'); if (ec) ec.value = "";
}

function updateBranchesUI() {
    const allowed = getUserAllowedBranches(currentUser);
    const listToUse = allowed ? allowed : branchesDB;
    const opts = listToUse.map(b => '<option value="' + b + '">' + b + '</option>').join('');
    document.querySelectorAll('.branch-select').forEach(s => s.innerHTML = opts);
    const fb = document.getElementById('filter-branch');
    if (fb) fb.innerHTML = (allowed && allowed.length === 1) ? opts : '<option value="">كل الفروع المسموحة</option>' + opts;
    
    const ubl = document.getElementById('u-branches-list');
    if (ubl) {
        ubl.innerHTML = '<label style="font-weight:bold; color:#1e3a8a;"><input type="checkbox" value="الكل" onchange="toggleAllUserBranches(this)"> كل الفروع (صلاحية شاملة)</label>' +
            branchesDB.map(b => '<label><input type="checkbox" class="u-branch-cb" value="' + b + '"> ' + b + '</label>').join('');
    }
}

function toggleAllUserBranches(allCb) {
    document.querySelectorAll('.u-branch-cb').forEach(cb => {
        cb.checked = false;
        cb.disabled = allCb.checked;
    });
}

document.getElementById('in-car')?.addEventListener('input', function() {
    const c = carsDB[this.value.trim()];
    document.getElementById('in-plate').value = c ? c.plate : 'غير مسجل';
    document.getElementById('in-model').value = c ? ((c.type || '') + (c.year ? ' (' + c.year + ')' : '')) : 'غير مسجل';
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
    const allowed = getUserAllowedBranches(currentUser);
    if (allowed && !allowed.includes(selectedBranch)) {
        alert('غير مسموح لك بتسجيل صيانة لفرع خارج صلاحياتك!'); return;
    }
    const rec = {
        id: editId || Date.now(), car: code, plate: c.plate, type: c.type || '-', branch: selectedBranch,
        date: normalizeDate(document.getElementById('in-date').value), oil: +document.getElementById('in-oil').value || 0,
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
    document.getElementById('in-date').value = normalizeDate(r.date);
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

function printWorkOrder(id) {
    const r = records.find(x => String(x.id) === String(id));
    if (!r) return;
    const total = (+r.oil || 0) + (+r.parts || 0) + (+r.labor || 0);
    const w = window.open('', '_blank', 'width=800,height=700');
    w.document.write('<html lang="ar" dir="rtl"><head><title>إذن صيانة - ' + r.car + '</title><style>body{font-family:Tahoma,sans-serif;padding:30px;color:#1e293b}table{width:100%;border-collapse:collapse;margin-top:20px}th,td{border:1px solid #94a3b8;padding:10px;text-align:right}th{background:#f1f5f9}.header{display:flex;justify-content:space-between;align-items:center;border-bottom:3px solid #1e3a8a;padding-bottom:15px}.sigs{display:flex;justify-content:space-between;margin-top:60px;text-align:center}</style></head><body>');
    w.document.write('<div class="header"><div><h2 style="margin:0;color:#1e3a8a">شركة سوات للأمن والحراسة ونقل الأموال</h2><p style="margin:5px 0 0">إذن صيانة وتشغيل سيارة</p></div><img src="logo.png" style="height:65px" onerror="this.style.display=\'none\'"></div>');
    w.document.write('<table><tr><th>رقم الإذن</th><td>' + r.id + '</td><th>تاريخ الصيانة</th><td>' + r.date + '</td></tr><tr><th>كود السيارة</th><td><b>' + r.car + '</b></td><th>رقم اللوحة</th><td><b>' + r.plate + '</b></td></tr><tr><th>النوع والموديل</th><td>' + r.type + '</td><th>الفرع التابع له</th><td>' + r.branch + '</td></tr><tr><th>قراءة العداد</th><td>' + r.km + ' كم</td><th>مسؤول التسجيل</th><td>' + (r.by || '-') + '</td></tr></table>');
    w.document.write('<h3>بيان الأعمال والتكلفة</h3><table><thead><tr><th>بيان الصيانة والأعمال المنفذة</th><th>الزيوت والفلاتر</th><th>قطع الغيار</th><th>المصنعية</th><th>الإجمالي</th></tr></thead><tbody><tr><td>' + r.desc + '</td><td>' + r.oil + ' ج.م</td><td>' + r.parts + ' ج.م</td><td>' + r.labor + ' ج.م</td><td><b>' + total + ' ج.م</b></td></tr></tbody></table>');
    w.document.write('<div class="sigs"><div><b>توقيع السائق / المستلم</b><br><br>.........................</div><div><b>اعتماد مشرف الصيانة</b><br><br>.........................</div><div><b>اعتماد مدير الأسطول</b><br><br>.........................</div></div>');
    w.document.write('<script>window.onload=function(){window.print();}</script></body></html>');
    w.document.close();
}

function renderMonthlyReport() {
    const m = document.getElementById('report-month').value;
    const container = document.getElementById('monthly-report-content');
    if (!m || !container) return;
    const allowed = getUserAllowedBranches(currentUser);
    const filtered = records.filter(r => {
        const dNorm = normalizeDate(r.date);
        return dNorm.startsWith(m) && (!allowed || allowed.includes(r.branch));
    });
    const byBranch = {};
    let gOil = 0, gParts = 0, gLabor = 0, gCount = 0;
    filtered.forEach(r => {
        const b = r.branch || 'غير محدد';
        if (!byBranch[b]) byBranch[b] = { count: 0, oil: 0, parts: 0, labor: 0 };
        byBranch[b].count++;
        byBranch[b].oil += (+r.oil || 0);
        byBranch[b].parts += (+r.parts || 0);
        byBranch[b].labor += (+r.labor || 0);
        gCount++; gOil += (+r.oil || 0); gParts += (+r.parts || 0); gLabor += (+r.labor || 0);
    });
    if (gCount === 0) {
        container.innerHTML = '<div style="padding:15px; background:#fefce8; border:1px solid #facc15; border-radius:8px; color:#854d0e;">لا توجد حركات صيانة مسجلة في شهر <b>' + m + '</b>. (تأكد من اختيار الشهر الصحيح الذي سُجلت فيه الحركات في الجدول).</div>';
        return;
    }
    let html = '<table><thead><tr><th>الفرع</th><th>عدد الحركات</th><th>زيوت وفلاتر</th><th>قطع غيار</th><th>مصنعية</th><th>إجمالي الفرع</th></tr></thead><tbody>';
    Object.keys(byBranch).forEach(b => {
        const x = byBranch[b];
        html += '<tr><td><b>' + b + '</b></td><td>' + x.count + '</td><td>' + x.oil + ' ج.م</td><td>' + x.parts + ' ج.م</td><td>' + x.labor + ' ج.م</td><td><b>' + (x.oil + x.parts + x.labor) + ' ج.م</b></td></tr>';
    });
    html += '<tr style="background:#e2e8f0;font-weight:bold"><td>الإجمالي العام للشهر (' + m + ')</td><td>' + gCount + '</td><td>' + gOil + ' ج.م</td><td>' + gParts + ' ج.م</td><td>' + gLabor + ' ج.م</td><td>' + (gOil + gParts + gLabor) + ' ج.م</td></tr></tbody></table>';
    
    html += '<h4 style="margin:18px 0 8px;">تفاصيل حركات شهر ' + m + ' (' + gCount + ' حركة):</h4>';
    html += '<table><thead><tr><th>التاريخ</th><th>الكود</th><th>اللوحة</th><th>الفرع</th><th>البيان</th><th>زيوت</th><th>قطع غيار</th><th>مصنعية</th><th>الإجمالي</th></tr></thead><tbody>';
    filtered.forEach(r => {
        const tot = (+r.oil || 0) + (+r.parts || 0) + (+r.labor || 0);
        html += '<tr><td>' + normalizeDate(r.date) + '</td><td>' + r.car + '</td><td>' + r.plate + '</td><td>' + r.branch + '</td><td>' + r.desc + '</td><td>' + r.oil + '</td><td>' + r.parts + '</td><td>' + r.labor + '</td><td><b>' + tot + ' ج.م</b></td></tr>';
    });
    html += '</tbody></table>';
    container.innerHTML = html;
}

function printMonthlyReport() {
    const m = document.getElementById('report-month').value;
    const content = document.getElementById('monthly-report-content').innerHTML;
    const w = window.open('', '_blank', 'width=900,height=700');
    w.document.write('<html lang="ar" dir="rtl"><head><title>تقرير صيانة شهر ' + m + '</title><style>body{font-family:Tahoma,sans-serif;padding:25px}table{width:100%;border-collapse:collapse;margin-top:15px}th,td{border:1px solid #94a3b8;padding:8px;text-align:right;font-size:13px}th{background:#f1f5f9}</style></head><body><h2>شركة سوات — تقرير الصيانة الشهري (' + m + ')</h2>' + content + '<script>window.onload=function(){window.print();}</script></body></html>');
    w.document.close();
}

document.getElementById('form-change-pass')?.addEventListener('submit', function(e) {
    e.preventDefault();
    const oldP = document.getElementById('cp-old').value.trim();
    const newP = document.getElementById('cp-new').value.trim();
    const confP = document.getElementById('cp-confirm').value.trim();
    if (oldP !== String(currentUser.password).trim()) { alert('كلمة المرور الحالية غير صحيحة!'); return; }
    if (newP !== confP) { alert('كلمة المرور الجديدة وتأكيدها غير متطابقين!'); return; }
    currentUser.password = newP;
    sessionStorage.setItem('swat_user', JSON.stringify(currentUser));
    if (currentUser.username === 'admin') {
        localStorage.setItem('swat_admin_pass', newP);
    } else {
        let lu = getLocalUsers().filter(u => u.username.toLowerCase() !== currentUser.username.toLowerCase());
        lu.push(currentUser);
        saveLocalUsers(lu);
    }
    const idx = usersDB.findIndex(u => u.username.toLowerCase() === currentUser.username.toLowerCase());
    if (idx > -1) usersDB[idx].password = newP;
    sendToServer({ action: "change_password", username: currentUser.username, password: newP });
    alert('تم تحديث كلمة المرور بنجاح!');
    this.reset();
    closePanels();
});

document.getElementById('form-car')?.addEventListener('submit', function(e) {
    e.preventDefault();
    const oldCode = document.getElementById('edit-car-old-code').value.trim();
    const code = document.getElementById('new-car-code').value.trim();
    const car = {
        plate: document.getElementById('new-car-plate').value, branch: document.getElementById('new-car-branch').value,
        type: document.getElementById('new-car-type').value, year: document.getElementById('new-car-year').value,
        chassis: document.getElementById('new-car-chassis').value, motor: document.getElementById('new-car-motor').value
    };
    if (oldCode && oldCode !== code) {
        delete carsDB[oldCode];
        addDeletedCar(oldCode);
        sendToServer({ action: "delete_car", code: oldCode });
    }
    carsDB[code] = car;
    saveLocalCar(code, car);
    sendToServer({ action: "add_car", code: code, car: car });
    closePanels(); renderCarsDirectory();
});

function startEditCar(code) {
    const c = carsDB[code];
    if (!c) return;
    document.getElementById('add-car-form').style.display = 'block';
    document.getElementById('car-form-title').innerText = "تعديل بيانات السيارة (" + code + ")";
    document.getElementById('edit-car-old-code').value = code;
    document.getElementById('new-car-code').value = code;
    document.getElementById('new-car-plate').value = c.plate || '';
    document.getElementById('new-car-branch').value = c.branch || '';
    document.getElementById('new-car-type').value = c.type || '';
    document.getElementById('new-car-year').value = c.year || '';
    document.getElementById('new-car-chassis').value = c.chassis || '';
    document.getElementById('new-car-motor').value = c.motor || '';
    window.scrollTo({ top: 0, behavior: 'smooth' });
}

function deleteCar(code) {
    if (confirm('هل أنت متأكد من حذف السيارة كود (' + code + ') نهائياً من الدليل؟')) {
        delete carsDB[code];
        addDeletedCar(String(code));
        let lc = getLocalCars(); delete lc[code]; localStorage.setItem('swat_local_cars', JSON.stringify(lc));
        renderCarsDirectory();
        sendToServer({ action: "delete_car", code: code });
    }
}

document.getElementById('form-branch')?.addEventListener('submit', function(e) {
    e.preventDefault();
    const b = document.getElementById('new-branch-name').value.trim();
    if (!branchesDB.includes(b)) { branchesDB.push(b); updateBranchesUI(); sendToServer({ action: "add_branch", branch: b }); }
    closePanels();
});

document.getElementById('form-user')?.addEventListener('submit', function(e) {
    e.preventDefault();
    const allCb = document.querySelector('#u-branches-list input[value="الكل"]');
    let chosenBranches = "الكل";
    if (!allCb || !allCb.checked) {
        const checked = [...document.querySelectorAll('.u-branch-cb:checked')].map(cb => cb.value);
        if (checked.length === 0) { alert('يرجى اختيار فرع واحد على الأقل للموظف!'); return; }
        chosenBranches = checked.join(', ');
    }
    const uname = document.getElementById('u-user').value.trim();
    if (!uname) return;
    const u = {
        name: document.getElementById('u-name').value.trim(),
        username: uname,
        password: document.getElementById('u-pass').value.trim(),
        role: document.getElementById('u-role').value,
        branch: chosenBranches
    };
    let del = getDeletedUsers().filter(x => x.toLowerCase() !== uname.toLowerCase());
    localStorage.setItem('swat_deleted_users', JSON.stringify(del));
    
    let lu = getLocalUsers().filter(x => x.username.toLowerCase() !== uname.toLowerCase());
    lu.push(u);
    saveLocalUsers(lu);

    const existingIdx = usersDB.findIndex(x => x.username.toLowerCase() === uname.toLowerCase());
    if (existingIdx > -1) usersDB[existingIdx] = u;
    else usersDB.push(u);

    renderUsersTable();
    sendToServer({ action: "add_user", user: u });
    this.reset();
    document.querySelectorAll('.u-branch-cb').forEach(cb => cb.disabled = false);
});

function deleteUser(username) {
    if (!username || username.toLowerCase() === 'admin') return;
    if (confirm('هل أنت متأكد من حذف الموظف (' + username + ') نهائياً؟')) {
        addDeletedUser(username);
        let lu = getLocalUsers().filter(u => u.username.toLowerCase() !== username.toLowerCase());
        saveLocalUsers(lu);
        usersDB = usersDB.filter(u => u.username.toLowerCase() !== username.toLowerCase());
        renderUsersTable();
        sendToServer({ action: "delete_user", username: username });
    }
}

function renderUsersTable() {
    const ub = document.getElementById('users-body'); if (!ub) return;
    ub.innerHTML = usersDB.map(u => {
        const isMainAdmin = String(u.username).trim().toLowerCase() === 'admin';
        const btn = !isMainAdmin
            ? '<button type="button" class="btn btn-danger" onclick="deleteUser(\'' + String(u.username).replace(/'/g, '') + '\')">حذف</button>'
            : '<span style="color:#64748b;font-size:0.8rem;">مدير رئيسي</span>';
        const bText = Array.isArray(u.branch) ? u.branch.join('، ') : u.branch;
        return '<tr><td>' + u.name + '</td><td><b>' + u.username + '</b></td><td>' + u.password + '</td><td>' + (u.role === 'admin' ? 'مدير' : 'موظف') + '</td><td>' + bText + '</td><td>' + btn + '</td></tr>';
    }).join('');
}

function renderCarsDirectory() {
    const q = (document.getElementById('car-dir-search')?.value || '').toLowerCase();
    const cb = document.getElementById('cars-dir-body'); if (!cb) return;
    const isAdmin = currentUser && currentUser.role === 'admin';
    const allowed = getUserAllowedBranches(currentUser);
    cb.innerHTML = Object.keys(carsDB)
        .filter(k => (!allowed || allowed.includes(carsDB[k].branch)) && (k.includes(q) || (carsDB[k].plate && carsDB[k].plate.toLowerCase().includes(q))))
        .map(k => {
            const ctrl = isAdmin ? '<td><button type="button" class="btn btn-edit" onclick="startEditCar(\'' + k + '\')">تعديل</button> <button type="button" class="btn btn-danger" onclick="deleteCar(\'' + k + '\')">حذف</button></td>' : '';
            return '<tr><td><b>' + k + '</b></td><td>' + (carsDB[k].plate || '') + '</td><td>' + (carsDB[k].branch || '') + '</td><td>' + (carsDB[k].type || '') + '</td><td>' + (carsDB[k].year || '') + '</td><td>' + (carsDB[k].chassis || '') + '</td><td>' + (carsDB[k].motor || '') + '</td>' + ctrl + '</tr>';
        })
        .join('');
}

function renderTable() {
    const s = (document.getElementById('filter-search')?.value || '').toLowerCase();
    const b = document.getElementById('filter-branch')?.value || '';
    const f = document.getElementById('filter-from')?.value || '';
    const t = document.getElementById('filter-to')?.value || '';
    const isAdmin = currentUser && currentUser.role === 'admin';
    const allowed = getUserAllowedBranches(currentUser);
    let o = 0, p = 0, l = 0;

    const rows = records.filter(r => {
        const dNorm = normalizeDate(r.date);
        return (!allowed || allowed.includes(r.branch)) && (!b || r.branch === b) && (!f || dNorm >= f) && (!t || dNorm <= t) &&
        (String(r.car).toLowerCase().includes(s) || (r.plate && r.plate.toLowerCase().includes(s)) || (r.desc && r.desc.toLowerCase().includes(s)));
    });

    const rb = document.getElementById('records-body');
    if (rb) {
        rb.innerHTML = rows.map(r => {
            o += (+r.oil || 0); p += (+r.parts || 0); l += (+r.labor || 0);
            const printBtn = '<button type="button" class="btn btn-print" onclick="printWorkOrder(\'' + r.id + '\')">إذن</button>';
            const adminBtns = isAdmin ? ' <button type="button" class="btn btn-edit" onclick="startEditRecord(\'' + r.id + '\')">تعديل</button> <button type="button" class="btn btn-danger" onclick="deleteRecord(\'' + r.id + '\')">حذف</button>' : '';
            return '<tr><td>' + normalizeDate(r.date) + '</td><td><span class="badge">' + r.car + '</span></td><td>' + r.plate + '</td><td>' + (r.type || '-') + '</td><td>' + r.branch + '</td><td>' + r.km + '</td><td>' + r.desc + '</td><td>' + r.oil + '</td><td>' + r.parts + '</td><td>' + r.labor + '</td><td><b>' + ((+r.oil||0) + (+r.parts||0) + (+r.labor||0)) + '</b></td><td>' + (r.by || '') + '</td><td style="white-space:nowrap;">' + printBtn + adminBtns + '</td></tr>';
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
    const allowed = getUserAllowedBranches(currentUser);
    const lastOil = {}, maxKm = {};
    records.forEach(r => {
        if (allowed && !allowed.includes(r.branch)) return;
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
    const lines = records.map(r => [normalizeDate(r.date), r.car, r.plate, r.type, r.branch, r.km, r.desc, r.oil, r.parts, r.labor, ((+r.oil||0) + (+r.parts||0) + (+r.labor||0))].map(v => '"' + v + '"').join(","));
    const csv = "\uFEFF" + [header, ...lines].join("\n");
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8;' })); a.download = 'swat.csv'; a.click();
}

if (sessionStorage.getItem('swat_user')) { currentUser = JSON.parse(sessionStorage.getItem('swat_user')); startApp(); syncOnline(); }
