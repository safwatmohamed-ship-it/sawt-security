// =========================================================
// حزمة المميزات الاحترافية الذكية - شركة سوات (الإصدار المطور)
// =========================================================

// 1. السجل التاريخي الشامل للسيارة (Car History Card)
function openCarHistoryCard(carCode) {
    const code = String(carCode).trim();
    const car = (typeof carsDB !== 'undefined' && carsDB[code]) ? carsDB[code] : {};
    const carMaint = (typeof records !== 'undefined') ? records.filter(r => String(r.car).trim() === code) : [];
    const carFuel = (typeof fuelRecords !== 'undefined') ? fuelRecords.filter(f => String(f.car).trim() === code) : [];

    // ترتيب السجلات من الأحدث للأقدم
    carMaint.sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')));
    carFuel.sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')));

    let totalOil = 0, totalParts = 0, totalLabor = 0;
    let firstDate = '';
    carMaint.forEach(r => {
        totalOil += Number(r.oil) || 0;
        totalParts += Number(r.parts) || 0;
        totalLabor += Number(r.labor) || 0;
        if (r.date && (!firstDate || r.date < firstDate)) firstDate = r.date;
    });
    const totalMaintCost = totalOil + totalParts + totalLabor;

    let totalFuelCost = 0, totalLiters = 0, kmPerLiterSum = 0, kmPerLiterCount = 0;
    carFuel.forEach(f => {
        totalFuelCost += Number(f.total) || 0;
        totalLiters += Number(f.liters) || 0;
        if (Number(f.kmPerLiter) > 0) {
            kmPerLiterSum += Number(f.kmPerLiter);
            kmPerLiterCount++;
        }
        if (f.date && (!firstDate || f.date < firstDate)) firstDate = f.date;
    });

    const grandTotal = totalMaintCost + totalFuelCost;
    const avgConsumption = kmPerLiterCount > 0 ? (kmPerLiterSum / kmPerLiterCount).toFixed(1) + ' كم/لتر' : 'غير محدد';
    const plate = car.plate || (carMaint[0] && carMaint[0].plate) || (carFuel[0] && carFuel[0].plate) || 'غير مسجل';
    const branch = car.branch || (carMaint[0] && carMaint[0].branch) || (carFuel[0] && carFuel[0].branch) || '-';
    const carType = car.type || (carMaint[0] && carMaint[0].type) || '-';

    let maintRowsHtml = carMaint.map((r, i) => {
        const rowSum = (Number(r.oil)||0) + (Number(r.parts)||0) + (Number(r.labor)||0);
        return `<tr style="background:${i % 2 === 0 ? '#ffffff' : '#f8fafc'};">
            <td style="padding:7px; border:1px solid #cbd5e1;">${r.date || '-'}</td>
            <td style="padding:7px; border:1px solid #cbd5e1;">${r.km || '-'}</td>
            <td style="padding:7px; border:1px solid #cbd5e1;">${r.desc || '-'}</td>
            <td style="padding:7px; border:1px solid #cbd5e1;">${Math.round(Number(r.oil)||0).toLocaleString()}</td>
            <td style="padding:7px; border:1px solid #cbd5e1;">${Math.round(Number(r.parts)||0).toLocaleString()}</td>
            <td style="padding:7px; border:1px solid #cbd5e1;">${Math.round(Number(r.labor)||0).toLocaleString()}</td>
            <td style="padding:7px; border:1px solid #cbd5e1; font-weight:bold; color:#0f172a;">${Math.round(rowSum).toLocaleString()} ج.م</td>
        </tr>`;
    }).join('');

    if (!maintRowsHtml) {
        maintRowsHtml = '<tr><td colspan="7" style="text-align:center; padding:12px; color:#64748b;">لا توجد حركات صيانة مسجلة لهذه السيارة</td></tr>';
    }

    let fuelRowsHtml = carFuel.slice(0, 50).map((f, i) => `
        <tr style="background:${i % 2 === 0 ? '#ffffff' : '#f8fafc'};">
            <td style="padding:7px; border:1px solid #cbd5e1;">${f.date || '-'}</td>
            <td style="padding:7px; border:1px solid #cbd5e1;">${f.fuelType || '-'}</td>
            <td style="padding:7px; border:1px solid #cbd5e1;">${f.km || '-'}</td>
            <td style="padding:7px; border:1px solid #cbd5e1;">${(Number(f.liters)||0).toFixed(1)} لتر</td>
            <td style="padding:7px; border:1px solid #cbd5e1;">${Number(f.kmPerLiter) > 0 ? Number(f.kmPerLiter).toFixed(1) : '-'}</td>
            <td style="padding:7px; border:1px solid #cbd5e1; font-weight:bold; color:#0284c7;">${Math.round(Number(f.total)||0).toLocaleString()} ج.م</td>
        </tr>
    `).join('');

    if (!fuelRowsHtml) {
        fuelRowsHtml = '<tr><td colspan="6" style="text-align:center; padding:12px; color:#64748b;">لا توجد تفويلات وقود مسجلة لهذه السيارة</td></tr>';
    }

    const todayStr = new Date().toLocaleDateString('ar-EG', { year: 'numeric', month: 'long', day: 'numeric' });

    showProModal(`
        <div id="car-profile-print" style="direction:rtl; font-family:'Cairo', Tahoma, sans-serif; color:#1e293b;">
            <div style="display:flex; justify-content:space-between; align-items:center; border-bottom:3px solid #0f172a; padding-bottom:14px; margin-bottom:16px; flex-wrap:wrap; gap:10px;">
                <div style="display:flex; align-items:center; gap:12px;">
                    <img src="logo.png" onerror="this.style.display='none'" style="height:58px; border-radius:8px;">
                    <div>
                        <div style="font-size:0.8rem; color:#64748b; font-weight:700;">شركة سوات للأمن والحراسة ونقل الأموال</div>
                        <h2 style="margin:2px 0; color:#0f172a; font-size:1.3rem;">🗂️ السجل الحافل والتاريخي للسيارة (${code})</h2>
                        <div style="font-size:0.78rem; color:#475569;">أول حركة مسجلة: <b>${firstDate || 'غير محدد'}</b> | تاريخ استخراج الملف: <b>${todayStr}</b></div>
                    </div>
                </div>
                <div class="no-print" style="display:flex; gap:8px;">
                    <button class="btn btn-red" style="background:#dc2626; padding:8px 14px;" onclick="downloadProSectionPDF('car-profile-print', 'سجل_سيارة_${code}')">📄 تحميل PDF</button>
                    <button class="btn btn-blue" style="background:#2563eb; padding:8px 14px;" onclick="printProSection('car-profile-print')">🖨️ طباعة السجل الحافل</button>
                </div>
            </div>

            <!-- بطاقة الهوية الفنية للسيارة -->
            <div style="background:#f8fafc; border:1px solid #cbd5e1; border-radius:10px; padding:12px 16px; margin-bottom:16px; display:grid; grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); gap:10px; font-size:0.85rem;">
                <div><span style="color:#64748b;">كود السيارة:</span> <b style="color:#0f172a;">${code}</b></div>
                <div><span style="color:#64748b;">رقم اللوحة:</span> <b style="color:#2563eb;">${plate}</b></div>
                <div><span style="color:#64748b;">الفرع التابع:</span> <b>${branch}</b></div>
                <div><span style="color:#64748b;">النوع والموديل:</span> <b>${carType} ${car.year ? '(' + car.year + ')' : ''}</b></div>
                <div><span style="color:#64748b;">رقم الشاسيه:</span> <b>${car.chassis || '-'}</b></div>
                <div><span style="color:#64748b;">رقم الموتور:</span> <b>${car.motor || '-'}</b></div>
                <div><span style="color:#64748b;">انتهاء الترخيص:</span> <b style="color:#dc2626;">${car.licenseExpiry || '-'}</b></div>
                <div><span style="color:#64748b;">متوسط الاستهلاك:</span> <b style="color:#16a34a;">${avgConsumption}</b></div>
            </div>

            <!-- الملخص المالي الشامل منذ دخول الشركة -->
            <div style="display:grid; grid-template-columns: repeat(auto-fit, minmax(165px, 1fr)); gap:10px; margin-bottom:18px;">
                <div style="background:#eff6ff; padding:12px; border-radius:10px; border-right:5px solid #2563eb;">
                    <div style="font-size:0.78rem; color:#1e40af; font-weight:700;">💰 الإجمالي الكلي منذ الدخول</div>
                    <div style="font-size:1.2rem; font-weight:800; color:#0f172a; margin-top:3px;">${Math.round(grandTotal).toLocaleString()} ج.م</div>
                </div>
                <div style="background:#fff7ed; padding:12px; border-radius:10px; border-right:5px solid #ea580c;">
                    <div style="font-size:0.78rem; color:#9a3412; font-weight:700;">🛠️ إجمالي الصيانات (${carMaint.length} حركة)</div>
                    <div style="font-size:1.2rem; font-weight:800; color:#ea580c; margin-top:3px;">${Math.round(totalMaintCost).toLocaleString()} ج.م</div>
                </div>
                <div style="background:#f0f9ff; padding:12px; border-radius:10px; border-right:5px solid #0284c7;">
                    <div style="font-size:0.78rem; color:#075985; font-weight:700;">⛽ إجمالي الوقود (${carFuel.length} تفويلة)</div>
                    <div style="font-size:1.2rem; font-weight:800; color:#0284c7; margin-top:3px;">${Math.round(totalFuelCost).toLocaleString()} ج.م</div>
                    <div style="font-size:0.75rem; color:#0369a1; font-weight:700;">إجمالي اللترات: ${Math.round(totalLiters).toLocaleString()} لتر</div>
                </div>
                <div style="background:#f0fdf4; padding:12px; border-radius:10px; border-right:5px solid #16a34a;">
                    <div style="font-size:0.78rem; color:#166534; font-weight:700;">📊 تفصيل الصيانة</div>
                    <div style="font-size:0.8rem; font-weight:800; color:#1e293b; margin-top:4px;">زيوت: ${Math.round(totalOil).toLocaleString()} | قطع: ${Math.round(totalParts).toLocaleString()} | مصنعية: ${Math.round(totalLabor).toLocaleString()}</div>
                </div>
            </div>

            <!-- جدول الصيانات -->
            <h4 style="margin-bottom:8px; color:#0f172a; font-size:0.95rem;">🛠️ سجل حركات الصيانة (${carMaint.length} حركة):</h4>
            <div style="max-height:260px; overflow-y:auto; border:1px solid #cbd5e1; border-radius:8px; margin-bottom:18px;">
                <table style="width:100%; border-collapse:collapse; text-align:right; font-size:0.82rem;">
                    <thead style="background:#0f172a; color:#fff; position:sticky; top:0;">
                        <tr><th style="padding:8px;">التاريخ</th><th style="padding:8px;">العداد</th><th style="padding:8px;">بيان الصيانة</th><th style="padding:8px;">زيوت</th><th style="padding:8px;">قطع غيار</th><th style="padding:8px;">مصنعية</th><th style="padding:8px;">الإجمالي</th></tr>
                    </thead>
                    <tbody>${maintRowsHtml}</tbody>
                </table>
            </div>

            <!-- جدول الوقود -->
            <h4 style="margin-bottom:8px; color:#0f172a; font-size:0.95rem;">⛽ سجل استهلاك الوقود وتفويلات PetroApp (${carFuel.length} تفويلة${carFuel.length > 50 ? ' - أحدث 50' : ''}):</h4>
            <div style="max-height:220px; overflow-y:auto; border:1px solid #cbd5e1; border-radius:8px;">
                <table style="width:100%; border-collapse:collapse; text-align:right; font-size:0.82rem;">
                    <thead style="background:#0284c7; color:#fff; position:sticky; top:0;">
                        <tr><th style="padding:8px;">التاريخ</th><th style="padding:8px;">نوع الوقود</th><th style="padding:8px;">العداد</th><th style="padding:8px;">اللترات</th><th style="padding:8px;">كم/لتر</th><th style="padding:8px;">التكلفة</th></tr>
                    </thead>
                    <tbody>${fuelRowsHtml}</tbody>
                </table>
            </div>
        </div>
    `);
}

