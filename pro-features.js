// =========================================================
// حزمة المميزات الاحترافية الذكية + التصدير المباشر PDF - شركة سوات
// =========================================================

// 0. دالة موحدة لتحميل أي تقرير أو بطاقة كملف PDF رسمي مباشر
async function downloadProPDF(elementId, filePrefix) {
    const target = document.getElementById(elementId);
    if (!target) { alert('لا يوجد محتوى لتصديره'); return; }
    if (!target.innerHTML.trim()) { alert('الرجاء عرض البيانات أو اختيار الشهر أولاً'); return; }

    if (typeof html2canvas === 'undefined' || typeof window.jspdf === 'undefined') {
        alert('مكتبات PDF قيد التحميل، حاول مرة أخرى بعد ثوانٍ أو استخدم زر الطباعة.');
        return;
    }

    const wrapper = document.createElement('div');
    wrapper.style.cssText = 'position:fixed; left:-9999px; top:0; width:1050px; background:#ffffff; padding:25px; direction:rtl; font-family:Segoe UI, Tahoma, sans-serif; color:#1e293b;';

    const nowStr = new Date().toLocaleDateString('ar-EG', { year: 'numeric', month: 'long', day: 'numeric' });
    wrapper.innerHTML = `
        <div style="display:flex; justify-content:space-between; align-items:center; border-bottom:3px solid #0f172a; padding-bottom:12px; margin-bottom:18px;">
            <div>
                <h2 style="margin:0; color:#0f172a; font-size:20px;">شركة سوات للأمن والحراسة ونقل الأموال</h2>
                <p style="margin:4px 0 0; color:#475569; font-size:13px; font-weight:bold;">إدارة الحركة وصيانة الأسطول — مستخرج رسمي</p>
                <p style="margin:3px 0 0; color:#64748b; font-size:11px;">تاريخ الاستخراج: ${nowStr}</p>
            </div>
            <img src="logo.png" onerror="this.style.display='none'" style="height:60px;">
        </div>
        <div id="pdf-clone-body"></div>
    `;

    const clone = target.cloneNode(true);
    clone.querySelectorAll('button, .no-print').forEach(el => el.remove());
    clone.querySelectorAll('div').forEach(d => {
        if (d.style.maxHeight) {
            d.style.maxHeight = 'none';
            d.style.overflow = 'visible';
        }
    });
    wrapper.querySelector('#pdf-clone-body').appendChild(clone);
    document.body.appendChild(wrapper);

    try {
        const canvas = await html2canvas(wrapper, {
            scale: 2,
            useCORS: true,
            backgroundColor: '#ffffff'
        });

        const imgData = canvas.toDataURL('image/png');
        const { jsPDF } = window.jspdf;
        const pdf = new jsPDF('p', 'mm', 'a4');
        const pageWidth = pdf.internal.pageSize.getWidth();
        const pageHeight = pdf.internal.pageSize.getHeight();
        const margin = 8;
        const imgWidth = pageWidth - margin * 2;
        const imgHeight = (canvas.height * imgWidth) / canvas.width;

        let heightLeft = imgHeight;
        let position = margin;

        pdf.addImage(imgData, 'PNG', margin, position, imgWidth, imgHeight);
        heightLeft -= (pageHeight - margin * 2);

        while (heightLeft > 0) {
            position = heightLeft - imgHeight + margin;
            pdf.addPage();
            pdf.addImage(imgData, 'PNG', margin, position, imgWidth, imgHeight);
            heightLeft -= (pageHeight - margin * 2);
        }

        const dateTag = new Date().toISOString().slice(0, 10);
        pdf.save(`${filePrefix}_${dateTag}.pdf`);
    } catch (err) {
        alert('حدث خطأ أثناء إنشاء ملف PDF: ' + err.message);
    } finally {
        document.body.removeChild(wrapper);
    }
}

