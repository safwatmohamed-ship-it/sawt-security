var API_URL = atob("aHR0cHM6Ly9zY3JpcHQuZ29vZ2xlLmNvbS9tYWNyb3Mvcy9BS2Z5Y2J6aHZjdlhITzc4bnJjMzdFZlliWDRCUFdMVnRzYklXNk95enJxdy1WMjBQa3Q1azhnVDlwVHcwZE5pM0tYQnJUa2F2US9leGVj");
let carsDB = {};
let records = [];
let currentUser = null;
let branchesDB = ["القاهرة ATM","القاهرة نقل اموال","المنصورة ATM","المنصورة نقل اموال","اسكندرية ATM","اسكندرية نقل اموال","اسيوط ATM","اسيوط نقل اموال","المعادي ATM","المعادي نقل اموال","المنيا ATM","المنيا نقل اموال","قنا ATM","قنا نقل اموال","الغردقة ATM","الغردقة نقل اموال","السويس ATM","السويس نقل اموال","اكتوبر"];
let usersDB = [{ username: "admin", password: "123456", name: "مدير الأسطول", role: "admin", branch: "الكل" }];

async function doLogin() {
    const u = document.getElementById('login-user').value.trim().toLowerCase();
    const p = document.getElementById('login-pass').value.trim();
    const msg = document.getElementById('login-msg');
    if (u === "admin" && p === "123456") {
        currentUser = usersDB[0];
        sessionStorage.setItem('swat_user', JSON.stringify(currentUser));
        startApp();
        syncOnline();
        return;
    }
    msg.innerText = "جاري التحقق...";
    await syncOnline();
    const found = usersDB.find(x => String(x.username).trim().toLowerCase() === u && String(x.password).trim() === p);
    if (found) {
        currentUser = found;
        sessionStorage.setItem('swat_user', JSON.stringify(found));
        startApp();
    } else {
        msg.innerText = "خطأ في البيانات!";
    }
}

async function syncOnline() {
    const st = document.getElementById('sync-status');
    if (st) st.innerText = "جاري المزامنة...";
    try {
        const res = await fetch(API_URL);
        const data = await res.json();
        if (data.records) records = data.records;
        if (data.extraCars) Object.assign(carsDB, data.extraCars);
        if (data.extraBranches) {
            data.extraBranches.forEach(b => { if (!branchesDB.includes(b)) branchesDB.push(b); });
        }
        if (data.users && data.users.length) usersDB = data.users;
        if (st) st.innerText = "متصل أونلاين ✓ (" + Object.keys(carsDB).length + " سيارة)";
        updateBranchesUI();
        renderTable();
        renderCarsDirectory();
        renderUsersTable();
    } catch (e) {
        if (st) st.innerText = "خطأ في الاتصال بالسيرفر";
    }
}

async function sendToServer(payload) {
    await fetch(API_URL, {
        method: "POST",
        mode: "no-cors",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
    });
    setTimeout(syncOnline, 1500);
}

function startApp() {
    document.getElementById('login-screen').style.display = 'none';
    document.getElementById('app-container').style.display = 'block';
    document.getElementById('in-date').valueAsDate = new Date();
    document.getElementById('user-badge').innerText = currentUser.name;
    document.querySelectorAll('.admin-only').forEach(el => {
        el.style.display = currentUser.role === 'admin' ? '' : 'none';
    });
    updateBranchesUI();
    renderTable();
    renderCarsDirectory();
}

function logout() {
    sessionStorage.removeItem('swat_user');
    location.reload();
}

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
    document.getElementById('form-maint').reset();
    document.getElementById('edit-record-id').value = "";
}

function updateBranchesUI() {
    const opts = branchesDB.map(b => '<option value="' + b + '">' + b + '</option>').join('');
    document.querySelectorAll('.branch-select').forEach(s => s.innerHTML = opts);
    const fb = document.getElementById('filter-branch');
    if (fb) fb.innerHTML = '<option value="">كل الفروع</option>' + opts;
    const ub = document.getElementById('u-branch');
    if (ub) ub.innerHTML = '<option value="الكل">كل الفروع</option>' + opts;
}