// 2. صائد المصاريف وكشف الشذوذ والتلاعب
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
            const d1 = new Date(list[i-1].date);
            const d2 = new Date(list[i].date);
            const diffDays = Math.round((d2 - d1) / (1000 * 60 * 60 * 24));
            const cost2 = (Number(list[i].oil)||0) + (Number(list[i].parts)||0) + (Number(list[i].labor)||0);
            if (diffDays >= 0 && diffDays <= 10 && cost2 >= 500) {
                repeatedAlerts.push({
                    car: code, plate: list[i].plate, branch: list[i].branch,
                    days: diffDays, date1: list[i-1].date, desc1: list[i-1].desc,
                    date2: list[i].date, desc2: list[i].desc, cost2: cost2
                });
            }
        }
    });

    const highHtml = highSpenders.map(c => `
        <tr>
            <td style="padding:8px; border:1px solid #e2e8f0;"><a href="javascript:void(0)" onclick="openCarHistoryCard('${c.car}')" style="color:#2563eb; font-weight:bold;">${c.car}</a></td>
            <td style="padding:8px; border:1px solid #e2e8f0;">${c.plate}</td>
            <td style="padding:8px; border:1px solid #e2e8f0;">${c.branch}</td>
            <td style="padding:8px; border:1px solid #e2e8f0;">${c.count} حركة</td>
            <td style="padding:8px; border:1px solid #e2e8f0; color:#dc2626; font-weight:bold;">${Math.round(c.total).toLocaleString()} ج.م</td>
        </tr>
    `).join('') || '<tr><td colspan="5" style="padding:10px; text-align:center;">لا توجد سيارات تتخطى ضعف المتوسط</td></tr>';

    const repHtml = repeatedAlerts.slice(0, 25).map(a => `
        <tr>
            <td style="padding:8px; border:1px solid #e2e8f0;"><a href="javascript:void(0)" onclick="openCarHistoryCard('${a.car}')" style="color:#2563eb; font-weight:bold;">${a.car}</a> (${a.plate})</td>
            <td style="padding:8px; border:1px solid #e2e8f0; color:#ea580c; font-weight:bold;">خلال ${a.days} أيام</td>
            <td style="padding:8px; border:1px solid #e2e8f0;">${a.date1}: ${a.desc1}</td>
            <td style="padding:8px; border:1px solid #e2e8f0;">${a.date2}: ${a.desc2} (<b>${Math.round(a.cost2).toLocaleString()} ج.م</b>)</td>
        </tr>
    `).join('') || '<tr><td colspan="4" style="padding:10px; text-align:center;">لا توجد صيانات متكررة مشبوهة</td></tr>';

    showProModal(`
        <div id="anomaly-print-area" style="direction:rtl;">
            <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:10px; flex-wrap:wrap; gap:8px;">
                <div>
                    <h2 style="color:#dc2626; margin-bottom:4px;">🕵️ رادار كشف التلاعب والشذوذ المالي</h2>
                    <p style="color:#64748b; font-size:0.88rem;">متوسط تكلفة السيارة الواحدة في الأسطول: <b>${Math.round(avgCost).toLocaleString()} ج.م</b></p>
                </div>
                <div class="no-print" style="display:flex; gap:8px;">
                    <button class="btn btn-red" style="background:#dc2626;" onclick="downloadProSectionPDF('anomaly-print-area', 'تقرير_كشف_الشذوذ_سوات')">📄 تحميل PDF</button>
                    <button class="btn btn-blue" style="background:#2563eb;" onclick="printProSection('anomaly-print-area')">🖨️ طباعة</button>
                </div>
            </div>

            <h4 style="color:#0f172a; margin-bottom:8px;">🔥 1. أعلى السيارات استنزافاً للميزانية (تخطت 180% من متوسط الأسطول):</h4>
            <div style="max-height:220px; overflow-y:auto; margin-bottom:18px; border:1px solid #cbd5e1; border-radius:8px;">
                <table style="width:100%; border-collapse:collapse; text-align:right; font-size:0.85rem;">
                    <thead style="background:#dc2626; color:#fff;"><tr><th style="padding:8px;">الكود</th><th style="padding:8px;">اللوحة</th><th style="padding:8px;">الفرع</th><th style="padding:8px;">عدد الصيانات</th><th style="padding:8px;">إجمالي التكلفة</th></tr></thead>
                    <tbody>${highHtml}</tbody>
                </table>
            </div>

            <h4 style="color:#0f172a; margin-bottom:8px;">⚠️ 2. صيانات متكررة لنفس السيارة خلال أقل من 10 أيام (تتطلب مراجعة):</h4>
            <div style="max-height:220px; overflow-y:auto; border:1px solid #cbd5e1; border-radius:8px;">
                <table style="width:100%; border-collapse:collapse; text-align:right; font-size:0.85rem;">
                    <thead style="background:#ea580c; color:#fff;"><tr><th style="padding:8px;">السيارة</th><th style="padding:8px;">الفاصل الزمني</th><th style="padding:8px;">الصيانة الأولى</th><th style="padding:8px;">الصيانة الثانية</th></tr></thead>
                    <tbody>${repHtml}</tbody>
                </table>
            </div>
        </div>
    `);
}

