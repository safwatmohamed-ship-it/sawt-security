// =========================================================
// حزمة المميزات الاحترافية الذكية - شركة سوات (الإصدار الشامل)
// =========================================================

// 1. دالة فتح الملف التاريخي الكامل لأي سيارة (Car History Card)
function openCarHistoryCard(carCode) {
    const code = String(carCode).trim();
    const car = (typeof carsDB !== 'undefined' && carsDB[code]) ? carsDB[code] : {};
    const carMaint = (typeof records !== 'undefined') ? records.filter(r => String(r.car).trim() === code) : [];
    const carFuel = (typeof fuelRecords !== 'undefined') ? fuelRecords.filter(f => String(f.car).trim() === code) : [];

    let totalOil = 0, totalParts = 0, totalLabor = 0;
    carMaint.forEach(r => {
        totalOil += Number(r.oil) || 0;
        totalParts += Number(r.parts) || 0;
        totalLabor += Number(r.labor) || 0;
    });
    const totalMaintCost = totalOil + totalParts + totalLabor;

    let totalFuelCost = 0, totalLiters = 0, kmLiters = [];
    carFuel.forEach(f => {
        totalFuelCost += Number(f.total) || 0;
        totalLiters += Number(f.liters) || 0;
        if (Number(f.kmPerLiter) > 0) kmLiters.push(Number(f.kmPerLiter));
    });
    const avgKmL = kmLiters.length ? (kmLiters.reduce((a,b)=>a+b,0)/kmLiters.length).toFixed(1) + ' كم/لتر' : '-';
    const grandTotal = totalMaintCost + totalFuelCost;

    let maintRowsHtml = carMaint.map(r => {
        const rowSum = (Number(r.oil)||0) + (Number(r.parts)||0) + (Number(r.labor)||0);
        return `<tr>
            <td style="padding:7px; border:1px solid #cbd5e1;">${r.date || '-'}</td>
            <td style="padding:7px; border:1px solid #cbd5e1;">${r.km || '-'}</td>
            <td style="padding:7px; border:1px solid #cbd5e1;">${r.desc || '-'}</td>
            <td style="padding:7px; border:1px solid #cbd5e1;">${Number(r.oil||0).toLocaleString('en-US')}</td>
            <td style="padding:7px; border:1px solid #cbd5e1;">${Number(r.parts||0).toLocaleString('en-US')}</td>
            <td style="padding:7px; border:1px solid #cbd5e1;">${Number(r.labor||0).toLocaleString('en-US')}</td>
            <td style="padding:7px; border:1px solid #cbd5e1; font-weight:bold;">${rowSum.toLocaleString('en-US')} ج.م</td>
        </tr>`;
    }).join('') || '<tr><td colspan="7" style="text-align:center; padding:10px;">لا توجد صيانات مسجلة</td></tr>';

    let fuelRowsHtml = carFuel.map(f => `<tr>
        <td style="padding:7px; border:1px solid #cbd5e1;">${f.date || '-'}</td>
        <td style="padding:7px; border:1px solid #cbd5e1;">${f.fuelType || '-'}</td>
        <td style="padding:7px; border:1px solid #cbd5e1;">${Number(f.liters||0).toFixed(1)} لتر</td>
        <td style="padding:7px; border:1px solid #cbd5e1;">${f.km || '-'}</td>
        <td style="padding:7px; border:1px solid #cbd5e1;">${f.kmPerLiter || '-'}</td>
        <td style="padding:7px; border:1px solid #cbd5e1; font-weight:bold; color:#0284c7;">${Number(f.total||0).toLocaleString('en-US')} ج.م</td>
    </tr>`).join('') || '<tr><td colspan="6" style="text-align:center; padding:10px;">لا توجد تفويلات مسجلة</td></tr>';

    showProModal(`
        <div id="car-profile-print" style="direction:rtl; font-family:'Cairo',Tahoma,sans-serif;">
            <div style="display:flex; justify-content:space-between; align-items:center; border-bottom:2px solid #0f172a; padding-bottom:12px; margin-bottom:14px; flex-wrap:wrap; gap:8px;">
                <div>
                    <h2 style="margin:0; color:#0f172a;">🗂️ السجل التاريخي الحافل للسيارة (${code})</h2>
                    <p style="margin:4px 0 0; color:#475569; font-size:0.86rem;">
                        اللوحة: <b>${car.plate || 'غير مسجل'}</b> | الفرع: <b>${car.branch || '-'}</b> | النوع: <b>${car.type || '-'} (${car.year || '-'})</b><br>
                        الشاسيه: <b>${car.chassis || '-'}</b> | الموتور: <b>${car.motor || '-'}</b> | انتهاء الترخيص: <b>${car.licenseExpiry || '-'}</b>
                    </p>
                </div>
                <div class="no-print" style="display:flex; gap:6px;">
                    <button class="btn btn-green" onclick="exportProCarExcel('${code}')">📊 Excel</button>
                    <button class="btn btn-red" onclick="downloadProPDF('car-profile-print', 'سجل_السيارة_${code}')">📄 PDF</button>
                    <button class="btn btn-dark" onclick="printProSection('car-profile-print')">🖨️ طباعة</button>
                </div>
            </div>

            <div style="display:grid; grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); gap:10px; margin-bottom:16px;">
                <div style="background:#f8fafc; padding:10px; border-radius:10px; border-right:4px solid #0f172a;">
                    <div style="font-size:0.78rem; color:#64748b;">الإجمالي الكلي منذ الدخول</div>
                    <div style="font-size:1.15rem; font-weight:800; color:#0f172a;">${grandTotal.toLocaleString('en-US')} ج.م</div>
                </div>
                <div style="background:#f8fafc; padding:10px; border-radius:10px; border-right:4px solid #ea580c;">
                    <div style="font-size:0.78rem; color:#64748b;">إجمالي الصيانات (${carMaint.length})</div>
                    <div style="font-size:1.15rem; font-weight:800; color:#ea580c;">${totalMaintCost.toLocaleString('en-US')} ج.م</div>
                </div>
                <div style="background:#f8fafc; padding:10px; border-radius:10px; border-right:4px solid #0284c7;">
                    <div style="font-size:0.78rem; color:#64748b;">إجمالي الوقود (${Math.round(totalLiters)} لتر)</div>
                    <div style="font-size:1.15rem; font-weight:800; color:#0284c7;">${totalFuelCost.toLocaleString('en-US')} ج.م</div>
                </div>
                <div style="background:#f8fafc; padding:10px; border-radius:10px; border-right:4px solid #16a34a;">
                    <div style="font-size:0.78rem; color:#64748b;">معدل الاستهلاك</div>
                    <div style="font-size:1.05rem; font-weight:800; color:#16a34a;">${avgKmL}</div>
                </div>
            </div>

            <h4 style="margin-bottom:6px; color:#0f172a;">🛠️ سجل الصيانات (${carMaint.length} حركة):</h4>
            <div style="max-height:220px; overflow-y:auto; margin-bottom:14px; border:1px solid #cbd5e1; border-radius:8px;">
                <table style="width:100%; border-collapse:collapse; text-align:right; font-size:0.82rem;">
                    <thead style="background:#0f172a; color:#fff; position:sticky; top:0;">
                        <tr><th style="padding:7px;">التاريخ</th><th style="padding:7px;">العداد</th><th style="padding:7px;">البيان</th><th style="padding:7px;">زيوت</th><th style="padding:7px;">قطع غيار</th><th style="padding:7px;">مصنعية</th><th style="padding:7px;">الإجمالي</th></tr>
                    </thead>
                    <tbody>${maintRowsHtml}</tbody>
                </table>
            </div>

            <h4 style="margin-bottom:6px; color:#0284c7;">⛽ سجل تفويلات الوقود (${carFuel.length} تفويلة):</h4>
            <div style="max-height:200px; overflow-y:auto; border:1px solid #cbd5e1; border-radius:8px;">
                <table style="width:100%; border-collapse:collapse; text-align:right; font-size:0.82rem;">
                    <thead style="background:#0284c7; color:#fff; position:sticky; top:0;">
                        <tr><th style="padding:7px;">التاريخ</th><th style="padding:7px;">نوع الوقود</th><th style="padding:7px;">اللترات</th><th style="padding:7px;">العداد</th><th style="padding:7px;">كم/لتر</th><th style="padding:7px;">الإجمالي</th></tr>
                    </thead>
                    <tbody>${fuelRowsHtml}</tbody>
                </table>
            </div>
        </div>
    `);
}

