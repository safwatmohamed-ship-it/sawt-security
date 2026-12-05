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