// 3. إرسال أمر الشغل على واتساب بضغطة زر
function sendWhatsAppOrder(id) {
    const r = (typeof records !== 'undefined') ? records.find(x => String(x.id) === String(id)) : null;
    if (!r) return;
    const total = (Number(r.oil)||0) + (Number(r.parts)||0) + (Number(r.labor)||0);
    const msg = `*شركة سوات — أمر شغل صيانة* 🛠️\n` +
                `• *التاريخ:* ${r.date}\n` +
                `• *كود السيارة:* ${r.car} (${r.plate})\n` +
                `• *الفرع:* ${r.branch}\n` +
                `• *العداد:* ${r.km} كم\n` +
                `• *البيان:* ${r.desc}\n` +
                `• *التكلفة:* زيوت (${r.oil}) + قطع غيار (${r.parts}) + مصنعية (${r.labor}) = *${total} ج.م*\n` +
                `• *بواسطة:* ${r.by || '-'}`;
    window.open('https://wa.me/?text=' + encodeURIComponent(msg), '_blank');
}

// 4. التنبيهات الذكية للتراخيص فقط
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
        const diffDays = Math.ceil((exp - today) / (1000 * 60 * 60 * 24));
        if (diffDays <= 30) {
            alerts.push({ code, plate: c.plate, branch: c.branch, days: diffDays, date: c.licenseExpiry });
        }
    });

    if (alerts.length === 0) {
        wrapper.innerHTML = '';
        return;
    }

    alerts.sort((a, b) => a.days - b.days);
    const items = alerts.map(a => {
        const status = a.days < 0 ? `<span style="color:#dc2626; font-weight:800;">منتهية منذ ${Math.abs(a.days)} يوم</span>` : `<span style="color:#b45309; font-weight:800;">باقي ${a.days} يوم</span>`;
        return `<a href="javascript:void(0)" onclick="openCarHistoryCard('${a.code}')" style="color:#1e40af; text-decoration:underline; font-weight:800;">سيارة ${a.code}</a> [${a.plate} - ${a.branch}] (${status})`;
    }).join(' &nbsp;|&nbsp; ');

    wrapper.innerHTML = `<div style="background:#fef2f2; border:1px solid #fecaca; border-right:5px solid #dc2626; padding:10px 14px; border-radius:10px; margin-bottom:14px; font-size:0.82rem; color:#7f1d1d;">
        🚨 <b>تنبيه التراخيص (${alerts.length} سيارة):</b> ${items}
    </div>`;
}