document.getElementById('in-car').addEventListener('input', function() {
    const c = carsDB[this.value.trim()];
    document.getElementById('in-plate').value = c ? c.plate : 'غير مسجل';
    document.getElementById('in-model').value = c ? (c.type + (c.year ? ' (' + c.year + ')' : '')) : 'غير مسجل';
    if (c && branchesDB.includes(c.branch)) document.getElementById('in-branch').value = c.branch;
});

document.getElementById('form-maint').addEventListener('submit', function(e) {
    e.preventDefault();
    const editId = document.getElementById('edit-record-id').value;
    const code = document.getElementById('in-car').value.trim();
    const c = carsDB[code] || { plate: 'غير مسجل', type: '-' };
    const rec = {
        id: editId || Date.now(),
        car: code,
        plate: c.plate,
        type: c.type,
        branch: document.getElementById('in-branch').value,
        date: document.getElementById('in-date').value,
        oil: +document.getElementById('in-oil').value || 0,
        parts: +document.getElementById('in-parts').value || 0,
        labor: +document.getElementById('in-labor').value || 0,
        km: document.getElementById('in-km').value || '-',
        desc: document.getElementById('in-desc').value,
        by: currentUser.name
    };
    if (editId) {
        records[records.findIndex(r => String(r.id) === String(editId))] = rec;
        sendToServer({ action: "edit_record", record: rec });
    } else {
        records.unshift(rec);
        sendToServer({ action: "add_record", record: rec });
    }
    closePanels();
    renderTable();
});

function startEditRecord(id) {
    const r = records.find(x => String(x.id) === String(id));
    if (!r) return;
    openPanel('add-form');
    document.getElementById('edit-record-id').value = r.id;
    document.getElementById('in-car').value = r.car;
    document.getElementById('in-plate').value = r.plate;
    document.getElementById('in-model').value = r.type;
    document.getElementById('in-branch').value = r.branch;
    document.getElementById('in-date').value = r.date;
    document.getElementById('in-oil').value = r.oil;
    document.getElementById('in-parts').value = r.parts;
    document.getElementById('in-labor').value = r.labor;
    document.getElementById('in-km').value = r.km;
    document.getElementById('in-desc').value = r.desc;
}

function deleteRecord(id) {
    if (confirm('حذف هذه الصيانة؟')) {
        records = records.filter(r => String(r.id) !== String(id));
        renderTable();
        sendToServer({ action: "delete_record", id: id });
    }
}

document.getElementById('form-car').addEventListener('submit', function(e) {
    e.preventDefault();
    const code = document.getElementById('new-car-code').value.trim();
    const car = {
        plate: document.getElementById('new-car-plate').value,
        branch: document.getElementById('new-car-branch').value,
        type: document.getElementById('new-car-type').value,
        year: document.getElementById('new-car-year').value,
        chassis: document.getElementById('new-car-chassis').value,
        motor: document.getElementById('new-car-motor').value
    };
    carsDB[code] = car;
    sendToServer({ action: "add_car", code: code, car: car });
    closePanels();
    renderCarsDirectory();
});

document.getElementById('form-branch').addEventListener('submit', function(e) {
    e.preventDefault();
    const b = document.getElementById('new-branch-name').value.trim();
    if (!branchesDB.includes(b)) {
        branchesDB.push(b);
        updateBranchesUI();
        sendToServer({ action: "add_branch", branch: b });
    }
    closePanels();
});

document.getElementById('form-user').addEventListener('submit', function(e) {
    e.preventDefault();
    const u = {
        name: document.getElementById('u-name').value,
        username: document.getElementById('u-user').value.trim(),
        password: document.getElementById('u-pass').value.trim(),
        role: document.getElementById('u-role').value,
        branch: document.getElementById('u-branch').value
    };
    usersDB.push(u);
    renderUsersTable();
    sendToServer({ action: "add_user", user: u });
    this.reset();
});

function deleteUser(username) {
    if (confirm('حذف هذا الموظف؟')) {
        usersDB = usersDB.filter(u => u.username !== username);
        renderUsersTable();
        sendToServer({ action: "delete_user", username: username });
    }
}