function exportProCarExcel(carCode) {
    if (typeof XLSX === 'undefined') { alert('مكتبة الإكسل غير محملة'); return; }
    const wb = XLSX.utils.book_new();
    const carMaint = (typeof records !== 'undefined') ? records.filter(r => String(r.car).trim() === carCode) : [];
    const carFuel = (typeof fuelRecords !== 'undefined') ? fuelRecords.filter(f => String(f.car).trim() === carCode) : [];
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(carMaint), "سجل_الصيانات");
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(carFuel), "سجل_الوقود");
    XLSX.writeFile(wb, `ملف_السيارة_${carCode}.xlsx`);
}

// 2. رادار كشف التلاعب والشذوذ المالي في الصيانات
function openAnomalyHunter() {
    if (typeof records === 'undefined' || !records.length) { alert("لا توجد بيانات لتحليلها"); return; }

    const carTotals = {};
    records.forEach(r => {
        const sum = (Number(r.oil)||0) + (Number(r.parts)||0) + (Number(r.labor)||0);
        if (!carTotals[r.car]) carTotals[r.car] = { car: r.car, plate: r.plate, branch: r.branch, total: 0, count: 0 };
        carTotals[r.car].total += sum;
        carTotals[r.car].count += 1;
    });
    const sortedCars = Object.values(carTotals).sort((a, b) => b.total - a.total);
    const avgCost = sortedCars.reduce((acc, c) => acc + c.total, 0) / (sortedCars.length || 1);
    const highSpenders = sortedCars.filter(c => c.total > avgCost * 1.8).slice(0, 15);

    const repeatedAlerts = [];
    const byCar = {};
    records.forEach(r => {
        if (!r.date || r.date.length < 10) return;
        if (!byCar[r.car]) byCar[r.car] = [];
        byCar[r.car].push(r);
    });

    Object.keys(byCar).forEach(code => {
        const list = byCar[code].sort((a, b) => a.date.localeCompare(b.date));
        for (let i = 1; i < list.length; i++) {
            const diffDays = Math.round((new Date(list[i].date) - new Date(list[i-1].date)) / 86400000);
            const cost2 = (Number(list[i].oil)||0) + (Number(list[i].parts)||0) + (Number(list[i].labor)||0);
            if (diffDays >= 0 && diffDays <= 10 && cost2 >= 500) {
                repeatedAlerts.push({ car: code, plate: list[i].plate, branch: list[i].branch, days: diffDays, date1: list[i-1].date, desc1: list[i-1].desc, date2: list[i].date, desc2: list[i].desc, cost2: cost2 });
            }
        }
    });

    const highHtml = highSpenders.map(c => `<tr>
        <td style="padding:7px; border:1px solid #cbd5e1;"><a href="javascript:void(0)" onclick="openCarHistoryCard('${c.car}')" style="color:#2563eb; font-weight:bold;">${c.car}</a></td>
        <td style="padding:7px; border:1px solid #cbd5e1;">${c.plate}</td>
        <td style="padding:7px; border:1px solid #cbd5e1;">${c.branch}</td>
        <td style="padding:7px; border:1px solid #cbd5e1;">${c.count}</td>
        <td style="padding:7px; border:1px solid #cbd5e1; color:#dc2626; font-weight:bold;">${Math.round(c.total).toLocaleString('en-US')} ج.م</td>
    </tr>`).join('') || '<tr><td colspan="5" style="text-align:center; padding:10px;">لا توجد سيارات تتخطى 180% من المتوسط</td></tr>';

    const repHtml = repeatedAlerts.slice(0, 25).map(a => `<tr>
        <td style="padding:7px; border:1px solid #cbd5e1;"><a href="javascript:void(0)" onclick="openCarHistoryCard('${a.car}')" style="color:#2563eb; font-weight:bold;">${a.car}</a> (${a.plate})</td>
        <td style="padding:7px; border:1px solid #cbd5e1; color:#ea580c; font-weight:bold;">خلال ${a.days} أيام</td>
        <td style="padding:7px; border:1px solid #cbd5e1;">${a.date1}: ${a.desc1}</td>
        <td style="padding:7px; border:1px solid #cbd5e1;">${a.date2}: ${a.desc2} (<b>${a.cost2.toLocaleString('en-US')} ج.م</b>)</td>
    </tr>`).join('') || '<tr><td colspan="4" style="text-align:center; padding:10px;">لا توجد صيانات متكررة مشبوهة</td></tr>';

    showProModal(`
        <div id="anomaly-print-area" style="direction:rtl; font-family:'Cairo',Tahoma,sans-serif;">
            <div style="display:flex; justify-content:space-between; align-items:center; border-bottom:2px solid #dc2626; padding-bottom:10px; margin-bottom:12px; flex-wrap:wrap; gap:8px;">
                <div>
                    <h2 style="color:#dc2626; margin:0;">🕵️ رادار كشف التلاعب والشذوذ المالي</h2>
                    <p style="color:#64748b; font-size:0.86rem; margin:3px 0 0;">متوسط تكلفة السيارة في الأسطول: <b>${Math.round(avgCost).toLocaleString('en-US')} ج.م</b></p>
                </div>
                <div class="no-print" style="display:flex; gap:6px;">
                    <button class="btn btn-green" onclick="exportTableToExcelPro('anomaly-high-tbl', 'كشف_الشذوذ_المالي')">📊 Excel</button>
                    <button class="btn btn-red" onclick="downloadProPDF('anomaly-print-area', 'تقرير_كشف_الشذوذ')">📄 PDF</button>
                </div>
            </div>
            <h4 style="margin-bottom:6px;">🔥 1. أعلى السيارات استنزافاً للميزانية (تخطت 180% من المتوسط):</h4>
            <div style="max-height:210px; overflow-y:auto; margin-bottom:14px; border:1px solid #cbd5e1; border-radius:8px;">
                <table id="anomaly-high-tbl" style="width:100%; border-collapse:collapse; text-align:right; font-size:0.83rem;">
                    <thead style="background:#dc2626; color:#fff;"><tr><th style="padding:7px;">الكود</th><th style="padding:7px;">اللوحة</th><th style="padding:7px;">الفرع</th><th style="padding:7px;">الحركات</th><th style="padding:7px;">التكلفة</th></tr></thead>
                    <tbody>${highHtml}</tbody>
                </table>
            </div>
            <h4 style="margin-bottom:6px;">⚠️ 2. صيانات متكررة لنفس السيارة خلال أقل من 10 أيام:</h4>
            <div style="max-height:210px; overflow-y:auto; border:1px solid #cbd5e1; border-radius:8px;">
                <table style="width:100%; border-collapse:collapse; text-align:right; font-size:0.83rem;">
                    <thead style="background:#ea580c; color:#fff;"><tr><th style="padding:7px;">السيارة</th><th style="padding:7px;">الفاصل</th><th style="padding:7px;">الصيانة الأولى</th><th style="padding:7px;">الصيانة الثانية</th></tr></thead>
                    <tbody>${repHtml}</tbody>
                </table>
            </div>
        </div>
    `);
}

