var p1 = "https://" + "script" + "." + "google" + "." + "com";
var p2 = "/macros" + "/s/";
var p3 = "AKfycbzhvcvXHO78nrc37EfYbX4BPWLVtsbIW6Oyzrqw-V20Pkt5k8gT9pTw0dNi3KXBrTkavQ/exec";
var API_URL = p1 + p2 + p3;

let carsDB = {}, records = [], currentUser = null;
let branchesDB = ["القاهرة ATM","القاهرة نقل اموال","المنصورة ATM","المنصورة نقل اموال","اسكندرية ATM","اسكندرية نقل اموال","اسيوط ATM","اسيوط نقل اموال","المعادي ATM","المعادي نقل اموال","المنيا ATM","المنيا نقل اموال","قنا ATM","قنا نقل اموال","الغردقة ATM","الغردقة نقل اموال","السويس ATM","السويس نقل اموال","اكتوبر"];
let usersDB = [{ username: "admin", password: "123456", name: "مدير الأسطول", role: "admin", branch: "الكل" }];

function getLocalJSON(k, def) { try { return JSON.parse(localStorage.getItem(k)) || def; } catch(e) { return def; } }
function setLocalJSON(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch(e) {} }

function normalizeDate(d) {
    if (!d) return "";
    let s = String(d).trim();
    if (s.includes('T')) s = s.split('T')[0];
    if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return s;
    const m1 = s.match(/^(\d{1,2})[\/-](\d{1,2})[\/-](\d{4})$/);
    if (m1) return m1[3] + '-' + m1[2].padStart(2,'0') + '-' + m1[1].padStart(2,'0');
    const dt = new Date(s);
    if (!isNaN(dt.getTime())) {
        const y = dt.getFullYear(), m = String(dt.getMonth()+1).padStart(2,'0'), day = String(dt.getDate()).padStart(2,'0');
        return y + '-' + m + '-' + day;
    }
    return s;
}

function normalizeCarObj(raw) {
    if (!raw) return {};
    return {
        plate: raw.plate || raw.Plate || raw['اللوحة'] || '',
        branch: raw.branch || raw.Branch || raw['الفرع'] || '',
        type: raw.type || raw.Type || raw.model || raw.Model || raw.carType || raw['النوع'] || '',
        year: raw.year || raw.Year || raw['الموديل'] || '',
        chassis: raw.chassis || raw.Chassis || raw['الشاسيه'] || '',
        motor: raw.motor || raw.Motor || raw['الموتور'] || ''
    };
}

function getAllUsers() {
    const localUsers = getLocalJSON('swat_users_backup', []);
    const deletedUsers = getLocalJSON('swat_deleted_users', []);
    const map = {};
    usersDB.forEach(u => {
        const uname = String(u.username || u.user || u.name || '').trim();
        if (uname && !deletedUsers.includes(uname.toLowerCase())) {
            map[uname.toLowerCase()] = {
                name: u.name || uname,
                username: uname,
                password: String(u.password || u.pass || '').trim(),
                role: u.role || 'user',
                branch: u.branch || 'الكل'
            };
        }
    });
    localUsers.forEach(u => {
        const uname = String(u.username || '').trim();
        if (uname && !deletedUsers.includes(uname.toLowerCase())) {
            map[uname.toLowerCase()] = u;
        }
    });
    if (!map['admin']) {
        map['admin'] = { username: "admin", password: "123456", name: "مدير الأسطول", role: "admin", branch: "الكل" };
    }
    return Object.values(map);
}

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

