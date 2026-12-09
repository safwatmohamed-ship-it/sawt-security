var p1 = "https://" + "script" + "." + "google" + "." + "com";
var p2 = "/macros" + "/s/";
var p3 = "AKfycbxAHhAGv-go4M_EgivUMoVVJuDB-83aCE_gqv3qp-yymmi2sRy9ZZdmt8hnq5iGtiM2lQ/exec";
var API_URL = p1 + p2 + p3;

let carsDB = {};
let records = [];
let fuelRecords = [];
let currentUser = null;
let branchesDB = ["القاهرة ATM","القاهرة نقل اموال","المنصورة ATM","المنصورة نقل اموال","اسكندرية ATM","اسكندرية نقل اموال","اسيوط ATM","اسيوط نقل اموال","المعادي ATM","المعادي نقل اموال","المنيا ATM","المنيا نقل اموال","قنا ATM","قنا نقل اموال","الغردقة ATM","الغردقة نقل اموال","السويس ATM","السويس نقل اموال","اكتوبر"];
let serverUsers = [];

function normalizeDate(d) {
    if (!d) return "";
    if (d instanceof Date && !isNaN(d.getTime())) {
        return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, '0') + "-" + String(d.getDate()).padStart(2, '0');
    }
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
        if (data.fuelRecords) fuelRecords = data.fuelRecords.map(f => ({ ...f, date: normalizeDate(f.date) }));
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
(function(){
    var s1 = document.createElement('script');
    s1.src = 'https://cdnjs.' + 'https://cloudflare.com';
    s1.onerror = function() {
        var s2 = document.createElement('script');
        s2.src = 'https://unpkg.' + 'com/xlsx@0.18.5/dist/xlsx.full.min.js';
        document.head.appendChild(s2);
    };
    document.head.appendChild(s1);
})();

function parseCSVRows(text) {
    const lines = text.replace(/\r/g, '').split('\n').filter(l => l.trim());
    const sep = (lines[0] && lines[0].includes(';')) ? ';' : ',';
    return lines.map(line => {
        const res = []; let cur = '', inQ = false;
        for (let i = 0; i < line.length; i++) {
            const ch = line[i];
            if (ch === '"') { inQ = !inQ; }
            else if (ch === sep && !inQ) { res.push(cur.trim()); cur = ''; }
            else { cur += ch; }
        }
        res.push(cur.trim());
        return res;
    });
}

function processFuelGrid(rows, fileInput) {
    let headerIdx = rows.findIndex(r => r.some(cell => String(cell).includes("رقم الفاتورة") || String(cell).includes("الرقم الداخلي")));
    if (headerIdx === -1) headerIdx = 1;

    const headers = rows[headerIdx].map(h => String(h).trim());
    const getCol = (names) => headers.findIndex(h => names.some(n => h.includes(n)));

    const idxInv   = getCol(["رقم الفاتورة", "الفاتورة"]);
    const idxBr    = getCol(["الفرع"]);
    const idxVeh   = getCol(["المركبة", "اللوحة"]);
    const idxCode  = getCol(["الرقم الداخلي", "الكود"]);
    const idxType  = getCol(["نوع الوقود"]);
    const idxPrice = getCol(["سعر الوقود", "السعر"]);
    const idxKmL   = getCol(["ك/لتر", "كم/لتر"]);
    const idxL100  = getCol(["لتر/١٠٠", "لتر/100"]);
    const idxCost  = getCol(["التكلفة"]);
    const idxFees  = getCol(["رسوم الخدمة", "الرسوم"]);
    const idxLit   = getCol(["عدد اللترات", "اللترات"]);
    const idxKm    = getCol(["عداد الكيلومتر", "العداد"]);
    const idxDate  = getCol(["التاريخ"]);

    const existingSet = new Set(fuelRecords.map(f => String(f.invoiceId).trim()));
    const parsedRows = [];
    let skippedDup = 0;

    for (let i = headerIdx + 1; i < rows.length; i++) {
        const r = rows[i];
        const invId = String(r[idxInv > -1 ? idxInv : 0] || "").trim();
        if (!invId || invId.includes("الإجمالي") || invId.includes("المجموع")) continue;
        if (existingSet.has(invId)) { skippedDup++; continue; }

        const carCode = String(r[idxCode > -1 ? idxCode : 3] || "").trim();
        const carInfo = carsDB[carCode];
        const plate = carInfo ? carInfo.plate : String(r[idxVeh > -1 ? idxVeh : 2] || "").trim();
        const branch = (carInfo && carInfo.branch) ? carInfo.branch : String(r[idxBr > -1 ? idxBr : 1] || "").trim();

        const cost = parseFloat(String(r[idxCost > -1 ? idxCost : 8]).replace(/,/g, '')) || 0;
        const fees = parseFloat(String(r[idxFees > -1 ? idxFees : 9]).replace(/,/g, '')) || 0;
        const liters = parseFloat(String(r[idxLit > -1 ? idxLit : 10]).replace(/,/g, '')) || 0;
        const price = parseFloat(String(r[idxPrice > -1 ? idxPrice : 5]).replace(/,/g, '')) || 0;
        const km = parseFloat(String(r[idxKm > -1 ? idxKm : 11]).replace(/,/g, '')) || 0;
        const kmPerLiter = parseFloat(String(r[idxKmL > -1 ? idxKmL : 6]).replace(/,/g, '')) || 0;
        const literPer100Km = parseFloat(String(r[idxL100 > -1 ? idxL100 : 7]).replace(/,/g, '')) || 0;
        const dateStr = normalizeDate(r[idxDate > -1 ? idxDate : 12]);

        parsedRows.push({
            invoiceId: invId, date: dateStr, car: carCode, plate: plate, branch: branch,
            fuelType: String(r[idxType > -1 ? idxType : 4] || "").trim(),
            price: price, liters: liters, cost: cost, fees: fees, total: +(cost + fees).toFixed(2),
            km: km, kmPerLiter: kmPerLiter, literPer100Km: literPer100Km
        });
        existingSet.add(invId);
    }

    if (fileInput) fileInput.value = "";
    if (parsedRows.length === 0) {
        alert(skippedDup > 0 ? `جميع الفواتير في الشيت (${skippedDup} فاتورة) مسجلة مسبقاً في السيستم!` : "لم يتم العثور على حركات وقود صالحة داخل الملف.");
        return;
    }
    if (confirm(`تم قراءة ${parsedRows.length} حركة وقود جديدة بنجاح` + (skippedDup ? ` (تم تجاهل ${skippedDup} مكررة)` : ``) + `.\nهل تريد حفظها ومزامنتها مع السيستم الآن؟`)) {
        fuelRecords = [...parsedRows, ...fuelRecords];
        renderTable();
        sendToServer({ action: "import_fuel", rows: parsedRows });
        alert("جاري رفع حركات الوقود على السيرفر، ستظهر في الصفحة الرئيسية والتحليلات فوراً ✓");
    }
}

