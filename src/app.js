/* Home Blueprint — Main Application Controller, Persistence, Modals & Event Router */

const HB_APP = (() => {
  const STORAGE_KEY = 'home_blueprint_state_v1';
  const SCENARIOS_KEY = 'home_blueprint_scenarios_v1';

  const NAV_ITEMS = [
    { id: 'dashboard', num: '01', zh: '決策總覽', en: 'Dashboard', sub: '12 項核心購屋指標、入住資金結構與最終決策摘要' },
    { id: 'space', num: '02', zh: '空間規劃', en: 'Space Planner', sub: '夫妻居住需求、坪數分配示意與 8 層坪效拆解' },
    { id: 'market', num: '03', zh: '房價研究', en: 'Market Intelligence', sub: '2026 實價登錄行情庫、開價合理性判定與 CSV 匯入' },
    { id: 'budget', num: '04', zh: '購屋預算', en: 'Budget Simulator', sub: '正向核貸試算、家庭財務反推、付款時間軸與法定稅費' },
    { id: 'renovation', num: '05', zh: '裝潢入住', en: 'Renovation & Furniture', sub: '室內裝潢工程（單價／逐項互斥）、家具與家電清單' },
    { id: 'ownership', num: '06', zh: '持有成本', en: 'Ownership Cost', sub: '本息／本金攤還、提前還款試算與長期持有費用拆解' },
    { id: 'health', num: '07', zh: '財務安全', en: 'Financial Health', sub: '8 大壓力測試情境、現金支撐月數與買房機會成本模擬' },
    { id: 'comparison', num: '08', zh: '物件比較', en: 'Property Comparison', sub: '候選物件收藏、15 項橫向比較矩陣與多維度加權雷達圖' },
    { id: 'settings', num: '09', zh: '參數設定', en: 'Settings & Sources', sub: '多組情境管理、JSON/CSV 匯入匯出、資料來源與完整報告' }
  ];

  const VIEW_REGISTRY = {
    dashboard: HB_VIEWS_1.dashboard,
    space: HB_VIEWS_1.space,
    market: HB_VIEWS_1.market,
    budget: HB_VIEWS_1.budget,
    renovation: HB_VIEWS_2.renovation,
    ownership: HB_VIEWS_2.ownership,
    health: HB_VIEWS_2.health,
    comparison: HB_VIEWS_2.comparison,
    settings: HB_VIEWS_2.settings
  };

  let state = loadState();
  let activeView = 'dashboard';
  let toastTimer = null;

  function deepMerge(base, patch) {
    if (!patch || typeof patch !== 'object') return base;
    const out = Array.isArray(base) ? [...base] : { ...base };
    for (const k of Object.keys(patch)) {
      if (patch[k] && typeof patch[k] === 'object' && !Array.isArray(patch[k]) && base[k] && typeof base[k] === 'object' && !Array.isArray(base[k])) {
        out[k] = deepMerge(base[k], patch[k]);
      } else {
        out[k] = patch[k];
      }
    }
    return out;
  }

  function loadState() {
    const def = HB_DATA.createDefaultState();
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return def;
      return deepMerge(def, JSON.parse(raw));
    } catch (e) {
      return def;
    }
  }

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      const pill = document.getElementById('save-status-text');
      if (pill) pill.textContent = '已本機自動保存 ' + new Date().toTimeString().slice(0, 5);
    } catch (e) {
      showToast('警告：本機儲存空間已滿（請減少高解析圖片上傳）');
    }
  }

  function loadScenarios() {
    try {
      const raw = localStorage.getItem(SCENARIOS_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch (e) {
      return [];
    }
  }

  function saveScenarios(list) {
    try {
      localStorage.setItem(SCENARIOS_KEY, JSON.stringify(list));
    } catch (e) {
      showToast('儲存情境失敗：空間不足');
    }
  }

  function showToast(msg) {
    let el = document.getElementById('hb-toast');
    if (!el) {
      el = document.createElement('div');
      el.id = 'hb-toast';
      el.className = 'toast';
      document.body.appendChild(el);
    }
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('show'), 2600);
  }

  function setByPath(obj, path, val) {
    const parts = path.split('.');
    let cur = obj;
    for (let i = 0; i < parts.length - 1; i++) {
      const p = isNaN(Number(parts[i])) ? parts[i] : Number(parts[i]);
      cur = cur[p];
      if (cur === undefined) return;
    }
    const last = isNaN(Number(parts[parts.length - 1])) ? parts[parts.length - 1] : Number(parts[parts.length - 1]);
    cur[last] = val;
  }

  function getByPath(obj, path) {
    return path.split('.').reduce((acc, k) => (acc ? acc[isNaN(Number(k)) ? k : Number(k)] : undefined), obj);
  }

  function renderSidebar() {
    const navEl = document.getElementById('sidebar-nav');
    if (navEl) {
      navEl.innerHTML = NAV_ITEMS.map(item => `
        <button class="nav-item ${item.id === activeView ? 'active' : ''}" data-nav="${item.id}">
          <span class="nav-num">${item.num}</span>
          <span class="nav-labels">
            <span class="nav-zh">${item.zh}</span>
            <span class="nav-en">${item.en}</span>
          </span>
        </button>
      `).join('');
    }
    const scSelect = document.getElementById('sidebar-scenario-select');
    if (scSelect) {
      const list = loadScenarios();
      scSelect.innerHTML = `<option value="">目前：${state.activeScenarioName.slice(0, 18)}</option>` +
        list.map(s => `<option value="${s.name.replace(/"/g, '&quot;')}">${s.name}</option>`).join('');
    }
  }

  function renderActiveView() {
    const meta = NAV_ITEMS.find(n => n.id === activeView) || NAV_ITEMS[0];
    const titleEl = document.getElementById('topbar-title');
    const subEl = document.getElementById('topbar-subtitle');
    if (titleEl) titleEl.textContent = `${meta.num}. ${meta.zh}｜${meta.en}`;
    if (subEl) subEl.textContent = meta.sub;

    renderSidebar();
    const res = HB_ENGINE.computeAll(state);
    const container = document.getElementById('view-root');
    const view = VIEW_REGISTRY[activeView];
    if (view && container) {
      view.render(container, { state, res, scenarios: loadScenarios() });
    }
  }

  function updateLiveView() {
    const res = HB_ENGINE.computeAll(state);
    const container = document.getElementById('view-root');
    const view = VIEW_REGISTRY[activeView];
    if (view && container) {
      view.update(container, { state, res, scenarios: loadScenarios() });
    }
    saveState();
  }

  function navigate(viewId) {
    if (!VIEW_REGISTRY[viewId]) return;
    activeView = viewId;
    document.getElementById('sidebar')?.classList.remove('open');
    document.getElementById('sidebar-backdrop')?.classList.remove('open');
    renderActiveView();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  // Format readout text next to range sliders without destroying the slider DOM
  function updateReadout(path, val) {
    const el = document.querySelector(`[data-readout="${path}"]`);
    if (!el) return;
    if (path === 'budget.housePrice') el.textContent = `${Number(val).toLocaleString()} 萬`;
    else if (path.includes('Ratio') || path.includes('Pct') || path.includes('Ltv') || path.includes('weights')) {
      const prefix = (path.includes('Drop') || path.includes('Cut')) ? '-' : (path.includes('Overrun') ? '+' : '');
      el.textContent = `${prefix}${val}%`;
    } else if (path === 'budget.interestRate') el.textContent = `${val}%`;
    else if (path === 'stress.rateHike') el.textContent = `+${val}%`;
    else if (path.startsWith('space.areas.')) el.textContent = `${val} 坪`;
    else if (path.startsWith('efficiency.scores.')) el.textContent = `${val} / 5`;
    else el.textContent = String(val);
  }

  // ---------------------------------------------------------------------------
  // DOWNLOAD & CSV/JSON HELPERS
  // ---------------------------------------------------------------------------
  function triggerDownload(filename, content, mime = 'text/plain;charset=utf-8') {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  function downloadCsvTemplate() {
    const csv = '\uFEFF' + [
      '成交年月,行政區,社區或門牌,是否同社區,房屋類型,屋齡,樓層,總樓層,權狀坪數,車位坪數,成交總價(萬),車位總價(萬),備註',
      '2026-10,桃園區,請填寫您於內政部實價登錄查詢之社區門牌,是,住宅大樓,2,9,15,49.5,9.5,2220,230,'
    ].join('\n');
    triggerDownload('home_blueprint_lvr_template.csv', csv, 'text/csv;charset=utf-8');
    showToast('已下載實價登錄 CSV 範本（亦支援直接匯入內政部官方 CSV）');
  }

  function exportComparisonCsv() {
    const res = HB_ENGINE.computeAll(state);
    const headers = ['物件名稱', '縣市行政區', '總價(萬)', '合理參考(萬)', '主建物(坪)', '公設比(%)', '每主建坪成本(萬)', '頭期款(萬)', '入住總現金(萬)', '月房貸(元)', '月持有費(元)', '買後剩餘資產(萬)', '空間符合度(%)', '綜合評分'];
    const rows = res.comparison.ranked.map(p => [
      `"${p.name.replace(/"/g, '""')}"`, `${p.city}${p.district}`, p.totalPrice, p.fairHousePrice, p.mainPing, p.publicRatio,
      p.costPerMainPing, p.downWan, p.totalMoveInCashWan, p.monthlyMortgage, p.monthlyHolding, p.remainingAssetsWan, p.spaceMatchPct, p.totalScore
    ].join(','));
    triggerDownload('home_blueprint_comparison.csv', '\uFEFF' + [headers.join(','), ...rows].join('\n'), 'text/csv;charset=utf-8');
    showToast('已匯出候選物件橫向比較表 CSV');
  }

  function exportFurnitureCsv() {
    const res = HB_ENGINE.computeAll(state);
    const headers = ['類別', '品項名稱', '數量', '單價(元)', '預算小計(元)', '實際報價(元)', '是否已有', '是否必要', '購買時間', '計入預算(元)'];
    const rows = [
      ...res.renovation.furniture.enriched.map(i => ['家具', `"${i.name}"`, i.qty, i.unitPrice, i.budget, i.actual, i.owned ? '是' : '否', i.essential ? '必要' : '彈性', i.timing, i.owned ? 0 : i.effective].join(',')),
      ...res.renovation.appliances.enriched.map(i => ['家電', `"${i.name}"`, i.qty, i.unitPrice, i.budget, i.actual, i.owned ? '是' : '否', i.essential ? '必要' : '彈性', i.timing, i.owned ? 0 : i.effective].join(','))
    ];
    triggerDownload('home_blueprint_furniture_appliances.csv', '\uFEFF' + [headers.join(','), ...rows].join('\n'), 'text/csv;charset=utf-8');
    showToast('已匯出家具與家電預算明細 CSV');
  }

  // ---------------------------------------------------------------------------
  // MODALS: PROPERTY EDITOR & CUSTOM REGION ADDER
  // ---------------------------------------------------------------------------
  function openModal(html) {
    const bd = document.getElementById('hb-modal-backdrop');
    const body = document.getElementById('hb-modal-body');
    if (bd && body) {
      body.innerHTML = html;
      bd.classList.add('open');
    }
  }

  function closeModal() {
    document.getElementById('hb-modal-backdrop')?.classList.remove('open');
  }

  function openPropertyModal(propId) {
    const existing = propId ? state.comparison.properties.find(p => p.id === propId) : null;
    const reg = HB_ENGINE.getActiveRegion(state);
    const p = existing || {
      id: 'prop-' + Date.now(),
      name: '',
      city: reg.city,
      district: reg.district,
      builder: '',
      url: '',
      imageData: '',
      buildingType: 'newbuild',
      age: 3,
      totalPrice: state.budget.housePrice + state.budget.parkingPrice,
      parkingPrice: state.budget.parkingPrice,
      fairHousePrice: state.budget.housePrice,
      totalPing: state.efficiency.totalTitlePing,
      parkingPing: state.efficiency.parkingPing,
      mainPing: state.efficiency.mainBuildingPing,
      auxPing: state.efficiency.auxiliaryPing,
      publicRatio: state.space.targetPublicRatio,
      ltv: state.budget.requestedLtv,
      rate: state.budget.interestRate,
      loanYears: state.budget.loanYears,
      renoBudget: Math.round(HB_ENGINE.computeAll(state).renovation.totalMoveInInteriorNtd / 10000),
      mgmtFeePerPing: state.ownership.mgmtFeePerPing,
      scores: { transit: 4, amenity: 4, builder: 4, resale: 4, layout: 4 },
      notes: '',
      pros: '',
      cons: ''
    };
    const esc = s => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

    openModal(`
      <div class="card-header">
        <div><h3 class="card-title">${existing ? '編輯候選物件' : '新增候選物件'}</h3><p class="card-subtitle">可保存建案連結、實拍照片或格局圖，將自動納入 15 項指標與雷達圖比較</p></div>
        <button class="btn btn-sm" data-action="close-modal">關閉</button>
      </div>
      <form id="prop-editor-form" data-edit-id="${existing ? existing.id : ''}">
        <div class="form-grid" style="margin-bottom:14px;">
          <div class="field full"><label class="field-label">物件／社區名稱 *</label><input type="text" name="name" required value="${esc(p.name)}" placeholder="例：中路特區 XX 社區 10F"></div>
          <div class="field"><label class="field-label">縣市</label><input type="text" name="city" value="${esc(p.city)}"></div>
          <div class="field"><label class="field-label">行政區</label><input type="text" name="district" value="${esc(p.district)}"></div>
          <div class="field"><label class="field-label">建商</label><input type="text" name="builder" value="${esc(p.builder)}"></div>
          <div class="field"><label class="field-label">物件網址（591／樂居／建案官網）</label><input type="url" name="url" value="${esc(p.url)}" placeholder="https://..."></div>
          <div class="field"><label class="field-label">房屋總價（含車位，萬）</label><input type="number" name="totalPrice" value="${p.totalPrice}"></div>
          <div class="field"><label class="field-label">車位價格（萬）</label><input type="number" name="parkingPrice" value="${p.parkingPrice}"></div>
          <div class="field"><label class="field-label">合理成交價參考（不含車位，萬）</label><input type="number" name="fairHousePrice" value="${p.fairHousePrice}"></div>
          <div class="field"><label class="field-label">屋齡（年）</label><input type="number" name="age" value="${p.age}"></div>
          <div class="field"><label class="field-label">權狀總坪（含車位）</label><input type="number" step="0.1" name="totalPing" value="${p.totalPing}"></div>
          <div class="field"><label class="field-label">車位坪數</label><input type="number" step="0.1" name="parkingPing" value="${p.parkingPing}"></div>
          <div class="field"><label class="field-label">主建物坪數（室內實坪）</label><input type="number" step="0.1" name="mainPing" value="${p.mainPing}"></div>
          <div class="field"><label class="field-label">公設比（%）</label><input type="number" step="0.1" name="publicRatio" value="${p.publicRatio}"></div>
          <div class="field"><label class="field-label">預估裝潢家具總預算（萬）</label><input type="number" name="renoBudget" value="${p.renoBudget}"></div>
          <div class="field"><label class="field-label">貸款成數（%）＆ 利率（%）</label>
            <div style="display:flex;gap:6px;">
              <input type="number" name="ltv" value="${p.ltv}">
              <input type="number" step="0.01" name="rate" value="${p.rate}">
            </div>
          </div>
          <div class="field"><label class="field-label">交通便利性（1–5）</label><input type="number" min="1" max="5" step="0.5" name="sc_transit" value="${p.scores?.transit || 4}"></div>
          <div class="field"><label class="field-label">生活機能（1–5）</label><input type="number" min="1" max="5" step="0.5" name="sc_amenity" value="${p.scores?.amenity || 4}"></div>
          <div class="field"><label class="field-label">建商品質（1–5）</label><input type="number" min="1" max="5" step="0.5" name="sc_builder" value="${p.scores?.builder || 4}"></div>
          <div class="field"><label class="field-label">未來轉售性（1–5）</label><input type="number" min="1" max="5" step="0.5" name="sc_resale" value="${p.scores?.resale || 4}"></div>
          <div class="field"><label class="field-label">格局採光（1–5）</label><input type="number" min="1" max="5" step="0.5" name="sc_layout" value="${p.scores?.layout || 4}"></div>
          <div class="field">
            <label class="field-label">上傳物件照片或格局圖（自動壓縮存本機）</label>
            <input type="file" accept="image/*" id="prop-img-upload">
            <input type="hidden" name="imageData" id="prop-img-data" value="${esc(p.imageData)}">
          </div>
          <div class="field full"><label class="field-label">優點</label><input type="text" name="pros" value="${esc(p.pros)}"></div>
          <div class="field full"><label class="field-label">缺點</label><input type="text" name="cons" value="${esc(p.cons)}"></div>
          <div class="field full"><label class="field-label">看房筆記與交通資訊</label><textarea rows="2" name="notes">${esc(p.notes)}</textarea></div>
        </div>
        <div style="display:flex;justify-content:flex-end;gap:8px;">
          <button type="button" class="btn" data-action="close-modal">取消</button>
          <button type="submit" class="btn btn-primary">儲存物件</button>
        </div>
      </form>
    `);

    const imgInput = document.getElementById('prop-img-upload');
    if (imgInput) {
      imgInput.addEventListener('change', (ev) => {
        const file = ev.target.files?.[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = (e) => {
          const img = new Image();
          img.onload = () => {
            const canvas = document.createElement('canvas');
            const scale = Math.min(1, 560 / Math.max(img.width, img.height));
            canvas.width = img.width * scale;
            canvas.height = img.height * scale;
            canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
            document.getElementById('prop-img-data').value = canvas.toDataURL('image/jpeg', 0.72);
            showToast('圖片已壓縮載入，請點「儲存物件」保存');
          };
          img.src = e.target.result;
        };
        reader.readAsDataURL(file);
      });
    }

    document.getElementById('prop-editor-form')?.addEventListener('submit', (ev) => {
      ev.preventDefault();
      const fd = new FormData(ev.target);
      const editId = ev.target.getAttribute('data-edit-id');
      const obj = {
        id: editId || ('prop-' + Date.now()),
        isTemplate: false,
        name: fd.get('name') || '未命名物件',
        city: fd.get('city') || '桃園市',
        district: fd.get('district') || '',
        builder: fd.get('builder') || '',
        url: fd.get('url') || '',
        imageData: fd.get('imageData') || '',
        buildingType: existing?.buildingType || 'newbuild',
        age: Number(fd.get('age')) || 0,
        totalPrice: Number(fd.get('totalPrice')) || 1500,
        parkingPrice: Number(fd.get('parkingPrice')) || 200,
        fairHousePrice: Number(fd.get('fairHousePrice')) || 1300,
        totalPing: Number(fd.get('totalPing')) || 40,
        parkingPing: Number(fd.get('parkingPing')) || 9,
        mainPing: Number(fd.get('mainPing')) || 22,
        auxPing: existing?.auxPing || 2.0,
        publicRatio: Number(fd.get('publicRatio')) || 34,
        ltv: Number(fd.get('ltv')) || 80,
        rate: Number(fd.get('rate')) || 2.312,
        loanYears: existing?.loanYears || 30,
        renoBudget: Number(fd.get('renoBudget')) || 200,
        mgmtFeePerPing: existing?.mgmtFeePerPing || 80,
        scores: {
          transit: Number(fd.get('sc_transit')) || 4,
          amenity: Number(fd.get('sc_amenity')) || 4,
          builder: Number(fd.get('sc_builder')) || 4,
          resale: Number(fd.get('sc_resale')) || 4,
          layout: Number(fd.get('sc_layout')) || 4
        },
        pros: fd.get('pros') || '',
        cons: fd.get('cons') || '',
        notes: fd.get('notes') || ''
      };

      if (editId) {
        const idx = state.comparison.properties.findIndex(x => x.id === editId);
        if (idx >= 0) state.comparison.properties[idx] = obj;
      } else {
        state.comparison.properties.push(obj);
        if (state.comparison.selectedIds.length < 4) state.comparison.selectedIds.push(obj.id);
      }
      saveState();
      closeModal();
      renderActiveView();
      showToast(`已儲存候選物件「${obj.name}」`);
    });
  }

  function openAddRegionModal() {
    openModal(`
      <div class="card-header">
        <div><h3 class="card-title">新增自訂縣市／行政區行情資料</h3><p class="card-subtitle">支援全台任何縣市與生活圈，請填寫您的查詢來源與更新日期</p></div>
        <button class="btn btn-sm" data-action="close-modal">關閉</button>
      </div>
      <form id="custom-region-form">
        <div class="form-grid" style="margin-bottom:14px;">
          <div class="field"><label class="field-label">縣市 *</label><input type="text" name="city" required placeholder="例：新竹縣"></div>
          <div class="field"><label class="field-label">行政區 *</label><input type="text" name="district" required placeholder="例：竹北市"></div>
          <div class="field full"><label class="field-label">生活圈／重劃區名稱 *</label><input type="text" name="zone" required placeholder="例：高鐵特區"></div>
          <div class="field"><label class="field-label">大樓平均單價（萬/坪）*</label><input type="number" step="0.1" name="buildingAvg" required value="55"></div>
          <div class="field"><label class="field-label">平面車位行情（萬）</label><input type="number" name="parkingPrice" value="220"></div>
          <div class="field"><label class="field-label">新案區間下限／上限（萬）</label>
            <div style="display:flex;gap:6px;"><input type="number" name="newLo" value="55"><input type="number" name="newHi" value="72"></div>
          </div>
          <div class="field"><label class="field-label">中古區間下限／上限（萬）</label>
            <div style="display:flex;gap:6px;"><input type="number" name="oldLo" value="42"><input type="number" name="oldHi" value="56"></div>
          </div>
          <div class="field"><label class="field-label">資料來源 *</label><input type="text" name="source" required value="使用者自行查詢內政部實價登錄"></div>
          <div class="field"><label class="field-label">資料更新日期</label><input type="text" name="updatedDate" value="2026-12"></div>
          <div class="field full"><label class="field-label">區域交通、機能與建設備註</label><textarea rows="2" name="infra"></textarea></div>
        </div>
        <div style="display:flex;justify-content:flex-end;gap:8px;">
          <button type="button" class="btn" data-action="close-modal">取消</button>
          <button type="submit" class="btn btn-primary">新增並切換至此區域</button>
        </div>
      </form>
    `);

    document.getElementById('custom-region-form')?.addEventListener('submit', (ev) => {
      ev.preventDefault();
      const fd = new FormData(ev.target);
      const avg = Number(fd.get('buildingAvg')) || 40;
      const newReg = {
        id: 'custom-' + Date.now(),
        city: fd.get('city'),
        district: fd.get('district'),
        zone: fd.get('zone'),
        buildingAvg: avg,
        allTypeAvg: Math.round(avg * 0.88 * 10) / 10,
        newBuildRange: [Number(fd.get('newLo')) || avg, Number(fd.get('newHi')) || avg + 10],
        presaleAvg: Number(fd.get('newHi')) || avg + 6,
        usedRange: [Number(fd.get('oldLo')) || avg - 10, Number(fd.get('oldHi')) || avg],
        yoy1: 0, chg3y: 0, chg5y: 0, volume12m: 0, volumeYoY: 0,
        supplyNote: '使用者自建區域行情資料',
        publicRatioRange: [32, 35],
        parkingPrice: Number(fd.get('parkingPrice')) || 200,
        mgmtFeePerPing: 80,
        ageCurve: { '0-5年': Number(fd.get('newHi')) || avg, '5-10年': avg, '10-20年': Number(fd.get('oldLo')) || avg * 0.85 },
        historyYears: [2022, 2023, 2024, 2025, 2026],
        historyPrice: [avg, avg, avg, avg, avg],
        historyVolume: [0, 0, 0, 0, 0],
        infra: fd.get('infra') || '使用者自建生活圈備註',
        source: fd.get('source') || '使用者手動輸入',
        updatedDate: fd.get('updatedDate') || '2026-12',
        scope: '使用者自行輸入（歷史序列未填）'
      };
      state.customRegions.push(newReg);
      state.activeRegionId = newReg.id;
      saveState();
      closeModal();
      renderActiveView();
      showToast(`已新增並切換至 ${newReg.city}${newReg.district}・${newReg.zone}`);
    });
  }

  // ---------------------------------------------------------------------------
  // GLOBAL DELEGATED EVENT LISTENERS
  // ---------------------------------------------------------------------------
  function bindEvents() {
    // 1. Live input (range sliders, number/text inputs) -> update readouts + live outputs without losing focus!
    document.addEventListener('input', (e) => {
      const target = e.target;
      const path = target.getAttribute('data-path');
      if (!path) return;

      const val = (target.type === 'number' || target.type === 'range') ? parseFloat(target.value) : target.value;
      if ((target.type === 'number' || target.type === 'range') && isNaN(val)) return;

      setByPath(state, path, val);
      if (target.getAttribute('data-sync-appraisal') === 'true') {
        state.budget.bankAppraisal = state.budget.housePrice + state.budget.parkingPrice;
      }
      updateReadout(path, val);
      updateLiveView();
    });

    // 2. Change events (selects, checkboxes, file uploads)
    document.addEventListener('change', (e) => {
      const target = e.target;

      // Sidebar scenario quick switch
      if (target.id === 'sidebar-scenario-select' && target.value) {
        loadNamedScenario(target.value);
        return;
      }

      // Path selects
      const path = target.getAttribute('data-path');
      if (path && target.tagName === 'SELECT') {
        const raw = target.value;
        const val = (raw !== '' && !isNaN(Number(raw)) && !['A', 'B', 'none', 'husband', 'wife', 'minimal', 'standard', 'high', 'general', 'newlywed', 'child'].includes(raw) && !raw.startsWith('prop-')) ? Number(raw) : raw;
        setByPath(state, path, val);
        saveState();
        renderActiveView();
        return;
      }

      // Toggle checkboxes
      const tPath = target.getAttribute('data-toggle-path');
      if (tPath) {
        setByPath(state, tPath, !!target.checked);
        saveState();
        renderActiveView();
        return;
      }

      const action = target.getAttribute('data-action');
      if (action === 'select-region') {
        switchRegion(target.value);
      } else if (action === 'quick-reno-tier') {
        applyRenoTier(target.value);
      } else if (action === 'change-building-type') {
        applyBuildingType(target.value);
      } else if (action === 'toggle-comp-special') {
        const id = target.getAttribute('data-id');
        const c = state.valuation.comparables.find(x => x.id === id);
        if (c) { c.isSpecial = !!target.checked; saveState(); updateLiveView(); }
      } else if (action === 'toggle-prop-select') {
        const id = target.getAttribute('data-id');
        if (target.checked) {
          if (state.comparison.selectedIds.length >= 4) {
            target.checked = false;
            showToast('雷達圖與對照表最多同時選取 4 件物件');
            return;
          }
          if (!state.comparison.selectedIds.includes(id)) state.comparison.selectedIds.push(id);
        } else {
          state.comparison.selectedIds = state.comparison.selectedIds.filter(x => x !== id);
        }
        saveState();
        updateLiveView();
      } else if (action === 'import-lvr-csv') {
        const file = target.files?.[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = (ev) => {
          const parsed = HB_ENGINE.parseLvrCsv(ev.target.result, state.valuation.subject.name);
          if (!parsed.records.length) {
            showToast('未解析出有效成交紀錄，請確認 CSV 欄位格式');
            return;
          }
          if (state.valuation.demoModeActive) {
            state.valuation.comparables = [];
            state.valuation.demoModeActive = false;
          }
          state.valuation.comparables = [...parsed.records, ...state.valuation.comparables];
          saveState();
          renderActiveView();
          showToast(`成功匯入 ${parsed.records.length} 筆（${parsed.format}，略過 ${parsed.skipped} 筆非住宅/異常列）`);
        };
        reader.readAsText(file, 'utf-8');
        target.value = '';
      } else if (action === 'import-json') {
        const file = target.files?.[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = (ev) => {
          try {
            const imported = JSON.parse(ev.target.result);
            state = deepMerge(HB_DATA.createDefaultState(), imported);
            saveState();
            renderActiveView();
            showToast('已成功還原完整 JSON 備份！');
          } catch (err) {
            showToast('JSON 格式錯誤，無法匯入');
          }
        };
        reader.readAsText(file, 'utf-8');
        target.value = '';
      }
    });

    // 3. Click events
    document.addEventListener('click', (e) => {
      const navBtn = e.target.closest('[data-nav]');
      if (navBtn) {
        navigate(navBtn.getAttribute('data-nav'));
        return;
      }

      const btn = e.target.closest('[data-action]');
      if (!btn) return;
      const action = btn.getAttribute('data-action');

      switch (action) {
        case 'toggle-menu':
          document.getElementById('sidebar')?.classList.toggle('open');
          document.getElementById('sidebar-backdrop')?.classList.toggle('open');
          break;
        case 'close-menu':
          document.getElementById('sidebar')?.classList.remove('open');
          document.getElementById('sidebar-backdrop')?.classList.remove('open');
          break;
        case 'close-modal':
          closeModal();
          break;
        case 'open-report':
          navigate('settings');
          setTimeout(() => document.getElementById('settings-full-report')?.scrollIntoView({ behavior: 'smooth' }), 100);
          break;
        case 'print-report':
          if (activeView !== 'dashboard' && activeView !== 'settings') {
            navigate('settings');
            setTimeout(() => window.print(), 250);
          } else {
            window.print();
          }
          break;
        case 'sync-space-to-efficiency': {
          const sp = HB_ENGINE.computeSpace(state);
          state.efficiency.mainBuildingPing = sp.comfortableMainPing;
          state.efficiency.auxiliaryPing = sp.balconyPing;
          state.efficiency.parkingPing = sp.parkingTotalPing;
          state.efficiency.totalTitlePing = sp.targetTotalWithParkingComfort;
          state.efficiency.sharedPing = Math.round((sp.targetHouseGrossComfort - sp.comfortableExclusivePing) * 100) / 100;
          saveState();
          renderActiveView();
          showToast(`已將舒適規劃（主建 ${sp.comfortableMainPing} 坪／權狀 ${sp.targetTotalWithParkingComfort} 坪）同步至坪效分析器`);
          break;
        }
        case 'mkt-chart-mode':
          HB_VIEWS_1.setMarketChartMode(btn.getAttribute('data-mode'));
          renderActiveView();
          break;
        case 'pick-region':
          switchRegion(btn.getAttribute('data-id'));
          break;
        case 'open-add-region':
          openAddRegionModal();
          break;
        case 'download-csv-template':
          downloadCsvTemplate();
          break;
        case 'toggle-demo-comps':
          if (state.valuation.demoModeActive) {
            state.valuation.comparables = state.valuation.comparables.filter(c => !c.isDemo);
            state.valuation.demoModeActive = false;
            showToast('已清除演練用假設樣本');
          } else {
            state.valuation.comparables = HB_DATA.getDemoTrainingComparables(state.activeRegionId);
            state.valuation.demoModeActive = true;
            showToast('已載入演練假設樣本（僅供測試估價流程，非真實實登）');
          }
          saveState();
          renderActiveView();
          break;
        case 'sync-val-to-budget': {
          const s = state.valuation.subject;
          state.budget.parkingPrice = Number(s.parkingPrice) || 0;
          state.budget.housePrice = Math.max(0, (Number(s.askingTotal) || 0) - state.budget.parkingPrice);
          state.budget.bankAppraisal = Number(s.askingTotal) || 0;
          state.efficiency.totalTitlePing = Number(s.totalPing) || 40;
          state.efficiency.parkingPing = Number(s.parkingPing) || 0;
          saveState();
          showToast('已將評估物件開價與坪數同步至購屋預算與坪效器');
          break;
        }
        case 'toggle-comp-form': {
          const form = document.getElementById('comp-add-form');
          if (form) form.style.display = form.style.display === 'none' ? 'block' : 'none';
          break;
        }
        case 'save-new-comp': {
          const note = document.getElementById('nc-note')?.value || '';
          const isSpecial = ['親友', '員工', '共有人', '增建', '急買', '急賣', '法拍'].some(k => note.includes(k));
          const rec = {
            id: 'manual-' + Date.now(),
            isDemo: false,
            community: document.getElementById('nc-comm')?.value || '手動輸入社區',
            date: document.getElementById('nc-date')?.value || '2026-10',
            sameCommunity: document.getElementById('nc-same')?.value === '1',
            totalPrice: Number(document.getElementById('nc-price')?.value) || 2000,
            totalPing: Number(document.getElementById('nc-ping')?.value) || 45,
            age: Number(document.getElementById('nc-age')?.value) || 3,
            parkingPrice: Number(document.getElementById('nc-pp')?.value) || 0,
            parkingPing: Number(document.getElementById('nc-pa')?.value) || 0,
            floor: Number(document.getElementById('nc-fl')?.value) || 8,
            totalFloors: 15,
            note,
            isSpecial
          };
          state.valuation.comparables.unshift(rec);
          saveState();
          renderActiveView();
          showToast('已新增 1 筆實價登錄比對紀錄');
          break;
        }
        case 'delete-comp': {
          const id = btn.getAttribute('data-id');
          state.valuation.comparables = state.valuation.comparables.filter(x => x.id !== id);
          if (!state.valuation.comparables.some(x => x.isDemo)) state.valuation.demoModeActive = false;
          saveState();
          renderActiveView();
          break;
        }
        case 'set-budget-mode':
          state.budget.mode = btn.getAttribute('data-mode');
          saveState();
          renderActiveView();
          break;
        case 'apply-tier-budget': {
          const tot = Number(btn.getAttribute('data-total')) || 1800;
          state.budget.housePrice = Math.max(200, tot - state.budget.parkingPrice);
          state.budget.bankAppraisal = tot;
          state.budget.mode = 'A';
          saveState();
          renderActiveView();
          showToast(`已套用總價 ${tot.toLocaleString()} 萬至全站模擬`);
          break;
        }
        case 'estimate-tax-bases': {
          const totNtd = (state.budget.housePrice + state.budget.parkingPrice) * 10000;
          const bt = state.budget.buildingType;
          const houseFactor = (bt === 'presale' || bt === 'newbuild') ? 0.055 : 0.032;
          state.budget.taxBases.assessedHouseValue = Math.round((totNtd * houseFactor) / 10000) * 10000;
          state.budget.taxBases.announcedLandValue = Math.round((totNtd * 0.12) / 10000) * 10000;
          state.budget.taxBases.declaredLandValue = Math.round((totNtd * 0.038) / 10000) * 10000;
          saveState();
          renderActiveView();
          showToast('已依屋況推估參考評定現值與公告現值（簽約前請以實際稅單為準）');
          break;
        }
        case 'set-reno-mode':
          state.renovation.calcMode = btn.getAttribute('data-mode');
          saveState();
          renderActiveView();
          break;
        case 'pick-reno-tier':
          applyRenoTier(btn.getAttribute('data-tier'));
          break;
        case 'add-reno-item':
          state.renovation.items.push({ id: 'r-' + Date.now(), name: '自訂工程項目', enabled: true, budget: 50000, actual: 0, note: '' });
          saveState();
          renderActiveView();
          break;
        case 'del-reno-item':
          state.renovation.items.splice(Number(btn.getAttribute('data-idx')), 1);
          saveState();
          renderActiveView();
          break;
        case 'add-home-item': {
          const listKey = btn.getAttribute('data-list');
          state.renovation[listKey].push({
            id: listKey + '-' + Date.now(),
            name: listKey === 'furniture' ? '新增家具項目' : '新增家電設備',
            qty: 1, unitPrice: 15000, owned: false, essential: false, actual: 0, timing: '入住時'
          });
          saveState();
          renderActiveView();
          break;
        }
        case 'del-home-item': {
          const listKey = btn.getAttribute('data-list');
          state.renovation[listKey].splice(Number(btn.getAttribute('data-idx')), 1);
          saveState();
          renderActiveView();
          break;
        }
        case 'set-repay-method':
          state.budget.repaymentMethod = btn.getAttribute('data-method');
          saveState();
          renderActiveView();
          break;
        case 'reset-stress':
          state.stress.rateHike = 0;
          state.stress.incomeDropPct = 0;
          state.stress.singleEarnerOut = 'none';
          state.stress.renoOverrunPct = 0;
          state.stress.appraisalCutPct = 0;
          state.stress.investIncomeDropPct = 0;
          state.stress.homeValueDropPct = 0;
          state.stress.emergencyShock = 0;
          saveState();
          renderActiveView();
          showToast('已重置所有壓力測試條件回基準情境');
          break;
        case 'set-rate-hike':
          state.stress.rateHike = Number(btn.getAttribute('data-val'));
          saveState();
          renderActiveView();
          break;
        case 'set-opp-horizon':
          state.stress.opp.horizonYears = Number(btn.getAttribute('data-val'));
          saveState();
          renderActiveView();
          break;
        case 'open-prop-modal':
          openPropertyModal(btn.getAttribute('data-id') || '');
          break;
        case 'save-current-as-prop': {
          const res = HB_ENGINE.computeAll(state);
          const reg = res.region;
          const newProp = {
            id: 'prop-' + Date.now(),
            isTemplate: false,
            name: `${state.valuation.subject.name || reg.zone}（模擬快照）`,
            regionId: reg.id,
            city: reg.city,
            district: reg.district,
            builder: state.valuation.subject.builder || '',
            url: '',
            imageData: '',
            buildingType: state.budget.buildingType,
            age: state.valuation.subject.age || 2,
            totalPrice: res.budget.totalPriceWan,
            parkingPrice: res.budget.parkingPriceWan,
            fairHousePrice: res.valuation.sufficient ? Math.round(res.valuation.fairUnitMid * res.efficiency.houseTitlePing) : Math.round(reg.buildingAvg * res.efficiency.houseTitlePing),
            totalPing: res.efficiency.totalTitlePing,
            parkingPing: res.efficiency.parkingPing,
            mainPing: res.efficiency.mainBuildingPing,
            auxPing: res.efficiency.auxiliaryPing,
            publicRatio: res.efficiency.publicRatioPct,
            ltv: res.budget.effectiveLtvPct,
            rate: state.budget.interestRate,
            loanYears: state.budget.loanYears,
            renoBudget: Math.round(res.renovation.totalMoveInInteriorNtd / 10000),
            mgmtFeePerPing: state.ownership.mgmtFeePerPing,
            scores: { transit: 4, amenity: 4, builder: 4, resale: 4, layout: Math.round((res.efficiency.layoutScore / 20) * 10) / 10 },
            notes: `由全站模擬器一鍵收藏（${new Date().toISOString().slice(0, 10)}）`,
            pros: state.valuation.subject.pros || '',
            cons: state.valuation.subject.cons || ''
          };
          state.comparison.properties.push(newProp);
          if (state.comparison.selectedIds.length < 4) state.comparison.selectedIds.push(newProp.id);
          saveState();
          renderActiveView();
          showToast('已將當前模擬設定收藏為候選物件');
          break;
        }
        case 'clone-prop': {
          const src = state.comparison.properties.find(x => x.id === btn.getAttribute('data-id'));
          if (src) {
            const copy = JSON.parse(JSON.stringify(src));
            copy.id = 'prop-' + Date.now();
            copy.name = src.name + '（議價／情境副本）';
            state.comparison.properties.push(copy);
            saveState();
            renderActiveView();
            showToast('已複製物件副本，可點「編輯」微調出價、成數或裝潢');
          }
          break;
        }
        case 'load-prop-to-sim': {
          const p = state.comparison.properties.find(x => x.id === btn.getAttribute('data-id'));
          if (p) {
            state.budget.parkingPrice = p.parkingPrice;
            state.budget.housePrice = Math.max(0, p.totalPrice - p.parkingPrice);
            state.budget.bankAppraisal = p.totalPrice;
            state.budget.requestedLtv = p.ltv;
            state.budget.interestRate = p.rate;
            state.budget.loanYears = p.loanYears || 30;
            state.efficiency.totalTitlePing = p.totalPing;
            state.efficiency.parkingPing = p.parkingPing;
            state.efficiency.mainBuildingPing = p.mainPing;
            state.efficiency.auxiliaryPing = p.auxPing || 2.0;
            state.valuation.subject.name = p.name;
            state.valuation.subject.askingTotal = p.totalPrice;
            state.valuation.subject.parkingPrice = p.parkingPrice;
            state.valuation.subject.totalPing = p.totalPing;
            state.valuation.subject.parkingPing = p.parkingPing;
            saveState();
            navigate('dashboard');
            showToast(`已載入「${p.name}」至全站模擬器`);
          }
          break;
        }
        case 'delete-prop': {
          const id = btn.getAttribute('data-id');
          state.comparison.properties = state.comparison.properties.filter(x => x.id !== id);
          state.comparison.selectedIds = state.comparison.selectedIds.filter(x => x !== id);
          saveState();
          renderActiveView();
          break;
        }
        case 'save-scenario': {
          const name = (document.getElementById('new-scenario-name')?.value || '').trim() || ('方案 ' + new Date().toLocaleTimeString());
          state.activeScenarioName = name;
          const list = loadScenarios().filter(s => s.name !== name);
          list.unshift({ name, savedAt: new Date().toISOString().slice(0, 16).replace('T', ' '), data: JSON.parse(JSON.stringify(state)) });
          saveScenarios(list);
          saveState();
          renderActiveView();
          showToast(`已儲存購屋情境「${name}」`);
          break;
        }
        case 'load-scenario':
          loadNamedScenario(btn.getAttribute('data-name'));
          break;
        case 'delete-scenario': {
          const name = btn.getAttribute('data-name');
          const list = loadScenarios().filter(s => s.name !== name);
          saveScenarios(list);
          renderActiveView();
          showToast(`已刪除情境「${name}」`);
          break;
        }
        case 'export-json':
          triggerDownload(`home_blueprint_backup_${new Date().toISOString().slice(0, 10)}.json`, JSON.stringify(state, null, 2), 'application/json');
          showToast('已匯出完整 JSON 備份檔');
          break;
        case 'export-comp-csv':
          exportComparisonCsv();
          break;
        case 'export-furniture-csv':
          exportFurnitureCsv();
          break;
        case 'reset-all':
          if (confirm('確定要將所有參數、清單與收藏物件重設為系統預設值嗎？建議先匯出 JSON 備份。')) {
            state = HB_DATA.createDefaultState();
            saveState();
            renderActiveView();
            showToast('已重設回系統初始預設值');
          }
          break;
      }
    });
  }

  function switchRegion(regionId) {
    state.activeRegionId = regionId;
    const reg = HB_ENGINE.getActiveRegion(state);
    if (reg) {
      state.budget.parkingPrice = reg.parkingPrice || 200;
      state.ownership.mgmtFeePerPing = reg.mgmtFeePerPing || 80;
      state.valuation.subject.city = reg.city;
      state.valuation.subject.district = reg.district;
      state.valuation.subject.address = reg.zone;
    }
    saveState();
    renderActiveView();
    showToast(`已切換研究區域至 ${reg.city}${reg.district}・${reg.zone}（均價 ${reg.buildingAvg} 萬/坪）`);
  }

  function applyRenoTier(tierId) {
    const tier = HB_DATA.RENO_TIERS[tierId];
    if (!tier) return;
    state.renovation.tierId = tier.id;
    state.renovation.customPerPing = tier.perPing;
    state.renovation.designPerPing = tier.designPerPing;
    state.renovation.mgmtPct = tier.mgmtPct;
    saveState();
    renderActiveView();
    showToast(`已套用裝潢方案：${tier.name}（${tier.perPing} 萬/室內坪）`);
  }

  function applyBuildingType(typeKey) {
    const bt = HB_DATA.BUILDING_TYPES[typeKey];
    if (!bt) return;
    state.budget.buildingType = typeKey;
    state.budget.oneTimeItems.brokerFee.enabled = bt.brokerRate > 0;
    state.budget.oneTimeItems.escrowFee.enabled = bt.escrowRate > 0;
    state.budget.oneTimeItems.customChange.enabled = !!bt.needsCustomChange;
    state.space.targetPublicRatio = bt.publicRatio;
    state.renovation.conditionFactor = bt.renoFactor;
    saveState();
    renderActiveView();
    showToast(`已切換為「${bt.label}」，並同步調整仲介費／客變／公設比與屋況係數`);
  }

  function loadNamedScenario(name) {
    const found = loadScenarios().find(s => s.name === name);
    if (!found) return;
    state = deepMerge(HB_DATA.createDefaultState(), found.data);
    state.activeScenarioName = found.name;
    saveState();
    renderActiveView();
    showToast(`已切換至購屋情境「${found.name}」`);
  }

  function init() {
    bindEvents();
    renderActiveView();
    saveState();
  }

  return { init, navigate, getState: () => state };
})();

document.addEventListener('DOMContentLoaded', () => HB_APP.init());
