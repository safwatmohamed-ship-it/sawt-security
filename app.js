var p1 = "https://" + "script" + "." + "google" + "." + "com";
var p2 = "/macros" + "/s/";
var p3 = "AKfycbxAHhAGv-go4M_EgivUMoVVJuDB-83aCE_gqv3qp-yymmi2sRy9ZZdmt8hnq5iGtiM2lQ/exec";
var API_URL = p1 + p2 + p3;

let carsDB = {};
let records = [];
let currentUser = null;
let branchesDB = ["القاهرة ATM","القاهرة نقل اموال","المنصورة ATM","المنصورة نقل اموال","اسكندرية ATM","اسكندرية نقل اموال","اسيوط ATM","اسيوط نقل اموال","المعادي ATM","المعادي نقل اموال","المنيا ATM","المنيا نقل اموال","قنا ATM","قنا نقل اموال","الغردقة ATM","الغردقة نقل اموال","السويس ATM","السويس نقل اموال","اكتوبر"];
let serverUsers = [];

function normalizeDate(d) {
    if (!d) return "";
    let s = String(d).trim();
    if (/^\d{4}-\d{2}-\d{2}/.test(s)) return s.substring(0, 10);
    let m = s.match(/^(\d{1,2})[\/-](\d{1,2})[\/-](\d{4})/);
    if (m) return m[3] + "-" + m[2].padStart(2, '0') + "-" + m[1].padStart(2, '0');
    let dt = new Date(s);
    if (!isNaN(dt.getTime())) {
        return dt.getFullYear() + "-" + String(dt.getMonth() + 1).padStart(2, '0') + "-" + String(dt.getDate()).padStart(2, '0');
    }
    return s;
}

function getAllUsers() {
    const map = {};
    map["admin"] = { username: "admin", password: "123456", name: "مدير الأسطول", role: "admin", branch: "الكل" };
    serverUsers.forEach(u => {
        const uname = String(u.username || u.user || "").trim();
        if (uname) {
            map[uname.toLowerCase()] = {
                name: u.name || uname, username: uname,
                password: String(u.password || u.pass || "").trim(),
                role: u.role || "user", branch: u.branch || "الكل"
            };
        }
    });
    return Object.values(map);
}

function getUserAllowedBranches() {
    if (!currentUser || !currentUser.branch || currentUser.branch === 'الكل') return null;
    const list = String(currentUser.branch).split(',').map(x => x.trim()).filter(Boolean);
    return list.length > 0 ? list : null;
}

function isBranchAllowed(branchName) {
    const allowed = getUserAllowedBranches();
    if (!allowed) return true;
    return allowed.includes(String(branchName).trim());
}

async function doLogin() {
    const u = document.getElementById('login-user').value.trim().toLowerCase();
    const p = document.getElementById('login-pass').value.trim();
    const msg = document.getElementById('login-msg');
    const localFound = getAllUsers().find(x => x.username.toLowerCase() === u && x.password === p);
    if (localFound) {
        currentUser = localFound;
        sessionStorage.setItem('swat_user', JSON.stringify(currentUser));
        startApp(); syncOnline(); return;
    }
    msg.innerText = "جاري التحقق من السيرفر...";
    await syncOnline();
    const found = getAllUsers().find(x => x.username.toLowerCase() === u && x.password === p);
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
    const localLicenses = JSON.parse(localStorage.getItem('swat_licenses') || '{}');
    try {
        const res = await fetch(API_URL + "?t=" + Date.now());
        const data = await res.json();
        if (data.records) records = data.records.map(r => ({ ...r, date: normalizeDate(r.date) }));
        if (data.extraCars) {
            carsDB = {};
            Object.keys(data.extraCars).forEach(k => {
                const sc = data.extraCars[k];
                const serverLic = normalizeDate(sc.licenseExpiry || '');
                carsDB[k] = {
                    plate: sc.plate || '', branch: sc.branch || '',
                    type: sc.type || sc.model || sc.carType || '',
                    year: sc.year || '', chassis: sc.chassis || '', motor: sc.motor || '',
                    licenseExpiry: serverLic || localLicenses[k] || ''
                };
            });
        }
        if (data.extraBranches) data.extraBranches.forEach(b => { if (!branchesDB.includes(b)) branchesDB.push(b); });
        if (data.users && Array.isArray(data.users)) serverUsers = data.users;
        if (st) st.innerText = "متصل أونلاين ✓ (" + Object.keys(carsDB).length + " سيارة)";
        updateBranchesUI(); renderTable(); renderCarsDirectory(); renderUsersTable(); checkAllAlerts();
    } catch (e) {
        if (st) st.innerText = "خطأ في الاتصال بالسيرفر";
    }
}