function importPetroAppExcel(event) {
    const fileInput = event.target;
    const file = fileInput.files[0];
    if (!file) return;

    if (file.name.toLowerCase().endsWith('.csv')) {
        const reader = new FileReader();
        reader.onload = function(e) {
            try { processFuelGrid(parseCSVRows(e.target.result), fileInput); }
            catch (err) { alert("خطأ في قراءة ملف CSV: " + err.message); }
        };
        reader.readAsText(file, 'UTF-8');
        return;
    }

    if (typeof XLSX === 'undefined') {
        alert("تعذر تحميل مكتبة الإكسل من الإنترنت على شبكتك.\n\nالحل السريع في ثانيتين: افتح شيت بترو آب في الإكسل واعمله (Save As -> CSV UTF-8) وارفعه هنا، هيشتغل معاك فوراً بدون إنترنت!");
        fileInput.value = "";
        return;
    }

    const reader = new FileReader();
    reader.onload = function(e) {
        try {
            const data = new Uint8Array(e.target.result);
            const workbook = XLSX.read(data, { type: 'array', cellDates: true });
            const sheet = workbook.Sheets[workbook.SheetNames[0]];
            const rows = XLSX.utils.sheet_to_json(sheet, { header: 1, defval: "" });
            processFuelGrid(rows, fileInput);
        } catch (err) {
            alert("حدث خطأ أثناء قراءة شيت بترو آب: " + err.message);
        }
    };
    reader.readAsArrayBuffer(file);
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
    document.getElementById('in-invoice').value = r.invoiceUrl || '';
    document.getElementById('in-desc').value = r.desc;
    window.scrollTo({ top: 0, behavior: 'smooth' });
}

function deleteRecord(id) {
    if (confirm('هل أنت متأكد من حذف هذه الصيانة نهائياً؟')) {
        records = records.filter(r => String(r.id) !== String(id));
        renderTable(); checkAllAlerts(); sendToServer({ action: "delete_record", id: id });
    }
}

function printMaintenanceOrder(id) {
    const r = records.find(x => String(x.id) === String(id));
    if (!r) return;
    const total = (+r.oil || 0) + (+r.parts || 0) + (+r.labor || 0);
    const pa = document.getElementById('print-area');
    pa.style.display = 'block';
    pa.innerHTML = '<div style="direction:rtl; font-family:Tahoma,sans-serif; border:2px solid #0f172a; padding:25px; border-radius:12px;">' +
        '<div style="display:flex; justify-content:space-between; align-items:center; border-bottom:2px solid #0f172a; padding-bottom:15px; margin-bottom:20px;">' +
        '<div><h2 style="margin:0; color:#0f172a;">شركة سوات للأمن والحراسة ونقل الأموال</h2><p style="margin:5px 0 0; color:#475569;">إدارة الحركة وصيانة الأسطول — إذن صرف وأمر شغل صيانة</p></div>' +
        '<img src="logo.png" onerror="this.style.display=\'none\'" style="height:65px;"></div>' +
        '<table style="width:100%; border-collapse:collapse; margin-bottom:20px; font-size:14px;">' +
        '<tr><td style="border:1px solid #cbd5e1; padding:10px; background:#f8fafc; width:20%;"><b>رقم الإذن:</b></td><td style="border:1px solid #cbd5e1; padding:10px;">' + r.id + '</td><td style="border:1px solid #cbd5e1; padding:10px; background:#f8fafc; width:20%;"><b>التاريخ:</b></td><td style="border:1px solid #cbd5e1; padding:10px;">' + normalizeDate(r.date) + '</td></tr>' +
        '<tr><td style="border:1px solid #cbd5e1; padding:10px; background:#f8fafc;"><b>كود السيارة:</b></td><td style="border:1px solid #cbd5e1; padding:10px;">' + r.car + '</td><td style="border:1px solid #cbd5e1; padding:10px; background:#f8fafc;"><b>رقم اللوحة:</b></td><td style="border:1px solid #cbd5e1; padding:10px;">' + r.plate + '</td></tr>' +
        '<tr><td style="border:1px solid #cbd5e1; padding:10px; background:#f8fafc;"><b>النوع والموديل:</b></td><td style="border:1px solid #cbd5e1; padding:10px;">' + (r.type || '-') + '</td><td style="border:1px solid #cbd5e1; padding:10px; background:#f8fafc;"><b>الفرع:</b></td><td style="border:1px solid #cbd5e1; padding:10px;">' + r.branch + '</td></tr>' +
        '<tr><td style="border:1px solid #cbd5e1; padding:10px; background:#f8fafc;"><b>قراءة العداد:</b></td><td style="border:1px solid #cbd5e1; padding:10px;">' + r.km + ' كم</td><td style="border:1px solid #cbd5e1; padding:10px; background:#f8fafc;"><b>المسؤول:</b></td><td style="border:1px solid #cbd5e1; padding:10px;">' + (r.by || '-') + '</td></tr></table>' +
        '<div style="border:1px solid #cbd5e1; padding:12px; border-radius:8px; margin-bottom:20px; background:#f8fafc;"><b>بيان الأعمال المنفذة:</b><p style="margin:8px 0 0; font-size:15px;">' + r.desc + '</p></div>' +
        '<table style="width:100%; border-collapse:collapse; margin-bottom:35px; text-align:center;">' +
        '<tr style="background:#0f172a; color:white;"><th style="padding:10px; border:1px solid #0f172a;">تكلفة الزيوت والفلاتر</th><th style="padding:10px; border:1px solid #0f172a;">تكلفة قطع الغيار</th><th style="padding:10px; border:1px solid #0f172a;">تكلفة المصنعية</th><th style="padding:10px; border:1px solid #0f172a;">الإجمالي الكلي</th></tr>' +
        '<tr><td style="padding:12px; border:1px solid #cbd5e1;">' + r.oil + ' ج.م</td><td style="padding:12px; border:1px solid #cbd5e1;">' + r.parts + ' ج.م</td><td style="padding:12px; border:1px solid #cbd5e1;">' + r.labor + ' ج.م</td><td style="padding:12px; border:1px solid #cbd5e1; font-size:16px;"><b>' + total + ' ج.م</b></td></tr></table>' +
        '<div style="display:flex; justify-content:space-between; text-align:center; margin-top:40px;">' +
'<div><b>توقيع مشرف الحركة</b><br><br>......................</div><div><b>توقيع مدير الصيانة</b><br><br>......................</div><div><b>اعتماد الإدارة المالية</b><br><br>......................</div></div></div>';
    window.print(); pa.style.display = 'none';
}