// دوال مساعدة للنافذة المنبثقة والطباعة وتحميل PDF المباشر
function showProModal(innerHtml) {
    let modal = document.getElementById('pro-feature-modal');
    if (!modal) {
        modal = document.createElement('div');
        modal.id = 'pro-feature-modal';
        modal.style.cssText = 'position:fixed; inset:0; background:rgba(15,23,42,0.75); z-index:9999; display:flex; align-items:center; justify-content:center; padding:15px;';
        document.body.appendChild(modal);
    }
    modal.style.display = 'flex';
    modal.innerHTML = `<div style="background:#fff; width:100%; max-width:960px; max-height:92vh; overflow-y:auto; border-radius:14px; padding:22px; position:relative; box-shadow:0 20px 40px rgba(0,0,0,0.35);">
        <button class="no-print" onclick="document.getElementById('pro-feature-modal').style.display='none'" style="position:sticky; top:0; float:left; background:#475569; color:#fff; border:none; border-radius:8px; padding:6px 14px; font-weight:bold; cursor:pointer; z-index:10;">✕ إغلاق</button>
        ${innerHtml}
    </div>`;
}

function printProSection(elementId) {
    const src = document.getElementById(elementId);
    if (!src) return;
    const pa = document.getElementById('print-area');
    pa.style.display = 'block';
    pa.innerHTML = src.innerHTML;
    window.print();
    pa.style.display = 'none';
}

