// =========================================================
// حزمة المميزات الاحترافية الذكية - شركة سوات (الإصدار الشامل)
// =========================================================

(function loadExportLibs() {
    if (typeof XLSX === 'undefined') {
        const s1 = document.createElement('script');
        s1.src = 'https://cloudflare.com';
        document.head.appendChild(s1);
    }
    if (typeof html2pdf === 'undefined') {
        const s2 = document.createElement('script');
        s2.src = 'https://cloudflare.com';
        document.head.appendChild(s2);
    }
})();

function exportDataToExcel(sheetsData, fileName) {
    if (typeof XLSX === 'undefined') { alert('جاري تحميل مكتبة الإكسل، حاول بعد ثوانٍ...'); return; }
    const wb = XLSX.utils.book_new();
    sheetsData.forEach(s => {
        const ws = XLSX.utils.json_to_sheet(s.rows);
        XLSX.utils.book_append_sheet(wb, ws, s.name.slice(0, 31));
    });
    XLSX.writeFile(wb, `${fileName}_${new Date().toISOString().slice(0, 10)}.xlsx`);
}

function exportElementToPDF(elementId, fileName, titleText) {
    const el = document.getElementById(elementId);
    if (!el) return;
    if (typeof html2pdf === 'undefined') {
        window.print();
        return;
    }
    const clone = el.cloneNode(true);
    clone.querySelectorAll('.no-print, button').forEach(b => b.remove());
    const wrapper = document.createElement('div');
    wrapper.style.cssText = 'direction:rtl; font-family:Tahoma,Arial,sans-serif; padding:15px; background:#fff; color:#0f172a;';
    wrapper.innerHTML = `
        <div style="display:flex; justify-content:space-between; align-items:center; border-bottom:3px solid #0f172a; padding-bottom:10px; margin-bottom:15px;">
            <div>
                <h2 style="margin:0; font-size:18px; color:#0f172a;">شركة سوات للأمن والحراسة ونقل الأموال</h2>
                <p style="margin:4px 0 0; font-size:13px; color:#475569; font-weight:bold;">${titleText}</p>
                <p style="margin:2px 0 0; font-size:11px; color:#64748b;">تاريخ الاستخراج: ${new Date().toLocaleDateString('ar-EG')}</p>
            </div>
            <img src="logo.png" onerror="this.style.display='none'" style="height:55px;">
        </div>
    `;
    wrapper.appendChild(clone);
    document.body.appendChild(wrapper);

    html2pdf().set({
        margin: 8,
        filename: `${fileName}_${new Date().toISOString().slice(0, 10)}.pdf`,
        image: { type: 'jpeg', quality: 0.98 },
        html2canvas: { scale: 2, useCORS: true },
        jsPDF: { unit: 'mm', format: 'a4', orientation: 'landscape' }
    }).from(wrapper).save().then(() => {
        document.body.removeChild(wrapper);
    });
}