function getMonthlyFilteredRecords() {
    const monthVal = document.getElementById('report-month')?.value;
    if (!monthVal) return [];
    return records.filter(r => isBranchAllowed(r.branch) && normalizeDate(r.date).startsWith(monthVal));
}

function getMonthlyFilteredFuel() {
    const monthVal = document.getElementById('report-month')?.value;
    if (!monthVal) return [];
    return fuelRecords.filter(f => isBranchAllowed(f.branch) && normalizeDate(f.date).startsWith(monthVal));
}

function generateMonthlyReport() {
    const monthVal = document.getElementById('report-month').value;
    const container = document.getElementById('monthly-report-content');
    if (!monthVal) return;

    const filtered = getMonthlyFilteredRecords();
    const filteredFuel = getMonthlyFilteredFuel();

    const byBranch = {};
    let gOil = 0, gParts = 0, gLabor = 0;

    filtered.forEach(r => {
        if (!byBranch[r.branch]) byBranch[r.branch] = { count: 0, oil: 0, parts: 0, labor: 0, fuelCost: 0, fuelLiters: 0 };
        byBranch[r.branch].count++;
        byBranch[r.branch].oil += (+r.oil || 0);
        byBranch[r.branch].parts += (+r.parts || 0);
        byBranch[r.branch].labor += (+r.labor || 0);
        gOil += (+r.oil || 0); gParts += (+r.parts || 0); gLabor += (+r.labor || 0);
    });

    let gFuelCost = 0, gFuelLiters = 0;
    const fuelByCar = {};

    filteredFuel.forEach(f => {
        const br = f.branch || 'غير محدد';
        if (!byBranch[br]) byBranch[br] = { count: 0, oil: 0, parts: 0, labor: 0, fuelCost: 0, fuelLiters: 0 };
        const cost = (+f.total || (+f.cost + (+f.fees || 0)) || 0);
        const lit = (+f.liters || 0);
        byBranch[br].fuelCost += cost;
        byBranch[br].fuelLiters += lit;
        gFuelCost += cost;
        gFuelLiters += lit;

        const code = String(f.car || f.plate || 'غير معروف').trim();
        if (!fuelByCar[code]) {
            const cInfo = carsDB[code] || {};
            fuelByCar[code] = {
                car: code, plate: f.plate || cInfo.plate || '-', branch: br, fuelType: f.fuelType || '-',
                fills: 0, liters: 0, cost: 0, kmLSum: 0, kmLCount: 0, minKm: Infinity, maxKm: 0
            };
        }
        fuelByCar[code].fills++;
        fuelByCar[code].liters += lit;
        fuelByCar[code].cost += cost;
        if (+f.kmPerLiter > 0) { fuelByCar[code].kmLSum += (+f.kmPerLiter); fuelByCar[code].kmLCount++; }
        if (+f.km > 0) {
            if (+f.km < fuelByCar[code].minKm) fuelByCar[code].minKm = +f.km;
            if (+f.km > fuelByCar[code].maxKm) fuelByCar[code].maxKm = +f.km;
        }
    });

    if (filtered.length === 0 && filteredFuel.length === 0) {
        container.innerHTML = '<div style="padding:20px; text-align:center; color:#64748b; background:#f8fafc; border-radius:8px;">لا توجد حركات صيانة أو وقود مسجلة في شهر <b>' + monthVal + '</b></div>';
        return;
    }

    let html = '<h4 style="margin:10px 0; color:#0f172a;">أولاً: ملخص التكاليف الشامل حسب الفرع (صيانة + وقود) — شهر ' + monthVal + '</h4>' +
        '<div class="table-container" style="margin-bottom:22px;"><table><thead><tr><th>الفرع</th><th>حركات الصيانة</th><th>زيوت</th><th>قطع غيار</th><th>مصنعية</th><th>إجمالي الصيانة</th><th>لترات الوقود</th><th>تكلفة الوقود</th><th>الإجمالي الشامل</th></tr></thead><tbody>';
    Object.keys(byBranch).forEach(b => {
        const d = byBranch[b];
        const maintTot = d.oil + d.parts + d.labor;
        html += '<tr><td><b>' + b + '</b></td><td>' + d.count + '</td><td>' + d.oil.toLocaleString() + '</td><td>' + d.parts.toLocaleString() + '</td><td>' + d.labor.toLocaleString() + '</td><td><b>' + maintTot.toLocaleString() + ' ج.م</b></td><td style="color:#0284c7;">' + d.fuelLiters.toFixed(1) + ' لتر</td><td style="color:#0284c7;"><b>' + d.fuelCost.toLocaleString() + ' ج.م</b></td><td style="background:#f0fdf4;"><b>' + (maintTot + d.fuelCost).toLocaleString() + ' ج.م</b></td></tr>';
    });
    const grandMaint = gOil + gParts + gLabor;
    html += '<tr style="background:#e0e7ff; font-weight:bold;"><td>الإجمالي العام</td><td>' + filtered.length + '</td><td>' + gOil.toLocaleString() + '</td><td>' + gParts.toLocaleString() + '</td><td>' + gLabor.toLocaleString() + '</td><td>' + grandMaint.toLocaleString() + ' ج.م</td><td>' + gFuelLiters.toFixed(1) + ' لتر</td><td>' + gFuelCost.toLocaleString() + ' ج.م</td><td>' + (grandMaint + gFuelCost).toLocaleString() + ' ج.م</td></tr></tbody></table></div>';

    html += '<h4 style="margin:14px 0 8px; color:#0284c7;">⛽ ثانياً: ملخص استهلاك الوقود لكل سيارة — شهر ' + monthVal + ' (' + filteredFuel.length + ' تفويلة)</h4>';
    const carList = Object.values(fuelByCar).sort((a, b) => b.cost - a.cost);
    if (carList.length === 0) {
        html += '<div style="padding:12px; background:#f8fafc; border-radius:8px; color:#64748b; margin-bottom:20px;">لا توجد بيانات وقود مرفوعة من بترو آب لهذا الشهر.</div>';
    } else {
        html += '<div class="table-container" style="margin-bottom:22px;"><table><thead><tr><th>كود السيارة</th><th>رقم اللوحة</th><th>الفرع</th><th>نوع الوقود</th><th>عدد التفويلات</th><th>إجمالي اللترات</th><th>متوسط الاستهلاك (كم/لتر)</th><th>المسافة المقطوعة (كم)</th><th>إجمالي تكلفة الوقود</th></tr></thead><tbody>';
        carList.forEach(c => {
            const avgKmL = c.kmLCount > 0 ? (c.kmLSum / c.kmLCount).toFixed(2) + ' كم/لتر' : '-';
            const dist = (c.maxKm > c.minKm && c.minKm !== Infinity) ? (c.maxKm - c.minKm).toLocaleString() + ' كم' : '-';
            html += '<tr><td><span class="badge">' + c.car + '</span></td><td>' + c.plate + '</td><td>' + c.branch + '</td><td>' + c.fuelType + '</td><td>' + c.fills + '</td><td><b>' + c.liters.toFixed(1) + ' لتر</b></td><td style="color:#16a34a;"><b>' + avgKmL + '</b></td><td>' + dist + '</td><td style="color:#0284c7;"><b>' + c.cost.toLocaleString() + ' ج.م</b></td></tr>';
        });
        html += '<tr style="background:#e0f2fe; font-weight:bold;"><td colspan="4">إجمالي استهلاك الوقود للأسطول</td><td>' + filteredFuel.length + '</td><td>' + gFuelLiters.toFixed(1) + ' لتر</td><td>—</td><td>—</td><td>' + gFuelCost.toLocaleString() + ' ج.م</td></tr></tbody></table></div>';
    }

    html += '<h4 style="margin:14px 0 8px; color:#0f172a;">🔧 ثالثاً: بيان تفصيلي لحركات صيانة الشهر</h4>';
    if (filtered.length === 0) {
        html += '<div style="padding:12px; background:#f8fafc; border-radius:8px; color:#64748b;">لا توجد حركات صيانة في هذا الشهر.</div>';
    } else {
        html += '<div class="table-container"><table><thead><tr><th>التاريخ</th><th>الكود</th><th>اللوحة</th><th>الفرع</th><th>العداد</th><th>البيان</th><th>زيوت</th><th>قطع غيار</th><th>مصنعية</th><th>الإجمالي</th></tr></thead><tbody>';
        filtered.forEach(r => {
            const tot = (+r.oil || 0) + (+r.parts || 0) + (+r.labor || 0);
            html += '<tr><td>' + normalizeDate(r.date) + '</td><td>' + r.car + '</td><td>' + r.plate + '</td><td>' + r.branch + '</td><td>' + r.km + '</td><td>' + r.desc + '</td><td>' + r.oil + '</td><td>' + r.parts + '</td><td>' + r.labor + '</td><td><b>' + tot + '</b></td></tr>';
        });
        html += '</tbody></table></div>';
    }
    container.innerHTML = html;
}