async function doLogin() {
    const u = document.getElementById('login-user').value.trim().toLowerCase();
    const p = document.getElementById('login-pass').value.trim();
    const msg = document.getElementById('login-msg');
    msg.innerText = "جاري التحقق...";
    await syncOnline();
    const all = getAllUsers();
    const found = all.find(x => String(x.username).trim().toLowerCase() === u && String(x.password).trim() === p);
    if (found) {
        currentUser = found;
        sessionStorage.setItem('swat_user', JSON.stringify(found));
        msg.innerText = "";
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
        const deletedRecs = getLocalJSON('swat_deleted_records', []);
        if (data.records) {
            records = data.records
                .filter(r => !deletedRecs.includes(String(r.id)))
                .map(r => Object.assign({}, r, { date: normalizeDate(r.date) }));
        }
        const localCars = getLocalJSON('swat_cars_backup', {});
        const deletedCars = getLocalJSON('swat_deleted_cars', []);
        if (data.extraCars) {
            Object.keys(data.extraCars).forEach(k => {
                if (!deletedCars.includes(String(k))) {
                    const norm = normalizeCarObj(data.extraCars[k]);
                    if (localCars[k]) {
                        carsDB[k] = Object.assign({}, norm, localCars[k], { type: localCars[k].type || norm.type });
                    } else {
                        carsDB[k] = norm;
                    }
                }
            });
        }
        Object.keys(localCars).forEach(k => {
            if (!deletedCars.includes(String(k))) {
                carsDB[k] = Object.assign({}, carsDB[k] || {}, localCars[k]);
            }
        });
        if (data.extraBranches) data.extraBranches.forEach(b => { if (!branchesDB.includes(b)) branchesDB.push(b); });
        if (data.users && data.users.length) usersDB = data.users;
        if (st) st.innerText = "متصل أونلاين ✓ (" + Object.keys(carsDB).length + " سيارة)";
        updateBranchesUI(); renderTable(); renderCarsDirectory(); renderUsersTable(); checkOilAlerts();
    } catch (e) { if (st) st.innerText = "خطأ في الاتصال بالسيرفر"; }
}

