/* Home Blueprint — Views Part 1 (01 Dashboard, 02 Space & Efficiency, 03 Market & Valuation, 04 Budget & One-Time Costs) */

const HB_VIEWS_1 = (() => {
  const esc = s => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const fmtNtd = v => `$${Math.round(Number(v) || 0).toLocaleString()}`;
  const fmtWan = (ntd, dec = 1) => `${((Number(ntd) || 0) / 10000).toLocaleString(undefined, { minimumFractionDigits: dec, maximumFractionDigits: dec })}`;
  const fmtNum = (v, dec = 1) => (Number(v) || 0).toLocaleString(undefined, { minimumFractionDigits: dec, maximumFractionDigits: dec });

  // ===========================================================================
  // VIEW 01: DASHBOARD 決策總覽
  // ===========================================================================
  function renderDashboard(container, ctx) {
    const { state, res } = ctx;
    const regions = HB_ENGINE.getAllRegions(state);
    const tierOptions = Object.values(HB_DATA.RENO_TIERS).map(t =>
      `<option value="${t.id}" ${state.renovation.tierId === t.id ? 'selected' : ''}>${t.name} (${t.perPing}萬/坪)</option>`
    ).join('');

    container.innerHTML = `
      <!-- Quick Reactive Adjust Bar -->
      <div class="quick-strip no-print">
        <div class="field">
          <div class="field-label"><span>研究區域／生活圈</span></div>
          <select data-action="select-region">
            ${regions.map(r => `<option value="${r.id}" ${r.id === state.activeRegionId ? 'selected' : ''}>${r.city}${r.district}・${r.zone} (${r.buildingAvg}萬)</option>`).join('')}
          </select>
        </div>
        <div class="field">
          <div class="field-label"><span>房屋總價（不含車位）</span><span class="field-val" data-readout="budget.housePrice">${state.budget.housePrice.toLocaleString()} 萬</span></div>
          <input type="range" min="600" max="5500" step="10" value="${state.budget.housePrice}" data-path="budget.housePrice" data-sync-appraisal="true">
        </div>
        <div class="field">
          <div class="field-label"><span>貸款成數</span><span class="field-val" data-readout="budget.requestedLtv">${state.budget.requestedLtv}%</span></div>
          <input type="range" min="30" max="80" step="5" value="${state.budget.requestedLtv}" data-path="budget.requestedLtv">
        </div>
        <div class="field">
          <div class="field-label"><span>房貸利率</span><span class="field-val" data-readout="budget.interestRate">${state.budget.interestRate}%</span></div>
          <input type="range" min="1.75" max="4.5" step="0.025" value="${state.budget.interestRate}" data-path="budget.interestRate">
        </div>
        <div class="field">
          <div class="field-label"><span>裝潢等級快速切換</span></div>
          <select data-action="quick-reno-tier">${tierOptions}</select>
        </div>
      </div>

      <!-- Policy Alerts (Dynamic) -->
      <div id="dash-alerts"></div>

      <!-- 12 Core Large KPI Cards -->
      <div class="section-block">
        <div class="section-header">
          <div>
            <h2 class="section-title">核心購屋決策儀表板（12 項關鍵指標即時連動）</h2>
            <p class="section-desc">所有數字隨空間規劃、房價研究、家庭財務、裝潢預算與房貸參數即時重新運算</p>
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;" class="no-print">
            <button class="btn btn-sm" data-nav="budget">調整財務與預算 →</button>
            <button class="btn btn-sm btn-primary" data-action="open-report">檢視／列印最終決策報告</button>
          </div>
        </div>
        <div class="grid-kpi" id="dash-kpi-grid"></div>
      </div>

      <!-- Charts Row -->
      <div class="grid-2 section-block">
        <div class="card">
          <div class="card-header">
            <div>
              <h3 class="card-title">購屋入住資金需求結構</h3>
              <p class="card-subtitle">頭期款、交易稅費、裝潢工程、家具家電與搬家預備金拆解</p>
            </div>
            <span class="badge badge-sage" id="dash-upfront-badge"></span>
          </div>
          <div id="dash-chart-donut" class="chart-box"></div>
        </div>
        <div class="card">
          <div class="card-header">
            <div>
              <h3 class="card-title">買房前後家庭資產配置比較</h3>
              <p class="card-subtitle">現金、投資資產、房屋淨值與房貸負債結構變化（單位：萬元）</p>
            </div>
            <span class="badge badge-gold" id="dash-networth-badge"></span>
          </div>
          <div id="dash-chart-assets" class="chart-box"></div>
        </div>
      </div>

      <!-- Executive Decision Summary Preview (Section 16) -->
      <div class="section-block" id="dash-executive-summary"></div>
    `;

    updateDashboard(container, ctx);
  }

  function updateDashboard(container, ctx) {
    const { state, res } = ctx;
    const { space, efficiency: eff, valuation: val, renovation: reno, budget, ownership: own, reverse: rev, health, report } = res;

    // Alerts
    const alertsEl = container.querySelector('#dash-alerts');
    if (alertsEl) {
      alertsEl.innerHTML = budget.policyAlerts.length
        ? `<div class="callout callout-gold section-block"><strong>政策與貸款檢核提醒：</strong><ul style="margin:6px 0 0 18px;padding:0;">${budget.policyAlerts.map(a => `<li>${esc(a)}</li>`).join('')}</ul></div>`
        : '';
    }

    // 12 KPI Cards
    const kpiGrid = container.querySelector('#dash-kpi-grid');
    if (kpiGrid) {
      const remLiquidWan = rev.remainingLiquidAfterPurchaseNtd / 10000;
      const dispOk = rev.monthlyDisposableAfterAll >= 0;
      const kpis = [
        {
          label: '建議購屋總價區間',
          value: `${rev.conservative.totalPriceWan.toLocaleString()}–${rev.comfort.totalPriceWan.toLocaleString()}`,
          unit: '萬',
          meta: `最高承受 ${rev.maxTier.totalPriceWan.toLocaleString()} 萬｜目前模擬 ${budget.totalPriceWan.toLocaleString()} 萬`,
          badge: budget.totalPriceWan <= rev.comfort.totalPriceWan ? ['舒適範圍', 'badge-positive'] : budget.totalPriceWan <= rev.maxTier.totalPriceWan ? ['偏緊警戒', 'badge-warning'] : ['超出負擔', 'badge-danger'],
          emphasis: true
        },
        {
          label: '建議購屋坪數區間（不含車位）',
          value: `${space.targetHouseGrossMin}–${space.targetHouseGrossComfort}`,
          unit: '權狀坪',
          meta: `公設比 ${space.targetPublicRatio}%｜理想型 ${space.targetHouseGrossIdeal} 坪（含車位約 ${space.targetTotalWithParkingComfort} 坪）`,
          badge: ['依夫妻需求', 'badge-sage']
        },
        {
          label: '房屋合理成交價',
          value: val.sufficient ? `${val.fairTotalLow.toLocaleString()}–${val.fairTotalHigh.toLocaleString()}` : '樣本不足',
          unit: val.sufficient ? '萬' : '',
          meta: val.sufficient
            ? `實登 ${val.sampleCount} 筆推估（${val.fairUnitMid} 萬/坪）｜${val.verdictLabel}`
            : `尚未匯入 ≥3 筆實登｜${res.region.zone} 區域大樓均價 ${res.region.buildingAvg} 萬/坪`,
          badge: [val.sufficient ? val.verdictLabel.slice(0, 6) : '待匯入實登', val.verdictBadge]
        },
        {
          label: '實際室內使用坪數',
          value: `${eff.mainBuildingPing}`,
          unit: '主建坪',
          meta: `可配置淨面積 ${eff.usableFurnishablePing} 坪（扣牆柱 ${eff.wallLossPct}%）｜陽台另計 ${eff.auxiliaryPing} 坪`,
          badge: [eff.mainBuildingPing >= space.comfortableMainPing ? '符合舒適線' : eff.mainBuildingPing >= space.minMainPing ? '達最低線' : '空間偏小', eff.mainBuildingPing >= space.comfortableMainPing ? 'badge-positive' : 'badge-warning']
        },
        {
          label: '預計頭期款',
          value: `${budget.downPaymentWan.toLocaleString()}`,
          unit: '萬',
          meta: `核貸 ${budget.effectiveLtvPct}%（貸款 ${budget.actualLoanWan.toLocaleString()} 萬）${budget.appraisalShortfallWan > 0 ? `｜含鑑價差 ${budget.appraisalShortfallWan} 萬` : ''}`,
          badge: [`自備 ${Math.round(100 - (budget.actualLoanWan / Math.max(1, budget.totalPriceWan)) * 100)}%`, 'badge-neutral']
        },
        {
          label: '預計裝潢費用（含預備金）',
          value: `${fmtWan(reno.totalRenoWithContingencyNtd)}`,
          unit: '萬',
          meta: `室內施工 ${reno.interiorPing} 坪（${reno.calcMode === 'itemized' ? '逐項報價' : '單價估算'}，含 ${state.renovation.contingencyPct}% 預備金）`,
          badge: ['不含公設車位', 'badge-sage']
        },
        {
          label: '家具與家電費用',
          value: `${fmtWan(reno.furnitureApplianceTotalNtd)}`,
          unit: '萬',
          meta: `必要 ${fmtWan(reno.essentialFurnitureApplianceNtd)} 萬・彈性 ${fmtWan(reno.optionalFurnitureApplianceNtd)} 萬｜已有省 ${fmtWan(reno.ownedSavedTotalNtd)} 萬`,
          badge: [`搬家 ${fmtWan(reno.movingCostNtd)}萬另計`, 'badge-neutral']
        },
        {
          label: '入住前應準備總現金',
          value: `${fmtWan(budget.totalUpfrontCashNtd)}`,
          unit: '萬',
          meta: `頭期 ${budget.downPaymentWan} 萬＋稅費 ${fmtWan(budget.oneTime.totalOneTimeNtd)} 萬＋裝潢家電搬家 ${fmtWan(reno.totalMoveInInteriorNtd)} 萬`,
          badge: [budget.totalUpfrontCashNtd <= state.budget.finance.maxCashForHome ? '在現金上限內' : '超過現金上限', budget.totalUpfrontCashNtd <= state.budget.finance.maxCashForHome ? 'badge-positive' : 'badge-danger'],
          emphasis: true
        },
        {
          label: '每月房貸（寬限期後本息）',
          value: `${fmtNtd(own.monthlyMortgageAmort)}`,
          unit: '/月',
          meta: budget.effectiveGraceYears > 0
            ? `前 ${budget.effectiveGraceYears} 年寬限期 ${fmtNtd(own.monthlyMortgageGrace)}/月｜佔有效月收 ${rev.mortgageToIncomePct}%`
            : `${state.budget.loanYears} 年期・利率 ${state.budget.interestRate}%｜佔有效月收 ${rev.mortgageToIncomePct}%`,
          badge: [state.budget.repaymentMethod === 'equal_pi' ? '本息均攤' : '本金均攤', 'badge-neutral']
        },
        {
          label: '每月實質房屋持有成本',
          value: `${fmtNtd(own.monthlyTrueHoldingCost)}`,
          unit: '/月',
          meta: `利息 ${fmtNtd(own.monthlyInterestFirst)}＋管理稅險修繕 ${fmtNtd(own.nonMortgageMonthly)}（不含本金償還 ${fmtNtd(own.monthlyPrincipalFirst)}）`,
          badge: [`現金流出 ${fmtNtd(own.monthlyCashOutflow)}`, 'badge-gold']
        },
        {
          label: '買房後剩餘可用資產',
          value: `${remLiquidWan.toFixed(1)}`,
          unit: '萬',
          meta: `含緊急預備金目標 ${fmtWan(rev.emergencyReserveNtd, 0)} 萬與保留投資 ${fmtWan(rev.keepInvestNtd, 0)} 萬`,
          badge: [remLiquidWan * 10000 >= rev.emergencyReserveNtd + rev.keepInvestNtd ? '緩衝充裕' : remLiquidWan * 10000 >= rev.emergencyReserveNtd ? '符合底線' : '預備金不足', remLiquidWan * 10000 >= rev.emergencyReserveNtd ? 'badge-positive' : 'badge-danger']
        },
        {
          label: '家庭每月剩餘可支配所得',
          value: `${rev.monthlyDisposableAfterAll >= 0 ? '' : '-'}${fmtNtd(Math.abs(rev.monthlyDisposableAfterAll))}`,
          unit: '/月',
          meta: `已扣生活費、房貸持有、旅遊月攤提與投資目標 ${fmtNtd(state.budget.finance.monthlyInvestGoal)}`,
          badge: [dispOk ? '正現金流' : '須調降支出', dispOk ? 'badge-positive' : 'badge-danger']
        }
      ];

      kpiGrid.innerHTML = kpis.map(k => `
        <div class="kpi-card ${k.emphasis ? 'emphasis' : ''}">
          <div class="kpi-top">
            <span class="kpi-label">${k.label}</span>
            <span class="badge ${k.badge[1]}">${k.badge[0]}</span>
          </div>
          <div class="kpi-value tabular">${k.value}<span class="kpi-unit">${k.unit}</span></div>
          <div class="kpi-meta">${k.meta}</div>
        </div>
      `).join('');
    }

    // Charts
    const upBadge = container.querySelector('#dash-upfront-badge');
    if (upBadge) upBadge.textContent = `總現金 ${fmtWan(budget.totalUpfrontCashNtd)} 萬`;
    const nwBadge = container.querySelector('#dash-networth-badge');
    if (nwBadge) nwBadge.textContent = `買後淨資產 ${fmtWan(health.assetAllocation.after.netWorth, 0)} 萬`;

    HB_CHARTS.renderCashDonut(container.querySelector('#dash-chart-donut'), [
      { label: '頭期款（含鑑價差）', value: budget.downPaymentNtd, color: '#34483D' },
      { label: '稅費與交屋規費', value: budget.oneTime.totalOneTimeNtd, color: '#C4A77D' },
      { label: '裝潢工程（含預備金）', value: reno.totalRenoWithContingencyNtd, color: '#728A7A' },
      { label: '家具與家電採購', value: reno.furnitureApplianceTotalNtd, color: '#9DB0A2' },
      { label: '搬家費用', value: reno.movingCostNtd, color: '#D8CDB9' }
    ], '入住總現金', `${fmtWan(budget.totalUpfrontCashNtd)}萬`);

    HB_CHARTS.renderAssetComparison(container.querySelector('#dash-chart-assets'), health.assetAllocation);

    // Executive Summary Card (Section 16 live preview)
    const execEl = container.querySelector('#dash-executive-summary');
    if (execEl) {
      execEl.innerHTML = renderExecutiveReportHtml(res, true);
    }
  }

  function renderExecutiveReportHtml(res, isPreview = false) {
    const { report } = res;
    return `
      <div class="report-sheet">
        <div class="card-header">
          <div>
            <h3 class="card-title">最終購屋決策摘要報告（Home Blueprint Decision Brief）</h3>
            <p class="card-subtitle">基準區域：${esc(report.regionLabel)} ｜ 產生時間：${report.generatedAt}</p>
          </div>
          <div style="display:flex;gap:8px;align-items:center;" class="no-print">
            <span class="badge ${report.riskBadge}">財務風險：${report.riskLevel}</span>
            ${isPreview ? '<button class="btn btn-sm btn-primary" data-action="print-report">列印／存成 PDF</button>' : ''}
          </div>
        </div>

        <div class="report-verdict-banner">
          <div style="font-weight:700;color:var(--secondary);margin-bottom:6px;">核心決策建議結論</div>
          <div style="font-size:13px;line-height:1.7;color:var(--text);">
            以夫妻兩人居住需求與目前家庭財務推估，最適室內主建物為 <strong>${report.recommendedMainPingRange}</strong>，對應權狀坪數為 <strong>${report.recommendedGrossPingRange}</strong>。
            財務建議購屋總價區間為 <strong>${report.recommendedBudgetRange}</strong>（市場價格基準：${report.fairUnitPriceText}）。
            目前模擬方案於入住前須備妥總現金 <strong>${report.upfrontCashWan} 萬元</strong>（含裝潢家具家電搬家 ${report.renoAndFurnitureWan} 萬），
            交屋後每月總現金流出 <strong>${fmtNtd(report.monthlyCashOutflowNtd)}</strong>，其中實質持有費用（不含本金償還）為 <strong>${fmtNtd(report.monthlyHoldingNtd)}</strong>。
            ${report.topProperty ? `目前收藏物件綜合評分最高者為「<strong>${esc(report.topProperty.name)}</strong>」（${report.topProperty.totalScore} 分）。` : ''}
          </div>
        </div>

        ${report.riskFlags.length ? `
          <div class="callout callout-danger" style="margin-bottom:16px;">
            <strong>關鍵風險提示（共 ${report.riskFlags.length} 項）：</strong>
            <ul style="margin:6px 0 0 18px;padding:0;">${report.riskFlags.map(f => `<li>${esc(f)}</li>`).join('')}</ul>
          </div>` : `<div class="callout callout-sage" style="margin-bottom:16px;"><strong>財務安全檢核通過：</strong>目前方案之自備現金、緊急預備金、每月房支比與室內空間均位於設定安全範圍內。</div>`}

        <h4 style="margin:0 0 10px;font-size:13.5px;color:var(--secondary);">預算調整取捨分析（降低預算 vs 基準 vs 提高預算）</h4>
        <div class="table-wrap" style="margin-bottom:16px;">
          <table>
            <thead>
              <tr>
                <th>方案情境</th>
                <th class="num">總價</th>
                <th class="num">可購權狀／室內</th>
                <th class="num">預估月房貸</th>
                <th class="num">需備現金</th>
                <th class="num">買後剩餘資產</th>
                <th>空間、生活品質與財務自由度取捨說明</th>
              </tr>
            </thead>
            <tbody>
              ${report.tradeoffs.map((t, i) => `
                <tr class="${i === 1 ? 'row-highlight' : ''}">
                  <td style="white-space:nowrap;font-weight:600;">${t.label}</td>
                  <td class="num">${t.totWan.toLocaleString()} 萬</td>
                  <td class="num">${t.grossPing} 坪 ／ ${t.mainPing} 坪</td>
                  <td class="num">${fmtNtd(t.monthlyPmt)}</td>
                  <td class="num">${t.estUpfrontWan.toLocaleString()} 萬</td>
                  <td class="num">${t.remAssetsWan.toLocaleString()} 萬</td>
                  <td style="font-size:12px;color:var(--text-secondary);min-width:240px;">${esc(t.impactNote)}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>

        <div style="font-size:12px;color:var(--text-muted);line-height:1.65;">
          <strong style="color:var(--text-secondary);">假設條件與不確定性聲明：</strong>
          <ul style="margin:4px 0 0 18px;padding:0;">
            ${report.assumptions.map(a => `<li>${esc(a)}</li>`).join('')}
          </ul>
        </div>
      </div>
    `;
  }

  // ===========================================================================
  // VIEW 02: SPACE PLANNER & EFFICIENCY ANALYZER (Sections 4 & 5)
  // ===========================================================================
  function renderSpace(container, ctx) {
    const { state } = ctx;
    const s = state.space;
    const e = state.efficiency;

    const toggleList = [
      { key: 'doubleStudy', label: '雙人書房（並排或獨立工作區）' },
      { key: 'walkInCloset', label: '獨立更衣室' },
      { key: 'guestRoom', label: '客房／未來育兒多功能室' },
      { key: 'kitchenIsland', label: '中島廚房（額外配置空間）' },
      { key: 'separateDining', label: '獨立餐廳區' },
      { key: 'fitnessYoga', label: '居家健身／瑜伽空間' },
      { key: 'pianoSpace', label: '鋼琴／樂器演奏空間' },
      { key: 'balconyDouble', label: '前後雙陽台（含工作陽台）' }
    ];

    const areaSliders = [
      { key: 'living', label: '客廳', hint: '建議 4–6 坪', min: 3, max: 9, step: 0.5 },
      { key: 'dining', label: '餐廳', hint: '建議 2–3 坪', min: 1.5, max: 5, step: 0.5 },
      { key: 'kitchen', label: '廚房', hint: '建議 2–3 坪', min: 1.5, max: 5, step: 0.5 },
      { key: 'masterBed', label: '主臥室', hint: '建議 4–5 坪', min: 3, max: 8, step: 0.5 },
      { key: 'walkInCloset', label: '更衣室', hint: '建議 1.5–3 坪', min: 1, max: 4.5, step: 0.5 },
      { key: 'doubleStudy', label: '雙人書房', hint: '建議 3–4 坪', min: 2, max: 6, step: 0.5 },
      { key: 'guestRoom', label: '客房／多功能室', hint: '建議 2.5–4 坪', min: 2, max: 5.5, step: 0.5 },
      { key: 'bathPerUnit', label: '單套衛浴坪數', hint: '依衛浴數相乘', min: 1.0, max: 2.5, step: 0.25 },
      { key: 'storage', label: '收納儲藏基準', hint: '建議 1–2 坪', min: 0.5, max: 4, step: 0.5 },
      { key: 'balcony', label: '陽台合計', hint: '附屬建物另計', min: 1.0, max: 4.5, step: 0.2 }
    ];

    const scoreDims = [
      { key: 'corridor', label: '走道浪費控制（5=零虛坪走道）' },
      { key: 'columns', label: '柱體外推位置（5=柱全外推方正）' },
      { key: 'furnitureFit', label: '家具擺放尺度（5=沙發書桌從容）' },
      { key: 'daylight', label: '採光面數與明廳（5=邊間雙面採光）' },
      { key: 'ventilation', label: '對流通風與衛浴開窗' },
      { key: 'storageWall', label: '收納牆面充足度' },
      { key: 'roomShape', label: '房間方正度（無斜角暗房）' }
    ];

    container.innerHTML = `
      <div class="callout callout-sage section-block">
        <strong>空間規劃原則提醒：</strong>以下初始坪數為可自由調整的夫妻自住規劃假設，<strong>並非台灣法定標準</strong>；請依實際預計購買之沙發、餐桌、雙人書桌（建議 ≥220cm）、床組尺寸與迴轉動線進行微調。
      </div>

      <div class="grid-sidebar-split section-block">
        <!-- Left Controls: Requirements & Sliders -->
        <div style="display:flex;flex-direction:column;gap:16px;">
          <div class="card">
            <div class="card-header">
              <div><h3 class="card-title">夫妻居住需求設定中心</h3><p class="card-subtitle">設定成員、房衛、車位與生活功能空間</p></div>
            </div>
            <div class="form-grid" style="margin-bottom:14px;">
              <div class="field"><label class="field-label">目前居住人數</label><input type="number" min="1" max="8" value="${s.currentResidents}" data-path="space.currentResidents"></div>
              <div class="field"><label class="field-label">未來家庭人數</label><input type="number" min="1" max="8" value="${s.futureResidents}" data-path="space.futureResidents"></div>
              <div class="field"><label class="field-label">需求房間數</label><input type="number" min="1" max="6" value="${s.rooms}" data-path="space.rooms"></div>
              <div class="field"><label class="field-label">需求衛浴數</label><input type="number" min="1" max="4" step="0.5" value="${s.bathrooms}" data-path="space.bathrooms"></div>
              <div class="field"><label class="field-label">車位數量</label><input type="number" min="0" max="3" value="${s.parkingCount}" data-path="space.parkingCount"></div>
              <div class="field">
                <label class="field-label">收納空間強度</label>
                <select data-path="space.storageLevel">
                  <option value="minimal" ${s.storageLevel === 'minimal' ? 'selected' : ''}>精簡收納（×0.7）</option>
                  <option value="standard" ${s.storageLevel === 'standard' ? 'selected' : ''}>標準收納（×1.0）</option>
                  <option value="high" ${s.storageLevel === 'high' ? 'selected' : ''}>高收納需求（×1.45）</option>
                </select>
              </div>
              <div class="field">
                <label class="field-label"><span>目標公設比</span><span class="field-val" data-readout="space.targetPublicRatio">${s.targetPublicRatio}%</span></label>
                <input type="range" min="0" max="42" step="0.5" value="${s.targetPublicRatio}" data-path="space.targetPublicRatio">
              </div>
              <div class="field">
                <label class="field-label"><span>玄關/走道/牆體係數</span><span class="field-val" data-readout="space.circulationWallPct">${s.circulationWallPct}%</span></label>
                <input type="range" min="10" max="26" step="1" value="${s.circulationWallPct}" data-path="space.circulationWallPct">
              </div>
            </div>

            <div style="display:flex;flex-direction:column;gap:6px;margin-bottom:12px;">
              ${toggleList.map(t => `
                <label class="toggle-row ${s.toggles[t.key] ? 'checked' : ''}">
                  <span style="font-size:12.5px;">${t.label}</span>
                  <input type="checkbox" ${s.toggles[t.key] ? 'checked' : ''} data-toggle-path="space.toggles.${t.key}">
                </label>
              `).join('')}
            </div>

            <div class="field">
              <label class="field-label">特殊居住需求筆記</label>
              <textarea rows="2" data-path="space.specialNotes">${esc(s.specialNotes)}</textarea>
            </div>
          </div>

          <div class="card">
            <div class="card-header">
              <div><h3 class="card-title">各功能空間坪數微調模擬器</h3><p class="card-subtitle">滑桿即時試算室內坪數、權狀需求與成本</p></div>
            </div>
            <div style="display:flex;flex-direction:column;gap:11px;">
              ${areaSliders.map(sl => `
                <div class="field">
                  <div class="field-label">
                    <span>${sl.label} <span style="color:var(--text-muted);font-size:11px;">(${sl.hint})</span></span>
                    <span class="field-val" data-readout="space.areas.${sl.key}">${s.areas[sl.key]} 坪</span>
                  </div>
                  <input type="range" min="${sl.min}" max="${sl.max}" step="${sl.step}" value="${s.areas[sl.key]}" data-path="space.areas.${sl.key}">
                </div>
              `).join('')}
            </div>
          </div>
        </div>

        <!-- Right Visuals & Outputs -->
        <div style="display:flex;flex-direction:column;gap:18px;">
          <div class="grid-3" id="space-summary-cards"></div>

          <div class="card">
            <div class="card-header">
              <div><h3 class="card-title">空間面積分配視覺化（堆疊圖 × 矩形面積圖 × 2D 配置示意圖）</h3><p class="card-subtitle">滑鼠移上或觸控區塊檢視坪數、平方公尺與比例</p></div>
              <button class="btn btn-sm" data-action="sync-space-to-efficiency">套用舒適坪數至下方坪效器</button>
            </div>
            <div style="margin-bottom:16px;">
              <div style="font-size:12px;font-weight:600;color:var(--text-secondary);margin-bottom:6px;">室內坪數堆疊占比</div>
              <div id="space-chart-stacked" class="chart-box"></div>
            </div>
            <div class="grid-2">
              <div>
                <div style="font-size:12px;font-weight:600;color:var(--text-secondary);margin-bottom:6px;">矩形面積樹狀圖（Treemap）</div>
                <div id="space-chart-treemap" class="chart-box"></div>
              </div>
              <div>
                <div style="font-size:12px;font-weight:600;color:var(--text-secondary);margin-bottom:6px;">2D 比例配置示意圖（陽台分列）</div>
                <div id="space-chart-blueprint" class="blueprint-stage chart-box"></div>
              </div>
            </div>
          </div>

          <div class="grid-2">
            <div class="card">
              <div class="card-header">
                <div><h3 class="card-title">不同公設比所需權狀坪數對照</h3><p class="card-subtitle">相同居住空間於公寓／華廈／中古／新大樓之權狀差異</p></div>
              </div>
              <div class="table-wrap" id="space-pr-table"></div>
            </div>

            <div class="card">
              <div class="card-header">
                <div><h3 class="card-title">每增加一個空間的購屋邊際成本</h3><p class="card-subtitle" id="space-marginal-sub"></p></div>
              </div>
              <div class="table-wrap" id="space-marginal-table"></div>
            </div>
          </div>
        </div>
      </div>

      <!-- SECTION 5: EFFICIENCY ANALYZER -->
      <div class="section-block">
        <div class="section-header">
          <div>
            <h2 class="section-title">坪效分析器與格局評分（Section 5）</h2>
            <p class="section-desc">嚴格區分權狀總坪、車位坪、主建物、附屬建物（陽台）與共有部分，不將扣除公設後面積直接等同淨使用面積</p>
          </div>
        </div>
        <div class="grid-sidebar-split">
          <div class="card">
            <div class="card-header"><h3 class="card-title">物件權狀結構輸入（拆算車位）</h3></div>
            <div class="form-grid" style="margin-bottom:14px;">
              <div class="field"><label class="field-label">權狀總坪數（含車位）</label><div class="input-with-unit"><input type="number" step="0.1" value="${e.totalTitlePing}" data-path="efficiency.totalTitlePing"><span class="input-unit-tag">坪</span></div></div>
              <div class="field"><label class="field-label">車位坪數</label><div class="input-with-unit"><input type="number" step="0.1" value="${e.parkingPing}" data-path="efficiency.parkingPing"><span class="input-unit-tag">坪</span></div></div>
              <div class="field"><label class="field-label">主建物坪數（室內登記）</label><div class="input-with-unit"><input type="number" step="0.1" value="${e.mainBuildingPing}" data-path="efficiency.mainBuildingPing"><span class="input-unit-tag">坪</span></div></div>
              <div class="field"><label class="field-label">附屬建物（陽台／雨遮）</label><div class="input-with-unit"><input type="number" step="0.1" value="${e.auxiliaryPing}" data-path="efficiency.auxiliaryPing"><span class="input-unit-tag">坪</span></div></div>
              <div class="field full">
                <label class="field-label"><span>室內牆體與結構柱折減（推估可配置淨面積）</span><span class="field-val" data-readout="efficiency.wallColumnLossPct">${e.wallColumnLossPct}%</span></label>
                <input type="range" min="4" max="16" step="0.5" value="${e.wallColumnLossPct}" data-path="efficiency.wallColumnLossPct">
              </div>
            </div>
            <div class="divider"></div>
            <div style="font-weight:600;font-size:13px;color:var(--secondary);margin-bottom:10px;">格局與坪效 7 維度評估（1–5 分）</div>
            <div style="display:flex;flex-direction:column;gap:9px;">
              ${scoreDims.map(d => `
                <div class="field">
                  <div class="field-label"><span>${d.label}</span><span class="field-val" data-readout="efficiency.scores.${d.key}">${e.scores[d.key]} / 5</span></div>
                  <input type="range" min="1" max="5" step="1" value="${e.scores[d.key]}" data-path="efficiency.scores.${d.key}">
                </div>
              `).join('')}
            </div>
          </div>

          <div style="display:flex;flex-direction:column;gap:16px;">
            <div class="grid-3" id="eff-kpi-cards"></div>
            <div class="card" id="eff-breakdown-panel"></div>
          </div>
        </div>
      </div>
    `;

    updateSpace(container, ctx);
  }

  function updateSpace(container, ctx) {
    const { res } = ctx;
    const { space, efficiency: eff, region } = res;

    const sumEl = container.querySelector('#space-summary-cards');
    if (sumEl) {
      sumEl.innerHTML = `
        <div class="kpi-card"><span class="kpi-label">最低可接受室內（主建物）</span><div class="kpi-value">${space.minMainPing}<span class="kpi-unit">坪</span></div><div class="kpi-meta">對應權狀 ${space.targetHouseGrossMin} 坪（不含車位）</div></div>
        <div class="kpi-card emphasis"><span class="kpi-label">舒適型室內（主建物）</span><div class="kpi-value">${space.comfortableMainPing}<span class="kpi-unit">坪</span></div><div class="kpi-meta">功能區 ${space.functionalNetPing}＋動線牆柱 ${space.circulationWallPing} 坪｜權狀 ${space.targetHouseGrossComfort} 坪</div></div>
        <div class="kpi-card"><span class="kpi-label">理想型室內（主建物）</span><div class="kpi-value">${space.idealMainPing}<span class="kpi-unit">坪</span></div><div class="kpi-meta">對應權狀 ${space.targetHouseGrossIdeal} 坪（含車位 ${space.targetTotalWithParkingIdeal} 坪）</div></div>
      `;
    }

    HB_CHARTS.renderSpaceVisuals(
      container.querySelector('#space-chart-stacked'),
      container.querySelector('#space-chart-treemap'),
      container.querySelector('#space-chart-blueprint'),
      space
    );

    const prEl = container.querySelector('#space-pr-table');
    if (prEl) {
      prEl.innerHTML = `<table>
        <thead><tr><th>公設比</th><th>常見屋型</th><th class="num">最低權狀</th><th class="num">舒適權狀</th><th class="num">理想權狀</th></tr></thead>
        <tbody>
          ${space.publicRatioTable.map(row => `
            <tr class="${Math.abs(row.publicRatio - space.targetPublicRatio) <= 1 ? 'row-highlight' : ''}">
              <td><strong>${row.publicRatio}%</strong></td>
              <td>${row.typeHint}</td>
              <td class="num">${row.minHouseGross} 坪</td>
              <td class="num">${row.comfortHouseGross} 坪</td>
              <td class="num">${row.idealHouseGross} 坪</td>
            </tr>
          `).join('')}
        </tbody>
      </table>`;
    }

    const margSub = container.querySelector('#space-marginal-sub');
    if (margSub) margSub.textContent = `依 ${region.zone} 均價 ${space.regionUnitPrice} 萬/坪・公設比 ${space.targetPublicRatio}% 換算`;
    const margEl = container.querySelector('#space-marginal-table');
    if (margEl) {
      margEl.innerHTML = `<table>
        <thead><tr><th>空間項目</th><th class="num">淨增坪</th><th class="num">換算權狀</th><th class="num">增加購屋成本</th></tr></thead>
        <tbody>
          ${space.marginalItems.map(m => `
            <tr>
              <td>${m.name} ${m.enabled ? '<span class="badge badge-sage">已選</span>' : '<span class="badge badge-neutral">未選</span>'}</td>
              <td class="num">+${m.netArea} 坪</td>
              <td class="num">+${m.grossNeeded} 坪</td>
              <td class="num" style="font-weight:600;color:var(--secondary);">+${m.addedCostWan.toLocaleString()} 萬</td>
            </tr>
          `).join('')}
        </tbody>
      </table>`;
    }

    // Efficiency outputs
    const effKpis = container.querySelector('#eff-kpi-cards');
    if (effKpis) {
      effKpis.innerHTML = `
        <div class="kpi-card"><span class="kpi-label">扣除車位後權狀單價</span><div class="kpi-value">${eff.pricePerTitlePing}<span class="kpi-unit">萬/坪</span></div><div class="kpi-meta">房價 ${eff.housePriceWan} 萬 ÷ 房屋 ${eff.houseTitlePing} 坪</div></div>
        <div class="kpi-card"><span class="kpi-label">每主建物坪購買成本</span><div class="kpi-value">${eff.pricePerMainPing}<span class="kpi-unit">萬/坪</span></div><div class="kpi-meta">每專有坪 ${eff.pricePerExclusivePing} 萬｜每可配置淨坪 ${eff.pricePerUsablePing} 萬</div></div>
        <div class="kpi-card emphasis"><span class="kpi-label">格局與坪效綜合評分</span><div class="kpi-value">${eff.combinedEfficiencyScore}<span class="kpi-unit">/ 100</span></div><div class="kpi-meta">格局 ${eff.layoutScore} 分 (70%) ＋ 公設效率 (30%)</div></div>
      `;
    }

    const effPanel = container.querySelector('#eff-breakdown-panel');
    if (effPanel) {
      const pMain = (eff.mainBuildingPing / eff.houseTitlePing) * 100;
      const pAux = (eff.auxiliaryPing / eff.houseTitlePing) * 100;
      const pShared = (eff.sharedPing / eff.houseTitlePing) * 100;

      effPanel.innerHTML = `
        <div class="card-header">
          <div><h3 class="card-title">權狀坪數 8 層精確拆解與公設成本概估</h3><p class="card-subtitle">已排除車位 ${eff.parkingPing} 坪（${eff.parkingPriceWan} 萬），附屬陽台與牆柱折減獨立列示</p></div>
          <span class="badge ${eff.publicRatioPct > 35 ? 'badge-warning' : 'badge-sage'}">實質公設比 ${eff.publicRatioPct}%</span>
        </div>

        <div class="meter-bar" style="height:18px;margin-bottom:10px;">
          <div class="meter-fill" style="width:${pMain}%;background:#34483D;" title="主建物"></div>
          <div class="meter-fill" style="width:${pAux}%;background:#C4A77D;" title="附屬建物"></div>
          <div class="meter-fill" style="width:${pShared}%;background:#D3CFC4;" title="共有部分"></div>
        </div>
        <div class="chart-legend" style="margin:0 0 14px;">
          <span class="legend-item"><span class="legend-swatch" style="background:#34483D"></span>主建物 ${eff.mainBuildingPing}坪 (${pMain.toFixed(1)}%)</span>
          <span class="legend-item"><span class="legend-swatch" style="background:#C4A77D"></span>附屬陽台 ${eff.auxiliaryPing}坪 (${pAux.toFixed(1)}%)</span>
          <span class="legend-item"><span class="legend-swatch" style="background:#D3CFC4"></span>共有公設 ${eff.sharedPing}坪 (${pShared.toFixed(1)}%)</span>
        </div>

        <div class="table-wrap" style="margin-bottom:14px;">
          <table>
            <thead><tr><th>面積層級</th><th class="num">坪數</th><th class="num">佔扣除車位權狀</th><th class="num">對應購屋成本概估</th></tr></thead>
            <tbody>
              <tr><td>權狀總坪數（含車位）</td><td class="num">${eff.totalTitlePing} 坪</td><td class="num">—</td><td class="num">${eff.totalPriceWan.toLocaleString()} 萬</td></tr>
              <tr><td>減：車位坪數與價格</td><td class="num">-${eff.parkingPing} 坪</td><td class="num">—</td><td class="num">-${eff.parkingPriceWan.toLocaleString()} 萬</td></tr>
              <tr class="row-highlight"><td>扣除車位後房屋權狀坪數</td><td class="num">${eff.houseTitlePing} 坪</td><td class="num">100.0%</td><td class="num">${eff.housePriceWan.toLocaleString()} 萬（${eff.pricePerTitlePing}萬/坪）</td></tr>
              <tr><td>　├─ 主建物坪數</td><td class="num">${eff.mainBuildingPing} 坪</td><td class="num">${eff.mainRatioPct}%</td><td class="num">折算 ${eff.pricePerMainPing} 萬/主建坪</td></tr>
              <tr><td>　├─ 附屬建物坪數（陽台／雨遮）</td><td class="num">${eff.auxiliaryPing} 坪</td><td class="num">${pAux.toFixed(1)}%</td><td class="num">約 ${eff.balconyCostWan} 萬</td></tr>
              <tr><td>　└─ 共有部分坪數（公設）</td><td class="num">${eff.sharedPing} 坪</td><td class="num">${eff.publicRatioPct}%</td><td class="num" style="color:var(--warning);font-weight:600;">公設成本概估 ${eff.publicAreaCostWan} 萬</td></tr>
              <tr class="row-highlight"><td>室內實際可配置淨面積（主建物扣牆柱 ${eff.wallLossPct}%）</td><td class="num">${eff.usableFurnishablePing} 坪</td><td class="num">${eff.usableEfficiencyPct}%</td><td class="num">${eff.pricePerUsablePing} 萬/淨坪</td></tr>
            </tbody>
          </table>
        </div>

        <div class="callout">
          <strong>格局與坪效診斷意見：</strong>
          <ul style="margin:5px 0 0 18px;padding:0;">${eff.diagnostics.map(d => `<li>${esc(d)}</li>`).join('')}</ul>
        </div>
      `;
    }
  }

  // ===========================================================================
  // VIEW 03: MARKET INTELLIGENCE & PRICE VALUATION (Sections 2 & 6)
  // ===========================================================================
  let marketChartMode = 'region';

  function renderMarket(container, ctx) {
    const { state, res } = ctx;
    const regions = HB_ENGINE.getAllRegions(state);
    const subj = state.valuation.subject;

    container.innerHTML = `
      <!-- Region Selector & Macro Database -->
      <div class="section-block">
        <div class="section-header">
          <div>
            <h2 class="section-title">台灣房地產市場行情資料庫（預設桃園，支援全台主要都會區與自訂新增）</h2>
            <p class="section-desc">所有數據均標註官方來源、統計期間與適用條件，絕不虛構成交紀錄</p>
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;">
            <select style="width:auto;min-width:260px;" data-action="select-region">
              ${regions.map(r => `<option value="${r.id}" ${r.id === state.activeRegionId ? 'selected' : ''}>${r.city}・${r.district}｜${r.zone} (${r.buildingAvg}萬/坪)</option>`).join('')}
            </select>
            <button class="btn btn-sm" data-action="open-add-region">＋ 新增自訂行政區</button>
          </div>
        </div>

        <div class="grid-4 section-block" id="mkt-region-kpis"></div>

        <div class="grid-2 section-block">
          <div class="card">
            <div class="card-header">
              <div><h3 class="card-title">區域房價與成交量歷史走勢</h3><p class="card-subtitle">切換檢視 2022–2026 實登價量或內政部住宅價格指數</p></div>
              <div class="segmented">
                <button class="${marketChartMode === 'region' ? 'active' : ''}" data-action="mkt-chart-mode" data-mode="region">區域價量</button>
                <button class="${marketChartMode === 'moi' ? 'active' : ''}" data-action="mkt-chart-mode" data-mode="moi">內政部指數</button>
              </div>
            </div>
            <div id="mkt-chart-history" class="chart-box"></div>
          </div>

          <div class="card" id="mkt-region-profile"></div>
        </div>

        <div class="card">
          <div class="card-header">
            <div><h3 class="card-title">全台與桃園各行政區／重劃區行情比較表</h3><p class="card-subtitle">點選任一區域即可切換全站分析基準；單價為住宅大樓扣除車位統計</p></div>
          </div>
          <div class="table-wrap" id="mkt-all-regions-table"></div>
        </div>
      </div>

      <!-- SECTION 6: FAIR PRICE VALUATION SYSTEM -->
      <div class="section-block">
        <div class="section-header">
          <div>
            <h2 class="section-title">房屋開價合理性分析引擎（Section 6）</h2>
            <p class="section-desc">自動排除可辨識車位價坪與特殊交易，以同社區／相近屋齡／坪數加權比對；樣本不足（&lt;3筆）時誠實標示資料不足</p>
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;">
            <button class="btn btn-sm" data-action="download-csv-template">下載實登 CSV 範本</button>
            <label class="btn btn-sm btn-sage" style="cursor:pointer;">
              匯入內政部／標準 CSV
              <input type="file" accept=".csv,text/csv" style="display:none;" data-action="import-lvr-csv">
            </label>
            <button class="btn btn-sm" data-action="toggle-demo-comps">${state.valuation.demoModeActive ? '清除演練假設樣本' : '載入演練假設樣本（測試用）'}</button>
          </div>
        </div>

        <div class="grid-sidebar-split">
          <!-- Subject Property Form -->
          <div class="card">
            <div class="card-header">
              <div><h3 class="card-title">待評估物件資訊</h3><p class="card-subtitle">輸入看屋物件開價與條件，系統獨立拆算車位</p></div>
              <button class="btn btn-xs" data-action="sync-val-to-budget">同步總價至預算試算</button>
            </div>
            <div class="form-grid">
              <div class="field full"><label class="field-label">建案或社區名稱</label><input type="text" value="${esc(subj.name)}" data-path="valuation.subject.name"></div>
              <div class="field"><label class="field-label">縣市</label><input type="text" value="${esc(subj.city)}" data-path="valuation.subject.city"></div>
              <div class="field"><label class="field-label">行政區</label><input type="text" value="${esc(subj.district)}" data-path="valuation.subject.district"></div>
              <div class="field full"><label class="field-label">地址／生活圈</label><input type="text" value="${esc(subj.address)}" data-path="valuation.subject.address"></div>
              <div class="field"><label class="field-label">建商</label><input type="text" value="${esc(subj.builder)}" data-path="valuation.subject.builder" placeholder="例：中悦、昭揚、國泰"></div>
              <div class="field">
                <label class="field-label">房屋類型</label>
                <select data-path="valuation.subject.buildingType">
                  ${Object.entries(HB_DATA.BUILDING_TYPES).map(([k, v]) => `<option value="${k}" ${subj.buildingType === k ? 'selected' : ''}>${v.label}</option>`).join('')}
                </select>
              </div>
              <div class="field"><label class="field-label">屋齡（年）</label><input type="number" min="0" max="60" value="${subj.age}" data-path="valuation.subject.age"></div>
              <div class="field"><label class="field-label">樓層 ／ 總樓層</label>
                <div style="display:flex;gap:6px;">
                  <input type="number" min="1" max="50" value="${subj.floor}" data-path="valuation.subject.floor" title="所在樓層">
                  <input type="number" min="1" max="60" value="${subj.totalFloors}" data-path="valuation.subject.totalFloors" title="總樓層">
                </div>
              </div>
              <div class="field"><label class="field-label">房屋總開價（含車位）</label><div class="input-with-unit"><input type="number" value="${subj.askingTotal}" data-path="valuation.subject.askingTotal"><span class="input-unit-tag">萬</span></div></div>
              <div class="field"><label class="field-label">車位價格（單獨拆算）</label><div class="input-with-unit"><input type="number" value="${subj.parkingPrice}" data-path="valuation.subject.parkingPrice"><span class="input-unit-tag">萬</span></div></div>
              <div class="field"><label class="field-label">權狀總坪數（含車位）</label><div class="input-with-unit"><input type="number" step="0.1" value="${subj.totalPing}" data-path="valuation.subject.totalPing"><span class="input-unit-tag">坪</span></div></div>
              <div class="field"><label class="field-label">車位坪數</label><div class="input-with-unit"><input type="number" step="0.1" value="${subj.parkingPing}" data-path="valuation.subject.parkingPing"><span class="input-unit-tag">坪</span></div></div>
              <div class="field"><label class="field-label">格局與座向</label><input type="text" value="${esc(subj.layout + ' / ' + subj.facing)}" data-path="valuation.subject.layout"></div>
              <div class="field">
                <label class="field-label">裝潢屋況</label>
                <select data-path="valuation.subject.decorState">
                  <option value="bare" ${subj.decorState === 'bare' ? 'selected' : ''}>毛胚／待大幅翻修 (-3%)</option>
                  <option value="standard" ${subj.decorState === 'standard' ? 'selected' : ''}>建商標配／原始屋況 (0%)</option>
                  <option value="light" ${subj.decorState === 'light' ? 'selected' : ''}>簡約堪住裝潢 (+2%)</option>
                  <option value="fine" ${subj.decorState === 'fine' ? 'selected' : ''}>高質感精裝拎包入住 (+4.5%)</option>
                </select>
              </div>
              <div class="field full"><label class="field-label">特殊優缺點備註</label><textarea rows="2" data-path="valuation.subject.pros">${esc(subj.pros)}</textarea></div>
            </div>
          </div>

          <!-- Valuation Output & Comparables Table -->
          <div style="display:flex;flex-direction:column;gap:16px;">
            <div class="card" id="val-result-card"></div>

            <div class="card">
              <div class="card-header">
                <div><h3 class="card-title">實價登錄可比成交樣本管理</h3><p class="card-subtitle">手動輸入或上傳內政部實價登錄 CSV，系統自動標記並排除特殊交易</p></div>
                <button class="btn btn-sm btn-primary" data-action="toggle-comp-form">＋ 手動新增成交紀錄</button>
              </div>

              <div id="comp-add-form" style="display:none;background:var(--bg);padding:14px;border-radius:8px;border:1px solid var(--border);margin-bottom:14px;">
                <div class="form-grid-3">
                  <div class="field"><label class="field-label">社區／門牌</label><input type="text" id="nc-comm" placeholder="例：正光路某社區"></div>
                  <div class="field"><label class="field-label">成交年月</label><input type="text" id="nc-date" value="2026-10" placeholder="YYYY-MM"></div>
                  <div class="field"><label class="field-label">是否同社區</label><select id="nc-same"><option value="1">是（高權重 3×）</option><option value="0">否（鄰近社區）</option></select></div>
                  <div class="field"><label class="field-label">成交總價（萬）</label><input type="number" id="nc-price" value="2180"></div>
                  <div class="field"><label class="field-label">權狀總坪數</label><input type="number" step="0.1" id="nc-ping" value="48.5"></div>
                  <div class="field"><label class="field-label">屋齡（年）</label><input type="number" id="nc-age" value="2"></div>
                  <div class="field"><label class="field-label">車位總價（萬）</label><input type="number" id="nc-pp" value="230"></div>
                  <div class="field"><label class="field-label">車位坪數</label><input type="number" step="0.1" id="nc-pa" value="9.5"></div>
                  <div class="field"><label class="field-label">樓層</label><input type="number" id="nc-fl" value="8"></div>
                  <div class="field full"><label class="field-label">實登備註（含親友／增建等字樣將自動標記特殊交易）</label><input type="text" id="nc-note" placeholder="選填"></div>
                </div>
                <div style="margin-top:10px;display:flex;gap:8px;">
                  <button class="btn btn-sm btn-primary" data-action="save-new-comp">加入此筆實登紀錄</button>
                  <button class="btn btn-sm" data-action="toggle-comp-form">取消</button>
                </div>
              </div>

              <div class="table-wrap" id="val-comps-table"></div>
            </div>
          </div>
        </div>
      </div>
    `;

    updateMarket(container, ctx);
  }

  function updateMarket(container, ctx) {
    const { state, res } = ctx;
    const { region, valuation: val } = res;
    const regions = HB_ENGINE.getAllRegions(state);

    const kpiEl = container.querySelector('#mkt-region-kpis');
    if (kpiEl) {
      kpiEl.innerHTML = `
        <div class="kpi-card emphasis"><span class="kpi-label">${esc(region.zone)}・大樓均價</span><div class="kpi-value">${region.buildingAvg}<span class="kpi-unit">萬/坪</span></div><div class="kpi-meta">近1年 ${region.yoy1 >= 0 ? '+' : ''}${region.yoy1}%｜近3年 +${region.chg3y}%｜近5年 +${region.chg5y}%</div></div>
        <div class="kpi-card"><span class="kpi-label">新案／預售區間 vs 中古屋</span><div class="kpi-value">${region.newBuildRange[0]}–${region.newBuildRange[1]}<span class="kpi-unit">萬</span></div><div class="kpi-meta">中古大樓參考 ${region.usedRange[0]}–${region.usedRange[1]} 萬｜全類型均價 ${region.allTypeAvg} 萬</div></div>
        <div class="kpi-card"><span class="kpi-label">近12個月大樓成交量</span><div class="kpi-value">${(region.volume12m || 0).toLocaleString()}<span class="kpi-unit">戶</span></div><div class="kpi-meta">較去年同期 ${region.volumeYoY >= 0 ? '+' : ''}${region.volumeYoY}%｜常見公設比 ${region.publicRatioRange[0]}–${region.publicRatioRange[1]}%</div></div>
        <div class="kpi-card"><span class="kpi-label">平面車位與管理費參考</span><div class="kpi-value">${region.parkingPrice}<span class="kpi-unit">萬/位</span></div><div class="kpi-meta">管理費約 ${region.mgmtFeePerPing} 元/坪/月｜更新：${region.updatedDate}</div></div>
      `;
    }

    HB_CHARTS.renderMarketHistory(container.querySelector('#mkt-chart-history'), region, HB_DATA.MOI_PRICE_INDEX, marketChartMode);

    const profEl = container.querySelector('#mkt-region-profile');
    if (profEl) {
      const ageRows = Object.entries(region.ageCurve || {}).map(([k, v]) =>
        `<tr><td>${k}</td><td class="num">${v ? v + ' 萬/坪' : '區內樣本極少'}</td></tr>`
      ).join('');
      profEl.innerHTML = `
        <div class="card-header"><div><h3 class="card-title">區域建設、供給結構與屋齡價差</h3><p class="card-subtitle">${esc(region.city + region.district + '・' + region.zone)}</p></div></div>
        <div style="font-size:12.5px;color:var(--text-secondary);line-height:1.65;margin-bottom:12px;">
          <p style="margin:0 0 8px;"><strong>交通建設與生活機能：</strong>${esc(region.infra)}</p>
          <p style="margin:0;"><strong>供給與市場動態：</strong>${esc(region.supplyNote)}</p>
        </div>
        <div class="table-wrap" style="margin-bottom:10px;">
          <table><thead><tr><th>屋齡級距</th><th class="num">實登大樓均價參考</th></tr></thead><tbody>${ageRows}</tbody></table>
        </div>
        <div class="source-tag">
          <span>資料來源：${esc(region.source)}</span>
          <span>更新：${esc(region.updatedDate)}</span>
          <span>適用條件：${esc(region.scope)}</span>
        </div>
      `;
    }

    const allTbl = container.querySelector('#mkt-all-regions-table');
    if (allTbl) {
      allTbl.innerHTML = `<table>
        <thead><tr><th>縣市／行政區</th><th>生活圈／重劃區</th><th class="num">大樓均價</th><th class="num">新案區間</th><th class="num">中古區間</th><th class="num">近1年漲跌</th><th class="num">車位行情</th><th>資料更新</th><th></th></tr></thead>
        <tbody>
          ${regions.map(r => `
            <tr class="${r.id === state.activeRegionId ? 'row-highlight' : ''}">
              <td>${esc(r.city)} ${esc(r.district)}</td>
              <td><strong>${esc(r.zone)}</strong></td>
              <td class="num"><strong>${r.buildingAvg} 萬</strong></td>
              <td class="num">${r.newBuildRange[0]}–${r.newBuildRange[1]} 萬</td>
              <td class="num">${r.usedRange[0]}–${r.usedRange[1]} 萬</td>
              <td class="num" style="color:${r.yoy1 >= 0 ? 'var(--positive)' : 'var(--danger)'};">${r.yoy1 >= 0 ? '+' : ''}${r.yoy1}%</td>
              <td class="num">${r.parkingPrice} 萬</td>
              <td style="font-size:11.5px;color:var(--text-muted);">${esc(r.updatedDate)}</td>
              <td><button class="btn btn-xs ${r.id === state.activeRegionId ? 'btn-primary' : ''}" data-action="pick-region" data-id="${r.id}">${r.id === state.activeRegionId ? '使用中' : '切換'}</button></td>
            </tr>
          `).join('')}
        </tbody>
      </table>`;
    }

    // Valuation Result Card
    const valCard = container.querySelector('#val-result-card');
    if (valCard) {
      valCard.innerHTML = `
        <div class="card-header">
          <div>
            <h3 class="card-title">合理成交價判定與議價分析</h3>
            <p class="card-subtitle">去車位房屋開價單價：<strong>${val.askingUnit} 萬/坪</strong>（房屋 ${val.subjHouseAsk} 萬 ÷ ${val.subjHousePing} 坪）</p>
          </div>
          <div style="display:flex;gap:6px;align-items:center;">
            ${val.isDemo ? '<span class="badge badge-warning">⚠ 演練假設資料（非真實實登）</span>' : ''}
            <span class="badge ${val.verdictBadge}">${val.verdictLabel}</span>
          </div>
        </div>

        ${val.sufficient ? `
          <div class="grid-3" style="margin-bottom:14px;">
            <div class="kpi-card card-compact"><span class="kpi-label">推估合理總價區間（含車位）</span><div class="kpi-value" style="font-size:19px;">${val.fairTotalLow.toLocaleString()}–${val.fairTotalHigh.toLocaleString()}<span class="kpi-unit">萬</span></div><div class="kpi-meta">合理單價 ${val.fairUnitLow}–${val.fairUnitHigh} 萬/坪</div></div>
            <div class="kpi-card card-compact"><span class="kpi-label">開價與合理中值差距</span><div class="kpi-value" style="font-size:19px;color:${val.gapPct > 5 ? 'var(--danger)' : 'var(--positive)'};">${val.gapPct >= 0 ? '+' : ''}${val.gapPct}%</div><div class="kpi-meta">差額 ${val.gapWan >= 0 ? '+' : ''}${val.gapWan} 萬元｜可信度：${val.confidence}</div></div>
            <div class="kpi-card card-compact emphasis"><span class="kpi-label">建議出價區間</span><div class="kpi-value" style="font-size:19px;">${val.suggestedBidLow.toLocaleString()}–${val.suggestedBidHigh.toLocaleString()}<span class="kpi-unit">萬</span></div><div class="kpi-meta">潛在議價空間約 ${val.potentialNegotiationWan} 萬元</div></div>
          </div>
          <div class="grid-4" style="margin-bottom:14px;">
            <div class="callout">區域大樓均價<br><strong>${val.regionAvg} 萬/坪</strong></div>
            <div class="callout">樣本均價／中位數<br><strong>${val.sampleMean} / ${val.sampleMedian} 萬</strong></div>
            <div class="callout">同社區成交均價<br><strong>${val.sameCommunityAvg ? val.sameCommunityAvg + ' 萬 (' + val.sameCommunityCount + '筆)' : '尚無同社區樣本'}</strong></div>
            <div class="callout">有效樣本／排除特殊<br><strong>${val.sampleCount} 筆 ／ 排除 ${val.specialCount} 筆</strong></div>
          </div>
        ` : `
          <div class="callout callout-gold" style="margin-bottom:14px;">
            <strong>資料不足，暫不強行判定合理價格（目前有效樣本 ${val.sampleCount} 筆，需至少 3 筆）</strong><br>
            本系統嚴格遵守不虛構實價登錄原則。請至 <a href="https://lvr.land.moi.gov.tw/" target="_blank" rel="noopener" style="color:var(--secondary);font-weight:600;">內政部實價登錄網</a> 下載 CSV 匯入，或手動登錄您查詢到的 3 筆以上同社區／鄰近成交案例；亦可點選右上角「載入演練假設樣本」先行體驗估價功能。
          </div>
        `}

        <div class="callout callout-sage">
          <strong>逐條判斷依據與計算說明：</strong>
          <ul style="margin:6px 0 0 18px;padding:0;">${val.rationale.map(line => `<li>${esc(line)}</li>`).join('')}</ul>
        </div>
      `;
    }

    // Comparables table
    const compsTbl = container.querySelector('#val-comps-table');
    if (compsTbl) {
      if (!val.enrichedComps.length) {
        compsTbl.innerHTML = `<div style="padding:20px;text-align:center;color:var(--text-muted);font-size:12.5px;">目前尚無實價登錄比對樣本（0 筆）。請匯入官方 CSV 或點選「手動新增成交紀錄」。</div>`;
      } else {
        compsTbl.innerHTML = `<table>
          <thead><tr><th>年月</th><th>社區／門牌</th><th>標籤</th><th class="num">屋齡／樓層</th><th class="num">總價</th><th class="num">車位拆算</th><th class="num">房屋單價</th><th>排除特殊</th><th></th></tr></thead>
          <tbody>
            ${val.enrichedComps.map(c => `
              <tr class="${c.isSpecial ? 'row-muted' : ''}">
                <td style="white-space:nowrap;">${esc(c.date)}</td>
                <td>${esc(c.community)}${c.note ? `<div style="font-size:11px;color:var(--text-muted);">${esc(c.note)}</div>` : ''}</td>
                <td>
                  ${c.sameCommunity ? '<span class="badge badge-sage">同社區</span>' : '<span class="badge badge-neutral">鄰近</span>'}
                  ${c.isDemo ? '<span class="badge badge-warning">演練</span>' : ''}
                  ${c.parkingUnseparated ? '<span class="badge badge-gold">車位未拆</span>' : ''}
                </td>
                <td class="num">${c.age}年 / ${c.floor}F</td>
                <td class="num">${c.totalPrice} 萬</td>
                <td class="num">${c.parkingPrice > 0 ? `${c.parkingPrice}萬/${c.parkingPing}坪` : '無／未揭露'}</td>
                <td class="num"><strong>${c.unitPrice} 萬/坪</strong></td>
                <td><input type="checkbox" ${c.isSpecial ? 'checked' : ''} data-action="toggle-comp-special" data-id="${c.id}" title="勾選排除特殊交易"></td>
                <td><button class="btn btn-xs btn-ghost" data-action="delete-comp" data-id="${c.id}">刪除</button></td>
              </tr>
            `).join('')}
          </tbody>
        </table>`;
      }
    }
  }

  // ===========================================================================
  // VIEW 04: BUDGET SIMULATOR, REVERSE AFFORDABILITY & ONE-TIME COSTS (Sections 7 & 8)
  // ===========================================================================
  function renderBudget(container, ctx) {
    const { state } = ctx;
    const b = state.budget;
    const f = b.finance;
    const tb = b.taxBases;

    container.innerHTML = `
      <div class="section-block">
        <div class="section-header">
          <div>
            <h2 class="section-title">購屋預算與反向購屋能力模擬中心（雙模式即時連動）</h2>
            <p class="section-desc">模式 A 從目標房價檢核貸款限制與頭期現金；模式 B 從夫妻收支與資產上限反推保守／舒適／最高預算</p>
          </div>
          <div class="segmented">
            <button class="${b.mode === 'A' ? 'active' : ''}" data-action="set-budget-mode" data-mode="A">模式 A：從房價推算需求</button>
            <button class="${b.mode === 'B' ? 'active' : ''}" data-action="set-budget-mode" data-mode="B">模式 B：從財務反推可買房</button>
          </div>
        </div>

        <div id="budget-policy-alerts"></div>

        ${b.mode === 'A' ? `
          <div class="grid-sidebar-split section-block">
            <div class="card">
              <div class="card-header"><h3 class="card-title">模式 A：房屋總價與房貸核貸參數</h3></div>
              <div class="form-grid">
                <div class="field">
                  <label class="field-label">房屋型態（自動調整稅費結構）</label>
                  <select data-action="change-building-type">
                    ${Object.entries(HB_DATA.BUILDING_TYPES).map(([k, v]) => `<option value="${k}" ${b.buildingType === k ? 'selected' : ''}>${v.label}</option>`).join('')}
                  </select>
                </div>
                <div class="field">
                  <label class="field-label">申貸資格與央行信用管制</label>
                  <select data-path="budget.borrowerTier">
                    ${Object.entries(HB_DATA.MORTGAGE_POLICIES.borrowerTiers).map(([k, v]) => `<option value="${k}" ${b.borrowerTier === k ? 'selected' : ''}>${v.label}</option>`).join('')}
                  </select>
                </div>
                <div class="field"><label class="field-label">房屋價款（不含車位）</label><div class="input-with-unit"><input type="number" step="10" value="${b.housePrice}" data-path="budget.housePrice"><span class="input-unit-tag">萬</span></div></div>
                <div class="field"><label class="field-label">車位價格</label><div class="input-with-unit"><input type="number" step="5" value="${b.parkingPrice}" data-path="budget.parkingPrice"><span class="input-unit-tag">萬</span></div></div>
                <div class="field"><label class="field-label">銀行鑑價總額（低於總價將補差）</label><div class="input-with-unit"><input type="number" step="10" value="${b.bankAppraisal}" data-path="budget.bankAppraisal"><span class="input-unit-tag">萬</span></div></div>
                <div class="field"><label class="field-label">土地佔總價比例（參考）</label><div class="input-with-unit"><input type="number" min="0" max="80" value="${b.landPriceSharePct}" data-path="budget.landPriceSharePct"><span class="input-unit-tag">%</span></div></div>
                <div class="field">
                  <label class="field-label"><span>申請貸款成數</span><span class="field-val" data-readout="budget.requestedLtv">${b.requestedLtv}%</span></label>
                  <input type="range" min="30" max="80" step="5" value="${b.requestedLtv}" data-path="budget.requestedLtv">
                </div>
                <div class="field"><label class="field-label">房貸年利率（2026/10五大行 2.312%）</label><div class="input-with-unit"><input type="number" step="0.01" min="1" max="8" value="${b.interestRate}" data-path="budget.interestRate"><span class="input-unit-tag">%</span></div></div>
                <div class="field">
                  <label class="field-label">貸款年限</label>
                  <select data-path="budget.loanYears">
                    ${[20, 25, 30, 35, 40].map(y => `<option value="${y}" ${Number(b.loanYears) === y ? 'selected' : ''}>${y} 年</option>`).join('')}
                  </select>
                </div>
                <div class="field">
                  <label class="field-label">寬限期</label>
                  <select data-path="budget.graceYears">
                    ${[0, 1, 2, 3, 4, 5].map(y => `<option value="${y}" ${Number(b.graceYears) === y ? 'selected' : ''}>${y === 0 ? '無寬限期' : y + ' 年'}</option>`).join('')}
                  </select>
                </div>
                ${b.borrowerTier === 'first_qingan3' ? `
                  <div class="field">
                    <label class="field-label">青安3.0 婚育額度身分</label>
                    <select data-path="budget.qinganFamilyType">
                      <option value="general" ${b.qinganFamilyType === 'general' ? 'selected' : ''}>一般首購（最高 1,000 萬）</option>
                      <option value="newlywed" ${b.qinganFamilyType === 'newlywed' ? 'selected' : ''}>新婚2年內（最高 1,200 萬）</option>
                      <option value="child" ${b.qinganFamilyType === 'child' ? 'selected' : ''}>育有未成年子女（最高 1,500 萬）</option>
                    </select>
                  </div>
                  <div class="field">
                    <label class="toggle-row ${b.useQinganSteps ? 'checked' : ''}" style="margin-top:18px;">
                      <span style="font-size:12px;">啟用青安3.0 階梯利率（1.775%→2.275%）</span>
                      <input type="checkbox" ${b.useQinganSteps ? 'checked' : ''} data-toggle-path="budget.useQinganSteps">
                    </label>
                  </div>
                ` : ''}
              </div>
              <div class="source-tag">
                <span>${esc(HB_DATA.MORTGAGE_POLICIES.borrowerTiers[b.borrowerTier]?.note || '')}</span>
              </div>
            </div>

            <div style="display:flex;flex-direction:column;gap:16px;">
              <div class="grid-3" id="budget-mode-a-kpis"></div>
              <div class="card">
                <div class="card-header">
                  <div><h3 class="card-title">購屋付款時間軸（${b.buildingType === 'presale' ? '預售屋分期付款' : '成屋過戶交屋流程'}）</h3><p class="card-subtitle">滑鼠或觸控各階段檢視單期與累計自備現金需求</p></div>
                  <span class="badge badge-sage">${HB_DATA.BUILDING_TYPES[b.buildingType]?.label || ''}</span>
                </div>
                <div id="budget-payment-timeline"></div>
              </div>
            </div>
          </div>
        ` : `
          <div class="grid-sidebar-split section-block">
            <div class="card">
              <div class="card-header"><div><h3 class="card-title">模式 B：夫妻家庭財務與安全門檻設定</h3><p class="card-subtitle">雙重約束反推（收支現金流限制 vs 自備款上限）</p></div></div>
              <div class="form-grid">
                <div class="field"><label class="field-label">夫・每月稅後薪資</label><div class="input-with-unit"><input type="number" step="5000" value="${f.husbandMonthlyNet}" data-path="budget.finance.husbandMonthlyNet"><span class="input-unit-tag">元</span></div></div>
                <div class="field"><label class="field-label">妻・每月稅後薪資</label><div class="input-with-unit"><input type="number" step="5000" value="${f.wifeMonthlyNet}" data-path="budget.finance.wifeMonthlyNet"><span class="input-unit-tag">元</span></div></div>
                <div class="field"><label class="field-label">年度獎金及其他年收</label><div class="input-with-unit"><input type="number" step="20000" value="${f.annualBonus}" data-path="budget.finance.annualBonus"><span class="input-unit-tag">元</span></div></div>
                <div class="field"><label class="field-label">穩定投資年收（股息等）</label><div class="input-with-unit"><input type="number" step="10000" value="${f.annualInvestIncome}" data-path="budget.finance.annualInvestIncome"><span class="input-unit-tag">元</span></div></div>
                <div class="field"><label class="field-label">現有現金存款</label><div class="input-with-unit"><input type="number" step="100000" value="${f.cashAssets}" data-path="budget.finance.cashAssets"><span class="input-unit-tag">元</span></div></div>
                <div class="field"><label class="field-label">可動用投資資產</label><div class="input-with-unit"><input type="number" step="100000" value="${f.liquidInvestAssets}" data-path="budget.finance.liquidInvestAssets"><span class="input-unit-tag">元</span></div></div>
                <div class="field"><label class="field-label">願投入買房現金上限</label><div class="input-with-unit"><input type="number" step="100000" value="${f.maxCashForHome}" data-path="budget.finance.maxCashForHome"><span class="input-unit-tag">元</span></div></div>
                <div class="field"><label class="field-label">希望保留之投資本金</label><div class="input-with-unit"><input type="number" step="100000" value="${f.keepInvestPrincipal}" data-path="budget.finance.keepInvestPrincipal"><span class="input-unit-tag">元</span></div></div>
                <div class="field"><label class="field-label">緊急預備金（生活月數）</label><div class="input-with-unit"><input type="number" min="3" max="36" value="${f.emergencyMonths}" data-path="budget.finance.emergencyMonths"><span class="input-unit-tag">個月</span></div></div>
                <div class="field"><label class="field-label">每月基本生活費</label><div class="input-with-unit"><input type="number" step="2000" value="${f.monthlyLivingExpense}" data-path="budget.finance.monthlyLivingExpense"><span class="input-unit-tag">元</span></div></div>
                <div class="field"><label class="field-label">既有貸款月付</label><div class="input-with-unit"><input type="number" step="1000" value="${f.existingMonthlyDebt}" data-path="budget.finance.existingMonthlyDebt"><span class="input-unit-tag">元</span></div></div>
                <div class="field"><label class="field-label">每月定期投資目標</label><div class="input-with-unit"><input type="number" step="2000" value="${f.monthlyInvestGoal}" data-path="budget.finance.monthlyInvestGoal"><span class="input-unit-tag">元</span></div></div>
                <div class="field"><label class="field-label">每年旅遊及彈性預算</label><div class="input-with-unit"><input type="number" step="10000" value="${f.annualTravelBudget}" data-path="budget.finance.annualTravelBudget"><span class="input-unit-tag">元</span></div></div>
                <div class="field"><label class="field-label">可接受月房屋支出上限</label><div class="input-with-unit"><input type="number" step="2000" value="${f.maxMonthlyHousingCap}" data-path="budget.finance.maxMonthlyHousingCap"><span class="input-unit-tag">元</span></div></div>
              </div>
              <div class="divider"></div>
              <div style="font-size:12px;font-weight:600;color:var(--secondary);margin-bottom:8px;">三檔安全門檻（月房屋支出佔有效月收比，皆可自訂）</div>
              <div class="form-grid-3">
                <div class="field"><label class="field-label">保守門檻</label><div class="input-with-unit"><input type="number" min="15" max="45" value="${f.conservativeRatio}" data-path="budget.finance.conservativeRatio"><span class="input-unit-tag">%</span></div></div>
                <div class="field"><label class="field-label">舒適門檻</label><div class="input-with-unit"><input type="number" min="20" max="50" value="${f.comfortRatio}" data-path="budget.finance.comfortRatio"><span class="input-unit-tag">%</span></div></div>
                <div class="field"><label class="field-label">最高承受</label><div class="input-with-unit"><input type="number" min="25" max="60" value="${f.maxRatio}" data-path="budget.finance.maxRatio"><span class="input-unit-tag">%</span></div></div>
              </div>
            </div>

            <div style="display:flex;flex-direction:column;gap:16px;">
              <div class="grid-3" id="budget-mode-b-tiers"></div>
              <div class="card">
                <div class="card-header"><div><h3 class="card-title">各生活圈舒適預算可購買坪數對照</h3><p class="card-subtitle">已扣除區域平面車位行情並依常見公設比換算室內坪數</p></div></div>
                <div class="table-wrap" id="budget-regional-buy-table"></div>
              </div>
            </div>
          </div>
        `}

        <!-- Charts: Ping-Price Curve & Budget Heatmap -->
        <div class="grid-2 section-block">
          <div class="card">
            <div class="card-header"><div><h3 class="card-title">坪數與購屋總價關係圖（對照三檔預算線）</h3><p class="card-subtitle">桃園熱門生活圈隨權狀坪數放大之總價斜率（含車位）</p></div></div>
            <div id="budget-chart-curve" class="chart-box"></div>
          </div>
          <div class="card">
            <div class="card-header"><div><h3 class="card-title">不同單價 × 坪數 預算負擔熱力圖</h3><p class="card-subtitle">點選或移至任一格檢視總價、頭期款、月房貸與安全分級</p></div></div>
            <div id="budget-chart-heatmap"></div>
          </div>
        </div>
      </div>

      <!-- SECTION 8: COMPLETE ONE-TIME TRANSACTION COSTS -->
      <div class="section-block">
        <div class="section-header">
          <div>
            <h2 class="section-title">完整購屋一次性成本計算器（Section 8・法定課稅基礎精算）</h2>
            <p class="section-desc">嚴格區分房屋評定現值、土地公告現值與申報地價，絕不直接以成交總價乘以契稅／印花稅率；各項皆可獨立修改或停用</p>
          </div>
        </div>
        <div class="grid-sidebar-split">
          <div class="card">
            <div class="card-header">
              <div><h3 class="card-title">法定課稅基礎輸入</h3><p class="card-subtitle">實際金額可查稅單、房屋評定現值表或由代書提供</p></div>
              <button class="btn btn-xs" data-action="estimate-tax-bases">依屋況推估參考現值</button>
            </div>
            <div style="display:flex;flex-direction:column;gap:11px;">
              <div class="field">
                <label class="field-label">房屋評定現值（契稅 6%、印花稅、房屋稅用）</label>
                <div class="input-with-unit"><input type="number" step="50000" value="${tb.assessedHouseValue}" data-path="budget.taxBases.assessedHouseValue"><span class="input-unit-tag">元</span></div>
              </div>
              <div class="field">
                <label class="field-label">土地公告現值（買賣公契印花稅 0.1% 用）</label>
                <div class="input-with-unit"><input type="number" step="100000" value="${tb.announcedLandValue}" data-path="budget.taxBases.announcedLandValue"><span class="input-unit-tag">元</span></div>
              </div>
              <div class="field">
                <label class="field-label">土地申報地價（移轉登記規費 0.1% 與地價稅 0.2% 用）</label>
                <div class="input-with-unit"><input type="number" step="50000" value="${tb.declaredLandValue}" data-path="budget.taxBases.declaredLandValue"><span class="input-unit-tag">元</span></div>
              </div>
              <div class="callout" style="font-size:11.5px;">
                <strong>為什麼不能用成交總價 × 6% 算契稅？</strong><br>
                台灣契稅僅針對「建物」課徵，稅基為地方政府評定之<strong>房屋標準價格（評定現值）</strong>，通常僅為市價建物部分的 10%–25%（例如桃園新成屋3房約 90–150 萬，契稅約 5.4–9 萬），土地部分係由賣方繳納土地增值稅。
              </div>
            </div>
          </div>

          <div class="card">
            <div class="card-header">
              <div><h3 class="card-title">一次性稅費與交屋成本明細</h3><p class="card-subtitle">勾選啟用／停用，亦可直接修改費率或固定金額</p></div>
              <span class="badge badge-gold" id="onetime-total-badge"></span>
            </div>
            <div class="table-wrap" id="onetime-cost-table"></div>
          </div>
        </div>
      </div>
    `;

    updateBudget(container, ctx);
  }

  function updateBudget(container, ctx) {
    const { state, res } = ctx;
    const { budget, reverse: rev, region } = res;

    const alertEl = container.querySelector('#budget-policy-alerts');
    if (alertEl) {
      alertEl.innerHTML = budget.policyAlerts.length
        ? `<div class="callout callout-gold section-block"><strong>銀行鑑價與央行政策檢核：</strong><ul style="margin:5px 0 0 18px;padding:0;">${budget.policyAlerts.map(a => `<li>${esc(a)}</li>`).join('')}</ul></div>`
        : '';
    }

    // Mode A KPIs + Timeline
    const aKpis = container.querySelector('#budget-mode-a-kpis');
    if (aKpis) {
      aKpis.innerHTML = `
        <div class="kpi-card"><span class="kpi-label">合約總價（房＋車位）</span><div class="kpi-value">${budget.totalPriceWan.toLocaleString()}<span class="kpi-unit">萬</span></div><div class="kpi-meta">房 ${budget.housePriceWan} 萬 ＋ 車位 ${budget.parkingPriceWan} 萬（鑑價 ${budget.appraisalWan} 萬）</div></div>
        <div class="kpi-card emphasis"><span class="kpi-label">實際核貸金額（${budget.effectiveLtvPct}%）</span><div class="kpi-value">${budget.actualLoanWan.toLocaleString()}<span class="kpi-unit">萬</span></div><div class="kpi-meta">頭期款 ${budget.downPaymentWan} 萬｜寬限後月付 ${fmtNtd(budget.mortgage.firstAmortPayment)}</div></div>
        <div class="kpi-card"><span class="kpi-label">入住前總現金（含稅費裝潢）</span><div class="kpi-value">${fmtWan(budget.totalUpfrontCashNtd)}<span class="kpi-unit">萬</span></div><div class="kpi-meta">總利息支出 ${fmtWan(budget.mortgage.totalInterest, 0)} 萬（${budget.mortgage.payoffYearsText}結清）</div></div>
      `;
    }

    HB_CHARTS.renderPaymentTimeline(container.querySelector('#budget-payment-timeline'), budget.timeline, budget.totalUpfrontCashNtd);

    // Mode B Tiers + Regional Buy Table
    const bTiers = container.querySelector('#budget-mode-b-tiers');
    if (bTiers) {
      const tiers = [
        { data: rev.conservative, badge: 'badge-positive', cls: '' },
        { data: rev.comfort, badge: 'badge-sage', cls: 'emphasis' },
        { data: rev.maxTier, badge: 'badge-warning', cls: '' }
      ];
      bTiers.innerHTML = tiers.map(t => `
        <div class="kpi-card ${t.cls}">
          <div class="kpi-top"><span class="kpi-label">${t.data.label}（≤${t.data.ratioPct}%）</span><span class="badge ${t.badge}">${t.data.bottleneck}</span></div>
          <div class="kpi-value">${t.data.totalPriceWan.toLocaleString()}<span class="kpi-unit">萬</span></div>
          <div class="kpi-meta">
            收支反推上限 ${t.data.maxPriceByCashflowWan.toLocaleString()}萬 ｜ 自備上限 ${t.data.maxPriceByCashWan.toLocaleString()}萬<br>
            預估月房貸 ${fmtNtd(t.data.estMonthlyPmt)} ｜ 買後剩餘資產 ${t.data.remainingLiquidWan.toLocaleString()} 萬
          </div>
          <button class="btn btn-xs ${t.cls ? '' : 'btn-primary'}" style="margin-top:6px;align-self:flex-start;" data-action="apply-tier-budget" data-total="${t.data.totalPriceWan}">套用此總價至全站模擬</button>
        </div>
      `).join('');
    }

    const regTbl = container.querySelector('#budget-regional-buy-table');
    if (regTbl) {
      regTbl.innerHTML = `<table>
        <thead><tr><th>生活圈／行政區</th><th class="num">大樓均價</th><th class="num">車位參考</th><th class="num">舒適預算可買權狀</th><th class="num">換算約室內坪</th><th class="num">最高預算可買權狀</th></tr></thead>
        <tbody>
          ${rev.regionalBuyPower.map(r => `
            <tr class="${r.id === state.activeRegionId ? 'row-highlight' : ''}">
              <td>${esc(r.name)}</td>
              <td class="num">${r.unitPrice} 萬</td>
              <td class="num">${r.parkingPrice} 萬</td>
              <td class="num"><strong>${r.comfortGrossPing} 坪</strong></td>
              <td class="num">${r.comfortInteriorPing} 坪</td>
              <td class="num">${r.maxGrossPing} 坪</td>
            </tr>
          `).join('')}
        </tbody>
      </table>`;
    }

    // Charts
    const curveRegions = [region, ...HB_DATA.MARKET_REGIONS.filter(r => r.id !== region.id && r.city === '桃園市')].slice(0, 4);
    HB_CHARTS.renderPingPriceCurve(container.querySelector('#budget-chart-curve'), curveRegions, rev, budget.parkingPriceWan);
    HB_CHARTS.renderBudgetHeatmap(container.querySelector('#budget-chart-heatmap'), rev, state);

    // One-time costs table
    const otBadge = container.querySelector('#onetime-total-badge');
    if (otBadge) otBadge.textContent = `稅費規費合計 ${fmtWan(budget.oneTime.totalOneTimeNtd)} 萬（${fmtNtd(budget.oneTime.totalOneTimeNtd)}）`;
    const otTbl = container.querySelector('#onetime-cost-table');
    if (otTbl) {
      otTbl.innerHTML = `<table>
        <thead><tr><th style="width:36px;">啟用</th><th>費用項目與法定計算基準</th><th style="width:120px;">費率／定額調整</th><th class="num">試算金額</th></tr></thead>
        <tbody>
          ${budget.oneTime.rows.map(r => {
            const isPct = r.mode !== 'fixed';
            return `<tr class="${r.enabled ? '' : 'row-muted'}">
              <td><input type="checkbox" ${r.enabled ? 'checked' : ''} data-toggle-path="budget.oneTimeItems.${r.key}.enabled"></td>
              <td>
                <div style="font-weight:600;">${esc(r.label)}</div>
                <div style="font-size:11px;color:var(--text-muted);">${esc(r.formulaHint)}</div>
              </td>
              <td>
                ${isPct
                  ? `<div class="input-with-unit"><input type="number" step="0.01" value="${r.ratePct}" data-path="budget.oneTimeItems.${r.key}.ratePct" style="padding:4px 32px 4px 8px;font-size:12px;"><span class="input-unit-tag">%</span></div>`
                  : `<div class="input-with-unit"><input type="number" step="1000" value="${r.fixed}" data-path="budget.oneTimeItems.${r.key}.fixed" style="padding:4px 28px 4px 8px;font-size:12px;"><span class="input-unit-tag">元</span></div>`}
              </td>
              <td class="num"><strong>${fmtNtd(r.amount)}</strong></td>
            </tr>`;
          }).join('')}
          <tr class="row-highlight">
            <td colspan="3">一次性交易稅費與交屋費用總計（不含頭期款與裝潢）</td>
            <td class="num">${fmtNtd(budget.oneTime.totalOneTimeNtd)}（${fmtWan(budget.oneTime.totalOneTimeNtd)} 萬）</td>
          </tr>
        </tbody>
      </table>`;
    }
  }

  return {
    renderExecutiveReportHtml,
    setMarketChartMode: (m) => { marketChartMode = m; },
    dashboard: { render: renderDashboard, update: updateDashboard },
    space: { render: renderSpace, update: updateSpace },
    market: { render: renderMarket, update: updateMarket },
    budget: { render: renderBudget, update: updateBudget }
  };
})();