function exportMonthlyCSV() {
    const monthVal = document.getElementById('report-month')?.value || 'month';
    const filtered = getMonthlyFilteredRecords();
    const filteredFuel = getMonthlyFilteredFuel();
    if (filtered.length === 0 && filteredFuel.length === 0) { alert('لا توجد بيانات لتصديرها في هذا الشهر'); return; }
    let csvRows = [];
    if (filtered.length > 0) {
        csvRows.push("=== أولاً: حركات الصيانة ===");
        csvRows.push(["التاريخ","الكود","اللوحة","النوع","الفرع","العداد","البيان","زيوت","قطع غيار","مصنعية","الإجمالي"].join(","));
        filtered.forEach(r => { csvRows.push([normalizeDate(r.date), r.car, r.plate, r.type, r.branch, r.km, r.desc, r.oil, r.parts, r.labor, ((+r.oil||0) + (+r.parts||0) + (+r.labor||0))].map(v => '"' + v + '"').join(",")); });
    }
    if (filteredFuel.length > 0) {
        csvRows.push("", "=== ثانياً: حركات الوقود (بترو آب) ===");
        csvRows.push(["رقم الفاتورة","التاريخ","كود السيارة","اللوحة","الفرع","نوع الوقود","سعر اللتر","اللترات","التكلفة","رسوم الخدمة","الإجمالي","العداد","كم/لتر"].join(","));
        filteredFuel.forEach(f => { csvRows.push([f.invoiceId, normalizeDate(f.date), f.car, f.plate, f.branch, f.fuelType, f.price, f.liters, f.cost, f.fees, f.total, f.km, f.kmPerLiter].map(v => '"' + v + '"').join(",")); });
    }
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(["\uFEFF" + csvRows.join("\n")], { type: 'text/csv;charset=utf-8;' })); a.download = 'swat-monthly-report-' + monthVal + '.csv'; a.click();
}