// 3. شاشة الرقابة والمقارنة الذكية للوقود (PetroApp Fuel Audit)
function openFuelAuditModal() {
    if (typeof fuelRecords === 'undefined' || !fuelRecords.length) {
        alert("لا توجد بيانات وقود (PetroApp) مسجلة حالياً للتحليل.");
        return;
    }

    // أ) كشف التفويلات المزدوجة في نفس اليوم لنفس السيارة
    const sameDayMap = {};
    const duplicateFills = [];
    fuelRecords.forEach(f => {
        const key = `${f.car}_${f.date}`;
        if (!sameDayMap[key]) sameDayMap[key] = [];
        sameDayMap[key].push(f);
    });
    Object.values(sameDayMap).forEach(list => {
        if (list.length > 1) {
            const totalL = list.reduce((s, x) => s + (Number(x.liters)||0), 0);
            const totalC = list.reduce((s, x) => s + (Number(x.total)||0), 0);
            duplicateFills.push({
                car: list[0].car, plate: list[0].plate, branch: list[0].branch,
                date: list[0].date, count: list.length, liters: totalL, cost: totalC
            });
        }
    });

    // ب) ترتيب السيارات الأعلى استهلاكاً للوقود
    const carFuelMap = {};
    fuelRecords.forEach(f => {
        if (!carFuelMap[f.car]) carFuelMap[f.car] = { car: f.car, plate: f.plate, branch: f.branch, count: 0, liters: 0, cost: 0, kmL: [] };
        carFuelMap[f.car].count++;
        carFuelMap[f.car].liters += Number(f.liters) || 0;
        carFuelMap[f.car].cost += Number(f.total) || 0;
        if (Number(f.kmPerLiter) > 0) carFuelMap[f.car].kmL.push(Number(f.kmPerLiter));
    });
    const topFuelCars = Object.values(carFuelMap).sort((a, b) => b.cost - a.cost).slice(0, 15);

    const dupHtml = duplicateFills.map(d => `<tr>
        <td style="padding:7px; border:1px solid #cbd5e1;"><a href="javascript:void(0)" onclick="openCarHistoryCard('${d.car}')" style="color:#2563eb; font-weight:bold;">${d.car}</a></td>
        <td style="padding:7px; border:1px solid #cbd5e1;">${d.plate}</td>
        <td style="padding:7px; border:1px solid #cbd5e1;">${d.branch}</td>
        <td style="padding:7px; border:1px solid #cbd5e1;">${d.date}</td>
        <td style="padding:7px; border:1px solid #cbd5e1; color:#dc2626; font-weight:bold;">${d.count} مرات في نفس اليوم</td>
        <td style="padding:7px; border:1px solid #cbd5e1;">${d.liters.toFixed(1)} لتر</td>
        <td style="padding:7px; border:1px solid #cbd5e1; font-weight:bold;">${Math.round(d.cost).toLocaleString('en-US')} ج.م</td>
    </tr>`).join('') || '<tr><td colspan="7" style="text-align:center; padding:10px;">ممتاز! لا توجد تفويلات مكررة في نفس اليوم</td></tr>';

    const topHtml = topFuelCars.map(c => {
        const avg = c.kmL.length ? (c.kmL.reduce((a,b)=>a+b,0)/c.kmL.length).toFixed(1) + ' كم/لتر' : '-';
        return `<tr>
            <td style="padding:7px; border:1px solid #cbd5e1;"><a href="javascript:void(0)" onclick="openCarHistoryCard('${c.car}')" style="color:#2563eb; font-weight:bold;">${c.car}</a></td>
            <td style="padding:7px; border:1px solid #cbd5e1;">${c.plate}</td>
            <td style="padding:7px; border:1px solid #cbd5e1;">${c.branch}</td>
            <td style="padding:7px; border:1px solid #cbd5e1;">${c.count}</td>
            <td style="padding:7px; border:1px solid #cbd5e1;">${Math.round(c.liters).toLocaleString('en-US')} لتر</td>
            <td style="padding:7px; border:1px solid #cbd5e1;">${avg}</td>
            <td style="padding:7px; border:1px solid #cbd5e1; color:#0284c7; font-weight:bold;">${Math.round(c.cost).toLocaleString('en-US')} ج.م</td>
        </tr>`;
    }).join('');

    showProModal(`
        <div id="fuel-audit-print" style="direction:rtl; font-family:'Cairo',Tahoma,sans-serif;">
            <div style="display:flex; justify-content:space-between; align-items:center; border-bottom:2px solid #0284c7; padding-bottom:10px; margin-bottom:12px; flex-wrap:wrap; gap:8px;">
                <div>
                    <h2 style="color:#0284c7; margin:0;">⛽ الرقابة والمقارنة الذكية للوقود (PetroApp Audit)</h2>
                    <p style="color:#64748b; font-size:0.86rem; margin:3px 0 0;">كشف التفويلات المتكررة والسيارات الأعلى استهلاكاً</p>
                </div>
                <div class="no-print" style="display:flex; gap:6px;">
                    <button class="btn btn-green" onclick="exportFuelAuditExcel()">📊 Excel</button>
                    <button class="btn btn-red" onclick="downloadProPDF('fuel-audit-print', 'تقرير_رقابة_الوقود')">📄 PDF</button>
                </div>
            </div>

            <h4 style="color:#dc2626; margin-bottom:6px;">🚨 1. تنبيهات التفويل المزدوج (أكثر من مرة في نفس اليوم):</h4>
            <div style="max-height:200px; overflow-y:auto; margin-bottom:14px; border:1px solid #cbd5e1; border-radius:8px;">
                <table id="fuel-dup-tbl" style="width:100%; border-collapse:collapse; text-align:right; font-size:0.82rem;">
                    <thead style="background:#dc2626; color:#fff;"><tr><th style="padding:7px;">الكود</th><th style="padding:7px;">اللوحة</th><th style="padding:7px;">الفرع</th><th style="padding:7px;">التاريخ</th><th style="padding:7px;">التكرار</th><th style="padding:7px;">اللترات</th><th style="padding:7px;">الإجمالي</th></tr></thead>
                    <tbody>${dupHtml}</tbody>
                </table>
            </div>

            <h4 style="color:#0f172a; margin-bottom:6px;">📊 2. أعلى 15 سيارة استهلاكاً للوقود:</h4>
            <div style="max-height:220px; overflow-y:auto; border:1px solid #cbd5e1; border-radius:8px;">
                <table id="fuel-top-tbl" style="width:100%; border-collapse:collapse; text-align:right; font-size:0.82rem;">
                    <thead style="background:#0284c7; color:#fff;"><tr><th style="padding:7px;">الكود</th><th style="padding:7px;">اللوحة</th><th style="padding:7px;">الفرع</th><th style="padding:7px;">التفويلات</th><th style="padding:7px;">إجمالي اللترات</th><th style="padding:7px;">المعدل</th><th style="padding:7px;">التكلفة</th></tr></thead>
                    <tbody>${topHtml}</tbody>
                </table>
            </div>
        </div>
    `);
}

