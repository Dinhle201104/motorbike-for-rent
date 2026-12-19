/**
 * MOTORBIKE FOR RENT - DASHBOARD & REVENUE REPORTING MODULE
 * Renders Total Cash Received, Cumulative Lifetime Revenue, 12-Month Bar Chart, and Return History Ledger.
 */

window.MocCarReports = {
  chartSource: null,
  chartPerformance: null,
  chartMonthly: null,

  init() {
    this.bindExportControls();
    this.syncExportYearOptions();
  },

  bindExportControls() {
    const scopeSelect = document.getElementById('export-excel-scope');
    const monthSelect = document.getElementById('export-excel-month');

    if (monthSelect && !monthSelect.dataset.initialized) {
      monthSelect.dataset.initialized = 'true';
      monthSelect.value = String(new Date().getMonth() + 1);
    }

    if (scopeSelect && !scopeSelect.dataset.bound) {
      scopeSelect.dataset.bound = 'true';
      scopeSelect.addEventListener('change', () => this.toggleExportMonthControls());
    }

    this.toggleExportMonthControls();
  },

  toggleExportMonthControls() {
    const scopeSelect = document.getElementById('export-excel-scope');
    const monthControls = document.getElementById('export-excel-month-controls');
    if (!scopeSelect || !monthControls) return;
    monthControls.style.display = scopeSelect.value === 'month' ? 'inline-flex' : 'none';
  },

  syncExportYearOptions() {
    const yearSelect = document.getElementById('export-excel-year');
    if (!yearSelect) return;

    const currentYear = new Date().getFullYear();
    const prevValue = yearSelect.value;
    const yearsSet = new Set([currentYear, currentYear - 1, currentYear + 1]);

    (window.MocCarStore ? window.MocCarStore.getRentals() : []).forEach(r => {
      const dateStr = r.pickupDate || r.returnDate || r.createdAt;
      if (!dateStr) return;
      const d = new Date(dateStr);
      if (!isNaN(d.getTime())) yearsSet.add(d.getFullYear());
    });

    const sortedYears = Array.from(yearsSet).sort((a, b) => b - a);
    yearSelect.innerHTML = sortedYears.map(y => `<option value="${y}">Năm ${y}</option>`).join('');
    yearSelect.value = (prevValue && yearsSet.has(Number(prevValue))) ? prevValue : String(currentYear);
  },

  renderDashboard() {
    this.syncExportYearOptions();
    this.toggleExportMonthControls();
    const stats = window.MocCarStore.getDashboardStats();

    // 1. Update Top KPI Cards
    const elCashReceived = document.getElementById('kpi-total-cash-received');
    const elLifetime = document.getElementById('kpi-total-lifetime-revenue');
    const elRealized = document.getElementById('kpi-realized-revenue');
    const elTotalAll = document.getElementById('kpi-total-all-rental-value');
    const elRefunded = document.getElementById('kpi-total-refunded');
    const elPending = document.getElementById('kpi-pending-revenue');
    const elDeposit = document.getElementById('kpi-total-deposit');
    const elCompletedCount = document.getElementById('kpi-completed-count');
    const elDeductions = document.getElementById('kpi-total-deductions');
    const elFleet = document.getElementById('kpi-fleet-count');

    if (elCashReceived) elCashReceived.textContent = this.formatMoney(stats.totalCashReceived);
    if (elLifetime) elLifetime.textContent = this.formatMoney(stats.totalLifetimeRevenue);
    if (elRealized) elRealized.textContent = this.formatMoney(stats.cumulativeRealizedRevenue);
    if (elTotalAll) elTotalAll.textContent = this.formatMoney(stats.totalAllRentalValue);
    if (elRefunded) elRefunded.textContent = this.formatMoney(stats.totalDepositsRefunded);
    if (elPending) elPending.textContent = this.formatMoney(stats.pendingRevenue);
    if (elDeposit) elDeposit.textContent = this.formatMoney(stats.currentDepositsHeld);
    if (elCompletedCount) elCompletedCount.textContent = `Đã hoàn thành ${stats.completedRentalsCount} lượt trả xe`;
    if (elDeductions) elDeductions.textContent = `Phụ thu / Trừ cọc: ${this.formatMoney(stats.totalDeductionsKept)}`;
    if (elFleet) elFleet.textContent = `Quy mô: ${stats.totalFleetCount} xe (${stats.activeRentalsCount} xe đang cho thuê)`;

    // 2. Render 12-Month Revenue Comparison Bar Chart
    this.renderMonthlyChart(stats.monthlyRealizedRevenue, stats.monthlyTotalRevenue);

    // 3. Render Return Transaction History Ledger Table
    this.renderReturnHistoryTable(stats.returnHistory);

    // 4. Render Customer Source Chart (Donut Chart)
    this.renderSourceChart(stats.sourceStats);

    // 5. Render Vehicle Performance Chart (Horizontal Bar Chart)
    this.renderPerformanceChart(stats.carPerformance);

    // 6. Render Vehicle Performance Table Summary
    this.renderPerformanceTable(stats.carPerformance);
  },

  renderMonthlyChart(monthlyRealized, monthlyTotal) {
    const canvas = document.getElementById('chart-monthly-revenue');
    if (!canvas || typeof Chart === 'undefined') return;

    if (this.chartMonthly) {
      this.chartMonthly.destroy();
    }

    const labels = [
      'Tháng 1', 'Tháng 2', 'Tháng 3', 'Tháng 4', 'Tháng 5', 'Tháng 6',
      'Tháng 7', 'Tháng 8', 'Tháng 9', 'Tháng 10', 'Tháng 11', 'Tháng 12'
    ];

    this.chartMonthly = new Chart(canvas, {
      type: 'bar',
      data: {
        labels: labels,
        datasets: [
          {
            label: 'Doanh Thu CỘNG DỒN THỰC THU (Đã Trả Xe)',
            data: monthlyRealized,
            backgroundColor: 'rgba(16, 185, 129, 0.85)',
            borderColor: '#10b981',
            borderWidth: 1,
            borderRadius: 6
          },
          {
            label: 'Tổng Doanh Thu Hợp Đồng (Gồm Active/Đặt)',
            data: monthlyTotal,
            backgroundColor: 'rgba(59, 130, 246, 0.45)',
            borderColor: '#3b82f6',
            borderWidth: 1,
            borderRadius: 6
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: {
            display: true,
            position: 'top',
            labels: { color: '#f8fafc', font: { family: 'Plus Jakarta Sans', size: 12 } }
          },
          tooltip: {
            callbacks: {
              label: (context) => {
                const labelName = context.dataset.label;
                const revFmt = this.formatMoney(context.raw);
                return ` ${labelName}: ${revFmt}`;
              }
            }
          }
        },
        scales: {
          x: {
            grid: { color: 'rgba(255, 255, 255, 0.05)' },
            ticks: { color: '#94a3b8' }
          },
          y: {
            grid: { color: 'rgba(255, 255, 255, 0.05)' },
            ticks: {
              color: '#94a3b8',
              callback: (val) => (val >= 1000000 ? (val / 1000000) + ' Tr' : val)
            }
          }
        }
      }
    });
  },

  renderReturnHistoryTable(historyList) {
    const tbody = document.getElementById('table-return-history-tbody');
    if (!tbody) return;

    if (!historyList || historyList.length === 0) {
      tbody.innerHTML = `
        <tr>
          <td colspan="7" style="text-align: center; padding: 2rem; color: var(--text-muted);">
            Chưa có giao dịch trả xe nào. Khi khách trả xe và hoàn cọc, lịch sử cộng dồn doanh thu sẽ tự động hiển thị ở đây.
          </td>
        </tr>
      `;
      return;
    }

    tbody.innerHTML = historyList.map(item => {
      const dateFmt = this.formatDateTimeWithDayOfWeek(item.completedAt);
      const deductionTxt = item.depositDeduction > 0 
        ? `<span style="color:var(--accent-gold); font-weight:600;">+ ${this.formatMoney(item.depositDeduction)}</span>${item.depositDeductionReason ? `<div style="font-size:0.72rem; color:var(--text-dim);">${this.escapeHtml(item.depositDeductionReason)}</div>` : ''}`
        : `<span style="color:var(--text-dim);">0 ₫</span>`;

      return `
        <tr>
          <td style="font-size:0.82rem;">${dateFmt}</td>
          <td>
            <div style="font-weight:700;">${this.escapeHtml(item.customerName)}</div>
            ${item.customerPhone ? `<div style="font-size:0.78rem; color:var(--text-muted);">${item.customerPhone}</div>` : ''}
          </td>
          <td>
            <span class="plate-badge">${item.bks}</span>
            <span style="font-size:0.88rem; margin-left:4px;">${this.escapeHtml(item.carName)}</span>
          </td>
          <td style="font-weight:700; color:var(--accent-gold);">
            ${this.formatMoney(item.rentalPrice)}
          </td>
          <td style="color:var(--primary); font-weight:600;">
            ${item.depositType === 'Cọc giấy tờ' || item.depositType === 'Cọc xe' ? `
              <span style="font-size:0.8rem; color:var(--accent-gold);"><i class="fas fa-id-card"></i> Trả giấy tờ</span>
            ` : (item.depositType === 'Không cọc' || item.depositType === 'Không cọc gì cả') ? `
              <span style="color:var(--text-dim);">-</span>
            ` : `
              <i class="fas fa-undo"></i> ${this.formatMoney(item.depositRefunded)}
            `}
          </td>
          <td>${deductionTxt}</td>
          <td style="text-align:right; font-weight:800; color:var(--primary); font-size:0.95rem;">
            + ${this.formatMoney(item.netCollected)}
          </td>
        </tr>
      `;
    }).join('');
  },

  renderSourceChart(sourceStats) {
    const canvas = document.getElementById('chart-customer-source');
    if (!canvas || typeof Chart === 'undefined') return;

    if (this.chartSource) {
      this.chartSource.destroy();
    }

    const labels = Object.keys(sourceStats);
    const data = Object.values(sourceStats);

    const colors = [
      '#10b981', // Emerald - Khách ngoài / Khách lẻ
      '#06b6d4', // Cyan - Khách của khách sạn
      '#3b82f6', // Blue - Facebook
      '#f59e0b', // Gold - Khách quen
      '#8b5cf6', // Purple - Giới thiệu
      '#ec4899', // Pink - TikTok
      '#eab308', // Yellow - Google
      '#64748b'  // Slate - Khác
    ];

    this.chartSource = new Chart(canvas, {
      type: 'doughnut',
      data: {
        labels: labels,
        datasets: [{
          data: data,
          backgroundColor: colors,
          borderColor: '#1e293b',
          borderWidth: 2
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: {
            position: 'bottom',
            labels: {
              color: '#f8fafc',
              font: { family: 'Plus Jakarta Sans', size: 12 }
            }
          },
          tooltip: {
            callbacks: {
              label: function(context) {
                const val = context.raw || 0;
                const total = context.dataset.data.reduce((a, b) => a + b, 0);
                const pct = total > 0 ? Math.round((val / total) * 100) : 0;
                return ` ${context.label}: ${val} đơn (${pct}%)`;
              }
            }
          }
        }
      }
    });
  },

  renderPerformanceChart(carPerfList) {
    const canvas = document.getElementById('chart-car-performance');
    if (!canvas || typeof Chart === 'undefined') return;

    if (this.chartPerformance) {
      this.chartPerformance.destroy();
    }

    const sorted = [...carPerfList].sort((a, b) => b.realizedRevenue - a.realizedRevenue);

    const labels = sorted.map(c => `${c.carName} (${c.bks})`);
    const realizedRevenues = sorted.map(c => c.realizedRevenue);

    this.chartPerformance = new Chart(canvas, {
      type: 'bar',
      data: {
        labels: labels,
        datasets: [
          {
            label: 'Doanh Thu CỘNG DỒN LŨY KẾ (Đã Trả Xe)',
            data: realizedRevenues,
            backgroundColor: 'rgba(16, 185, 129, 0.85)',
            borderColor: '#10b981',
            borderWidth: 1,
            borderRadius: 6
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        indexAxis: 'y',
        plugins: {
          legend: {
            display: true,
            position: 'top',
            labels: { color: '#94a3b8', font: { size: 11 } }
          },
          tooltip: {
            callbacks: {
              label: (context) => {
                const revFmt = this.formatMoney(context.raw);
                return ` Doanh thu cộng dồn: ${revFmt}`;
              }
            }
          }
        },
        scales: {
          x: {
            grid: { color: 'rgba(255, 255, 255, 0.05)' },
            ticks: {
              color: '#94a3b8',
              callback: (val) => (val >= 1000000 ? (val / 1000000) + ' Tr' : val)
            }
          },
          y: {
            grid: { display: false },
            ticks: { color: '#f8fafc', font: { weight: '600' } }
          }
        }
      }
    });
  },

  renderPerformanceTable(carPerfList) {
    const tbody = document.getElementById('table-fleet-perf-tbody');
    if (!tbody) return;

    const sorted = [...carPerfList].sort((a, b) => b.realizedRevenue - a.realizedRevenue);

    if (sorted.length === 0) {
      tbody.innerHTML = `<tr><td colspan="5" style="text-align:center; padding:1.5rem; color:var(--text-muted);">Chưa có dữ liệu xe. Hãy thêm xe mới vào hệ thống.</td></tr>`;
      return;
    }

    tbody.innerHTML = sorted.map((car, idx) => `
      <tr>
        <td>
          <div style="display:flex; align-items:center; gap:0.5rem;">
            <span style="width:24px; height:24px; border-radius:50%; background:rgba(255,255,255,0.1); display:inline-flex; align-items:center; justify-content:center; font-size:0.75rem; font-weight:700; color:var(--accent-gold);">${idx + 1}</span>
            <div>
              <strong>${this.escapeHtml(car.carName)}</strong>
              <div style="font-size:0.75rem; color:var(--text-dim);">${car.bks}</div>
            </div>
          </div>
        </td>
        <td style="text-align:center;">
          <span class="badge badge-done">${car.completedCount || 0} lượt trả</span>
        </td>
        <td style="text-align:center; font-weight:600;">
          ${car.rentalCount || 0} đơn
        </td>
        <td style="text-align:right; font-weight:700; color:var(--primary);">
          ${this.formatMoney(car.realizedRevenue)}
        </td>
        <td style="text-align:right; font-weight:600; color:var(--accent-blue);">
          ${this.formatMoney(car.totalRevenue)}
        </td>
      </tr>
    `).join('');
  },

  // --- EXCEL EXPORT (XLSX) ---
  getExportableRentals(scope = 'all', month = null, year = null) {
    const rentals = window.MocCarStore ? window.MocCarStore.getRentals() : [];

    return rentals
      .filter(r => {
        if (!r || r.status === 'Đã Hủy') return false;
        if (scope === 'month') {
          const refDate = new Date(r.pickupDate || r.createdAt);
          if (isNaN(refDate.getTime())) return false;
          return (refDate.getMonth() + 1) === Number(month) && refDate.getFullYear() === Number(year);
        }
        return true;
      })
      .slice()
      .sort((a, b) => new Date(a.pickupDate || a.createdAt || 0) - new Date(b.pickupDate || b.createdAt || 0));
  },

  formatExcelDateTime(isoStr) {
    if (!isoStr) return '---';
    const d = new Date(isoStr);
    if (isNaN(d.getTime())) return String(isoStr);
    const day = String(d.getDate()).padStart(2, '0');
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const year = d.getFullYear();
    const hours = String(d.getHours()).padStart(2, '0');
    const mins = String(d.getMinutes()).padStart(2, '0');
    return `${day}/${month}/${year} ${hours}:${mins}`;
  },

  escapeXml(str) {
    return String(str === null || str === undefined ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&apos;');
  },

  colIndexToLetter(idx) {
    let s = '';
    let n = idx + 1;
    while (n > 0) {
      const rem = (n - 1) % 26;
      s = String.fromCharCode(65 + rem) + s;
      n = Math.floor((n - 1) / 26);
    }
    return s;
  },

  buildRentalExportRows(rentals) {
    return rentals.map(r => {
      const car = window.MocCarStore ? window.MocCarStore.getCarById(r.carId) : null;
      const dailyRate = Number(r.dailyRate) > 0
        ? Number(r.dailyRate)
        : (car && Number(car.dailyRate) > 0 ? Number(car.dailyRate) : (Number(r.rentalPrice) || 0));
      const totalAmount = Number(r.rentalPrice) || 0;
      const vehicleLabel = `${r.carName || 'Xe máy'} (${r.bks || '---'})`;

      return [
        r.customerName || 'Khách ngoài / Khách lẻ',
        this.formatExcelDateTime(r.pickupDate),
        this.formatExcelDateTime(r.returnDate),
        vehicleLabel,
        dailyRate,
        totalAmount
      ];
    });
  },

  buildXlsxBlob(rows, reportTitle) {
    const encoder = new TextEncoder();

    const makeInlineCell = (ref, value, styleId) =>
      `<c r="${ref}" t="inlineStr" s="${styleId}"><is><t>${this.escapeXml(value)}</t></is></c>`;
    const makeNumCell = (ref, num, styleId) =>
      `<c r="${ref}" t="n" s="${styleId}"><v>${Number(num) || 0}</v></c>`;
    const makeFormulaCell = (ref, formula, fallbackNum, styleId) =>
      `<c r="${ref}" s="${styleId}"><f>${this.escapeXml(formula)}</f><v>${Number(fallbackNum) || 0}</v></c>`;

    const headers = [
      'Tên khách hàng',
      'Ngày thuê',
      'Ngày trả',
      'Tên xe và biển số',
      'Giá cho thuê',
      'Tổng số tiền cho thuê'
    ];

    let sheetRowsXml = '';
    // Row 1: Title
    sheetRowsXml += `<row r="1" ht="26" customHeight="1">${makeInlineCell('A1', reportTitle, 1)}</row>`;
    // Row 2: Headers
    sheetRowsXml += `<row r="2" ht="24" customHeight="1">` +
      headers.map((h, ci) => makeInlineCell(`${this.colIndexToLetter(ci)}2`, h, 2)).join('') +
      `</row>`;

    // Data rows starting at row 3
    let grandTotal = 0;
    rows.forEach((row, idx) => {
      const rowNum = idx + 3;
      grandTotal += Number(row[5]) || 0;
      const cellsXml = row.map((val, ci) => {
        const ref = `${this.colIndexToLetter(ci)}${rowNum}`;
        if (ci === 4 || ci === 5) {
          return makeNumCell(ref, val, 4);
        }
        return makeInlineCell(ref, val, 3);
      }).join('');
      sheetRowsXml += `<row r="${rowNum}" ht="20" customHeight="1">${cellsXml}</row>`;
    });

    // Summary row
    const totalRowNum = rows.length + 3;
    const firstDataRow = 3;
    const lastDataRow = rows.length + 2;
    const summaryCells = [
      makeInlineCell(`A${totalRowNum}`, `TỔNG CỘNG (${rows.length} đơn)`, 5),
      makeInlineCell(`B${totalRowNum}`, '', 5),
      makeInlineCell(`C${totalRowNum}`, '', 5),
      makeInlineCell(`D${totalRowNum}`, '', 5),
      makeInlineCell(`E${totalRowNum}`, '', 5),
      makeFormulaCell(`F${totalRowNum}`, `SUM(F${firstDataRow}:F${lastDataRow})`, grandTotal, 6)
    ].join('');
    sheetRowsXml += `<row r="${totalRowNum}" ht="22" customHeight="1">${summaryCells}</row>`;

    const sheetXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
  <cols>
    <col min="1" max="1" width="26" customWidth="1"/>
    <col min="2" max="2" width="20" customWidth="1"/>
    <col min="3" max="3" width="20" customWidth="1"/>
    <col min="4" max="4" width="32" customWidth="1"/>
    <col min="5" max="5" width="18" customWidth="1"/>
    <col min="6" max="6" width="24" customWidth="1"/>
  </cols>
  <sheetData>${sheetRowsXml}</sheetData>
</worksheet>`;

    const stylesXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
  <numFmts count="1">
    <numFmt numFmtId="164" formatCode="#,##0"/>
  </numFmts>
  <fonts count="4">
    <font><sz val="11"/><name val="Calibri"/></font>
    <font><b/><sz val="13"/><color rgb="FF065F46"/><name val="Calibri"/></font>
    <font><b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font>
    <font><b/><sz val="11"/><color rgb="FF065F46"/><name val="Calibri"/></font>
  </fonts>
  <fills count="4">
    <fill><patternFill patternType="none"/></fill>
    <fill><patternFill patternType="gray125"/></fill>
    <fill><patternFill patternType="solid"><fgColor rgb="FF10B981"/></patternFill></fill>
    <fill><patternFill patternType="solid"><fgColor rgb="FFECFDF5"/></patternFill></fill>
  </fills>
  <borders count="2">
    <border><left/><right/><top/><bottom/><diagonal/></border>
    <border>
      <left style="thin"><color rgb="FFD1D5DB"/></left>
      <right style="thin"><color rgb="FFD1D5DB"/></right>
      <top style="thin"><color rgb="FFD1D5DB"/></top>
      <bottom style="thin"><color rgb="FFD1D5DB"/></bottom>
      <diagonal/>
    </border>
  </borders>
  <cellStyleXfs count="1">
    <xf numFmtId="0" fontId="0" fillId="0" borderId="0"/>
  </cellStyleXfs>
  <cellXfs count="7">
    <xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>
    <xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1"/>
    <xf numFmtId="0" fontId="2" fillId="2" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf>
    <xf numFmtId="0" fontId="0" fillId="0" borderId="1" xfId="0" applyBorder="1" applyAlignment="1"><alignment vertical="center"/></xf>
    <xf numFmtId="164" fontId="0" fillId="0" borderId="1" xfId="0" applyNumberFormat="1" applyBorder="1" applyAlignment="1"><alignment horizontal="right" vertical="center"/></xf>
    <xf numFmtId="0" fontId="3" fillId="3" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment vertical="center"/></xf>
    <xf numFmtId="164" fontId="3" fillId="3" borderId="1" xfId="0" applyNumberFormat="1" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="right" vertical="center"/></xf>
  </cellXfs>
</styleSheet>`;

    const contentTypesXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  <Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>
  <Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>
  <Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>
</Types>`;

    const relsXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>
</Relationships>`;

    const workbookXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
  <sheets>
    <sheet name="LichSuThueXe" sheetId="1" r:id="rId1"/>
  </sheets>
</workbook>`;

    const workbookRelsXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/>
  <Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>
</Relationships>`;

    const files = [
      { name: '[Content_Types].xml', data: encoder.encode(contentTypesXml) },
      { name: '_rels/.rels', data: encoder.encode(relsXml) },
      { name: 'xl/workbook.xml', data: encoder.encode(workbookXml) },
      { name: 'xl/_rels/workbook.xml.rels', data: encoder.encode(workbookRelsXml) },
      { name: 'xl/styles.xml', data: encoder.encode(stylesXml) },
      { name: 'xl/worksheets/sheet1.xml', data: encoder.encode(sheetXml) }
    ];

    const crc32 = (bytes) => {
      let crc = 0xFFFFFFFF;
      for (let i = 0; i < bytes.length; i++) {
        crc ^= bytes[i];
        for (let j = 0; j < 8; j++) {
          crc = (crc >>> 1) ^ (crc & 1 ? 0xEDB88320 : 0);
        }
      }
      return (crc ^ 0xFFFFFFFF) >>> 0;
    };

    const localParts = [];
    const centralParts = [];
    let offset = 0;

    files.forEach(file => {
      const nameBytes = encoder.encode(file.name);
      const data = file.data;
      const crc = crc32(data);

      const localHeader = new Uint8Array(30 + nameBytes.length);
      const lv = new DataView(localHeader.buffer);
      lv.setUint32(0, 0x04034b50, true);
      lv.setUint16(4, 20, true);
      lv.setUint16(6, 0x0800, true); // UTF-8
      lv.setUint16(8, 0, true); // Store
      lv.setUint16(10, 0, true);
      lv.setUint16(12, 0, true);
      lv.setUint32(14, crc, true);
      lv.setUint32(18, data.length, true);
      lv.setUint32(22, data.length, true);
      lv.setUint16(26, nameBytes.length, true);
      lv.setUint16(28, 0, true);
      localHeader.set(nameBytes, 30);

      localParts.push(localHeader, data);

      const centralHeader = new Uint8Array(46 + nameBytes.length);
      const cv = new DataView(centralHeader.buffer);
      cv.setUint32(0, 0x02014b50, true);
      cv.setUint16(4, 20, true);
      cv.setUint16(6, 20, true);
      cv.setUint16(8, 0x0800, true);
      cv.setUint16(10, 0, true);
      cv.setUint16(12, 0, true);
      cv.setUint16(14, 0, true);
      cv.setUint32(16, crc, true);
      cv.setUint32(20, data.length, true);
      cv.setUint32(24, data.length, true);
      cv.setUint16(28, nameBytes.length, true);
      cv.setUint16(30, 0, true);
      cv.setUint16(32, 0, true);
      cv.setUint16(34, 0, true);
      cv.setUint16(36, 0, true);
      cv.setUint32(38, 0, true);
      cv.setUint32(42, offset, true);
      centralHeader.set(nameBytes, 46);

      centralParts.push(centralHeader);
      offset += localHeader.length + data.length;
    });

    let centralSize = 0;
    centralParts.forEach(p => { centralSize += p.length; });

    const eocd = new Uint8Array(22);
    const ev = new DataView(eocd.buffer);
    ev.setUint32(0, 0x06054b50, true);
    ev.setUint16(4, 0, true);
    ev.setUint16(6, 0, true);
    ev.setUint16(8, files.length, true);
    ev.setUint16(10, files.length, true);
    ev.setUint32(12, centralSize, true);
    ev.setUint32(16, offset, true);
    ev.setUint16(20, 0, true);

    return new Blob([...localParts, ...centralParts, eocd], {
      type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
    });
  },

  exportRentalHistoryExcel() {
    const scope = document.getElementById('export-excel-scope')?.value || 'month';
    const month = Number(document.getElementById('export-excel-month')?.value || (new Date().getMonth() + 1));
    const year = Number(document.getElementById('export-excel-year')?.value || new Date().getFullYear());

    const rentals = this.getExportableRentals(scope, month, year);
    if (rentals.length === 0) {
      const msg = scope === 'month'
        ? `Không có đơn thuê xe nào trong Tháng ${month}/${year} để xuất Excel!`
        : 'Chưa có lịch sử thuê xe nào để xuất Excel!';
      if (window.MocCarApp) window.MocCarApp.showToast(msg, 'warning');
      return;
    }

    const rows = this.buildRentalExportRows(rentals);
    const reportTitle = scope === 'month'
      ? `LỊCH SỬ CHO THUÊ XE MÁY - THÁNG ${String(month).padStart(2, '0')}/${year}`
      : 'TOÀN BỘ LỊCH SỬ CHO THUÊ XE MÁY';
    const fileName = scope === 'month'
      ? `LichSuThueXe_Thang_${String(month).padStart(2, '0')}_${year}.xlsx`
      : `LichSuThueXe_ToanBo_${new Date().toISOString().slice(0, 10)}.xlsx`;

    const blob = this.buildXlsxBlob(rows, reportTitle);
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = fileName;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setTimeout(() => URL.revokeObjectURL(url), 1000);

    if (window.MocCarApp) {
      window.MocCarApp.showToast(`Đã xuất ${rentals.length} đơn ra file ${fileName}!`, 'success');
    }
  },

  formatMoney(amount) {
    const val = Number(amount);
    return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(isNaN(val) ? 0 : val);
  },

  formatDateTimeWithDayOfWeek(isoStr) {
    if (!isoStr) return '---';
    const d = new Date(isoStr);
    if (isNaN(d.getTime())) return isoStr;

    const daysOfWeek = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];
    const dayName = daysOfWeek[d.getDay()];

    const hours = String(d.getHours()).padStart(2, '0');
    const mins = String(d.getMinutes()).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const year = d.getFullYear();

    return `${hours}:${mins} (${dayName}), ${day}/${month}/${year}`;
  },

  escapeHtml(str) {
    if (!str) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }
};