function printMonthlyReport() {
    const pa = document.getElementById('print-area');
    pa.style.display = 'block';
    pa.innerHTML = '<div style="direction:rtl; font-family:Tahoma,sans-serif; padding:20px;"><div style="display:flex; justify-content:space-between; align-items:center; border-bottom:2px solid #0f172a; padding-bottom:10px; margin-bottom:20px;"><h2>شركة سوات — التقرير الشهري الشامل (صيانة + وقود)</h2><img src="logo.png" onerror="this.style.display=\'none\'" style="height:55px;"></div>' + document.getElementById('monthly-report-content').innerHTML + '</div>';
    window.print(); pa.style.display = 'none';
}

document.getElementById('form-pass')?.addEventListener('submit', function(e) {
    e.preventDefault();
    const p1v = document.getElementById('new-pass-1').value.trim(), p2v = document.getElementById('new-pass-2').value.trim();
    if (p1v !== p2v) { alert('كلمتا المرور غير متطابقتين!'); return; }
 currentUser.password = p1v; sessionStorage.setItem('swat_user', JSON.stringify(currentUser));
    sendToServer({ action: "change_password", username: currentUser.username, newPassword: p1v });
    alert('تم تغيير كلمة المرور بنجاح!'); this.reset(); closePanels();
});

document.getElementById('form-car')?.addEventListener('submit', function(e) {
    e.preventDefault();
    const oldCode = document.getElementById('edit-car-old-code').value.trim();
    const code = document.getElementById('new-car-code').value.trim();
    const licDate = normalizeDate(document.getElementById('new-car-license').value);
    const localLicenses = JSON.parse(localStorage.getItem('swat_licenses') || '{}');
    if (licDate) localLicenses[code] = licDate;
    localStorage.setItem('swat_licenses', JSON.stringify(localLicenses));
    const car = {
        plate: document.getElementById('new-car-plate').value.trim(), branch: document.getElementById('new-car-branch').value,
        type: document.getElementById('new-car-type').value.trim(), year: document.getElementById('new-car-year').value.trim(),
        chassis: document.getElementById('new-car-chassis').value.trim(), motor: document.getElementById('new-car-motor').value.trim(),
        licenseExpiry: licDate
    };
    if (oldCode && oldCode !== code) { delete carsDB[oldCode]; sendToServer({ action: "delete_car", code: oldCode }); }
    carsDB[code] = car;
    sendToServer({ action: oldCode ? "edit_car" : "add_car", code: code, car: car });
    closePanels(); renderCarsDirectory(); checkAllAlerts();
});

function startEditCar(code) {
    const c = carsDB[code];
    if (!c) { alert("بيانات السيارة غير موجودة: " + code); return; }
    const panel = document.getElementById('add-car-form');
    if (!panel) return;
    panel.style.display = 'block';
    const setVal = (id, val) => { const el = document.getElementById(id); if (el) el.value = val; };
    const titleEl = document.getElementById('car-form-title');
    if (titleEl) titleEl.innerText = "تعديل بيانات السيارة كود: " + code;
    setVal('edit-car-old-code', code); setVal('new-car-code', code); setVal('new-car-plate', c.plate || '');
    setVal('new-car-branch', c.branch || ''); setVal('new-car-type', c.type || ''); setVal('new-car-year', c.year || '');
    setVal('new-car-chassis', c.chassis || ''); setVal('new-car-motor', c.motor || '');
    setVal('new-car-license', normalizeDate(c.licenseExpiry || ''));
    panel.scrollIntoView({ behavior: 'smooth', block: 'center' });
}