function exportFuelAuditExcel() {
    if (typeof XLSX === 'undefined') { alert('مكتبة الإكسل غير محملة'); return; }
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, XLSX.utils.table_to_sheet(document.getElementById('fuel-dup-tbl')), "تفويلات_مزدوجة");
    XLSX.utils.book_append_sheet(wb, XLSX.utils.table_to_sheet(document.getElementById('fuel-top-tbl')), "الأعلى_استهلاكا");
    XLSX.writeFile(wb, `تقرير_رقابة_الوقود_${new Date().toISOString().slice(0,10)}.xlsx`);
}

// 4. لوحة الإدارة التنفيذية السريعة (One-Page Executive Summary)
function openExecutiveSummary() {
    const allRecs = (typeof records !== 'undefined') ? records : [];
    const allFuel = (typeof fuelRecords !== 'undefined') ? fuelRecords : [];

    // تحديد الشهر الحالي والشهر السابق من أحدث البيانات
    const monthsSet = new Set();
    allRecs.forEach(r => { if (r.date && r.date.length >= 7) monthsSet.add(r.date.slice(0, 7)); });
    allFuel.forEach(f => { if (f.date && f.date.length >= 7) monthsSet.add(f.date.slice(0, 7)); });
    const sortedMonths = Array.from(monthsSet).sort().reverse();
    const curM = sortedMonths[0] || new Date().toISOString().slice(0, 7);
    const prevM = sortedMonths[1] || '';

    const sumMonth = (ym) => {
        let mCost = 0, fCost = 0, count = 0;
        allRecs.filter(r => (r.date||'').startsWith(ym)).forEach(r => { mCost += (Number(r.oil)||0)+(Number(r.parts)||0)+(Number(r.labor)||0); count++; });
        allFuel.filter(f => (f.date||'').startsWith(ym)).forEach(f => { fCost += Number(f.total)||0; });
        return { mCost, fCost, total: mCost + fCost, count };
    };

    const curStats = sumMonth(curM);
    const prevStats = prevM ? sumMonth(prevM) : { mCost: 0, fCost: 0, total: 0, count: 0 };
    const diffPct = prevStats.total > 0 ? (((curStats.total - prevStats.total) / prevStats.total) * 100).toFixed(1) : '0';

    // ترتيب كفاءة الفروع
    const bMap = {};
    allRecs.forEach(r => {
        const b = r.branch || 'غير محدد';
        if (!bMap[b]) bMap[b] = { branch: b, cars: new Set(), total: 0 };
        bMap[b].cars.add(r.car);
        bMap[b].total += (Number(r.oil)||0)+(Number(r.parts)||0)+(Number(r.labor)||0);
    });
    allFuel.forEach(f => {
        const b = f.branch || 'غير محدد';
        if (!bMap[b]) bMap[b] = { branch: b, cars: new Set(), total: 0 };
        bMap[b].cars.add(f.car);
        bMap[b].total += Number(f.total)||0;
    });
    const bSorted = Object.values(bMap).map(b => ({
        branch: b.branch, cars: b.cars.size, total: b.total, avg: b.total / (b.cars.size || 1)
    })).sort((a, b) => a.avg - b.avg);

    // أعلى 5 سيارات تكلفة
    const cMap = {};
    allRecs.forEach(r => {
        if (!cMap[r.car]) cMap[r.car] = { car: r.car, plate: r.plate, branch: r.branch, total: 0 };
        cMap[r.car].total += (Number(r.oil)||0)+(Number(r.parts)||0)+(Number(r.labor)||0);
    });
    allFuel.forEach(f => {
        if (!cMap[f.car]) cMap[f.car] = { car: f.car, plate: f.plate, branch: f.branch, total: 0 };
        cMap[f.car].total += Number(f.total)||0;
    });
    const top5Cars = Object.values(cMap).sort((a, b) => b.total - a.total).slice(0, 5);

    const bRows = bSorted.map((b, i) => `<tr>
        <td style="padding:6px; border:1px solid #cbd5e1;">${i+1}</td>
        <td style="padding:6px; border:1px solid #cbd5e1;"><b>${b.branch}</b></td>
        <td style="padding:6px; border:1px solid #cbd5e1;">${b.cars} سيارة</td>
        <td style="padding:6px; border:1px solid #cbd5e1;">${Math.round(b.total).toLocaleString('en-US')} ج.م</td>
        <td style="padding:6px; border:1px solid #cbd5e1; font-weight:bold; color:#0f172a;">${Math.round(b.avg).toLocaleString('en-US')} ج.م</td>
    </tr>`).join('');

    const cRows = top5Cars.map((c, i) => `<tr>
        <td style="padding:6px; border:1px solid #cbd5e1;">${i+1}</td>
        <td style="padding:6px; border:1px solid #cbd5e1;"><b>${c.car}</b> (${c.plate})</td>
        <td style="padding:6px; border:1px solid #cbd5e1;">${c.branch}</td>
        <td style="padding:6px; border:1px solid #cbd5e1; color:#dc2626; font-weight:bold;">${Math.round(c.total).toLocaleString('en-US')} ج.م</td>
    </tr>`).join('');

    showProModal(`
        <div id="exec-summary-print" style="direction:rtl; font-family:'Cairo',Tahoma,sans-serif; padding:5px;">
            <div style="display:flex; justify-content:space-between; align-items:center; border-bottom:3px solid #0f172a; padding-bottom:10px; margin-bottom:14px;">
                <div>
                    <h2 style="margin:0; color:#0f172a;">شركة سوات للأمن والحراسة ونقل الأموال</h2>
                    <p style="margin:3px 0 0; color:#475569; font-weight:bold;">📑 الملخص التنفيذي للإدارة العليا — أداء الأسطول والتشغيل</p>
                </div>
                <div class="no-print" style="display:flex; gap:6px;">
                    <button class="btn btn-green" onclick="exportExecExcel()">📊 Excel</button>
                    <button class="btn btn-red" onclick="downloadProPDF('exec-summary-print', 'الملخص_التنفيذي_سوات')">📄 PDF</button>
                </div>
            </div>

            <div style="display:grid; grid-template-columns: repeat(3, 1fr); gap:10px; margin-bottom:15px;">
                <div style="background:#f8fafc; padding:10px; border-radius:8px; border-right:4px solid #2563eb;">
                    <div style="font-size:0.78rem; color:#64748b;">إجمالي أحدث شهر (${curM})</div>
                    <div style="font-size:1.15rem; font-weight:800;">${Math.round(curStats.total).toLocaleString('en-US')} ج.م</div>
                </div>
                <div style="background:#f8fafc; padding:10px; border-radius:8px; border-right:4px solid #64748b;">
                    <div style="font-size:0.78rem; color:#64748b;">الشهر السابق (${prevM || '-'})</div>
                    <div style="font-size:1.15rem; font-weight:800;">${Math.round(prevStats.total).toLocaleString('en-US')} ج.م</div>
                </div>
                <div style="background:#f8fafc; padding:10px; border-radius:8px; border-right:4px solid ${Number(diffPct) > 0 ? '#dc2626' : '#16a34a'};">
                    <div style="font-size:0.78rem; color:#64748b;">نسبة التغير الشهري</div>
                    <div style="font-size:1.15rem; font-weight:800; color:${Number(diffPct) > 0 ? '#dc2626' : '#16a34a'};">${Number(diffPct) > 0 ? '+' + diffPct : diffPct}%</div>
                </div>
            </div>

            <h4 style="margin-bottom:6px; color:#0f172a;">🏆 ترتيب كفاءة الفروع (من الأقل تكلفة للسيارة إلى الأعلى):</h4>
            <table id="exec-branch-tbl" style="width:100%; border-collapse:collapse; text-align:right; font-size:0.82rem; margin-bottom:14px;">
                <thead style="background:#0f172a; color:#fff;"><tr><th style="padding:6px;">#</th><th style="padding:6px;">الفرع</th><th style="padding:6px;">السيارات</th><th style="padding:6px;">الإجمالي</th><th style="padding:6px;">متوسط السيارة</th></tr></thead>
                <tbody>${bRows}</tbody>
            </table>

            <h4 style="margin-bottom:6px; color:#dc2626;">🚨 أعلى 5 سيارات تكلفة في الأسطول:</h4>
            <table id="exec-cars-tbl" style="width:100%; border-collapse:collapse; text-align:right; font-size:0.82rem;">
                <thead style="background:#dc2626; color:#fff;"><tr><th style="padding:6px;">#</th><th style="padding:6px;">السيارة</th><th style="padding:6px;">الفرع</th><th style="padding:6px;">إجمالي التكلفة</th></tr></thead>
                <tbody>${cRows}</tbody>
            </table>
        </div>
    `);
}

