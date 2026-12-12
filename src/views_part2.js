/* Home Blueprint — Views Part 2 (05 Renovation, 06 Ownership, 07 Financial Health, 08 Comparison, 09 Settings) */

const HB_VIEWS_2 = (() => {
  const esc = s => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const fmtNtd = v => `$${Math.round(Number(v) || 0).toLocaleString()}`;
  const fmtWan = (ntd, dec = 1) => `${((Number(ntd) || 0) / 10000).toLocaleString(undefined, { minimumFractionDigits: dec, maximumFractionDigits: dec })}`;

  // ===========================================================================
  // VIEW 05: RENOVATION, FURNITURE & APPLIANCES (Section 9)
  // ===========================================================================
  function renderRenovation(container, ctx) {
    const { state } = ctx;
    const r = state.renovation;

    container.innerHTML = `
      <div class="grid-4 section-block" id="reno-kpi-cards"></div>

      <!-- A. Renovation Engineering -->
      <div class="card section-block">
        <div class="card-header">
          <div>
            <h3 class="card-title">A. 裝潢工程預算中心（單價估算 ⇄ 逐項報價互斥切換，絕不重複加總）</h3>
            <p class="card-subtitle">以實際室內施工坪數計價，已自動排除公設與車位面積</p>
          </div>
          <div class="segmented">
            <button class="${r.calcMode === 'per_ping' ? 'active' : ''}" data-action="set-reno-mode" data-mode="per_ping">每坪單價模式（計入總預算）</button>
            <button class="${r.calcMode === 'itemized' ? 'active' : ''}" data-action="set-reno-mode" data-mode="itemized">逐項工程報價（計入總預算）</button>
          </div>
        </div>

        <div class="callout callout-sage" style="margin-bottom:16px;" id="reno-mode-banner"></div>

        ${r.calcMode === 'per_ping' ? `
          <div class="tier-grid" style="margin-bottom:16px;">
            ${Object.values(HB_DATA.RENO_TIERS).map(t => `
              <button class="tier-card ${r.tierId === t.id ? 'active' : ''}" data-action="pick-reno-tier" data-tier="${t.id}">
                <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:4px;">
                  <strong style="color:var(--secondary);font-size:13.5px;">${t.name}</strong>
                  <span class="badge badge-sage">${t.perPing}萬/坪</span>
                </div>
                <div style="font-size:11.5px;color:var(--text-secondary);line-height:1.45;">${t.desc}</div>
              </button>
            `).join('')}
          </div>

          <div class="form-grid-3" style="margin-bottom:14px;">
            <div class="field">
              <label class="field-label">實際室內施工坪數（不含公設車位）</label>
              <div style="display:flex;gap:8px;align-items:center;">
                <input type="number" step="0.1" value="${r.useAutoInteriorPing ? ctx.res.efficiency.mainBuildingPing : r.customInteriorPing}" ${r.useAutoInteriorPing ? 'disabled' : ''} data-path="renovation.customInteriorPing">
                <label style="font-size:11.5px;white-space:nowrap;display:flex;align-items:center;gap:4px;cursor:pointer;">
                  <input type="checkbox" ${r.useAutoInteriorPing ? 'checked' : ''} data-toggle-path="renovation.useAutoInteriorPing">同步主建物
                </label>
              </div>
            </div>
            <div class="field">
              <label class="field-label">工程每坪單價（萬/室內坪）</label>
              <div class="input-with-unit"><input type="number" step="0.5" value="${r.customPerPing}" data-path="renovation.customPerPing"><span class="input-unit-tag">萬/坪</span></div>
            </div>
            <div class="field">
              <label class="field-label">屋況基礎工程係數</label>
              <select data-path="renovation.conditionFactor">
                <option value="1" ${Number(r.conditionFactor) === 1 ? 'selected' : ''}>預售／新成屋（×1.0）</option>
                <option value="1.35" ${Number(r.conditionFactor) === 1.35 ? 'selected' : ''}>中古屋局部翻新（×1.35）</option>
                <option value="1.65" ${Number(r.conditionFactor) === 1.65 ? 'selected' : ''}>20年以上老屋基礎重拉（×1.65）</option>
              </select>
            </div>
            <div class="field">
              <label class="field-label">設計費單價（萬/室內坪）</label>
              <div class="input-with-unit"><input type="number" step="0.1" value="${r.designPerPing}" data-path="renovation.designPerPing"><span class="input-unit-tag">萬/坪</span></div>
            </div>
            <div class="field">
              <label class="field-label">工程監工管理費（%）</label>
              <div class="input-with-unit"><input type="number" step="1" min="0" max="20" value="${r.mgmtPct}" data-path="renovation.mgmtPct"><span class="input-unit-tag">%</span></div>
            </div>
            <div class="field">
              <label class="field-label">追加工程預備金（%）＆搬家費</label>
              <div style="display:flex;gap:6px;">
                <input type="number" min="0" max="35" value="${r.contingencyPct}" data-path="renovation.contingencyPct" title="追加預備金%">
                <input type="number" step="5000" value="${r.movingCost}" data-path="renovation.movingCost" title="搬家費元">
              </div>
            </div>
          </div>
          <div id="reno-perping-summary"></div>
        ` : `
          <div class="form-grid-3" style="margin-bottom:12px;">
            <div class="field"><label class="field-label">追加工程預備金（%）</label><div class="input-with-unit"><input type="number" min="0" max="35" value="${r.contingencyPct}" data-path="renovation.contingencyPct"><span class="input-unit-tag">%</span></div></div>
            <div class="field"><label class="field-label">搬家與大型家電搬運費</label><div class="input-with-unit"><input type="number" step="5000" value="${r.movingCost}" data-path="renovation.movingCost"><span class="input-unit-tag">元</span></div></div>
            <div class="field" style="justify-content:flex-end;"><button class="btn btn-sm" data-action="add-reno-item">＋ 新增工程細項</button></div>
          </div>
          <div class="table-wrap" id="reno-itemized-table"></div>
        `}
      </div>

      <!-- B. Furniture & C. Appliances -->
      <div class="grid-2 section-block">
        <div class="card">
          <div class="card-header">
            <div><h3 class="card-title">B. 家具採購清單</h3><p class="card-subtitle">勾選「已有」自動扣除採購現金；填寫實際報價將優先採用</p></div>
            <button class="btn btn-sm btn-primary" data-action="add-home-item" data-list="furniture">＋ 新增家具</button>
          </div>
          <div class="table-wrap" id="reno-furniture-table"></div>
        </div>

        <div class="card">
          <div class="card-header">
            <div><h3 class="card-title">C. 家電設備清單</h3><p class="card-subtitle">區分必要支出與可延後項目，協助調控入住現金壓力</p></div>
            <button class="btn btn-sm btn-primary" data-action="add-home-item" data-list="appliances">＋ 新增家電</button>
          </div>
          <div class="table-wrap" id="reno-appliances-table"></div>
        </div>
      </div>
    `;

    updateRenovation(container, ctx);
  }

  function updateRenovation(container, ctx) {
    const { state, res } = ctx;
    const reno = res.renovation;
    const r = state.renovation;

    const kpis = container.querySelector('#reno-kpi-cards');
    if (kpis) {
      kpis.innerHTML = `
        <div class="kpi-card emphasis"><span class="kpi-label">入住裝潢＋家具家電＋搬家總計</span><div class="kpi-value">${fmtWan(reno.totalMoveInInteriorNtd)}<span class="kpi-unit">萬</span></div><div class="kpi-meta">${fmtNtd(reno.totalMoveInInteriorNtd)}（室內施工 ${reno.interiorPing} 坪）</div></div>
        <div class="kpi-card"><span class="kpi-label">裝潢工程（含 ${r.contingencyPct}% 預備金）</span><div class="kpi-value">${fmtWan(reno.totalRenoWithContingencyNtd)}<span class="kpi-unit">萬</span></div><div class="kpi-meta">工程 ${fmtWan(reno.engineeringNtd)} 萬 ＋ 追加預備 ${fmtWan(reno.contingencyNtd)} 萬</div></div>
        <div class="kpi-card"><span class="kpi-label">家具家電（待採購合計）</span><div class="kpi-value">${fmtWan(reno.furnitureApplianceTotalNtd)}<span class="kpi-unit">萬</span></div><div class="kpi-meta">必要 ${fmtWan(reno.essentialFurnitureApplianceNtd)} 萬 ｜ 可延後 ${fmtWan(reno.optionalFurnitureApplianceNtd)} 萬</div></div>
        <div class="kpi-card"><span class="kpi-label">已有設備省下 ＆ 搬家費</span><div class="kpi-value">${fmtWan(reno.ownedSavedTotalNtd)}<span class="kpi-unit">萬省下</span></div><div class="kpi-meta">搬家預算 ${fmtNtd(reno.movingCostNtd)}（已併入入住現金）</div></div>
      `;
    }

    const banner = container.querySelector('#reno-mode-banner');
    if (banner) {
      banner.innerHTML = r.calcMode === 'per_ping'
        ? `目前採用 <strong>「每坪單價估算」</strong>計入全站總預算（室內面積 <strong>${reno.interiorPing} 坪</strong>，未含公設 ${res.efficiency.sharedPing} 坪與車位 ${res.efficiency.parkingPing} 坪）；逐項報價表目前合計 ${fmtWan(reno.itemizedEffectiveNtd)} 萬僅作對照，<strong>不重複加總</strong>。`
        : `目前採用 <strong>「逐項工程報價」</strong>計入全站總預算（合計 ${fmtWan(reno.itemizedEffectiveNtd)} 萬，約每室內坪 ${(reno.itemizedEffectiveNtd / 10000 / Math.max(1, reno.interiorPing)).toFixed(1)} 萬）；每坪單價試算（${fmtWan(reno.perPingBreakdown.totalNtd)} 萬）僅供參考，<strong>不重複加總</strong>。`;
    }

    const ppSum = container.querySelector('#reno-perping-summary');
    if (ppSum) {
      const b = reno.perPingBreakdown;
      ppSum.innerHTML = `
        <div class="grid-4">
          <div class="callout">工程底價（含屋況係數）<br><strong>${fmtNtd(b.baseWorkNtd)}</strong></div>
          <div class="callout">設計費（${r.designPerPing}萬/坪）<br><strong>${fmtNtd(b.designNtd)}</strong></div>
          <div class="callout">工程監工管理費（${r.mgmtPct}%）<br><strong>${fmtNtd(b.mgmtNtd)}</strong></div>
          <div class="callout callout-sage">追加預備金（${r.contingencyPct}%）<br><strong>${fmtNtd(reno.contingencyNtd)}</strong></div>
        </div>
      `;
    }

    const itemTbl = container.querySelector('#reno-itemized-table');
    if (itemTbl) {
      itemTbl.innerHTML = `<table>
        <thead><tr><th style="width:36px;">啟用</th><th>工種項目</th><th>預算（元）</th><th>實際報價（元）</th><th class="num">採用金額</th><th></th></tr></thead>
        <tbody>
          ${r.items.map((it, idx) => {
            const eff = it.enabled ? ((Number(it.actual) || 0) > 0 ? Number(it.actual) : Number(it.budget)) : 0;
            return `<tr class="${it.enabled ? '' : 'row-muted'}">
              <td><input type="checkbox" ${it.enabled ? 'checked' : ''} data-toggle-path="renovation.items.${idx}.enabled"></td>
              <td><input type="text" value="${esc(it.name)}" data-path="renovation.items.${idx}.name" style="padding:4px 6px;font-size:12px;">
                <div style="font-size:10.5px;color:var(--text-muted);margin-top:2px;">${esc(it.note || '')}</div></td>
              <td><input type="number" step="5000" value="${it.budget}" data-path="renovation.items.${idx}.budget" style="padding:4px 6px;font-size:12px;width:105px;"></td>
              <td><input type="number" step="5000" value="${it.actual}" data-path="renovation.items.${idx}.actual" placeholder="選填" style="padding:4px 6px;font-size:12px;width:105px;"></td>
              <td class="num"><strong>${fmtNtd(eff)}</strong></td>
              <td><button class="btn btn-xs btn-ghost" data-action="del-reno-item" data-idx="${idx}">刪</button></td>
            </tr>`;
          }).join('')}
        </tbody>
      </table>`;
    }

    const renderHomeList = (el, listKey, dataObj) => {
      if (!el) return;
      el.innerHTML = `<table>
        <thead><tr><th>品項名稱</th><th style="width:52px;">數量</th><th style="width:88px;">單價</th><th style="width:88px;">實報價</th><th>已有</th><th>必要</th><th>購買時機</th><th class="num">計入</th><th></th></tr></thead>
        <tbody>
          ${dataObj.enriched.map((item, idx) => `
            <tr class="${item.owned ? 'row-muted' : ''}">
              <td><input type="text" value="${esc(item.name)}" data-path="renovation.${listKey}.${idx}.name" style="padding:4px 6px;font-size:12px;min-width:110px;"></td>
              <td><input type="number" min="1" max="20" value="${item.qty}" data-path="renovation.${listKey}.${idx}.qty" style="padding:4px;font-size:12px;width:46px;"></td>
              <td><input type="number" step="1000" value="${item.unitPrice}" data-path="renovation.${listKey}.${idx}.unitPrice" style="padding:4px 6px;font-size:12px;width:82px;"></td>
              <td><input type="number" step="1000" value="${item.actual}" data-path="renovation.${listKey}.${idx}.actual" placeholder="0" style="padding:4px 6px;font-size:12px;width:82px;"></td>
              <td><input type="checkbox" ${item.owned ? 'checked' : ''} data-toggle-path="renovation.${listKey}.${idx}.owned"></td>
              <td><input type="checkbox" ${item.essential ? 'checked' : ''} data-toggle-path="renovation.${listKey}.${idx}.essential"></td>
              <td><select data-path="renovation.${listKey}.${idx}.timing" style="padding:4px;font-size:11.5px;width:82px;">
                ${['交屋前', '裝潢末期', '入住時', '入住後半年', '已有設備'].map(t => `<option value="${t}" ${item.timing === t ? 'selected' : ''}>${t}</option>`).join('')}
              </select></td>
              <td class="num"><strong>${item.owned ? '$0' : fmtNtd(item.effective)}</strong></td>
              <td><button class="btn btn-xs btn-ghost" data-action="del-home-item" data-list="${listKey}" data-idx="${idx}">刪</button></td>
            </tr>
          `).join('')}
          <tr class="row-highlight">
            <td colspan="7">小計（必要 ${fmtNtd(dataObj.essentialNeeded)} ／ 彈性延後 ${fmtNtd(dataObj.optionalNeeded)}）</td>
            <td class="num" colspan="2">${fmtNtd(dataObj.totalNeeded)}</td>
          </tr>
        </tbody>
      </table>`;
    };

    renderHomeList(container.querySelector('#reno-furniture-table'), 'furniture', reno.furniture);
    renderHomeList(container.querySelector('#reno-appliances-table'), 'appliances', reno.appliances);
  }

  // ===========================================================================
  // VIEW 06: OWNERSHIP COST & MORTGAGE ANALYSIS (Section 10)
  // ===========================================================================
  function renderOwnership(container, ctx) {
    const { state } = ctx;
    const b = state.budget;
    const o = state.ownership;
    const tb = b.taxBases;

    container.innerHTML = `
      <div class="callout callout-sage section-block">
        <strong>財務會計核心區分（現金流 vs 實質持有費用）：</strong>
        每月「房貸本金償還」是在償還負債、累積自有房屋淨值（類似強制儲蓄），因此系統嚴格將 <strong>「每月現金流總支出（含本金）」</strong> 與 <strong>「每月實質持有費用（利息＋管理費＋稅險＋水電維護，不含本金）」</strong> 分開呈現。
      </div>

      <div class="grid-4 section-block" id="own-kpi-cards"></div>

      <div class="grid-sidebar-split section-block">
        <div style="display:flex;flex-direction:column;gap:16px;">
          <div class="card">
            <div class="card-header"><h3 class="card-title">房貸攤還與提前還款模擬</h3></div>
            <div class="form-grid">
              <div class="field full">
                <label class="field-label">還款方式</label>
                <div class="segmented" style="width:100%;">
                  <button style="flex:1" class="${b.repaymentMethod === 'equal_pi' ? 'active' : ''}" data-action="set-repay-method" data-method="equal_pi">本息平均攤還</button>
                  <button style="flex:1" class="${b.repaymentMethod === 'equal_principal' ? 'active' : ''}" data-action="set-repay-method" data-method="equal_principal">本金平均攤還</button>
                </div>
              </div>
              <div class="field"><label class="field-label">房貸年利率（%）</label><input type="number" step="0.01" value="${b.interestRate}" data-path="budget.interestRate"></div>
              <div class="field"><label class="field-label">貸款年限／寬限期</label>
                <div style="display:flex;gap:6px;">
                  <input type="number" min="10" max="40" value="${b.loanYears}" data-path="budget.loanYears" title="年限">
                  <input type="number" min="0" max="5" value="${b.graceYears}" data-path="budget.graceYears" title="寬限年">
                </div>
              </div>
              <div class="field"><label class="field-label">單筆提前還款（第 N 年）</label><input type="number" min="0" max="35" value="${b.earlyPayYear}" data-path="budget.earlyPayYear" placeholder="0=不提前"></div>
              <div class="field"><label class="field-label">單筆提前還款金額（萬）</label><input type="number" step="10" min="0" value="${b.earlyPayAmount}" data-path="budget.earlyPayAmount"></div>
              <div class="field full"><label class="field-label">每月額外多還本金（元／月）</label><input type="number" step="2000" min="0" value="${b.extraMonthlyPrincipal}" data-path="budget.extraMonthlyPrincipal"></div>
            </div>
            <div id="own-method-compare" style="margin-top:12px;"></div>
          </div>

          <div class="card">
            <div class="card-header"><h3 class="card-title">每月與年度非房貸持有成本參數</h3></div>
            <div class="form-grid">
              <div class="field"><label class="field-label">社區管理費（元/坪/月）</label><input type="number" step="5" value="${o.mgmtFeePerPing}" data-path="ownership.mgmtFeePerPing"></div>
              <div class="field"><label class="field-label">車位管理費（元/位/月）</label><input type="number" step="50" value="${o.parkingMgmtFee}" data-path="ownership.parkingMgmtFee"></div>
              <div class="field full">
                <label class="toggle-row ${tb.singleSelfUseHouseTax ? 'checked' : ''}">
                  <span style="font-size:12px;">適用囤房稅 2.0「全國單一自住」房屋稅率 1.0%（否則 1.2%）</span>
                  <input type="checkbox" ${tb.singleSelfUseHouseTax ? 'checked' : ''} data-toggle-path="budget.taxBases.singleSelfUseHouseTax">
                </label>
              </div>
              <div class="field"><label class="field-label">住宅火險＋地震險（年）</label><input type="number" step="200" value="${o.annualInsurance}" data-path="ownership.annualInsurance"></div>
              <div class="field"><label class="field-label">水電瓦斯（月均）</label><input type="number" step="200" value="${o.monthlyUtilities}" data-path="ownership.monthlyUtilities"></div>
              <div class="field"><label class="field-label">光纖網路費（月）</label><input type="number" step="100" value="${o.monthlyInternet}" data-path="ownership.monthlyInternet"></div>
              <div class="field"><label class="field-label">公設重大修繕分攤（年）</label><input type="number" step="1000" value="${o.annualPublicRepair}" data-path="ownership.annualPublicRepair"></div>
              <div class="field"><label class="field-label">房屋年度維護預備金（年）</label><input type="number" step="2000" value="${o.annualHomeMaintenance}" data-path="ownership.annualHomeMaintenance"></div>
              <div class="field"><label class="field-label">家具家電汰換預備金（年）</label><input type="number" step="2000" value="${o.annualApplianceReplace}" data-path="ownership.annualApplianceReplace"></div>
            </div>
          </div>
        </div>

        <div style="display:flex;flex-direction:column;gap:16px;">
          <div class="card">
            <div class="card-header">
              <div><h3 class="card-title">房貸本金與利息逐年堆疊圖（含剩餘本金折線）</h3><p class="card-subtitle">滑鼠或觸控各年份柱體檢視年繳、還本、付息與餘額</p></div>
              <span class="badge badge-sage" id="own-payoff-badge"></span>
            </div>
            <div id="own-chart-mortgage" class="chart-box"></div>
          </div>

          <div class="card">
            <div class="card-header"><h3 class="card-title">每月與每年房屋成本結構明細</h3></div>
            <div class="table-wrap" id="own-cost-breakdown"></div>
          </div>

          <div class="card">
            <div class="card-header"><h3 class="card-title">5 年、10 年、20 年及 30 年長期持有成本累計</h3></div>
            <div class="table-wrap" id="own-horizon-table"></div>
          </div>
        </div>
      </div>
    `;

    updateOwnership(container, ctx);
  }

  function updateOwnership(container, ctx) {
    const { res } = ctx;
    const { budget, ownership: own } = res;
    const m = budget.mortgage;

    const kpis = container.querySelector('#own-kpi-cards');
    if (kpis) {
      kpis.innerHTML = `
        <div class="kpi-card emphasis"><span class="kpi-label">每月總現金流支出（含本金）</span><div class="kpi-value">${fmtNtd(own.monthlyCashOutflow)}<span class="kpi-unit">/月</span></div><div class="kpi-meta">年現金流出 ${fmtWan(own.annualCashOutflow)} 萬｜寬限期間 ${fmtNtd(own.monthlyCashOutflowGrace)}/月</div></div>
        <div class="kpi-card"><span class="kpi-label">每月實質持有費用（不含本金）</span><div class="kpi-value">${fmtNtd(own.monthlyTrueHoldingCost)}<span class="kpi-unit">/月</span></div><div class="kpi-meta">利息 ${fmtNtd(own.monthlyInterestFirst)} ＋ 非房貸持有 ${fmtNtd(own.nonMortgageMonthly)}</div></div>
        <div class="kpi-card"><span class="kpi-label">全期總利息支出</span><div class="kpi-value">${fmtWan(m.totalInterest)}<span class="kpi-unit">萬</span></div><div class="kpi-meta">貸款 ${budget.actualLoanWan} 萬｜結清時間：${m.payoffYearsText}</div></div>
        <div class="kpi-card"><span class="kpi-label">提前還款節省效果</span><div class="kpi-value">${fmtWan(budget.earlyRepayInterestSaved)}<span class="kpi-unit">萬利息</span></div><div class="kpi-meta">${budget.earlyRepayMonthsSaved > 0 ? `提早 ${Math.floor(budget.earlyRepayMonthsSaved / 12)} 年 ${budget.earlyRepayMonthsSaved % 12} 個月還清` : '尚未啟用提前還款模擬'}</div></div>
      `;
    }

    const cmpEl = container.querySelector('#own-method-compare');
    if (cmpEl) {
      const alt = budget.altMortgage;
      const altLabel = ctx.state.budget.repaymentMethod === 'equal_pi' ? '本金平均攤還' : '本息平均攤還';
      const diffInt = m.totalInterest - alt.totalInterest;
      cmpEl.innerHTML = `<div class="callout" style="font-size:12px;">
        <strong>還款方式對照（與「${altLabel}」比較）：</strong><br>
        ${altLabel}首期攤還月付 <strong>${fmtNtd(alt.firstAmortPayment)}</strong>，總利息 <strong>${fmtWan(alt.totalInterest)} 萬</strong>（較目前方式${diffInt > 0 ? '省息 ' + fmtWan(diffInt) : '多息 ' + fmtWan(-diffInt)} 萬）。
      </div>`;
    }

    const pBadge = container.querySelector('#own-payoff-badge');
    if (pBadge) pBadge.textContent = `預計 ${m.payoffYearsText} 結清`;
    HB_CHARTS.renderMortgageStacked(container.querySelector('#own-chart-mortgage'), m);

    const brkEl = container.querySelector('#own-cost-breakdown');
    if (brkEl) {
      const items = [
        ['房貸本金償還（寬限後首月・資產累積非費用）', own.monthlyPrincipalFirst, own.monthlyPrincipalFirst * 12, 'badge-sage', '降低負債'],
        ['房貸利息（寬限後首月）', own.monthlyInterestFirst, own.monthlyInterestFirst * 12, 'badge-gold', '融資費用'],
        ['社區管理費（扣除車位房屋坪 × 單價）', own.monthlyMgmt, own.monthlyMgmt * 12, 'badge-neutral', '固定費用'],
        ['車位管理費', own.monthlyParkingMgmt, own.monthlyParkingMgmt * 12, 'badge-neutral', '固定費用'],
        [`房屋稅（評定現值 × ${own.houseTaxRatePct}%）`, own.monthlyHouseTax, own.annualHouseTax, 'badge-neutral', '法定持有稅'],
        ['地價稅（申報地價 × 自用 0.2%）', own.monthlyLandTax, own.annualLandTax, 'badge-neutral', '法定持有稅'],
        ['住宅火險與基本地震險', own.monthlyInsurance, own.monthlyInsurance * 12, 'badge-neutral', '強制險'],
        ['水電、瓦斯與光纖網路', own.monthlyUtilities + own.monthlyInternet, (own.monthlyUtilities + own.monthlyInternet) * 12, 'badge-neutral', '日常公用'],
        ['公設修繕＋室內維護＋家電汰換預備金', own.monthlyPublicRepair + own.monthlyHomeMaint + own.monthlyAppReplace, (own.monthlyPublicRepair + own.monthlyHomeMaint + own.monthlyAppReplace) * 12, 'badge-gold', '長期提撥']
      ];
      brkEl.innerHTML = `<table>
        <thead><tr><th>項目</th><th>性質</th><th class="num">每月金額</th><th class="num">每年金額</th></tr></thead>
        <tbody>
          ${items.map(it => `<tr><td>${it[0]}</td><td><span class="badge ${it[3]}">${it[4]}</span></td><td class="num">${fmtNtd(it[1])}</td><td class="num">${fmtNtd(it[2])}</td></tr>`).join('')}
          <tr class="row-highlight"><td colspan="2">每月／每年實質持有費用（不含房貸本金）</td><td class="num">${fmtNtd(own.monthlyTrueHoldingCost)}</td><td class="num">${fmtNtd(own.annualTrueHoldingCost)}</td></tr>
          <tr class="row-highlight"><td colspan="2">每月／每年現金流總支出（含房貸本金償還）</td><td class="num">${fmtNtd(own.monthlyCashOutflow)}</td><td class="num">${fmtNtd(own.annualCashOutflow)}</td></tr>
        </tbody>
      </table>`;
    }

    const hzEl = container.querySelector('#own-horizon-table');
    if (hzEl) {
      hzEl.innerHTML = `<table>
        <thead><tr><th>持有年期</th><th class="num">累計已還本金</th><th class="num">累計已付利息</th><th class="num">剩餘房貸本金</th><th class="num">累計實質持有費</th><th class="num">累計現金總流出</th></tr></thead>
        <tbody>
          ${own.horizonSummary.map(h => `<tr>
            <td><strong>第 ${h.years} 年</strong></td>
            <td class="num" style="color:var(--positive);">${fmtWan(h.cumPrincipal)} 萬</td>
            <td class="num">${fmtWan(h.cumInterest)} 萬</td>
            <td class="num">${fmtWan(h.remainingBalance)} 萬</td>
            <td class="num">${fmtWan(h.cumTrueHolding)} 萬</td>
            <td class="num"><strong>${fmtWan(h.cumCashOutflow)} 萬</strong></td>
          </tr>`).join('')}
        </tbody>
      </table>`;
    }
  }

  // ===========================================================================
  // VIEW 07: FINANCIAL HEALTH, STRESS TEST & OPPORTUNITY COST (Section 11)
  // ===========================================================================
  function renderHealth(container, ctx) {
    const { state } = ctx;
    const st = state.stress;
    const opp = st.opp;

    container.innerHTML = `
      <div class="grid-4 section-block" id="health-kpi-cards"></div>

      <div class="grid-sidebar-split section-block">
        <div style="display:flex;flex-direction:column;gap:16px;">
          <div class="card">
            <div class="card-header">
              <div><h3 class="card-title">8 大財務壓力測試情境控制台</h3><p class="card-subtitle">可單獨測試或複數疊加極端情境</p></div>
              <button class="btn btn-xs" data-action="reset-stress">歸零重置</button>
            </div>
            <div style="display:flex;flex-direction:column;gap:12px;">
              <div class="field">
                <div class="field-label"><span>1. 房貸利率上升</span><span class="field-val" data-readout="stress.rateHike">+${st.rateHike}%</span></div>
                <div style="display:flex;gap:6px;margin-bottom:4px;">
                  ${[0, 0.5, 1.0, 2.0].map(v => `<button class="btn btn-xs ${Number(st.rateHike) === v ? 'btn-primary' : ''}" data-action="set-rate-hike" data-val="${v}">+${v}%</button>`).join('')}
                </div>
                <input type="range" min="0" max="3" step="0.25" value="${st.rateHike}" data-path="stress.rateHike">
              </div>
              <div class="field">
                <div class="field-label"><span>2. 家庭總收入下降</span><span class="field-val" data-readout="stress.incomeDropPct">-${st.incomeDropPct}%</span></div>
                <input type="range" min="0" max="50" step="5" value="${st.incomeDropPct}" data-path="stress.incomeDropPct">
              </div>
              <div class="field">
                <label class="field-label">3. 其中一人暫時無收入（育嬰／轉職）</label>
                <select data-path="stress.singleEarnerOut">
                  <option value="none" ${st.singleEarnerOut === 'none' ? 'selected' : ''}>雙薪正常（無停薪）</option>
                  <option value="husband" ${st.singleEarnerOut === 'husband' ? 'selected' : ''}>夫暫時無收入（僅妻薪資）</option>
                  <option value="wife" ${st.singleEarnerOut === 'wife' ? 'selected' : ''}>妻暫時無收入（僅夫薪資）</option>
                </select>
              </div>
              <div class="field">
                <div class="field-label"><span>4. 裝潢工程超出預算</span><span class="field-val" data-readout="stress.renoOverrunPct">+${st.renoOverrunPct}%</span></div>
                <input type="range" min="0" max="40" step="5" value="${st.renoOverrunPct}" data-path="stress.renoOverrunPct">
              </div>
              <div class="field">
                <div class="field-label"><span>5. 銀行鑑價低於成交價（成數補差）</span><span class="field-val" data-readout="stress.appraisalCutPct">-${st.appraisalCutPct}%</span></div>
                <input type="range" min="0" max="20" step="2" value="${st.appraisalCutPct}" data-path="stress.appraisalCutPct">
              </div>
              <div class="field">
                <div class="field-label"><span>6. 穩定投資年收入下降</span><span class="field-val" data-readout="stress.investIncomeDropPct">-${st.investIncomeDropPct}%</span></div>
                <input type="range" min="0" max="100" step="10" value="${st.investIncomeDropPct}" data-path="stress.investIncomeDropPct">
              </div>
              <div class="field">
                <div class="field-label"><span>7. 交屋後房價下跌情境</span><span class="field-val" data-readout="stress.homeValueDropPct">-${st.homeValueDropPct}%</span></div>
                <input type="range" min="0" max="30" step="5" value="${st.homeValueDropPct}" data-path="stress.homeValueDropPct">
              </div>
              <div class="field">
                <label class="field-label">8. 臨時重大一次性支出（醫療／育兒／換車）</label>
                <div class="input-with-unit"><input type="number" step="100000" min="0" value="${st.emergencyShock}" data-path="stress.emergencyShock"><span class="input-unit-tag">元</span></div>
              </div>
            </div>
          </div>

          <div class="card">
            <div class="card-header"><div><h3 class="card-title">買房資金機會成本假設（買房 vs 租屋投資）</h3><p class="card-subtitle">假設報酬率非保證收益，僅供長期淨資產比較</p></div></div>
            <div class="form-grid">
              <div class="field"><label class="field-label">同等級月租金</label><div class="input-with-unit"><input type="number" step="1000" value="${opp.monthlyRent}" data-path="stress.opp.monthlyRent"><span class="input-unit-tag">元</span></div></div>
              <div class="field"><label class="field-label">租金年增率</label><div class="input-with-unit"><input type="number" step="0.5" value="${opp.rentInflationPct}" data-path="stress.opp.rentInflationPct"><span class="input-unit-tag">%</span></div></div>
              <div class="field"><label class="field-label">假設房價年化漲幅</label><div class="input-with-unit"><input type="number" step="0.5" value="${opp.homeAppreciationPct}" data-path="stress.opp.homeAppreciationPct"><span class="input-unit-tag">%</span></div></div>
              <div class="field"><label class="field-label">假設投資年化報酬率</label><div class="input-with-unit"><input type="number" step="0.5" value="${opp.investReturnRate}" data-path="stress.opp.investReturnRate"><span class="input-unit-tag">%</span></div></div>
              <div class="field full">
                <label class="field-label">比較年期（年）</label>
                <div class="segmented" style="width:100%;">
                  ${[10, 20, 30].map(y => `<button style="flex:1" class="${Number(opp.horizonYears) === y ? 'active' : ''}" data-action="set-opp-horizon" data-val="${y}">${y} 年對照</button>`).join('')}
                </div>
              </div>
            </div>
            <div class="callout callout-gold" style="margin-top:10px;font-size:11.5px;">
              <strong>非保證收益提醒：</strong>股市／ETF 投資報酬率與房價年化變動皆為模型假設情境，具高度波動與市場風險，切勿視為確定回報。
            </div>
          </div>
        </div>

        <div style="display:flex;flex-direction:column;gap:16px;">
          <div class="card" id="health-lifestyle-card"></div>

          <div class="card">
            <div class="card-header">
              <div><h3 class="card-title">家庭 30 年長期現金流與淨資產趨勢圖</h3><p class="card-subtitle">比較基準買房、壓力情境流動資產與租屋投資機會成本</p></div>
            </div>
            <div id="health-chart-cashflow" class="chart-box"></div>
          </div>

          <div class="grid-2">
            <div class="card">
              <div class="card-header"><h3 class="card-title">升息敏感度壓力表（+0.5% / +1% / +2%）</h3></div>
              <div class="table-wrap" id="health-rate-table"></div>
            </div>
            <div class="card">
              <div class="card-header"><h3 class="card-title">買房前後家庭資產配置變化</h3></div>
              <div id="health-chart-assets" class="chart-box"></div>
            </div>
          </div>
        </div>
      </div>
    `;

    updateHealth(container, ctx);
  }

  function updateHealth(container, ctx) {
    const { state, res } = ctx;
    const h = res.health;
    const opp = state.stress.opp;

    const kpis = container.querySelector('#health-kpi-cards');
    if (kpis) {
      kpis.innerHTML = `
        <div class="kpi-card ${h.stressedEssentialSurplus < 0 ? '' : 'emphasis'}">
          <span class="kpi-label">壓力情境每月必要結餘</span>
          <div class="kpi-value" style="${h.stressedEssentialSurplus < 0 ? 'color:var(--danger)' : ''}">${h.stressedEssentialSurplus >= 0 ? '+' : '-'}${fmtNtd(Math.abs(h.stressedEssentialSurplus))}</div>
          <div class="kpi-meta">壓力月收 ${fmtNtd(h.stressedMonthlyIncome)} ｜ 壓力房支 ${fmtNtd(h.stressedMonthlyHousing)}</div>
        </div>
        <div class="kpi-card">
          <span class="kpi-label">現金可支撐月數（Runway）</span>
          <div class="kpi-value">${h.runwayMonths}<span class="kpi-unit">個月</span></div>
          <div class="kpi-meta">零收入極端生存月數：${h.zeroIncomeRunwayMonths} 個月（壓力剩餘流動 ${fmtWan(h.stressedRemainingCashNtd)} 萬）</div>
        </div>
        <div class="kpi-card">
          <span class="kpi-label">房價下跌後房屋淨值</span>
          <div class="kpi-value" style="color:${h.isUnderwater ? 'var(--danger)' : 'var(--secondary)'}">${fmtWan(h.stressedHomeEquityNtd)}<span class="kpi-unit">萬</span></div>
          <div class="kpi-meta">${h.isUnderwater ? '⚠ 已陷入負淨值（資不抵債風險）' : `估價 ${fmtWan(h.stressedHomeValueNtd)} 萬 － 房貸餘額`}</div>
        </div>
        <div class="kpi-card">
          <span class="kpi-label">${opp.horizonYears} 年買房 vs 租屋投資淨資產</span>
          <div class="kpi-value">${(h.oppSnapshot.buyNetWorthWan - h.oppSnapshot.rentNetWorthWan) >= 0 ? '+' : ''}${(h.oppSnapshot.buyNetWorthWan - h.oppSnapshot.rentNetWorthWan).toLocaleString()}<span class="kpi-unit">萬</span></div>
          <div class="kpi-meta">買房 ${h.oppSnapshot.buyNetWorthWan.toLocaleString()} 萬 vs 租屋投資 ${h.oppSnapshot.rentNetWorthWan.toLocaleString()} 萬</div>
        </div>
      `;
    }

    const lifeEl = container.querySelector('#health-lifestyle-card');
    if (lifeEl) {
      const checks = [
        { label: '維持基本生活與房貸繳納', ok: h.canKeepLiving, detail: h.canKeepLiving ? '必要收支仍為正數' : `每月出現赤字 ${fmtNtd(Math.abs(h.stressedEssentialSurplus))}` },
        { label: '維持年度旅遊與生活品質', ok: h.canKeepTravel, detail: h.canKeepTravel ? `可支應年旅遊 ${fmtWan(state.budget.finance.annualTravelBudget)} 萬` : '壓力下須暫停或縮減年度旅遊' },
        { label: '維持每月定期投資目標', ok: h.canKeepInvest, detail: h.canKeepInvest ? `可持續每月投入 ${fmtNtd(state.budget.finance.monthlyInvestGoal)}` : '須暫緩部分定期定額以保現金流' },
        { label: '保有完整緊急預備金水位', ok: h.reserveAdequate, detail: `壓力後流動資產 ${fmtWan(h.stressedRemainingCashNtd)} 萬 vs 目標 ${fmtWan(res.reverse.emergencyReserveNtd)} 萬` }
      ];
      lifeEl.innerHTML = `
        <div class="card-header"><h3 class="card-title">買房後生活品質、投資能力與財務韌性診斷</h3></div>
        <div class="grid-4">
          ${checks.map(c => `
            <div class="callout ${c.ok ? 'callout-sage' : 'callout-danger'}">
              <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:4px;">
                <strong style="font-size:12px;">${c.label}</strong>
                <span class="badge ${c.ok ? 'badge-positive' : 'badge-danger'}">${c.ok ? '安全' : '受衝擊'}</span>
              </div>
              <div style="font-size:11.5px;">${c.detail}</div>
            </div>
          `).join('')}
        </div>
      `;
    }

    HB_CHARTS.renderLongTermCashflow(container.querySelector('#health-chart-cashflow'), h.projection30);
    HB_CHARTS.renderAssetComparison(container.querySelector('#health-chart-assets'), h.assetAllocation);

    const rateTbl = container.querySelector('#health-rate-table');
    if (rateTbl) {
      rateTbl.innerHTML = `<table>
        <thead><tr><th>升息情境</th><th class="num">利率</th><th class="num">月房貸</th><th class="num">月增負擔</th><th class="num">房支佔比</th></tr></thead>
        <tbody>
          ${h.rateSensitivity.map(r => `<tr class="${r.delta === Number(state.stress.rateHike) ? 'row-highlight' : ''}">
            <td>${r.delta === 0 ? '基準利率' : '+' + r.delta + '%'}</td>
            <td class="num">${r.rate}%</td>
            <td class="num"><strong>${fmtNtd(r.monthlyPmt)}</strong></td>
            <td class="num">${r.pmtIncrease > 0 ? '+' + fmtNtd(r.pmtIncrease) : '—'}</td>
            <td class="num" style="color:${r.housingRatioPct > 40 ? 'var(--danger)' : 'var(--text)'}">${r.housingRatioPct}%</td>
          </tr>`).join('')}
        </tbody>
      </table>`;
    }
  }

  // ===========================================================================
  // VIEW 08: PROPERTY SHORTLIST & COMPARISON (Section 12)
  // ===========================================================================
  function renderComparison(container, ctx) {
    const { state } = ctx;
    const w = state.comparison.weights;

    container.innerHTML = `
      <div class="section-block">
        <div class="section-header">
          <div>
            <h2 class="section-title">候選物件收藏與橫向多維度比較系統（無上限收藏）</h2>
            <p class="section-desc">保存物件照片、網址、實登參考、裝潢預算與看房筆記；支援同物件不同出價／成數／裝潢情境比較</p>
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;">
            <button class="btn btn-sm" data-action="save-current-as-prop">將當前模擬方案存為物件</button>
            <button class="btn btn-sm btn-primary" data-action="open-prop-modal" data-id="">＋ 新增候選物件</button>
          </div>
        </div>

        <!-- Weight Controls + Radar Chart -->
        <div class="grid-2 section-block">
          <div class="card">
            <div class="card-header"><div><h3 class="card-title">多維度評分權重設定（自動正規化加權）</h3><p class="card-subtitle">依夫妻最重視的購屋優先順序自由調整</p></div></div>
            <div style="display:flex;flex-direction:column;gap:10px;">
              ${[
                ['priceFairness', '房價合理性權重'],
                ['spaceComfort', '空間舒適度權重'],
                ['financialSafety', '財務安全性權重'],
                ['livingQuality', '居住品質（交通＋機能＋格局）權重'],
                ['assetQuality', '資產品質（建商＋轉售＋屋齡）權重']
              ].map(([k, lbl]) => `
                <div class="field">
                  <div class="field-label"><span>${lbl}</span><span class="field-val" data-readout="comparison.weights.${k}">${w[k]}%</span></div>
                  <input type="range" min="0" max="50" step="5" value="${w[k]}" data-path="comparison.weights.${k}">
                </div>
              `).join('')}
            </div>
          </div>

          <div class="card">
            <div class="card-header"><div><h3 class="card-title">候選物件多維度比較雷達圖</h3><p class="card-subtitle">勾選下方物件卡片可同時疊加比較（最多 4 件）</p></div></div>
            <div id="comp-chart-radar" class="chart-box"></div>
          </div>
        </div>

        <!-- Property Cards Grid -->
        <div class="grid-3 section-block" id="comp-cards-grid"></div>

        <!-- Full 15-Metric Side-by-Side Comparison Matrix -->
        <div class="card section-block">
          <div class="card-header">
            <div><h3 class="card-title">橫向 15 項核心指標比較表（自動標註每列最優值）</h3><p class="card-subtitle">已勾選之候選物件並列比對，附逐維度評分依據</p></div>
            <button class="btn btn-sm" data-action="export-comp-csv">匯出比較表 CSV</button>
          </div>
          <div class="table-wrap" id="comp-matrix-table"></div>
        </div>

        <!-- Same-Property Multi-Scenario Comparison -->
        <div class="card">
          <div class="card-header">
            <div><h3 class="card-title">同一物件不同出價、貸款成數與裝潢預算情境比較</h3><p class="card-subtitle">協助評估議價幅度、核貸不足風險與裝潢縮減對剩餘資產之影響</p></div>
            <select style="width:auto;min-width:220px;" data-path="comparison.scenarioTargetId" id="comp-scenario-select"></select>
          </div>
          <div class="table-wrap" id="comp-sameprop-table"></div>
        </div>
      </div>
    `;

    updateComparison(container, ctx);
  }

  function updateComparison(container, ctx) {
    const { state, res } = ctx;
    const comp = res.comparison;
    const selIds = state.comparison.selectedIds || [];
    const selectedProps = comp.evaluated.filter(p => selIds.includes(p.id));
    const displayProps = selectedProps.length ? selectedProps : comp.evaluated.slice(0, 3);

    HB_CHARTS.renderComparisonRadar(container.querySelector('#comp-chart-radar'), displayProps);

    // Cards grid
    const grid = container.querySelector('#comp-cards-grid');
    if (grid) {
      grid.innerHTML = comp.ranked.map((p, rankIdx) => {
        const checked = selIds.includes(p.id);
        return `<div class="card card-compact" style="${checked ? 'border-color:var(--primary);' : ''}">
          <div class="prop-thumb" style="margin-bottom:10px;">
            ${p.imageData ? `<img src="${esc(p.imageData)}" alt="${esc(p.name)}">` : `<span>${esc(p.city + p.district)}・${p.totalPing}坪（可於編輯上傳照片/格局圖）</span>`}
          </div>
          <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:8px;margin-bottom:6px;">
            <div>
              <div style="font-weight:700;font-size:13.5px;color:var(--secondary);">${esc(p.name)}</div>
              <div style="font-size:11.5px;color:var(--text-muted);">${esc(p.city + p.district)}｜屋齡 ${p.age}年｜${esc(p.builder || '建商未填')}</div>
            </div>
            <span class="badge ${rankIdx === 0 ? 'badge-positive' : 'badge-sage'}">#${rankIdx + 1}・${p.totalScore}分</span>
          </div>
          <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:6px;margin:8px 0;font-size:11.5px;background:var(--bg);padding:8px;border-radius:6px;">
            <div>總價<br><strong>${p.totalPrice.toLocaleString()}萬</strong></div>
            <div>主建物<br><strong>${p.mainPing}坪</strong></div>
            <div>月房貸<br><strong>${fmtNtd(p.monthlyMortgage)}</strong></div>
          </div>
          <div style="font-size:11.5px;color:var(--text-secondary);margin-bottom:8px;line-height:1.45;">
            <div><strong>優：</strong>${esc(p.pros || '—')}</div>
            <div><strong>缺：</strong>${esc(p.cons || '—')}</div>
          </div>
          <details style="font-size:11px;color:var(--text-muted);margin-bottom:10px;">
            <summary style="cursor:pointer;color:var(--primary);font-weight:600;">查看評分計算依據</summary>
            <ul style="margin:5px 0 0 15px;padding:0;line-height:1.5;">${p.scoreBasis.map(s => `<li>${esc(s)}</li>`).join('')}</ul>
          </details>
          <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap;padding-top:8px;border-top:1px solid var(--bg-subtle);">
            <label style="font-size:11.5px;display:flex;align-items:center;gap:4px;cursor:pointer;">
              <input type="checkbox" ${checked ? 'checked' : ''} data-action="toggle-prop-select" data-id="${p.id}">納入比較
            </label>
            <div style="display:flex;gap:4px;">
              <button class="btn btn-xs" data-action="load-prop-to-sim" data-id="${p.id}">載入模擬</button>
              <button class="btn btn-xs" data-action="clone-prop" data-id="${p.id}">複製</button>
              <button class="btn btn-xs" data-action="open-prop-modal" data-id="${p.id}">編輯</button>
              <button class="btn btn-xs btn-ghost" data-action="delete-prop" data-id="${p.id}">刪</button>
            </div>
          </div>
        </div>`;
      }).join('');
    }

    // 15-metric Matrix Table
    const mat = container.querySelector('#comp-matrix-table');
    if (mat) {
      if (!displayProps.length) {
        mat.innerHTML = `<div style="padding:18px;text-align:center;color:var(--text-muted);">尚無候選物件，請新增物件進行橫向比較。</div>`;
      } else {
        const metrics = [
          { label: '房屋總價（含車位）', fn: p => p.totalPrice, fmt: v => `${v.toLocaleString()} 萬`, best: 'min' },
          { label: '合理成交價參考（不含車位）', fn: p => p.fairHousePrice, fmt: (v, p) => `${v.toLocaleString()} 萬 (${p.priceGapPct >= 0 ? '+' : ''}${p.priceGapPct}%)`, best: 'none' },
          { label: '實際室內坪數（主建物）', fn: p => p.mainPing, fmt: v => `${v} 坪`, best: 'max' },
          { label: '公設比', fn: p => p.publicRatio, fmt: v => `${v}%`, best: 'min' },
          { label: '每室內主建坪購買成本', fn: p => p.costPerMainPing, fmt: v => `${v} 萬/坪`, best: 'min' },
          { label: '頭期款', fn: p => p.downWan, fmt: v => `${v.toLocaleString()} 萬`, best: 'min' },
          { label: '裝潢及入住總現金（含頭期稅費）', fn: p => p.totalMoveInCashWan, fmt: v => `${v.toLocaleString()} 萬`, best: 'min' },
          { label: '每月房貸（本息攤還）', fn: p => p.monthlyMortgage, fmt: v => fmtNtd(v), best: 'min' },
          { label: '每月實質持有成本（不含本金）', fn: p => p.monthlyHolding, fmt: v => fmtNtd(v), best: 'min' },
          { label: '買房後剩餘流動資產', fn: p => p.remainingAssetsWan, fmt: v => `${v.toLocaleString()} 萬`, best: 'max' },
          { label: '夫妻空間需求符合度', fn: p => p.spaceMatchPct, fmt: v => `${v}%`, best: 'max' },
          { label: '交通便利性', fn: p => p.scores?.transit || 0, fmt: v => `${v} / 5`, best: 'max' },
          { label: '生活機能', fn: p => p.scores?.amenity || 0, fmt: v => `${v} / 5`, best: 'max' },
          { label: '建商品質', fn: p => p.scores?.builder || 0, fmt: v => `${v} / 5`, best: 'max' },
          { label: '未來轉售性', fn: p => p.scores?.resale || 0, fmt: v => `${v} / 5`, best: 'max' },
          { label: '綜合加權總分', fn: p => p.totalScore, fmt: v => `${v} 分`, best: 'max', highlight: true }
        ];

        mat.innerHTML = `<table>
          <thead><tr><th>比較指標</th>${displayProps.map(p => `<th class="num">${esc(p.name)}</th>`).join('')}</tr></thead>
          <tbody>
            ${metrics.map(m => {
              const vals = displayProps.map(p => m.fn(p));
              const bestVal = m.best === 'max' ? Math.max(...vals) : m.best === 'min' ? Math.min(...vals) : null;
              return `<tr class="${m.highlight ? 'row-highlight' : ''}">
                <td style="font-weight:500;">${m.label}</td>
                ${displayProps.map((p, i) => {
                  const isBest = bestVal !== null && vals[i] === bestVal && displayProps.length > 1;
                  return `<td class="num ${isBest ? 'best-cell' : ''}">${m.fmt(vals[i], p)}</td>`;
                }).join('')}
              </tr>`;
            }).join('')}
          </tbody>
        </table>`;
      }
    }

    // Same-property scenario selector & table
    const selEl = container.querySelector('#comp-scenario-select');
    if (selEl) {
      selEl.innerHTML = comp.evaluated.map(p =>
        `<option value="${p.id}" ${p.id === (comp.target?.id) ? 'selected' : ''}>${esc(p.name)}</option>`
      ).join('');
    }
    const spTbl = container.querySelector('#comp-sameprop-table');
    if (spTbl && comp.samePropScenarios.length) {
      spTbl.innerHTML = `<table>
        <thead><tr><th>出價／貸款／裝潢情境</th><th class="num">成交總價</th><th class="num">貸款成數</th><th class="num">裝潢預算</th><th class="num">入住總現金</th><th class="num">月房貸</th><th class="num">買後剩餘資產</th><th class="num">綜合評分</th></tr></thead>
        <tbody>
          ${comp.samePropScenarios.map((sc, i) => `<tr class="${i === 2 ? 'row-highlight' : ''}">
            <td><strong>${sc.label}</strong></td>
            <td class="num">${sc.totalPrice.toLocaleString()} 萬</td>
            <td class="num">${sc.ltv}%</td>
            <td class="num">${sc.renoBudget} 萬</td>
            <td class="num">${sc.totalMoveInCashWan.toLocaleString()} 萬</td>
            <td class="num">${fmtNtd(sc.monthlyMortgage)}</td>
            <td class="num">${sc.remainingAssetsWan.toLocaleString()} 萬</td>
            <td class="num"><strong>${sc.totalScore} 分</strong></td>
          </tr>`).join('')}
        </tbody>
      </table>`;
    }
  }

  // ===========================================================================
  // VIEW 09: SETTINGS, SCENARIOS, IMPORT/EXPORT & DATA SOURCES (Sections 2, 15, 16)
  // ===========================================================================
  function renderSettings(container, ctx) {
    const { state, scenarios } = ctx;

    container.innerHTML = `
      <!-- Scenario Manager -->
      <div class="grid-2 section-block">
        <div class="card">
          <div class="card-header"><div><h3 class="card-title">多組購屋情境管理（LocalStorage 本機自動保存）</h3><p class="card-subtitle">家庭財務資料預設僅儲存於您的瀏覽器本機，不上傳外部伺服器</p></div></div>
          <div style="display:flex;gap:8px;margin-bottom:12px;">
            <input type="text" id="new-scenario-name" value="${esc(state.activeScenarioName)}" placeholder="輸入情境名稱（例：中路新成屋方案）">
            <button class="btn btn-primary" data-action="save-scenario">儲存目前情境</button>
          </div>
          <div class="table-wrap">
            <table>
              <thead><tr><th>情境名稱</th><th>最後儲存時間</th><th style="width:140px;">操作</th></tr></thead>
              <tbody>
                ${scenarios.length ? scenarios.map(sc => `<tr>
                  <td><strong>${esc(sc.name)}</strong></td>
                  <td style="font-size:11.5px;color:var(--text-muted);">${esc(sc.savedAt)}</td>
                  <td>
                    <button class="btn btn-xs btn-sage" data-action="load-scenario" data-name="${esc(sc.name)}">載入</button>
                    <button class="btn btn-xs btn-ghost" data-action="delete-scenario" data-name="${esc(sc.name)}">刪除</button>
                  </td>
                </tr>`).join('') : `<tr><td colspan="3" style="text-align:center;color:var(--text-muted);">尚未額外命名儲存其他情境（目前進度已即時自動保存）</td></tr>`}
              </tbody>
            </table>
          </div>
        </div>

        <div class="card">
          <div class="card-header"><div><h3 class="card-title">JSON / CSV 匯入匯出與列印報告</h3><p class="card-subtitle">完整備份遷移、試算表分析與 PDF 決策書輸出</p></div></div>
          <div style="display:grid;grid-template-columns:repeat(2,1fr);gap:10px;margin-bottom:14px;">
            <button class="btn btn-primary" data-action="export-json">匯出完整備份（JSON）</button>
            <label class="btn" style="cursor:pointer;">
              匯入備份檔（JSON）
              <input type="file" accept=".json,application/json" style="display:none;" data-action="import-json">
            </label>
            <button class="btn" data-action="export-furniture-csv">匯出裝潢家具家電表（CSV）</button>
            <button class="btn" data-action="export-comp-csv">匯出候選物件比較表（CSV）</button>
            <button class="btn btn-sage" data-action="print-report">列印／輸出決策摘要 PDF</button>
            <button class="btn btn-danger-outline" data-action="reset-all">重設所有參數回預設值</button>
          </div>
          <div class="callout" style="font-size:12px;">
            <strong>離線實價登錄資料更新模組說明：</strong><br>
            靜態 <code>index.html</code> 無法因瀏覽器 CORS 限制自動抓取政府伺服器即時資料，本系統絕不偽造連線。您可直接於「03 房價研究」上傳內政部 CSV，或使用專案隨附之 <code>scripts/fetch_moi_lvr.py</code> 腳本將官方實價登錄批次檔轉換為可匯入格式。
          </div>
        </div>
      </div>

      <!-- Data Sources, Provenance & Gap Transparency Table -->
      <div class="card section-block">
        <div class="card-header">
          <div><h3 class="card-title">市場與法規資料來源、更新日期與缺漏透明度清單</h3><p class="card-subtitle">系統資料編製日期：${HB_DATA.DATA_META.compiledDate}｜版本 ${HB_DATA.DATA_META.version}</p></div>
        </div>
        <div class="table-wrap" style="margin-bottom:14px;">
          <table>
            <thead><tr><th>資料來源機構與項目</th><th>更新日期／統計期</th><th>適用條件與範圍</th></tr></thead>
            <tbody>
              ${HB_DATA.DATA_META.sources.map(s => `<tr>
                <td><a href="${esc(s.url)}" target="_blank" rel="noopener" style="color:var(--secondary);font-weight:600;text-decoration:none;">${esc(s.name)}</a></td>
                <td style="white-space:nowrap;">${esc(s.updatedDate)}</td>
                <td style="font-size:12px;color:var(--text-secondary);">${esc(s.scope)}</td>
              </tr>`).join('')}
            </tbody>
          </table>
        </div>
        <div class="callout callout-gold" style="font-size:12px;">
          <strong>資料缺漏與人工確認提示：</strong>
          <ul style="margin:5px 0 0 18px;padding:0;">
            <li><strong>同社區實價登錄逐筆資料：</strong>預設不內建虛構紀錄，須由使用者自內政部實價登錄下載 CSV 匯入或手動填寫。</li>
            <li><strong>房屋評定現值／土地公告現值／申報地價：</strong>因每棟建物構造、折舊年數與地段率不同，系統預設為桃園 3 房大樓經驗參考值，簽約前請以代書試算與稅籍證明為準。</li>
            <li><strong>個別銀行鑑價與授信條件：</strong>實際核貸成數、利率與寬限期依個人聯徵、收支比及銀行資金水位浮動，請於下斡旋前先向至少 2–3 家銀行詢價初估。</li>
          </ul>
        </div>
      </div>

      <!-- Full Executive Decision Report (Section 16) -->
      <div id="settings-full-report"></div>
    `;

    updateSettings(container, ctx);
  }

  function updateSettings(container, ctx) {
    const repEl = container.querySelector('#settings-full-report');
    if (repEl) {
      repEl.innerHTML = HB_VIEWS_1.renderExecutiveReportHtml(ctx.res, false);
    }
  }

  return {
    renovation: { render: renderRenovation, update: updateRenovation },
    ownership: { render: renderOwnership, update: updateOwnership },
    health: { render: renderHealth, update: updateHealth },
    comparison: { render: renderComparison, update: updateComparison },
    settings: { render: renderSettings, update: updateSettings }
  };
})();