function deleteCar(code) {
    if (confirm('هل أنت متأكد من حذف السيارة كود (' + code + ') نهائياً؟')) {
        delete carsDB[code]; renderCarsDirectory(); checkAllAlerts(); sendToServer({ action: "delete_car", code: code });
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
    const allChk = document.querySelector('#u-branches-box input[value="الكل"]');
    let selectedBranches = "الكل";
    if (!allChk || !allChk.checked) {
        const chks = [...document.querySelectorAll('.u-branch-chk:checked')].map(c => c.value);
        if (chks.length === 0) { alert('يرجى اختيار فرع واحد على الأقل للموظف!'); return; }
        selectedBranches = chks.join(', ');
    }
    const u = { name: document.getElementById('u-name').value.trim(), username: document.getElementById('u-user').value.trim(), password: document.getElementById('u-pass').value.trim(), role: document.getElementById('u-role').value, branch: selectedBranches };
    serverUsers = serverUsers.filter(x => String(x.username).trim().toLowerCase() !== u.username.toLowerCase());
    serverUsers.push(u); renderUsersTable(); sendToServer({ action: "add_user", user: u }); this.reset(); updateBranchesUI();
});

function deleteUser(username) {
    if (confirm('هل أنت متأكد من حذف الموظف (' + username + ')؟')) {
        serverUsers = serverUsers.filter(u => String(u.username).trim().toLowerCase() !== String(username).trim().toLowerCase());
        renderUsersTable(); sendToServer({ action: "delete_user", username: username });
    }
}

function renderUsersTable() {
    const ub = document.getElementById('users-body'); if (!ub) return;
    ub.innerHTML = getAllUsers().map(u => {
        const isMainAdmin = u.username.toLowerCase() === 'admin';
        const btn = !isMainAdmin ? '<button type="button" class="btn btn-danger" onclick="deleteUser(\'' + u.username + '\')">حذف</button>' : '<span style="color:#64748b;">أساسي</span>';
        return '<tr><td>' + u.name + '</td><td><b>' + u.username + '</b></td><td>' + u.password + '</td><td>' + (u.role === 'admin' ? 'مدير' : 'موظف') + '</td><td>' + u.branch + '</td><td>' + btn + '</td></tr>';
    }).join('');
}

function getLicenseBadge(expDate) {
    if (!expDate) return '<span style="color:#94a3b8;">غير مسجل</span>';
    const today = new Date(); today.setHours(0,0,0,0);
    const exp = new Date(expDate);
    const diffDays = Math.ceil((exp - today) / (1000 * 60 * 60 * 24));
    if (diffDays < 0) return '<span class="lic-expired">منتهية (' + expDate + ')</span>';
    if (diffDays <= 30) return '<span class="lic-soon">باقي ' + diffDays + ' يوم (' + expDate + ')</span>';
    return '<span class="lic-ok">' + expDate + '</span>';
}

function renderCarsDirectory() {
    const q = (document.getElementById('car-dir-search')?.value || '').toLowerCase();
    const cb = document.getElementById('cars-dir-body'); if (!cb) return;
    const isAdmin = currentUser && currentUser.role === 'admin';
    cb.innerHTML = Object.keys(carsDB)
        .filter(k => isBranchAllowed(carsDB[k].branch) && (k.includes(q) || (carsDB[k].plate && carsDB[k].plate.toLowerCase().includes(q)) || (carsDB[k].branch && carsDB[k].branch.toLowerCase().includes(q))))
        .map(k => {
            const ctrl = isAdmin ? '<td><button type="button" class="btn btn-edit" onclick="startEditCar(\'' + k + '\')">تعديل</button> <button type="button" class="btn btn-danger" onclick="deleteCar(\'' + k + '\')">حذف</button></td>' : '';
            return '<tr><td><b>' + k + '</b></td><td>' + (carsDB[k].plate || '') + '</td><td>' + (carsDB[k].branch || '') + '</td><td>' + (carsDB[k].type || '') + '</td><td>' + (carsDB[k].year || '') + '</td><td>' + (carsDB[k].chassis || '') + '</td><td>' + (carsDB[k].motor || '') + '</td><td>' + getLicenseBadge(carsDB[k].licenseExpiry) + '</td>' + ctrl + '</tr>';
        }).join('');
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
        return isBranchAllowed(r.branch) && (!b || r.branch === b) && (!f || d >= f) && (!t || d <= t) &&
            (String(r.car).toLowerCase().includes(s) || (r.plate && r.plate.toLowerCase().includes(s)) || (r.desc && r.desc.toLowerCase().includes(s)));
    });
    const rb = document.getElementById('records-body');
    if (rb) {
        rb.innerHTML = rows.map(r => {
            o += (+r.oil || 0); p += (+r.parts || 0); l += (+r.labor || 0);
            const invLink = r.invoiceUrl ? '<a href="' + r.invoiceUrl + '" target="_blank" title="عرض الفاتورة" style="text-decoration:none; font-size:1.1rem;">🧾</a>' : '<span style="color:#cbd5e1;">—</span>';
            const printBtn = '<button type="button" class="btn btn-print" onclick="printMaintenanceOrder(\'' + r.id + '\')">إذن</button> ';
            const adminBtns = isAdmin ? '<button type="button" class="btn btn-edit" onclick="startEditRecord(\'' + r.id + '\')">تعديل</button> <button type="button" class="btn btn-danger" onclick="deleteRecord(\'' + r.id + '\')">حذف</button>' : '';
            return '<tr><td>' + normalizeDate(r.date) + '</td><td><span class="badge">' + r.car + '</span></td><td>' + r.plate + '</td><td>' + (r.type || '-') + '</td><td>' + r.branch + '</td><td>' + r.km + '</td><td>' + r.desc + '</td><td>' + r.oil + '</td><td>' + r.parts + '</td><td>' + r.labor + '</td><td><b>' + ((+r.oil||0) + (+r.parts||0) + (+r.labor||0)) + '</b></td><td style="text-align:center;">' + invLink + '</td><td>' + (r.by || '') + '</td><td>' + printBtn + adminBtns + '</td></tr>';
        }).join('');
    }
    let fuelCost = 0, fuelLiters = 0;
    fuelRecords.filter(fr => {
        const d = normalizeDate(fr.date);
        return isBranchAllowed(fr.branch) && (!b || fr.branch === b) && (!f || d >= f) && (!t || d <= t) &&
            (String(fr.car).toLowerCase().includes(s) || (fr.plate && fr.plate.toLowerCase().includes(s)));
    }).forEach(fr => {
        fuelCost += (+fr.total || (+fr.cost + (+fr.fees || 0)) || 0);
        fuelLiters += (+fr.liters || 0);
    });
    document.getElementById('stat-total').innerText = (o + p + l + fuelCost).toLocaleString() + ' ج.م';
    document.getElementById('stat-oils').innerText = o.toLocaleString() + ' ج.م';
    document.getElementById('stat-parts').innerText = p.toLocaleString() + ' ج.م';
    document.getElementById('stat-labor').innerText = l.toLocaleString() + ' ج.م';
    document.getElementById('stat-count').innerText = rows.length;
    const sf = document.getElementById('stat-fuel');
    if (sf) sf.innerText = fuelCost.toLocaleString() + ' ج.م (' + fuelLiters.toFixed(0) + ' لتر)';
}