function exportExecExcel() {
    if (typeof XLSX === 'undefined') { alert('مكتبة الإكسل غير محملة'); return; }
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, XLSX.utils.table_to_sheet(document.getElementById('exec-branch-tbl')), "كفاءة_الفروع");
    XLSX.utils.book_append_sheet(wb, XLSX.utils.table_to_sheet(document.getElementById('exec-cars-tbl')), "أعلى_5_سيارات");
    XLSX.writeFile(wb, `الملخص_التنفيذي_سوات_${new Date().toISOString().slice(0,10)}.xlsx`);
}

// 5. إرسال أمر الشغل واتساب
function sendWhatsAppOrder(id) {
    const r = (typeof records !== 'undefined') ? records.find(x => String(x.id) === String(id)) : null;
    if (!r) return;
    const total = (Number(r.oil)||0) + (Number(r.parts)||0) + (Number(r.labor)||0);
    const msg = `*شركة سوات — أمر شغل صيانة* 🛠️\n• *التاريخ:* ${r.date}\n• *كود السيارة:* ${r.car} (${r.plate})\n• *الفرع:* ${r.branch}\n• *العداد:* ${r.km} كم\n• *البيان:* ${r.desc}\n• *الإجمالي:* *${total.toLocaleString('en-US')} ج.م*`;
    window.open('https://wa.me/?text=' + encodeURIComponent(msg), '_blank');
}