// =========================================================
// 1. الملف التاريخي الشامل لكل سيارة (Car History Card)
// =========================================================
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

    let totalFuelCost = 0, totalLiters = 0, kmSum = 0, kmCnt = 0;
    carFuel.forEach(f => {
        totalFuelCost += Number(f.total) || 0;
        totalLiters += Number(f.liters) || 0;
        if (Number(f.kmPerLiter) > 0) { kmSum += Number(f.kmPerLiter); kmCnt++; }
    });
    const avgConsumption = kmCnt > 0 ? (kmSum / kmCnt).toFixed(1) + ' كم/لتر' : '-';
    const grandTotal = totalMaintCost + totalFuelCost;

    const sortedFuel = [...carFuel].sort((a, b) => String(a.date || '').localeCompare(String(b.date || '')) || (Number(a.km)||0) - (Number(b.km)||0));
    let totalCarDistance = 0;
    const fuelWithDist = sortedFuel.map((f, i) => {
        const currKm = Number(f.km) || 0;
        const prevKm = i > 0 ? (Number(sortedFuel[i - 1].km) || 0) : 0;
        const dist = (i > 0 && currKm > prevKm && prevKm > 0) ? (currKm - prevKm) : 0;
        totalCarDistance += dist;
        return { ...f, prevKm, currKm, dist };
    });

    const maintRowsHtml = carMaint.map(r => {
        const rowSum = (Number(r.oil)||0) + (Number(r.parts)||0) + (Number(r.labor)||0);
        return `<tr>
            <td style="padding:7px; border:1px solid #e2e8f0;">${r.date || '-'}</td>
            <td style="padding:7px; border:1px solid #e2e8f0;">${r.km || '-'}</td>
            <td style="padding:7px; border:1px solid #e2e8f0;">${r.desc || '-'}</td>
            <td style="padding:7px; border:1px solid #e2e8f0;">${r.oil || 0}</td>
            <td style="padding:7px; border:1px solid #e2e8f0;">${r.parts || 0}</td>
            <td style="padding:7px; border:1px solid #e2e8f0;">${r.labor || 0}</td>
            <td style="padding:7px; border:1px solid #e2e8f0; font-weight:bold;">${rowSum.toLocaleString()} ج.م</td>
        </tr>`;
    }).join('') || '<tr><td colspan="7" style="text-align:center; padding:10px;">لا توجد صيانات مسجلة</td></tr>';

    const fuelRowsHtml = fuelWithDist.map(f => `<tr>
        <td style="padding:7px; border:1px solid #e2e8f0;">${f.date || '-'}</td>
        <td style="padding:7px; border:1px solid #e2e8f0;">${f.prevKm || '-'}</td>
        <td style="padding:7px; border:1px solid #e2e8f0;">${f.currKm || '-'}</td>
        <td style="padding:7px; border:1px solid #e2e8f0; color:#16a34a; font-weight:bold;">${f.dist > 0 ? f.dist.toLocaleString() + ' كم' : '-'}</td>
        <td style="padding:7px; border:1px solid #e2e8f0;">${f.liters || 0} لتر</td>
        <td style="padding:7px; border:1px solid #e2e8f0;">${f.kmPerLiter || '-'}</td>
        <td style="padding:7px; border:1px solid #e2e8f0; font-weight:bold; color:#0284c7;">${Number(f.total || 0).toLocaleString()} ج.م</td>
    </tr>`).join('') || '<tr><td colspan="7" style="text-align:center; padding:10px;">لا توجد تفويلات مسجلة</td></tr>';

    window._lastCarExport = { code, carMaint, fuelWithDist };

    showProModal(`
        <div id="car-profile-print" style="direction:rtl;">
            <div style="display:flex; justify-content:space-between; align-items:center; border-bottom:2px solid #0f172a; padding-bottom:12px; margin-bottom:15px; flex-wrap:wrap; gap:10px;">
                <div>
                    <h2 style="margin:0; color:#0f172a;">🗂️ السجل التاريخي الحافل للسيارة (${code})</h2>
                    <p style="margin:4px 0 0; color:#475569; font-size:0.88rem;">
                        اللوحة: <b>${car.plate || 'غير مسجل'}</b> | الفرع: <b>${car.branch || '-'}</b> | النوع: <b>${car.type || '-'} (${car.year || '-'})</b> | الشاسيه: <b>${car.chassis || '-'}</b> | انتهاء الرخصة: <b>${car.licenseExpiry || '-'}</b>
                    </p>
                </div>
                <div class="no-print" style="display:flex; gap:6px;">
                    <button class="btn btn-green" onclick="exportCarHistoryExcel()">📊 Excel</button>
                    <button class="btn btn-red" onclick="exportElementToPDF('car-profile-print', 'سجل_سيارة_${code}', 'السجل التاريخي الشامل للسيارة ${code}')">📄 PDF</button>
                    <button class="btn btn-blue" onclick="printProSection('car-profile-print')">🖨️ طباعة</button>
                </div>
            </div>

            <div style="display:grid; grid-template-columns: repeat(auto-fit, minmax(145px, 1fr)); gap:10px; margin-bottom:16px;">
                <div style="background:#f8fafc; padding:10px; border-radius:10px; border-right:4px solid #2563eb;">
                    <div style="font-size:0.78rem; color:#64748b;">الإجمالي الكلي</div>
                    <div style="font-size:1.1rem; font-weight:800; color:#0f172a;">${grandTotal.toLocaleString()} ج.م</div>
                </div>
                <div style="background:#f8fafc; padding:10px; border-radius:10px; border-right:4px solid #ea580c;">
                    <div style="font-size:0.78rem; color:#64748b;">إجمالي الصيانات (${carMaint.length})</div>
                    <div style="font-size:1.1rem; font-weight:800; color:#ea580c;">${totalMaintCost.toLocaleString()} ج.م</div>
                </div>
                <div style="background:#f8fafc; padding:10px; border-radius:10px; border-right:4px solid #0284c7;">
                    <div style="font-size:0.78rem; color:#64748b;">إجمالي الوقود (${Math.round(totalLiters)} لتر)</div>
                    <div style="font-size:1.1rem; font-weight:800; color:#0284c7;">${totalFuelCost.toLocaleString()} ج.م</div>
                </div>
                <div style="background:#f8fafc; padding:10px; border-radius:10px; border-right:4px solid #16a34a;">
                    <div style="font-size:0.78rem; color:#64748b;">المسافة المقطوعة / الاستهلاك</div>
                    <div style="font-size:0.95rem; font-weight:800; color:#16a34a;">${totalCarDistance.toLocaleString()} كم (${avgConsumption})</div>
                </div>
            </div>

            <h4 style="margin-bottom:6px; color:#0f172a;">🛠️ سجل الصيانات (${carMaint.length} حركة):</h4>
            <div style="max-height:220px; overflow-y:auto; border:1px solid #cbd5e1; border-radius:8px; margin-bottom:15px;">
                <table style="width:100%; border-collapse:collapse; text-align:right; font-size:0.82rem;">
                    <thead style="background:#0f172a; color:#fff; position:sticky; top:0;">
// إخفاء تنبيه صيانة الزيوت المكدس نهائياً وإبقاء تنبيه التراخيص فقط بشكل أنيق
(function cleanAlertsObserver() {
    const applyClean = () => {
        const wrapper = document.getElementById('alerts-wrapper');
        if (!wrapper) return;
        // إخفاء أي صندوق تنبيه خاص بالزيوت
        wrapper.querySelectorAll('div').forEach(div => {
            if (div.textContent.includes('تنبيه صيانة الزيوت') || div.textContent.includes('قطعت')) {
                div.style.display = 'none';
            }
        });
    };
    setInterval(applyClean, 400);
})();