function renderUsersTable() {
    const ub = document.getElementById('users-body');
    if (!ub) return;
    ub.innerHTML = usersDB.map(u => {
        const btn = u.username !== 'admin' ? '<button class="btn btn-danger" onclick="deleteUser(\'' + u.username + '\')">حذف</button>' : '-';
        return '<tr><td>' + u.name + '</td><td>' + u.username + '</td><td>' + u.password + '</td><td>' + u.role + '</td><td>' + u.branch + '</td><td>' + btn + '</td></tr>';
    }).join('');
}

function renderCarsDirectory() {
    const q = (document.getElementById('car-dir-search')?.value || '').toLowerCase();
    const cb = document.getElementById('cars-dir-body');
    if (!cb) return;
    cb.innerHTML = Object.keys(carsDB)
        .filter(k => k.includes(q) || (carsDB[k].plate && carsDB[k].plate.toLowerCase().includes(q)))
        .map(k => '<tr><td>' + k + '</td><td>' + (carsDB[k].plate || '') + '</td><td>' + (carsDB[k].branch || '') + '</td><td>' + (carsDB[k].type || '') + '</td><td>' + (carsDB[k].year || '') + '</td><td>' + (carsDB[k].chassis || '') + '</td><td>' + (carsDB[k].motor || '') + '</td></tr>')
        .join('');
}

function renderTable() {
    const s = document.getElementById('filter-search').value.toLowerCase();
    const b = document.getElementById('filter-branch').value;
    const f = document.getElementById('filter-from').value;
    const t = document.getElementById('filter-to').value;
    const isAdmin = currentUser && currentUser.role === 'admin';
    let o = 0, p = 0, l = 0;

    const rows = records.filter(r =>
        (!b || r.branch === b) &&
        (!f || r.date >= f) &&
        (!t || r.date <= t) &&
        (String(r.car).toLowerCase().includes(s) || (r.plate && r.plate.toLowerCase().includes(s)) || (r.desc && r.desc.toLowerCase().includes(s)))
    );

    document.getElementById('records-body').innerHTML = rows.map(r => {
        o += r.oil; p += r.parts; l += r.labor;
        const ctrl = isAdmin ? '<td><button class="btn btn-edit" onclick="startEditRecord(\'' + r.id + '\')">تعديل</button> <button class="btn btn-danger" onclick="deleteRecord(\'' + r.id + '\')">حذف</button></td>' : '';
        return '<tr><td>' + r.date + '</td><td><span class="badge">' + r.car + '</span></td><td>' + r.plate + '</td><td>' + r.type + '</td><td>' + r.branch + '</td><td>' + r.km + '</td><td>' + r.desc + '</td><td>' + r.oil + '</td><td>' + r.parts + '</td><td>' + r.labor + '</td><td><b>' + (r.oil + r.parts + r.labor) + '</b></td><td>' + (r.by || '') + '</td>' + ctrl + '</tr>';
    }).join('');

    document.getElementById('stat-total').innerText = (o + p + l) + ' ج.م';
    document.getElementById('stat-oils').innerText = o + ' ج.م';
    document.getElementById('stat-parts').innerText = p + ' ج.م';
    document.getElementById('stat-labor').innerText = l + ' ج.م';
    document.getElementById('stat-count').innerText = rows.length;
}

function exportToCSV() {
    const header = ["التاريخ","الكود","اللوحة","النوع","الفرع","العداد","البيان","زيوت","قطع غيار","مصنعية","الإجمالي"].join(",");
    const lines = records.map(r => [r.date, r.car, r.plate, r.type, r.branch, r.km, r.desc, r.oil, r.parts, r.labor, (r.oil + r.parts + r.labor)].map(v => '"' + v + '"').join(","));
    const csv = "\uFEFF" + [header, ...lines].join("\n");
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8;' }));
    a.download = 'swat.csv';
    a.click();
}

if (sessionStorage.getItem('swat_user')) {
    currentUser = JSON.parse(sessionStorage.getItem('swat_user'));
    startApp();
    syncOnline();
}