function checkAllAlerts() {
    const wrap = document.getElementById('alerts-wrapper');
    if (!wrap) return;
    let html = '';
    const lastOil = {}, maxKm = {};
    records.forEach(r => {
        if (!isBranchAllowed(r.branch)) return;
        const km = parseInt(r.km);
        if (!isNaN(km)) {
            if (!maxKm[r.car] || km > maxKm[r.car]) maxKm[r.car] = km;
            if ((+r.oil > 0 || (r.desc && r.desc.includes('زيت'))) && (!lastOil[r.car] || km > lastOil[r.car])) lastOil[r.car] = km;
        }
    });
    fuelRecords.forEach(f => {
        if (!isBranchAllowed(f.branch)) return;
        const km = parseInt(f.km);
        if (!isNaN(km) && km > 0) { if (!maxKm[f.car] || km > maxKm[f.car]) maxKm[f.car] = km; }
    });
    const oilDue = [];
    Object.keys(lastOil).forEach(car => {
        const diff = (maxKm[car] || 0) - lastOil[car];
        if (diff >= 4500) oilDue.push('سيارة <b>' + car + '</b> (' + (carsDB[car] ? carsDB[car].plate : '') + ') قطعت <b>' + diff + ' كم</b>');
    });
    if (oilDue.length > 0) html += '<div style="background:#fef2f2; border:1px solid #ef4444; border-right:5px solid #ef4444; color:#991b1b; padding:10px 14px; border-radius:10px; margin-bottom:10px; font-size:0.86rem;">🛢️ <b>تنبيه صيانة الزيوت:</b> ' + oilDue.join(' &nbsp;|&nbsp; ') + '</div>';
    const licDue = [];
    const today = new Date(); today.setHours(0,0,0,0);
    Object.keys(carsDB).forEach(code => {
        const c = carsDB[code];
        if (!isBranchAllowed(c.branch) || !c.licenseExpiry) return;
        const exp = new Date(c.licenseExpiry);
        const diffDays = Math.ceil((exp - today) / (1000 * 60 * 60 * 24));
        if (diffDays < 0) licDue.push('سيارة <b>' + code + '</b> (' + c.plate + ') <span style="color:#dc2626;">منتهية منذ ' + Math.abs(diffDays) + ' يوم</span>');
        else if (diffDays <= 30) licDue.push('سيارة <b>' + code + '</b> (' + c.plate + ') باقي <b>' + diffDays + ' يوم</b>');
    });
    if (licDue.length > 0) html += '<div style="background:#fffbeb; border:1px solid #f59e0b; border-right:5px solid #f59e0b; color:#92400e; padding:10px 14px; border-radius:10px; margin-bottom:14px; font-size:0.86rem;">🪪 <b>تنبيه التراخيص والتأمين:</b> ' + licDue.join(' &nbsp;|&nbsp; ') + '</div>';
    wrap.innerHTML = html;
}

function downloadExcelBackup() { downloadBackup(); }

function downloadBackup() {
    const backup = { exportedAt: new Date().toISOString(), carsDB: carsDB, records: records, fuelRecords: fuelRecords, branchesDB: branchesDB, users: serverUsers };
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' })); a.download = 'swat-fleet-backup-' + new Date().toISOString().slice(0,10) + '.json'; a.click();
}

function exportToCSV() {
    const header = ["التاريخ","الكود","اللوحة","النوع","الفرع","العداد","البيان","زيوت","قطع غيار","مصنعية","الإجمالي"].join(",");
    const lines = records.filter(r => isBranchAllowed(r.branch)).map(r => [normalizeDate(r.date), r.car, r.plate, r.type, r.branch, r.km, r.desc, r.oil, r.parts, r.labor, ((+r.oil||0) + (+r.parts||0) + (+r.labor||0))].map(v => '"' + v + '"').join(","));
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(["\uFEFF" + [header, ...lines].join("\n")], { type: 'text/csv;charset=utf-8;' })); a.download = 'swat.csv'; a.click();
}