async function sendToServer(payload) {
    await fetch(API_URL, { method: "POST", mode: "no-cors", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
    setTimeout(syncOnline, 1800);
}

function startApp() {
    document.getElementById('login-screen').style.display = 'none';
    document.getElementById('app-container').style.display = 'block';
    const dt = document.getElementById('in-date'); if (dt) dt.valueAsDate = new Date();
    const rm = document.getElementById('report-month'); if (rm) rm.value = new Date().toISOString().slice(0, 7);
    const isAdmin = currentUser && currentUser.role === 'admin';
    const bLabel = (currentUser.branch && currentUser.branch !== 'الكل') ? ' — ' + currentUser.branch : '';
    document.getElementById('user-badge').innerText = currentUser.name + bLabel;
    document.querySelectorAll('.admin-only').forEach(el => el.style.display = isAdmin ? 'inline-block' : 'none');
    updateBranchesUI(); renderTable(); renderCarsDirectory(); renderUsersTable(); checkAllAlerts();
}

function logout() { sessionStorage.removeItem('swat_user'); location.reload(); }

function openPanel(id) {
    ['add-form','cars-list-panel','add-car-form','add-branch-form','users-panel','monthly-report-panel','pass-panel'].forEach(p => {
        const el = document.getElementById(p);
        if (el) el.style.display = (p === id && el.style.display !== 'block') ? 'block' : 'none';
    });
    if (id === 'monthly-report-panel') generateMonthlyReport();
    if (id === 'users-panel') { updateBranchesUI(); renderUsersTable(); }
}

function closePanels() {
    ['add-form','cars-list-panel','add-car-form','add-branch-form','users-panel','monthly-report-panel','pass-panel'].forEach(p => {
        const el = document.getElementById(p);
        if (el) el.style.display = 'none';
    });
    document.getElementById('form-maint')?.reset();
    const dt = document.getElementById('in-date'); if (dt) dt.valueAsDate = new Date();
    const editRec = document.getElementById('edit-record-id'); if (editRec) editRec.value = "";
    document.getElementById('form-car')?.reset();
    const editCar = document.getElementById('edit-car-old-code'); if (editCar) editCar.value = "";
    const carTitle = document.getElementById('car-form-title'); if (carTitle) carTitle.innerText = "إضافة / تعديل بيانات سيارة";
}

function updateBranchesUI() {
    const allowed = getUserAllowedBranches();
    const listToShow = allowed ? allowed : branchesDB;
    const opts = listToShow.map(b => '<option value="' + b + '">' + b + '</option>').join('');
    document.querySelectorAll('.branch-select').forEach(s => s.innerHTML = opts);
    const fb = document.getElementById('filter-branch');
    if (fb) fb.innerHTML = (allowed && allowed.length === 1) ? opts : '<option value="">كل الفروع المتاحة</option>' + opts;
    const uBox = document.getElementById('u-branches-box');
    if (uBox) {
        uBox.innerHTML = '<label><input type="checkbox" value="الكل" onchange="toggleAllBranches(this)"> <b>كل الفروع</b></label>' +
            branchesDB.map(b => '<label><input type="checkbox" class="u-branch-chk" value="' + b + '"> ' + b + '</label>').join('');
    }
}

function toggleAllBranches(allChk) {
    document.querySelectorAll('.u-branch-chk').forEach(c => { c.checked = allChk.checked; c.disabled = allChk.checked; });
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
    if (!isBranchAllowed(selectedBranch)) { alert('غير مسموح لك بتسجيل صيانة لفرع: ' + selectedBranch); return; }
    const rec = {
        id: editId || Date.now(), car: code, plate: c.plate, type: c.type || '-', branch: selectedBranch,
        date: normalizeDate(document.getElementById('in-date').value), oil: +document.getElementById('in-oil').value || 0,
        parts: +document.getElementById('in-parts').value || 0, labor: +document.getElementById('in-labor').value || 0,
        km: document.getElementById('in-km').value || '-', invoiceUrl: document.getElementById('in-invoice').value.trim(),
        desc: document.getElementById('in-desc').value, by: currentUser.name
    };
    if (editId) {
        const idx = records.findIndex(r => String(r.id) === String(editId));
        if (idx > -1) records[idx] = rec;
        sendToServer({ action: "edit_record", record: rec });
    } else {
        records.unshift(rec);
        sendToServer({ action: "add_record", record: rec });
    }
    closePanels(); renderTable(); checkAllAlerts();
});

function startEditRecord(id) {
    const r = records.find(x => String(x.id) === String(id));
    if (!r) return;
