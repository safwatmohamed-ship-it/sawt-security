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

function importPetroAppExcel(event) {
    const file = event.target.files[0];
    if (!file) return;
    if (typeof XLSX === 'undefined') {
        alert("مكتبة قراءة الإكسل غير محملة، تأكد من الاتصال بالإنترنت وأعد تحميل الصفحة.");
        return;
    }
    const reader = new FileReader();
    reader.onload = function(e) {
        try {
            const data = new Uint8Array(e.target.result);
            const workbook = XLSX.read(data, { type: 'array', cellDates: true });
            const sheet = workbook.Sheets[workbook.SheetNames[0]];
            const rows = XLSX.utils.sheet_to_json(sheet, { header: 1, defval: "" });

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

                if (existingSet.has(invId)) {
                    skippedDup++;
                    continue;
                }

                const carCode = String(r[idxCode > -1 ? idxCode : 3] || "").trim();
                const carInfo = carsDB[carCode];
                const plate = carInfo ? carInfo.plate : String(r[idxVeh > -1 ? idxVeh : 2] || "").trim();
                const branch = (carInfo && carInfo.branch) ? carInfo.branch : String(r[idxBr > -1 ? idxBr : 1] || "").trim();

                const cost = parseFloat(r[idxCost > -1 ? idxCost : 8]) || 0;
                const fees = parseFloat(r[idxFees > -1 ? idxFees : 9]) || 0;
                const liters = parseFloat(r[idxLit > -1 ? idxLit : 10]) || 0;
                const price = parseFloat(r[idxPrice > -1 ? idxPrice : 5]) || 0;
                const km = parseFloat(r[idxKm > -1 ? idxKm : 11]) || 0;
                const kmPerLiter = parseFloat(r[idxKmL > -1 ? idxKmL : 6]) || 0;
                const literPer100Km = parseFloat(r[idxL100 > -1 ? idxL100 : 7]) || 0;
                const dateStr = normalizeDate(r[idxDate > -1 ? idxDate : 12]);

                parsedRows.push({
                    invoiceId: invId,
                    date: dateStr,
                    car: carCode,
                    plate: plate,
                    branch: branch,
                    fuelType: String(r[idxType > -1 ? idxType : 4] || "").trim(),
                    price: price,
                    liters: liters,
                    cost: cost,
                    fees: fees,
                    total: +(cost + fees).toFixed(2),
                    km: km,
                    kmPerLiter: kmPerLiter,
                    literPer100Km: literPer100Km
                });
                existingSet.add(invId);
            }

            event.target.value = "";
            if (parsedRows.length === 0) {
                alert(skippedDup > 0
                    ? `جميع الفواتير في الشيت (${skippedDup} فاتورة) مسجلة مسبقاً في السيستم!`
                    : "لم يتم العثور على حركات وقود صالحة داخل الملف.");
                return;
            }

            if (confirm(`تم قراءة ${parsedRows.length} حركة وقود جديدة بنجاح` + (skippedDup ? ` (تم تجاهل ${skippedDup} مكررة)` : ``) + `.\nهل تريد حفظها ومزامنتها مع السيستم الآن؟`)) {
                fuelRecords = [...parsedRows, ...fuelRecords];
                renderTable();
                sendToServer({ action: "import_fuel", rows: parsedRows });
                alert("جاري رفع حركات الوقود على السيرفر، ستظهر في الصفحة الرئيسية والتحليلات فوراً ✓");
            }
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