if (sessionStorage.getItem('swat_user')) { currentUser = JSON.parse(sessionStorage.getItem('swat_user')); startApp(); syncOnline(); }
function importMaintenanceExcel(event) {
    const file = event.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = function(e) {
        try {
            const data = new Uint8Array(e.target.result);
            const workbook = XLSX.read(data, { type: 'array' });
            const firstSheet = workbook.Sheets[workbook.SheetNames[0]];
            const jsonRows = XLSX.utils.sheet_to_json(firstSheet, { defval: "" });

            if (!jsonRows.length) {
                alert("الملف فارغ!");
                return;
            }

            const newRecords = [];
            jsonRows.forEach((row, idx) => {
                // قراءة كود السيارة بمرونة أياً كان اسم العمود في الإكسل
                const carCode = String(row["كود السيارة"] || row["الكود"] || row["كود"] || row["car"] || "").trim();
                if (!carCode) return;

                // جلب بيانات السيارة المسجلة على السيستم لإكمال الناقص تلقائياً
                const carInfo = carsDB[carCode] || {};

                const rawDate = row["التاريخ"] || row["تاريخ"] || row["date"] || "";
                const dateStr = normalizeDate(rawDate);
                const plate = String(row["اللوحة"] || row["رقم اللوحة"] || row["plate"] || "").trim() || carInfo.plate || "غير مسجل";
                const branch = String(row["الفرع"] || row["branch"] || "").trim() || carInfo.branch || "غير محدد";
                const type = String(row["النوع"] || row["النوع والموديل"] || row["type"] || "").trim() || carInfo.type || "-";
                const km = String(row["العداد"] || row["قراءة العداد"] || row["km"] || "-").trim() || "-";
                const desc = String(row["البيان"] || row["بيان الصيانة"] || row["الوصف"] || row["desc"] || "صيانة سابقة").trim();
                const oil = Number(row["زيوت"] || row["زيوت وفلاتر"] || row["oil"] || 0) || 0;
                const parts = Number(row["قطع غيار"] || row["parts"] || 0) || 0;
                const labor = Number(row["مصنعية"] || row["المصنعية"] || row["labor"] || 0) || 0;
                const invoiceUrl = String(row["الفاتورة"] || row["رابط الفاتورة"] || row["invoiceUrl"] || "").trim();
                const recId = String(row["رقم الصيانة"] || row["رقم الإذن"] || row["id"] || ("IMP-" + Date.now() + "-" + idx)).trim();

                const recObj = {
                    id: recId,
                    date: dateStr,
                    car: carCode,
                    plate: plate,
                    type: type,
                    branch: branch,
                    km: km,
                    desc: desc,
                    oil: oil,
                    parts: parts,
                    labor: labor,
                    invoiceUrl: invoiceUrl,
                    by: (currentUser && currentUser.name) ? currentUser.name : "استيراد إكسل"
                };

                newRecords.push(recObj);
                records.unshift(recObj);
            });

            if (newRecords.length === 0) {
                alert("لم يتم العثور على صفوف صالحة! تأكد من وجود عمود باسم 'كود السيارة' أو 'الكود'.");
                return;
            }

            // تحديث الجدول فوراً وإرسال البيانات لجوجل شيت
            renderTable();
            if (typeof checkAllAlerts === "function") checkAllAlerts();
            sendToServer({ action: "import_records", rows: newRecords });

            alert("تم استيراد " + newRecords.length + " حركة صيانة بنجاح وإكمال بيانات اللوحات والفروع تلقائياً!");
        } catch (err) {
            alert("حدث خطأ أثناء قراءة الملف: " + err.message);
        } finally {
            event.target.value = "";
        }
    };
    reader.readAsArrayBuffer(file);
}
function importMaintenanceExcel(event) {
    const file = event.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = function(e) {
        try {
            const data = new Uint8Array(e.target.result);
            const workbook = XLSX.read(data, { type: 'array' });
            const firstSheet = workbook.Sheets[workbook.SheetNames[0]];
            const rowsMatrix = XLSX.utils.sheet_to_json(firstSheet, { header: 1, defval: "" });

            if (rowsMatrix.length < 2) {
                alert("الملف فارغ!");
                return;
            }

            const parseMoney = (val) => {
                if (typeof val === "number") return val;
                const cleaned = String(val || "").replace(/[^0-9.-]/g, "");
                return Number(cleaned) || 0;
            };

            const newRecords = [];
            for (let i = 1; i < rowsMatrix.length; i++) {
                const r = rowsMatrix[i];
                const carCode = String(r[0] || "").trim(); // العمود A: كود السيارة
                if (!carCode || carCode === "كود السيارة") continue;

                const carInfo = carsDB[carCode] || {};

                const dateStr = normalizeDate(r[2]); // العمود C: التاريخ
                const oil = parseMoney(r[3]);        // العمود D: تكلفة الزيوت والفلاتر
                const parts = parseMoney(r[4]);      // العمود E: تكلفة قطع الغيار
                const labor = parseMoney(r[5]);      // العمود F: مصنعيه
                const km = String(r[7] || "-").trim() || "-"; // العمود H: ك م الصيانه
                const desc = String(r[8] || "صيانة سابقة").trim(); // العمود I: البيان

                const recObj = {
                    id: "IMP-" + Date.now() + "-" + i,
                    date: dateStr,
                    car: carCode,
                    plate: carInfo.plate || "غير مسجل",
                    type: carInfo.type || "-",
                    branch: carInfo.branch || "غير محدد",
                    km: km,
                    desc: desc,
                    oil: oil,
                    parts: parts,
                    labor: labor,
                    invoiceUrl: "",
                    by: (currentUser && currentUser.name) ? currentUser.name : "استيراد إكسل"
                };

                newRecords.push(recObj);
                records.unshift(recObj);
            }

            if (newRecords.length === 0) {
                alert("لم يتم العثور على صفوف صالحة!");
                return;
            }

            renderTable();
            if (typeof checkAllAlerts === "function") checkAllAlerts();
            sendToServer({ action: "import_records", rows: newRecords });

            alert("تم استيراد " + newRecords.length + " حركة صيانة بنجاح!");
        } catch (err) {
            alert("حدث خطأ أثناء قراءة الملف: " + err.message);
        } finally {
            event.target.value = "";
        }
    };
    reader.readAsArrayBuffer(file);
}