// 6. تنبيهات التراخيص الذكية فقط
function renderSmartLicenseAlerts() {
    const wrapper = document.getElementById('alerts-wrapper');
    if (!wrapper || typeof carsDB === 'undefined') return;
    wrapper.style.display = 'block';

    const today = new Date();
    const alerts = [];
    Object.keys(carsDB).forEach(code => {
        const c = carsDB[code];
        if (!c.licenseExpiry) return;
        const exp = new Date(c.licenseExpiry);
        if (isNaN(exp.getTime())) return;
        const diffDays = Math.ceil((exp - today) / 86400000);
        if (diffDays <= 30) alerts.push({ code, plate: c.plate, branch: c.branch, days: diffDays });
    });

    if (!alerts.length) { wrapper.innerHTML = ''; return; }
    alerts.sort((a, b) => a.days - b.days);
    const items = alerts.map(a => {
        const st = a.days < 0 ? `<span style="color:#dc2626; font-weight:800;">منتهية منذ ${Math.abs(a.days)} يوم</span>` : `<span style="color:#b45309; font-weight:800;">باقي ${a.days} يوم</span>`;
        return `<a href="javascript:void(0)" onclick="openCarHistoryCard('${a.code}')" style="color:#0f172a; font-weight:bold;">${a.code}</a> [${a.plate} - ${a.branch}] (${st})`;
    }).join(' &nbsp;|&nbsp; ');

    wrapper.innerHTML = `<div style="background:#fef2f2; border:1px solid #fecaca; border-right:5px solid #dc2626; padding:10px 14px; border-radius:10px; margin-bottom:14px; font-size:0.82rem; color:#7f1d1d;">
        🚨 <b>تنبيه التراخيص (${alerts.length} سيارة):</b> ${items}
    </div>`;
}