function loadScriptOnce(url) {
    return new Promise((resolve, reject) => {
        if (document.querySelector(`script[src="${url}"]`)) { resolve(); return; }
        const s = document.createElement('script');
        s.src = url;
        s.onload = resolve;
        s.onerror = reject;
        document.head.appendChild(s);
    });
}

async function downloadProSectionPDF(elementId, fileNamePrefix) {
    const el = document.getElementById(elementId);
    if (!el) return;

    try {
        if (typeof html2canvas === 'undefined') {
            await loadScriptOnce('https://cdnjs.cloudflare.com/ajax/libs/html2canvas/1.4.1/html2canvas.min.js');
        }
        if (typeof window.jspdf === 'undefined') {
            await loadScriptOnce('https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js');
        }

        const clone = el.cloneNode(true);
        clone.querySelectorAll('.no-print').forEach(b => b.remove());
        clone.querySelectorAll('div[style*="max-height"]').forEach(d => {
            d.style.maxHeight = 'none';
            d.style.overflow = 'visible';
        });
        clone.style.cssText = 'direction:rtl; background:#fff; padding:24px; width:1000px; position:fixed; left:-9999px; top:0; font-family:Cairo, Tahoma, sans-serif;';
        document.body.appendChild(clone);

        const canvas = await html2canvas(clone, { scale: 2, useCORS: true, backgroundColor: '#ffffff' });
        document.body.removeChild(clone);

        const imgData = canvas.toDataURL('image/png');
        const { jsPDF } = window.jspdf;
        const pdf = new jsPDF('p', 'mm', 'a4');
        const pdfW = pdf.internal.pageSize.getWidth();
        const pdfH = pdf.internal.pageSize.getHeight();
        const imgH = (canvas.height * pdfW) / canvas.width;

        let heightLeft = imgH;
        let position = 0;

        pdf.addImage(imgData, 'PNG', 0, position, pdfW, imgH);
        heightLeft -= pdfH;

        while (heightLeft > 0) {
            position = heightLeft - imgH;
            pdf.addPage();
            pdf.addImage(imgData, 'PNG', 0, position, pdfW, imgH);
            heightLeft -= pdfH;
        }

        pdf.save(`${fileNamePrefix}_${new Date().toISOString().slice(0,10)}.pdf`);
    } catch (err) {
        alert('تعذر تحميل PDF مباشرة، سيتم فتح نافذة الطباعة لحفظه كـ PDF: ' + err.message);
        printProSection(elementId);
    }
}