async function sendToServer(payload) {
    await fetch(API_URL, { method: "POST", mode: "no-cors", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
    setTimeout(syncOnline, 1800);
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
    const bLabel = allowed ? ' — ' + allowed.join(' / ') : '';
    document.getElementById('user-badge').innerText = currentUser.name + bLabel;
    document.querySelectorAll('.admin-only').forEach(el => {
        el.style.display = isAdmin ? (el.tagName === 'TH' || el.tagName === 'TD' ? 'table-cell' : 'inline-block') : 'none';
    });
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
    if (id === 'cars-list-panel') renderCarsDirectory();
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
    const visibleBranches = allowed || branchesDB;
    const opts = visibleBranches.map(b => '<option value="' + b + '">' + b + '</option>').join('');
    document.querySelectorAll('.branch-select').forEach(s => s.innerHTML = opts);
    const fb = document.getElementById('filter-branch');
    if (fb) fb.innerHTML = (allowed && allowed.length === 1) ? opts : '<option value="">كل الفروع المسموحة</option>' + opts;
    
    const ubl = document.getElementById('u-branches-list');
    if (ubl) {
        ubl.innerHTML = '<label><input type="checkbox" value="الكل" onchange="toggleAllBranches(this)"> <b>كل الفروع</b></label>' +
            branchesDB.map(b => '<label><input type="checkbox" name="u-br-chk" value="' + b + '"> ' + b + '</label>').join('');
    }
}

function toggleAllBranches(cb) {
    document.querySelectorAll('input[name="u-br-chk"]').forEach(x => { x.checked = false; x.disabled = cb.checked; });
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
    if (!isBranchAllowed(currentUser, selectedBranch)) {
        alert('غير مسموح لك بتسجيل صيانة لهذا الفرع!'); return;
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
        const del = getLocalJSON('swat_deleted_records', []);
        del.push(String(id));
        setLocalJSON('swat_deleted_records', del);
        records = records.filter(r => String(r.id) !== String(id));
        renderTable(); checkOilAlerts(); sendToServer({ action: "delete_record", id: id });
    }
}

document.getElementById('form-car')?.addEventListener('submit', function(e) {
    e.preventDefault();
    const oldCode = document.getElementById('edit-car-old-code').value.trim();
    const code = document.getElementById('new-car-code').value.trim();
    const car = {
        plate: document.getElementById('new-car-plate').value.trim(),
        branch: document.getElementById('new-car-branch').value,
        type: document.getElementById('new-car-type').value.trim(),
        year: document.getElementById('new-car-year').value.trim(),
        chassis: document.getElementById('new-car-chassis').value.trim(),
        motor: document.getElementById('new-car-motor').value.trim()
    };
    const localCars = getLocalJSON('swat_cars_backup', {});
    if (oldCode && oldCode !== code) {
        delete carsDB[oldCode];
        delete localCars[oldCode];
        sendToServer({ action: "delete_car", code: oldCode });
    }
    carsDB[code] = car;
    localCars[code] = car;
    setLocalJSON('swat_cars_backup', localCars);
    sendToServer({ action: "add_car", code: code, car: car });
    closePanels();
    renderCarsDirectory();
    document.getElementById('cars-list-panel').style.display = 'block';
});

function startEditCar(code) {
    const c = carsDB[code];
    if (!c) return;
    closePanels();
    document.getElementById('add-car-form').style.display = 'block';
    document.getElementById('edit-car-old-code').value = code;
    document.getElementById('new-car-code').value = code;
    document.getElementById('new-car-plate').value = c.plate || '';
    if (c.branch) document.getElementById('new-car-branch').value = c.branch;
    document.getElementById('new-car-type').value = c.type || '';
    document.getElementById('new-car-year').value = c.year || '';
    document.getElementById('new-car-chassis').value = c.chassis || '';
    document.getElementById('new-car-motor').value = c.motor || '';
    window.scrollTo({ top: 0, behavior: 'smooth' });
}

function deleteCar(code) {
    if (confirm('هل أنت متأكد من حذف السيارة كود (' + code + ') نهائياً؟')) {
        delete carsDB[code];
        const localCars = getLocalJSON('swat_cars_backup', {});
        delete localCars[code];
        setLocalJSON('swat_cars_backup', localCars);
        const delCars = getLocalJSON('swat_deleted_cars', []);
        if (!delCars.includes(String(code))) delCars.push(String(code));
        setLocalJSON('swat_deleted_cars', delCars);
        sendToServer({ action: "delete_car", code: code });
        renderCarsDirectory();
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
    const allChk = document.querySelector('#u-branches-list input[value="الكل"]');
    let selectedBranches = "الكل";
    if (!allChk || !allChk.checked) {
        const checked = [...document.querySelectorAll('input[name="u-br-chk"]:checked')].map(x => x.value);
        if (checked.length === 0) { alert('يرجى اختيار فرع واحد على الأقل للموظف!'); return; }
        selectedBranches = checked.join(', ');
    }
    const uname = document.getElementById('u-user').value.trim();
    const u = {
        name: document.getElementById('u-name').value.trim(),
        username: uname,
        password: document.getElementById('u-pass').value.trim(),
        role: document.getElementById('u-role').value,
        branch: selectedBranches
    };
    const localUsers = getLocalJSON('swat_users_backup', []);
    const idx = localUsers.findIndex(x => String(x.username).toLowerCase() === uname.toLowerCase());
    if (idx > -1) localUsers[idx] = u; else localUsers.push(u);
    setLocalJSON('swat_users_backup', localUsers);

    const delUsers = getLocalJSON('swat_deleted_users', []).filter(x => x !== uname.toLowerCase());
    setLocalJSON('swat_deleted_users', delUsers);

    const srvIdx = usersDB.findIndex(x => String(x.username || x.user || '').toLowerCase() === uname.toLowerCase());
    if (srvIdx > -1) usersDB[srvIdx] = u; else usersDB.push(u);

    renderUsersTable();
    sendToServer({ action: "add_user", user: u });
    this.reset();
    updateBranchesUI();
});

function deleteUser(username) {
    if (confirm('هل أنت متأكد من حذف هذا الموظف؟')) {
        const target = String(username).trim().toLowerCase();
        const delUsers = getLocalJSON('swat_deleted_users', []);
        if (!delUsers.includes(target)) delUsers.push(target);
        setLocalJSON('swat_deleted_users', delUsers);

        const localUsers = getLocalJSON('swat_users_backup', []).filter(u => String(u.username).trim().toLowerCase() !== target);
        setLocalJSON('swat_users_backup', localUsers);

        usersDB = usersDB.filter(u => String(u.username || u.user || '').trim().toLowerCase() !== target);
        renderUsersTable();
        sendToServer({ action: "delete_user", username: username });
    }
}

document.getElementById('form-change-pass')?.addEventListener('submit', function(e) {
    e.preventDefault();
    const oldP = document.getElementById('cp-old').value.trim();
    const newP = document.getElementById('cp-new').value.trim();
    if (oldP !== String(currentUser.password).trim()) { alert('كلمة المرور الحالية غير صحيحة!'); return; }
    currentUser.password = newP;
    sessionStorage.setItem('swat_user', JSON.stringify(currentUser));
    const localUsers = getLocalJSON('swat_users_backup', []);
    const idx = localUsers.findIndex(u => String(u.username).toLowerCase() === String(currentUser.username).toLowerCase());
    if (idx > -1) localUsers[idx].password = newP; else localUsers.push(currentUser);
    setLocalJSON('swat_users_backup', localUsers);
    sendToServer({ action: "change_password", username: currentUser.username, password: newP });
    alert('تم تغيير كلمة المرور بنجاح!');
    this.reset(); closePanels();
});

function renderUsersTable() {
    const ub = document.getElementById('users-body'); if (!ub) return;
    const all = getAllUsers();
    ub.innerHTML = all.map(u => {
        const isMainAdmin = String(u.username).trim().toLowerCase() === 'admin';
        const btn = !isMainAdmin ? '<button type="button" class="btn btn-danger" onclick="deleteUser('' + u.username + '')">حذف</button>' : '<span style="color:#64748b;">المدير الرئيسي</span>';
        return '<tr><td>' + u.name + '</td><td><b>' + u.username + '</b></td><td>' + u.password + '</td><td>' + (u.role === 'admin' ? 'مدير' : 'موظف') + '</td><td>' + u.branch + '</td><td>' + btn + '</td></tr>';
    }).join('');
}

function renderCarsDirectory() {
    const q = (document.getElementById('car-dir-search')?.value || '').toLowerCase();
    const cb = document.getElementById('cars-dir-body'); if (!cb) return;
    const isAdmin = currentUser && currentUser.role === 'admin';
    cb.innerHTML = Object.keys(carsDB)
        .filter(k => isBranchAllowed(currentUser, carsDB[k].branch) && (k.includes(q) || (carsDB[k].plate && carsDB[k].plate.toLowerCase().includes(q)) || (carsDB[k].type && carsDB[k].type.toLowerCase().includes(q))))
        .map(k => {
            const ctrl = isAdmin ? '<td><button type="button" class="btn btn-edit" onclick="startEditCar('' + k + '')">تعديل</button> <button type="button" class="btn btn-danger" onclick="deleteCar('' + k + '')">حذف</button></td>' : '';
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
    let o = 0, p = 0, l = 0;

    const rows = records.filter(r => {
        const d = normalizeDate(r.date);
        return isBranchAllowed(currentUser, r.branch) && (!b || r.branch === b) && (!f || d >= f) && (!t || d <= t) &&
        (String(r.car).toLowerCase().includes(s) || (r.plate && r.plate.toLowerCase().includes(s)) || (r.desc && r.desc.toLowerCase().includes(s)));
    });

    const rb = document.getElementById('records-body');
    if (rb) {
        rb.innerHTML = rows.map(r => {
            o += (+r.oil || 0); p += (+r.parts || 0); l += (+r.labor || 0);
            const ctrl = isAdmin ? '<td><button type="button" class="btn btn-edit" onclick="startEditRecord('' + r.id + '')">تعديل</button> <button type="button" class="btn btn-danger" onclick="deleteRecord('' + r.id + '')">حذف</button></td>' : '';
            const prn = '<td><button type="button" class="btn btn-print" onclick="printOrder('' + r.id + '')">طباعة</button></td>';
            return '<tr><td>' + normalizeDate(r.date) + '</td><td><span class="badge">' + r.car + '</span></td><td>' + r.plate + '</td><td>' + r.type + '</td><td>' + r.branch + '</td><td>' + r.km + '</td><td>' + r.desc + '</td><td>' + r.oil + '</td><td>' + r.parts + '</td><td>' + r.labor + '</td><td><b>' + ((+r.oil||0) + (+r.parts||0) + (+r.labor||0)) + '</b></td><td>' + (r.by || '') + '</td>' + prn + ctrl + '</tr>';
        }).join('');
    }

    document.getElementById('stat-total').innerText = (o + p + l) + ' ج.م';
    document.getElementById('stat-oils').innerText = o + ' ج.م';
    document.getElementById('stat-parts').innerText = p + ' ج.م';
    document.getElementById('stat-labor').innerText = l + ' ج.م';
    document.getElementById('stat-count').innerText = rows.length;
}

function getMonthlyRecords() {
    const m = document.getElementById('report-month').value;
    return records.filter(r => isBranchAllowed(currentUser, r.branch) && (!m || normalizeDate(r.date).startsWith(m)));
}

function renderMonthlyReport() {
    const m = document.getElementById('report-month').value;
    const box = document.getElementById('monthly-report-content');
    const filtered = getMonthlyRecords();
    const byBranch = {};
    let totO = 0, totP = 0, totL = 0;

    filtered.forEach(r => {
        if (!byBranch[r.branch]) byBranch[r.branch] = { count: 0, oil: 0, parts: 0, labor: 0 };
        byBranch[r.branch].count++;
        byBranch[r.branch].oil += (+r.oil || 0);
        byBranch[r.branch].parts += (+r.parts || 0);
        byBranch[r.branch].labor += (+r.labor || 0);
        totO += (+r.oil || 0); totP += (+r.parts || 0); totL += (+r.labor || 0);
    });

    const summaryRows = Object.keys(byBranch).map(b => {
        const x = byBranch[b];
        return '<tr><td><b>' + b + '</b></td><td>' + x.count + '</td><td>' + x.oil + '</td><td>' + x.parts + '</td><td>' + x.labor + '</td><td><b>' + (x.oil + x.parts + x.labor) + ' ج.م</b></td></tr>';
    }).join('');

    const detailRows = filtered.map(r => '<tr><td>' + normalizeDate(r.date) + '</td><td>' + r.car + '</td><td>' + r.plate + '</td><td>' + r.branch + '</td><td>' + r.desc + '</td><td>' + ((+r.oil||0)+(+r.parts||0)+(+r.labor||0)) + ' ج.م</td></tr>').join('');

    box.innerHTML = '<h4>ملخص تكاليف الفروع لشهر: ' + (m || 'الكل') + ' (إجمالي الحركات: ' + filtered.length + ')</h4>' +
        '<div class="table-container" style="margin-bottom:18px;"><table><thead><tr><th>الفرع</th><th>عدد الصيانات</th><th>زيوت</th><th>قطع غيار</th><th>مصنعية</th><th>الإجمالي</th></tr></thead><tbody>' +
        (summaryRows || '<tr><td colspan="6" style="text-align:center;">لا توجد حركات مسجلة في هذا الشهر</td></tr>') +
        '</tbody><tfoot><tr style="background:#f1f5f9; font-weight:bold;"><td>الإجمالي العام</td><td>' + filtered.length + '</td><td>' + totO + '</td><td>' + totP + '</td><td>' + totL + '</td><td>' + (totO + totP + totL) + ' ج.م</td></tr></tfoot></table></div>' +
        '<h4>تفاصيل حركات الشهر:</h4><div class="table-container"><table><thead><tr><th>التاريخ</th><th>الكود</th><th>اللوحة</th><th>الفرع</th><th>البيان</th><th>الإجمالي</th></tr></thead><tbody>' +
        (detailRows || '<tr><td colspan="6" style="text-align:center;">لا توجد تفاصيل</td></tr>') + '</tbody></table></div>';
}

function exportMonthlyCSV() {
    const m = document.getElementById('report-month').value || 'all';
    const filtered = getMonthlyRecords();
    if (!filtered.length) { alert('لا توجد حركات في هذا الشهر لتصديرها!'); return; }
    const header = ["التاريخ","الكود","اللوحة","النوع","الفرع","العداد","البيان","زيوت","قطع غيار","مصنعية","الإجمالي","بواسطة"].join(",");
    const lines = filtered.map(r => [normalizeDate(r.date), r.car, r.plate, r.type, r.branch, r.km, r.desc, r.oil, r.parts, r.labor, ((+r.oil||0) + (+r.parts||0) + (+r.labor||0)), (r.by || '')].map(v => '"' + v + '"').join(","));
    const csv = "\uFEFF" + [header, ...lines].join("\n");
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8;' }));
    a.download = 'swat_monthly_' + m + '.csv';
    a.click();
}

function printMonthlyReport() {
    const content = document.getElementById('monthly-report-content').innerHTML;
    const w = window.open('', '_blank');
    w.document.write('<html dir="rtl"><head><title>تقرير شهري - شركة سوات</title><style>body{font-family:Tahoma,sans-serif;padding:20px;}table{width:100%;border-collapse:collapse;margin-top:10px;}th,td{border:1px solid #cbd5e1;padding:8px;text-align:right;font-size:13px;}th{background:#f1f5f9;}</style></head><body><div style="text-align:center;margin-bottom:15px;"><img src="logo.png" onerror="this.style.display='none'" style="height:65px;"><h2>شركة سوات — تقرير صيانة الأسطول</h2></div>' + content + '<script>window.print();<\/script></body></html>');
    w.document.close();
}

function printOrder(id) {
    const r = records.find(x => String(x.id) === String(id));
    if (!r) return;
    const tot = (+r.oil||0) + (+r.parts||0) + (+r.labor||0);
    const w = window.open('', '_blank');
    w.document.write('<html dir="rtl"><head><title>إذن صيانة - ' + r.car + '</title><style>body{font-family:Tahoma,sans-serif;padding:25px;}.box{border:2px solid #1e3a8a;padding:20px;border-radius:10px;max-width:700px;margin:0 auto;}table{width:100%;border-collapse:collapse;margin:15px 0;}td,th{border:1px solid #cbd5e1;padding:10px;text-align:right;}</style></head><body><div class="box"><div style="display:flex;justify-content:space-between;align-items:center;border-bottom:2px solid #1e3a8a;padding-bottom:10px;"><div><h2 style="margin:0;color:#1e3a8a;">شركة سوات</h2><p style="margin:4px 0 0;">إذن صيانة وأمر شغل سيارة</p></div><img src="logo.png" onerror="this.style.display='none'" style="height:65px;"></div><table><tr><th>رقم الإذن</th><td>' + r.id + '</td><th>التاريخ</th><td>' + normalizeDate(r.date) + '</td></tr><tr><th>كود السيارة</th><td>' + r.car + '</td><th>رقم اللوحة</th><td>' + r.plate + '</td></tr><tr><th>الفرع</th><td>' + r.branch + '</td><th>قراءة العداد</th><td>' + r.km + '</td></tr><tr><th>بيان الأعمال</th><td colspan="3">' + r.desc + '</td></tr><tr><th>زيوت وفلاتر</th><td>' + r.oil + ' ج.م</td><th>قطع غيار</th><td>' + r.parts + ' ج.م</td></tr><tr><th>مصنعية</th><td>' + r.labor + ' ج.م</td><th>الإجمالي</th><td><b>' + tot + ' ج.م</b></td></tr></table><div style="display:flex;justify-content:space-between;margin-top:40px;font-weight:bold;"><span>المسؤول: ' + (r.by || '') + '</span><span>توقيع السائق: ...............</span><span>اعتماد الإدارة: ...............</span></div></div><script>window.print();<\/script></body></html>');
    w.document.close();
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
    const lines = records.map(r => [normalizeDate(r.date), r.car, r.plate, r.type, r.branch, r.km, r.desc, r.oil, r.parts, r.labor, ((+r.oil||0) + (+r.parts||0) + (+r.labor||0))].map(v => '"' + v + '"').join(","));
    const csv = "\uFEFF" + [header, ...lines].join("\n");
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8;' })); a.download = 'swat.csv'; a.click();
}

if (sessionStorage.getItem('swat_user')) { currentUser = JSON.parse(sessionStorage.getItem('swat_user')); startApp(); syncOnline(); }