// دوال مساعدة للنافذة المنبثقة وتحميل PDF و Excel
function showProModal(innerHtml) {
    let modal = document.getElementById('pro-feature-modal');
    if (!modal) {
        modal = document.createElement('div');
        modal.id = 'pro-feature-modal';
        modal.style.cssText = 'position:fixed; inset:0; background:rgba(15,23,42,0.72); z-index:9999; display:flex; align-items:center; justify-content:center; padding:15px;';
        document.body.appendChild(modal);
    }
    modal.style.display = 'flex';
    modal.innerHTML = `<div style="background:#fff; width:100%; max-width:950px; max-height:92vh; overflow-y:auto; border-radius:14px; padding:22px; position:relative; box-shadow:0 20px 40px rgba(0,0,0,0.3);">
        <button onclick="document.getElementById('pro-feature-modal').style.display='none'" style="position:sticky; top:0; float:left; background:#dc2626; color:#fff; border:none; border-radius:8px; padding:5px 12px; font-weight:bold; cursor:pointer; z-index:10;">✕ إغلاق</button>
        ${innerHtml}
    </div>`;
}

function printProSection(elementId) {
    const content = document.getElementById(elementId).innerHTML;
    const pa = document.getElementById('print-area');
    pa.style.display = 'block';
    pa.innerHTML = content;
    window.print();
    pa.style.display = 'none';
}