// 1. دالة فتح الملف التاريخي الكامل لأي سيارة عند الضغط على كودها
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

    let totalFuelCost = 0, totalLiters = 0;
    carFuel.forEach(f => {
        totalFuelCost += Number(f.total) || 0;
        totalLiters += Number(f.liters) || 0;
    });

    const grandTotal = totalMaintCost + totalFuelCost;

    let maintRowsHtml = carMaint.map(r => {
        const rowSum = (Number(r.oil)||0) + (Number(r.parts)||0) + (Number(r.labor)||0);
        return `<tr>
            <td style="padding:8px; border:1px solid #e2e8f0;">${r.date || '-'}</td>
            <td style="padding:8px; border:1px solid #e2e8f0;">${r.km || '-'}</td>
            <td style="padding:8px; border:1px solid #e2e8f0;">${r.desc || '-'}</td>
            <td style="padding:8px; border:1px solid #e2e8f0;">${r.oil || 0}</td>
            <td style="padding:8px; border:1px solid #e2e8f0;">${r.parts || 0}</td>
            <td style="padding:8px; border:1px solid #e2e8f0;">${r.labor || 0}</td>
            <td style="padding:8px; border:1px solid #e2e8f0; font-weight:bold; color:#0f172a;">${rowSum.toLocaleString()} ج.م</td>
        </tr>`;
    }).join('');

    if (!maintRowsHtml) maintRowsHtml = '<tr><td colspan="7" style="text-align:center; padding:12px;">لا توجد صيانات مسجلة لهذه السيارة</td></tr>';

    showProModal(`
        <div id="car-profile-print" style="direction:rtl;">
            <div style="display:flex; justify-content:space-between; align-items:center; border-bottom:2px solid #0f172a; padding-bottom:12px; margin-bottom:15px; flex-wrap:wrap; gap:8px;">
                <div>
                    <h2 style="margin:0; color:#0f172a;">🗂️ السجل التاريخي الشامل للسيارة (${code})</h2>
                    <p style="margin:4px 0 0; color:#64748b; font-size:0.9rem;">اللوحة: <b>${car.plate || 'غير مسجل'}</b> | الفرع: <b>${car.branch || '-'}</b> | النوع: <b>${car.type || '-'} (${car.year || '-'})</b> | انتهاء الرخصة: <b>${car.licenseExpiry || '-'}</b></p>
                </div>
                <div class="no-print" style="display:flex; gap:6px;">
                    <button class="btn btn-red" onclick="downloadProPDF('car-profile-print', 'ملف_سيارة_${code}')">📄 تحميل PDF</button>
                    <button class="btn btn-blue" onclick="printProSection('car-profile-print')">🖨️ طباعة</button>
                </div>
            </div>

            <div style="display:grid; grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); gap:10px; margin-bottom:18px;">
                <div style="background:#f8fafc; padding:12px; border-radius:10px; border-right:4px solid #2563eb;">
                    <div style="font-size:0.8rem; color:#64748b;">الإجمالي الشامل</div>
                    <div style="font-size:1.15rem; font-weight:800; color:#0f172a;">${grandTotal.toLocaleString()} ج.م</div>
                </div>
                <div style="background:#f8fafc; padding:12px; border-radius:10px; border-right:4px solid #ea580c;">
                    <div style="font-size:0.8rem; color:#64748b;">إجمالي الصيانات (${carMaint.length})</div>
                    <div style="font-size:1.15rem; font-weight:800; color:#ea580c;">${totalMaintCost.toLocaleString()} ج.م</div>
                </div>
                <div style="background:#f8fafc; padding:12px; border-radius:10px; border-right:4px solid #0284c7;">
                    <div style="font-size:0.8rem; color:#64748b;">إجمالي الوقود (${Math.round(totalLiters)} لتر)</div>
                    <div style="font-size:1.15rem; font-weight:800; color:#0284c7;">${totalFuelCost.toLocaleString()} ج.م</div>
                </div>
                <div style="background:#f8fafc; padding:12px; border-radius:10px; border-right:4px solid #16a34a;">
                    <div style="font-size:0.8rem; color:#64748b;">زيوت / قطع غيار / مصنعية</div>
                    <div style="font-size:0.85rem; font-weight:800;">${totalOil.toLocaleString()} / ${totalParts.toLocaleString()} / ${totalLabor.toLocaleString()}</div>
                </div>
            </div>

            <h4 style="margin-bottom:8px; color:#0f172a;">📋 سجل حركات الصيانة (${carMaint.length} حركة):</h4>
            <div style="max-height:350px; overflow-y:auto; border:1px solid #cbd5e1; border-radius:8px;">
                <table style="width:100%; border-collapse:collapse; text-align:right; font-size:0.85rem;">
                    <thead style="background:#0f172a; color:#fff; position:sticky; top:0;">
                        <tr><th style="padding:8px;">التاريخ</th><th style="padding:8px;">العداد</th><th style="padding:8px;">البيان</th><th style="padding:8px;">زيوت</th><th style="padding:8px;">قطع غيار</th><th style="padding:8px;">مصنعية</th><th style="padding:8px;">الإجمالي</th></tr>
                    </thead>
                    <tbody>${maintRowsHtml}</tbody>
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
    const highSpenders = sortedCars.filter(c => c.total > avgCost * 1.8).slice(0, 12);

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
            <td style="padding:8px; border:1px solid #e2e8f0; color:#dc2626; font-weight:bold;">${c.total.toLocaleString()} ج.م</td>
        </tr>
    `).join('') || '<tr><td colspan="5" style="padding:10px; text-align:center;">لا توجد سيارات تتخطى ضعف المتوسط</td></tr>';

    const repHtml = repeatedAlerts.slice(0, 20).map(a => `
        <tr>
            <td style="padding:8px; border:1px solid #e2e8f0;"><a href="javascript:void(0)" onclick="openCarHistoryCard('${a.car}')" style="color:#2563eb; font-weight:bold;">${a.car}</a> (${a.plate})</td>
            <td style="padding:8px; border:1px solid #e2e8f0; color:#ea580c; font-weight:bold;">خلال ${a.days} أيام</td>
            <td style="padding:8px; border:1px solid #e2e8f0;">${a.date1}: ${a.desc1}</td>
            <td style="padding:8px; border:1px solid #e2e8f0;">${a.date2}: ${a.desc2} (<b>${a.cost2.toLocaleString()} ج.م</b>)</td>
        </tr>
    `).join('') || '<tr><td colspan="4" style="padding:10px; text-align:center;">لا توجد صيانات متكررة مشبوهة</td></tr>';

    showProModal(`
        <div id="anomaly-report-print" style="direction:rtl;">
            <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; margin-bottom:10px;">
                <div>
                    <h2 style="color:#dc2626; margin:0;">🕵️ رادار كشف التلاعب والشذوذ المالي</h2>
                    <p style="color:#64748b; font-size:0.88rem; margin:4px 0 0;">متوسط تكلفة السيارة الواحدة في الأسطول: <b>${Math.round(avgCost).toLocaleString()} ج.م</b></p>
                </div>
                <button class="btn btn-red no-print" onclick="downloadProPDF('anomaly-report-print', 'تقرير_كشف_الشذوذ_سوات')">📄 تحميل PDF</button>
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
        return `سيارة <b>${a.code}</b> [${a.plate} - ${a.branch}] (${status})`;
    }).join(' &nbsp;|&nbsp; ');

    wrapper.innerHTML = `<div style="background:#fef2f2; border:1px solid #fecaca; border-right:5px solid #dc2626; padding:10px 14px; border-radius:10px; margin-bottom:14px; font-size:0.82rem; color:#7f1d1d;">
        🚨 <b>تنبيه التراخيص (${alerts.length} سيارة):</b> ${items}
    </div>`;
}

// دوال مساعدة للنافذة المنبثقة والطباعة وربط الجدول تلقائياً
function showProModal(innerHtml) {
    let modal = document.getElementById('pro-feature-modal');
    if (!modal) {
        modal = document.createElement('div');
        modal.id = 'pro-feature-modal';
        modal.style.cssText = 'position:fixed; inset:0; background:rgba(15,23,42,0.7); z-index:9999; display:flex; align-items:center; justify-content:center; padding:15px;';
        document.body.appendChild(modal);
    }
    modal.style.display = 'flex';
    modal.innerHTML = `<div style="background:#fff; width:100%; max-width:920px; max-height:90vh; overflow-y:auto; border-radius:14px; padding:22px; position:relative; box-shadow:0 20px 40px rgba(0,0,0,0.3);">
        <button class="no-print" onclick="document.getElementById('pro-feature-modal').style.display='none'" style="position:sticky; top:0; float:left; background:#dc2626; color:#fff; border:none; border-radius:8px; padding:5px 12px; font-weight:bold; cursor:pointer; z-index:10;">✕ إغلاق</button>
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

setInterval(() => {
    const tbody = document.getElementById('records-body');
    if (tbody) {
        tbody.querySelectorAll('tr').forEach(tr => {
            const cells = tr.querySelectorAll('td');
            if (cells.length >= 14) {
                const codeCell = cells[1];
                if (!codeCell.dataset.proBound) {
                    codeCell.dataset.proBound = '1';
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
    const wrapper = document.getElementById('alerts-wrapper');
    if (wrapper && wrapper.innerHTML.includes('تنبيه صيانة الزيوت')) {
        renderSmartLicenseAlerts();
    }
}, 800);