async function downloadMonthlyReportPDF() {
    const content = document.getElementById('monthly-report-content');
    const monthVal = document.getElementById('report-month')?.value || '';
    if (!content || !content.innerHTML.trim()) {
        alert('اختر الشهر أولاً لعرض التقرير');
        return;
    }
    const wrapper = document.createElement('div');
    wrapper.id = 'temp-monthly-pdf-wrap';
    wrapper.innerHTML = `
        <div style="display:flex; justify-content:space-between; align-items:center; border-bottom:3px solid #0f172a; padding-bottom:12px; margin-bottom:16px;">
            <div>
                <h2 style="margin:0; color:#0f172a;">شركة سوات للأمن والحراسة ونقل الأموال</h2>
                <p style="margin:4px 0 0; color:#475569; font-weight:bold;">التقرير الشهري الشامل (صيانة + وقود) — شهر: ${monthVal}</p>
            </div>
            <img src="logo.png" onerror="this.style.display='none'" style="height:60px;">
        </div>
        ${content.innerHTML}
    `;
    document.body.appendChild(wrapper);
    await downloadProSectionPDF('temp-monthly-pdf-wrap', `التقرير_الشهري_سوات_${monthVal}`);
    document.body.removeChild(wrapper);
}

// مراقبة الجدول الرئيسي ودليل السيارات لربط كود السيارة ببطاقة السجل التاريخي وإضافة زر واتساب
setInterval(() => {
    // 1. ربط الجدول الرئيسي
    const tbody = document.getElementById('records-body');
    if (tbody) {
        tbody.querySelectorAll('tr').forEach(tr => {
            const cells = tr.querySelectorAll('td');
            if (cells.length >= 14) {
                const codeCell = cells[1];
                if (!codeCell.dataset.proBound) {
                    codeCell.dataset.proBound = '1';
                    codeCell.style.cssText = 'cursor:pointer; color:#2563eb; text-decoration:underline; font-weight:800;';
                    codeCell.title = 'اضغط لعرض السجل التاريخي الكامل للسيارة';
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

    // 2. ربط دليل السيارات (بيانات السيارات)
    const dirBody = document.getElementById('cars-dir-body');
    if (dirBody) {
        dirBody.querySelectorAll('tr').forEach(tr => {
            const cells = tr.querySelectorAll('td');
            if (cells.length >= 2) {
                const codeCell = cells[0];
                if (!codeCell.dataset.proBound) {
                    codeCell.dataset.proBound = '1';
                    codeCell.style.cssText = 'cursor:pointer; color:#2563eb; text-decoration:underline; font-weight:800;';
                    codeCell.title = 'اضغط لعرض السجل الحافل للسيارة';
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