function exportTableToExcelPro(tableId, fileName) {
    if (typeof XLSX === 'undefined') { alert('مكتبة الإكسل غير محملة'); return; }
    const tbl = document.getElementById(tableId);
    if (!tbl) return;
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, XLSX.utils.table_to_sheet(tbl), fileName.slice(0, 30));
    XLSX.writeFile(wb, `${fileName}_${new Date().toISOString().slice(0,10)}.xlsx`);
}

async function downloadProPDF(elementId, fileName) {
    if (typeof html2canvas === 'undefined' || typeof window.jspdf === 'undefined') {
        printProSection(elementId);
        return;
    }
    const el = document.getElementById(elementId);
    if (!el) return;
    const hiddenBtns = el.querySelectorAll('.no-print');
    hiddenBtns.forEach(b => b.style.display = 'none');

    try {
        const canvas = await html2canvas(el, { scale: 2, useCORS: true, backgroundColor: '#ffffff' });
        const imgData = canvas.toDataURL('image/png');
        const { jsPDF } = window.jspdf;
        const pdf = new jsPDF('p', 'mm', 'a4');
        const pdfW = pdf.internal.pageSize.getWidth() - 16;
        const pdfH = (canvas.height * pdfW) / canvas.width;
        pdf.addImage(imgData, 'PNG', 8, 8, pdfW, Math.min(pdfH, 280));
        pdf.save(`${fileName}_${new Date().toISOString().slice(0,10)}.pdf`);
    } catch (e) {
        printProSection(elementId);
    } finally {
        hiddenBtns.forEach(b => b.style.display = '');
    }
}

// مراقبة الجداول لإضافة الأزرار وربط الضغط على كود السيارة في الجدول الرئيسي ودليل السيارات
setInterval(() => {
    // 1. الجدول الرئيسي
    const tbody = document.getElementById('records-body');
    if (tbody) {
        tbody.querySelectorAll('tr').forEach(tr => {
            const cells = tr.querySelectorAll('td');
            if (cells.length >= 14) {
                const codeCell = cells[1];
                if (!codeCell.dataset.proBound) {
                    codeCell.dataset.proBound = '1';
                    codeCell.style.cssText += 'cursor:pointer; color:#2563eb; text-decoration:underline; font-weight:800;';
                    codeCell.title = 'اضغط لعرض السجل التاريخي الحافل للسيارة';
                    codeCell.onclick = () => openCarHistoryCard(codeCell.textContent.trim());
                }
                const actionCell = cells[13];
                if (!actionCell.querySelector('.btn-wa-pro')) {
                    const printBtn = actionCell.querySelector('.btn-print');
                    const match = printBtn ? printBtn.getAttribute('onclick')?.match(/printMaintenanceOrder\(['"]?([^'")]+)['"]?\)/) : null;
                    if (match && match[1]) {
                        const waBtn = document.createElement('button');
                        waBtn.className = 'btn btn-wa-pro';
                        waBtn.style.cssText = 'background:#16a34a; padding:4px 7px; font-size:0.75rem; margin-right:3px;';
                        waBtn.innerHTML = '💬';
                        waBtn.title = 'إرسال أمر الشغل واتساب';
                        waBtn.onclick = () => sendWhatsAppOrder(match[1]);
                        actionCell.appendChild(waBtn);
                    }
                }
            }
        });
    }

    // 2. دليل السيارات (بيانات السيارات)
    const carsBody = document.getElementById('cars-dir-body');
    if (carsBody) {
        carsBody.querySelectorAll('tr').forEach(tr => {
            const cells = tr.querySelectorAll('td');
            if (cells.length >= 2) {
                const codeCell = cells[0];
                if (!codeCell.dataset.proBound) {
                    codeCell.dataset.proBound = '1';
                    codeCell.style.cssText += 'cursor:pointer; color:#2563eb; text-decoration:underline; font-weight:800;';
                    codeCell.title = 'اضغط لعرض السجل التاريخي الحافل للسيارة';
                    codeCell.onclick = () => openCarHistoryCard(codeCell.textContent.trim());
                }
            }
        });
    }

    // 3. استبدال تنبيه الزيوت بالتنبيه الذكي للتراخيص
    const wrapper = document.getElementById('alerts-wrapper');
    if (wrapper && wrapper.innerHTML.includes('تنبيه صيانة الزيوت')) {
        renderSmartLicenseAlerts();
    }
}, 800);
