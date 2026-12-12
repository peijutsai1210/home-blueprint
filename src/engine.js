/* Home Blueprint — Core Financial, Real Estate, Space & Valuation Calculation Engine
 * Pure functions (no DOM dependencies) so every formula can be unit-tested in Node.js.
 */

const HB_ENGINE = (() => {
  const DATA = (typeof HB_DATA !== 'undefined') ? HB_DATA : require('./data.js');

  const clamp = (v, min, max) => Math.max(min, Math.min(max, Number(v) || 0));
  const round1 = v => Math.round((Number(v) || 0) * 10) / 10;
  const round2 = v => Math.round((Number(v) || 0) * 100) / 100;

  function getAllRegions(state) {
    return [...DATA.MARKET_REGIONS, ...(state.customRegions || [])];
  }

  function getActiveRegion(state) {
    const all = getAllRegions(state);
    return all.find(r => r.id === state.activeRegionId) || all[0];
  }

  // ---------------------------------------------------------------------------
  // 1. SPACE PLANNER ENGINE (Section 4)
  // ---------------------------------------------------------------------------
  function computeSpace(state) {
    const s = state.space;
    const region = getActiveRegion(state);
    const unitPrice = region.buildingAvg || 45;
    const a = s.areas;
    const t = s.toggles;

    const storageMultiplier = s.storageLevel === 'minimal' ? 0.7 : (s.storageLevel === 'high' ? 1.45 : 1.0);
    const storageArea = round2(a.storage * storageMultiplier);
    const bathArea = round2(s.bathrooms * a.bathPerUnit);

    // Track named bedroom/study slots vs requested room count
    let namedRoomCount = 1; // Master bedroom always counted
    if (t.doubleStudy) namedRoomCount++;
    if (t.guestRoom) namedRoomCount++;
    const extraBedrooms = Math.max(0, (Number(s.rooms) || 1) - namedRoomCount);
    const extraBedroomArea = round2(extraBedrooms * 2.8);

    const zones = [
      { key: 'living', name: '客廳', area: Number(a.living) || 0, active: true, category: 'public', color: '#34483D' },
      { key: 'dining', name: '獨立餐廳', area: Number(a.dining) || 0, active: !!t.separateDining, category: 'public', color: '#516B5C' },
      { key: 'kitchen', name: t.kitchenIsland ? '廚房（含中島）' : '廚房', area: (Number(a.kitchen) || 0) + (t.kitchenIsland ? (Number(a.islandExtra) || 0) : 0), active: true, category: 'public', color: '#728A7A' },
      { key: 'masterBed', name: '主臥室', area: Number(a.masterBed) || 0, active: true, category: 'private', color: '#8FA496' },
      { key: 'walkInCloset', name: '更衣室', area: Number(a.walkInCloset) || 0, active: !!t.walkInCloset, category: 'private', color: '#B0C0B5' },
      { key: 'doubleStudy', name: '雙人書房', area: Number(a.doubleStudy) || 0, active: !!t.doubleStudy, category: 'private', color: '#C4A77D' },
      { key: 'guestRoom', name: '客房／多功能室', area: Number(a.guestRoom) || 0, active: !!t.guestRoom, category: 'private', color: '#D4BE9B' },
      { key: 'extraBed', name: `其他次臥室（${extraBedrooms}間）`, area: extraBedroomArea, active: extraBedrooms > 0, category: 'private', color: '#DFCDAE' },
      { key: 'bath', name: `衛浴（${s.bathrooms}套）`, area: bathArea, active: s.bathrooms > 0, category: 'service', color: '#7D8B91' },
      { key: 'storage', name: '獨立收納／儲藏', area: storageArea, active: storageArea > 0, category: 'service', color: '#A59E92' },
      { key: 'fitnessYoga', name: '健身／瑜伽空間', area: Number(a.fitnessYoga) || 0, active: !!t.fitnessYoga, category: 'lifestyle', color: '#977C5B' },
      { key: 'pianoSpace', name: '鋼琴空間', area: Number(a.pianoSpace) || 0, active: !!t.pianoSpace, category: 'lifestyle', color: '#B59B78' }
    ];

    const activeZones = zones.filter(z => z.active && z.area > 0);
    const functionalNetPing = round2(activeZones.reduce((sum, z) => sum + z.area, 0));

    // Circulation + interior wall/column ratio of indoor main building
    const circPct = clamp(s.circulationWallPct, 8, 30);
    const comfortableMainPing = round2(functionalNetPing / (1 - circPct / 100));
    const circulationWallPing = round2(comfortableMainPing - functionalNetPing);

    const balconyPing = round2(t.balconyDouble ? (Number(a.balcony) || 2.2) : Math.max(1.0, (Number(a.balcony) || 2.2) * 0.55));
    const minMainPing = round2(comfortableMainPing * 0.85);
    const idealMainPing = round2(comfortableMainPing * 1.18);

    const minExclusivePing = round2(minMainPing + balconyPing * 0.9);
    const comfortableExclusivePing = round2(comfortableMainPing + balconyPing);
    const idealExclusivePing = round2(idealMainPing + balconyPing * 1.15);

    const targetPr = clamp(s.targetPublicRatio, 0, 48);
    const toGrossHouse = (excl, pr) => round2(excl / (1 - pr / 100));
    const parkingTotalPing = round2((Number(s.parkingCount) || 0) * (Number(s.parkingPing) || 9.5));

    const publicRatioTable = [10, 25, 30, 34, 36].map(pr => ({
      publicRatio: pr,
      typeHint: pr === 10 ? '傳統公寓' : pr === 25 ? '華廈' : pr === 30 ? '中古大樓' : pr === 34 ? '新成屋大樓' : '高公設新案',
      minHouseGross: toGrossHouse(minExclusivePing, pr),
      comfortHouseGross: toGrossHouse(comfortableExclusivePing, pr),
      idealHouseGross: toGrossHouse(idealExclusivePing, pr),
      comfortTotalWithParking: round2(toGrossHouse(comfortableExclusivePing, pr) + parkingTotalPing)
    }));

    const targetHouseGrossMin = toGrossHouse(minExclusivePing, targetPr);
    const targetHouseGrossComfort = toGrossHouse(comfortableExclusivePing, targetPr);
    const targetHouseGrossIdeal = toGrossHouse(idealExclusivePing, targetPr);

    // Space share breakdown (including circulation/walls & balcony)
    const totalInteriorWithCirc = comfortableMainPing;
    const distribution = [
      ...activeZones.map(z => ({
        ...z,
        sharePct: round1((z.area / totalInteriorWithCirc) * 100)
      })),
      {
        key: 'circulation',
        name: '玄關・走道・牆柱',
        area: circulationWallPing,
        active: true,
        category: 'circ',
        color: '#CFCBC1',
        sharePct: round1((circulationWallPing / totalInteriorWithCirc) * 100)
      }
    ];

    // Marginal purchase cost of adding each optional space (converted to gross title ping @ targetPublicRatio)
    const marginalItems = [
      { key: 'walkInCloset', name: '更衣室', netArea: Number(a.walkInCloset) || 2.0, enabled: !!t.walkInCloset },
      { key: 'doubleStudy', name: '雙人書房', netArea: Number(a.doubleStudy) || 3.5, enabled: !!t.doubleStudy },
      { key: 'guestRoom', name: '客房／多功能室', netArea: Number(a.guestRoom) || 3.0, enabled: !!t.guestRoom },
      { key: 'kitchenIsland', name: '中島廚房增量', netArea: Number(a.islandExtra) || 1.0, enabled: !!t.kitchenIsland },
      { key: 'separateDining', name: '獨立餐廳', netArea: Number(a.dining) || 2.5, enabled: !!t.separateDining },
      { key: 'fitnessYoga', name: '健身／瑜伽空間', netArea: Number(a.fitnessYoga) || 2.0, enabled: !!t.fitnessYoga },
      { key: 'pianoSpace', name: '鋼琴空間', netArea: Number(a.pianoSpace) || 1.2, enabled: !!t.pianoSpace },
      { key: 'extraBath', name: '增加 1 套衛浴', netArea: Number(a.bathPerUnit) || 1.5, enabled: s.bathrooms >= 2 }
    ].map(item => {
      const mainNeeded = item.netArea / (1 - circPct / 100);
      const grossNeeded = round2(mainNeeded / (1 - targetPr / 100));
      const addedCostWan = round1(grossNeeded * unitPrice);
      return { ...item, grossNeeded, addedCostWan };
    });

    return {
      activeZones,
      distribution,
      functionalNetPing,
      circulationWallPing,
      balconyPing,
      minMainPing,
      comfortableMainPing,
      idealMainPing,
      minExclusivePing,
      comfortableExclusivePing,
      idealExclusivePing,
      targetPublicRatio: targetPr,
      parkingTotalPing,
      targetHouseGrossMin,
      targetHouseGrossComfort,
      targetHouseGrossIdeal,
      targetTotalWithParkingMin: round2(targetHouseGrossMin + parkingTotalPing),
      targetTotalWithParkingComfort: round2(targetHouseGrossComfort + parkingTotalPing),
      targetTotalWithParkingIdeal: round2(targetHouseGrossIdeal + parkingTotalPing),
      publicRatioTable,
      marginalItems,
      regionUnitPrice: unitPrice
    };
  }

  // ---------------------------------------------------------------------------
  // 2. EFFICIENCY ANALYZER (Section 5)
  // ---------------------------------------------------------------------------
  function computeEfficiency(state) {
    const e = state.efficiency;
    const b = state.budget;

    const totalTitlePing = Math.max(1, Number(e.totalTitlePing) || 40);
    const parkingPing = clamp(e.parkingPing, 0, totalTitlePing - 1);
    const houseTitlePing = round2(Math.max(1, totalTitlePing - parkingPing));
    const mainBuildingPing = clamp(e.mainBuildingPing, 1, houseTitlePing);
    const auxiliaryPing = clamp(e.auxiliaryPing, 0, Math.max(0, houseTitlePing - mainBuildingPing));
    const exclusivePing = round2(mainBuildingPing + auxiliaryPing);

    // Derive shared area consistently from houseTitle - exclusive (flag if manual shared differs)
    const derivedSharedPing = round2(Math.max(0, houseTitlePing - exclusivePing));
    const inputSharedPing = Number(e.sharedPing);
    const areaDiscrepancy = round2(Math.abs(derivedSharedPing - (isNaN(inputSharedPing) ? derivedSharedPing : inputSharedPing)));
    const sharedPing = derivedSharedPing;

    const publicRatioPct = round2((sharedPing / houseTitlePing) * 100);
    const wallLossPct = clamp(e.wallColumnLossPct, 0, 25);
    // Strict rule: NEVER treat (houseTitle - shared) directly as usable interior net; exclude balcony AND wall/column loss
    const usableFurnishablePing = round2(mainBuildingPing * (1 - wallLossPct / 100));
    const usableEfficiencyPct = round1((usableFurnishablePing / houseTitlePing) * 100);
    const mainRatioPct = round1((mainBuildingPing / houseTitlePing) * 100);

    // Unit cost breakdown (STRICTLY excluding parking price & parking ping!)
    const housePriceWan = Math.max(0, Number(b.housePrice) || 0);
    const parkingPriceWan = Math.max(0, Number(b.parkingPrice) || 0);
    const totalPriceWan = housePriceWan + parkingPriceWan;

    const pricePerTitlePing = round2(housePriceWan / houseTitlePing);
    const pricePerExclusivePing = round2(housePriceWan / Math.max(1, exclusivePing));
    const pricePerMainPing = round2(housePriceWan / Math.max(1, mainBuildingPing));
    const pricePerUsablePing = round2(housePriceWan / Math.max(1, usableFurnishablePing));
    const publicAreaCostWan = round1(sharedPing * pricePerTitlePing);
    const balconyCostWan = round1(auxiliaryPing * pricePerTitlePing);

    // Layout 7-dimension weighted score (0-100)
    const sc = e.scores || {};
    const dims = [
      { key: 'corridor', label: '走道浪費控制', weight: 16, val: clamp(sc.corridor ?? 4, 1, 5) },
      { key: 'columns', label: '柱體外推與位置', weight: 14, val: clamp(sc.columns ?? 4, 1, 5) },
      { key: 'furnitureFit', label: '家具擺放尺度', weight: 18, val: clamp(sc.furnitureFit ?? 4, 1, 5) },
      { key: 'daylight', label: '採光面數與明廳', weight: 16, val: clamp(sc.daylight ?? 4, 1, 5) },
      { key: 'ventilation', label: '對流通風與開窗', weight: 12, val: clamp(sc.ventilation ?? 4, 1, 5) },
      { key: 'storageWall', label: '收納牆面充足度', weight: 12, val: clamp(sc.storageWall ?? 4, 1, 5) },
      { key: 'roomShape', label: '格局與房間方正', weight: 12, val: clamp(sc.roomShape ?? 4, 1, 5) }
    ];
    const layoutScore = round1(dims.reduce((sum, d) => sum + (d.val / 5) * d.weight, 0));

    // Combine layout quality (70%) + real public ratio efficiency (30%)
    const prScore = publicRatioPct <= 25 ? 100 : publicRatioPct <= 31 ? 88 : publicRatioPct <= 34.5 ? 76 : publicRatioPct <= 37 ? 62 : 48;
    const combinedEfficiencyScore = round1(layoutScore * 0.7 + prScore * 0.3);

    const diagnostics = [];
    if (publicRatioPct >= 35.5) diagnostics.push('公設比偏高（≥35.5%），須檢視社區是否有非必要公設或車道公設過度分攤。');
    if (mainBuildingPing / houseTitlePing < 0.57) diagnostics.push('主建物佔比偏低（<57%），建議實測家具尺寸確認房間淨寬是否足夠。');
    if (auxiliaryPing / houseTitlePing > 0.10) diagnostics.push('附屬建物（陽台/雨遮）佔比逾10%，提醒勿將陽台直接計入室內生活淨面積。');
    dims.filter(d => d.val <= 2).forEach(d => diagnostics.push(`「${d.label}」評分偏低（${d.val}/5），看屋時應列為重點扣分或裝潢補強項。`));
    if (diagnostics.length === 0) diagnostics.push('公設結構與格局各項評估均衡，建議仍以 1:50 平面圖實繪沙發、餐桌、雙人書桌與床組動線確認。');

    return {
      totalTitlePing,
      parkingPing,
      houseTitlePing,
      mainBuildingPing,
      auxiliaryPing,
      sharedPing,
      exclusivePing,
      publicRatioPct,
      wallLossPct,
      usableFurnishablePing,
      usableEfficiencyPct,
      mainRatioPct,
      areaDiscrepancy,
      housePriceWan,
      parkingPriceWan,
      totalPriceWan,
      pricePerTitlePing,
      pricePerExclusivePing,
      pricePerMainPing,
      pricePerUsablePing,
      publicAreaCostWan,
      balconyCostWan,
      dims,
      layoutScore,
      combinedEfficiencyScore,
      diagnostics
    };
  }

  // ---------------------------------------------------------------------------
  // 3. VALUATION & MOI REAL-PRICE CSV PARSER (Section 6)
  // ---------------------------------------------------------------------------
  const SPECIAL_TRADE_KEYWORDS = ['親友', '員工', '共有人', '特殊關係', '增建', '未登記', '急買', '急賣', '瑕疵', '毛胚', '法拍', '二親等', '政府機關', '合建', '拆算', '車位另計異常'];

  function parseCsvRows(text) {
    const rows = [];
    let cur = '';
    let row = [];
    let inQuotes = false;
    const clean = (text || '').replace(/^\uFEFF/, '');
    for (let i = 0; i < clean.length; i++) {
      const ch = clean[i];
      if (inQuotes) {
        if (ch === '"' && clean[i + 1] === '"') {
          cur += '"';
          i++;
        } else if (ch === '"') {
          inQuotes = false;
        } else {
          cur += ch;
        }
      } else {
        if (ch === '"') {
          inQuotes = true;
        } else if (ch === ',') {
          row.push(cur.trim());
          cur = '';
        } else if (ch === '\n' || ch === '\r') {
          if (ch === '\r' && clean[i + 1] === '\n') i++;
          row.push(cur.trim());
          if (row.some(c => c !== '')) rows.push(row);
          row = [];
          cur = '';
        } else {
          cur += ch;
        }
      }
    }
    if (cur.length > 0 || row.length > 0) {
      row.push(cur.trim());
      if (row.some(c => c !== '')) rows.push(row);
    }
    return rows;
  }

  function parseRocDate(raw) {
    if (!raw) return '2026-01';
    const s = String(raw).trim();
    if (/^\d{4}-\d{2}/.test(s)) return s.slice(0, 7);
    const digits = s.replace(/\D/g, '');
    if (digits.length === 7) {
      const y = parseInt(digits.slice(0, 3), 10) + 1911;
      const m = digits.slice(3, 5);
      return `${y}-${m}`;
    }
    if (digits.length === 5) {
      const y = parseInt(digits.slice(0, 3), 10) + 1911;
      const m = digits.slice(3, 5);
      return `${y}-${m}`;
    }
    return s.slice(0, 7);
  }

  function parseFloorNum(raw) {
    if (!raw) return 5;
    if (!isNaN(Number(raw))) return Number(raw);
    const map = { 一: 1, 二: 2, 三: 3, 四: 4, 五: 5, 六: 6, 七: 7, 八: 8, 九: 9 };
    const s = String(raw).replace(/層|樓/g, '');
    if (s.includes('十')) {
      const [a, b] = s.split('十');
      const tens = a ? (map[a] || 1) : 1;
      const ones = b ? (map[b] || 0) : 0;
      return tens * 10 + ones;
    }
    return map[s] || 5;
  }

  function parseLvrCsv(csvText, subjectCommunityName = '') {
    const rows = parseCsvRows(csvText);
    if (rows.length < 2) return { records: [], skipped: 0, format: 'unknown' };

    const headers = rows[0];
    // Official MOI LVR CSV includes English 2nd header row like "district,rps01..."
    let startIdx = 1;
    if (rows[1] && (rows[1][0] === 'district' || rows[1].some(c => /^rps\d+/i.test(c)))) {
      startIdx = 2;
    }

    const findCol = (candidates) => headers.findIndex(h => candidates.some(c => h.includes(c)));

    const isMoiOfficial = headers.some(h => h.includes('建物移轉總面積平方公尺') || h.includes('總價元'));
    const idxDistrict = findCol(['鄉鎮市區', '行政區', 'district']);
    const idxAddr = findCol(['土地位置建物門牌', '社區', '建案', 'community', '地址']);
    const idxDate = findCol(['交易年月日', '成交年月', '日期', 'date']);
    const idxFloor = findCol(['移轉層次', '樓層', 'floor']);
    const idxTotalFloor = findCol(['總樓層數', '總樓層', 'totalFloors']);
    const idxAreaSqm = findCol(['建物移轉總面積平方公尺']);
    const idxAreaPing = findCol(['權狀坪數', '總坪數', 'totalPing']);
    const idxPriceNtd = findCol(['總價元']);
    const idxPriceWan = findCol(['成交總價', '總價(萬)', 'totalPrice']);
    const idxParkSqm = findCol(['車位移轉總面積平方公尺']);
    const idxParkPing = findCol(['車位坪數', 'parkingPing']);
    const idxParkNtd = findCol(['車位總價元']);
    const idxParkWan = findCol(['車位總價', '車位價格', 'parkingPrice']);
    const idxNote = findCol(['備註', 'note']);
    const idxAge = findCol(['屋齡', 'age']);
    const idxBuildDate = findCol(['建築完成年月']);
    const idxSame = findCol(['同社區', 'sameCommunity']);
    const idxType = findCol(['建物型態', '房屋類型', 'buildingType']);

    const records = [];
    let skipped = 0;

    for (let i = startIdx; i < rows.length; i++) {
      const r = rows[i];
      if (!r || r.length < 3) { skipped++; continue; }

      let totalPing = 0;
      if (idxAreaSqm >= 0 && r[idxAreaSqm]) {
        totalPing = round2((parseFloat(r[idxAreaSqm]) || 0) * 0.3025);
      } else if (idxAreaPing >= 0) {
        totalPing = round2(parseFloat(r[idxAreaPing]) || 0);
      }

      let totalPrice = 0; // 萬元
      if (idxPriceNtd >= 0 && r[idxPriceNtd]) {
        totalPrice = round1((parseFloat(r[idxPriceNtd]) || 0) / 10000);
      } else if (idxPriceWan >= 0) {
        totalPrice = round1(parseFloat(r[idxPriceWan]) || 0);
      }

      if (totalPing < 5 || totalPrice < 100) { skipped++; continue; }

      let parkingPing = 0;
      if (idxParkSqm >= 0 && r[idxParkSqm]) {
        parkingPing = round2((parseFloat(r[idxParkSqm]) || 0) * 0.3025);
      } else if (idxParkPing >= 0) {
        parkingPing = round2(parseFloat(r[idxParkPing]) || 0);
      }

      let parkingPrice = 0;
      if (idxParkNtd >= 0 && r[idxParkNtd]) {
        parkingPrice = round1((parseFloat(r[idxParkNtd]) || 0) / 10000);
      } else if (idxParkWan >= 0) {
        parkingPrice = round1(parseFloat(r[idxParkWan]) || 0);
      }

      const dateStr = parseRocDate(idxDate >= 0 ? r[idxDate] : '');
      let age = 5;
      if (idxAge >= 0 && r[idxAge] !== '') {
        age = Math.max(0, parseFloat(r[idxAge]) || 0);
      } else if (idxBuildDate >= 0 && r[idxBuildDate]) {
        const by = parseInt(parseRocDate(r[idxBuildDate]).slice(0, 4), 10);
        if (by > 1950 && by <= 2030) age = Math.max(0, 2026 - by);
      }

      const note = idxNote >= 0 ? (r[idxNote] || '') : '';
      const isSpecial = SPECIAL_TRADE_KEYWORDS.some(kw => note.includes(kw));
      const community = idxAddr >= 0 ? (r[idxAddr] || '未命名門牌') : '未命名門牌';
      const sameCommunity = idxSame >= 0
        ? ['1', 'true', '是', 'Y', 'y'].includes(String(r[idxSame]).trim())
        : (subjectCommunityName && subjectCommunityName.length >= 2 && community.includes(subjectCommunityName));

      records.push({
        id: 'csv-' + Date.now() + '-' + i,
        isDemo: false,
        date: dateStr,
        district: idxDistrict >= 0 ? (r[idxDistrict] || '') : '',
        community,
        sameCommunity,
        buildingType: idxType >= 0 ? (r[idxType] || '住宅大樓') : '住宅大樓',
        age: round1(age),
        floor: parseFloorNum(idxFloor >= 0 ? r[idxFloor] : 6),
        totalFloors: parseFloorNum(idxTotalFloor >= 0 ? r[idxTotalFloor] : 14),
        totalPing,
        parkingPing,
        totalPrice,
        parkingPrice,
        note,
        isSpecial
      });
    }

    return {
      records,
      skipped,
      format: isMoiOfficial ? '內政部實價登錄官方 CSV' : 'Home Blueprint 標準範本 CSV'
    };
  }

  function computeValuation(state) {
    const v = state.valuation;
    const subj = v.subject;
    const region = getActiveRegion(state);

    const subjHousePing = Math.max(1, round2((Number(subj.totalPing) || 40) - (Number(subj.parkingPing) || 0)));
    const subjParkPrice = Math.max(0, Number(subj.parkingPrice) || 0);
    const subjHouseAsk = Math.max(0, (Number(subj.askingTotal) || 0) - subjParkPrice);
    const askingUnit = round2(subjHouseAsk / subjHousePing);

    const allComps = (v.comparables || []).map(c => {
      const parkP = (Number(c.parkingPrice) > 0 && Number(c.parkingPing) > 0) ? Number(c.parkingPrice) : 0;
      const parkArea = (Number(c.parkingPrice) > 0 && Number(c.parkingPing) > 0) ? Number(c.parkingPing) : 0;
      const housePing = Math.max(1, round2((Number(c.totalPing) || 0) - parkArea));
      const housePrice = Math.max(0, (Number(c.totalPrice) || 0) - parkP);
      const unitPrice = round2(housePrice / housePing);
      const parkingUnseparated = (Number(c.parkingPing) > 0 && Number(c.parkingPrice) === 0);
      return { ...c, housePing, housePrice, unitPrice, parkingUnseparated };
    });

    const validComps = allComps.filter(c => !c.isSpecial && c.unitPrice > 5 && c.unitPrice < 350);
    const specialCount = allComps.filter(c => c.isSpecial).length;
    const sampleCount = validComps.length;
    const sameComps = validComps.filter(c => c.sameCommunity);

    // Region macro reference (always transparent)
    const regionAvg = region.buildingAvg;

    // Sample sufficiency check (STRICT: < 3 valid comps -> insufficient data, NEVER force fair price!)
    if (sampleCount < 3) {
      return {
        sufficient: false,
        isDemo: !!v.demoModeActive,
        sampleCount,
        totalInputCount: allComps.length,
        specialCount,
        sameCommunityCount: sameComps.length,
        subjHousePing,
        subjHouseAsk,
        askingUnit,
        regionAvg,
        regionName: `${region.city}${region.district}・${region.zone}`,
        regionRange: region.newBuildRange,
        sampleMean: null,
        sampleMedian: null,
        sameCommunityAvg: sameComps.length ? round2(sameComps.reduce((a, c) => a + c.unitPrice, 0) / sameComps.length) : null,
        fairUnitLow: null,
        fairUnitMid: null,
        fairUnitHigh: null,
        fairTotalLow: null,
        fairTotalMid: null,
        fairTotalHigh: null,
        gapWan: null,
        gapPct: null,
        suggestedBidLow: null,
        suggestedBidHigh: null,
        potentialNegotiationWan: null,
        confidence: '資料不足',
        verdict: 'insufficient',
        verdictLabel: '實登樣本不足（無法判定合理價）',
        verdictBadge: 'badge-neutral',
        rationale: [
          `目前有效可比實價登錄樣本僅 ${sampleCount} 筆（排除特殊交易 ${specialCount} 筆），低於統計最低門檻 3 筆，依嚴謹原則不強行推估合理成交價。`,
          `區域總體行情參考：${region.city}${region.district}（${region.zone}）住宅大樓均價約 ${regionAvg} 萬/坪（來源：${region.source}，更新：${region.updatedDate}）。`,
          `目前物件拆算車位後開價單價為 ${askingUnit} 萬/坪（扣除車位 ${subjParkPrice} 萬與 ${subj.parkingPing} 坪），建議匯入內政部實價登錄 CSV 或手動登錄至少 3 筆同社區／鄰近近期成交紀錄後再進行出價判斷。`
        ],
        enrichedComps: allComps
      };
    }

    // Weighted comparable calculation
    const sortedUnits = validComps.map(c => c.unitPrice).sort((a, b) => a - b);
    const midIdx = Math.floor(sortedUnits.length / 2);
    const sampleMedian = round2(sortedUnits.length % 2 ? sortedUnits[midIdx] : (sortedUnits[midIdx - 1] + sortedUnits[midIdx]) / 2);
    const sampleMean = round2(sortedUnits.reduce((s, u) => s + u, 0) / sortedUnits.length);
    const sameCommunityAvg = sameComps.length
      ? round2(sameComps.reduce((s, c) => s + c.unitPrice, 0) / sameComps.length)
      : null;

    let weightSum = 0;
    let weightedPriceSum = 0;
    const nowYearMonth = 2026 * 12 + 12;

    validComps.forEach(c => {
      let w = c.sameCommunity ? 3.0 : 1.0;
      const ageDiff = Math.abs((Number(c.age) || 0) - (Number(subj.age) || 0));
      if (ageDiff <= 3) w *= 1.35;
      else if (ageDiff <= 8) w *= 1.05;
      else w *= 0.75;

      const pingDiffRatio = Math.abs(c.housePing - subjHousePing) / subjHousePing;
      if (pingDiffRatio <= 0.15) w *= 1.25;
      else if (pingDiffRatio <= 0.30) w *= 1.0;
      else w *= 0.8;

      const parts = String(c.date || '2026-06').split('-');
      const ym = (parseInt(parts[0], 10) || 2026) * 12 + (parseInt(parts[1], 10) || 6);
      const monthsAgo = Math.max(0, nowYearMonth - ym);
      if (monthsAgo <= 6) w *= 1.3;
      else if (monthsAgo <= 12) w *= 1.0;
      else w *= 0.7;

      if (c.parkingUnseparated) w *= 0.75;

      weightSum += w;
      weightedPriceSum += c.unitPrice * w;
    });

    const baseWeightedUnit = weightedPriceSum / Math.max(0.01, weightSum);

    // Transparent floor & decor adjustments
    const floorRatio = (Number(subj.floor) || 8) / Math.max(1, Number(subj.totalFloors) || 15);
    let floorAdjPct = 0;
    if (Number(subj.floor) === 2) floorAdjPct = -2.5;
    else if (floorRatio >= 0.75) floorAdjPct = 2.0;
    else if (floorRatio <= 0.25) floorAdjPct = -1.5;

    const decorAdjMap = { bare: -3.0, standard: 0, light: 2.0, fine: 4.5 };
    const decorAdjPct = decorAdjMap[subj.decorState] || 0;

    const totalAdjPct = floorAdjPct + decorAdjPct;
    const fairUnitMid = round2(baseWeightedUnit * (1 + totalAdjPct / 100));

    // Spread based on IQR or ±3.5%
    const p25 = sortedUnits[Math.floor(sortedUnits.length * 0.25)];
    const p75 = sortedUnits[Math.min(sortedUnits.length - 1, Math.ceil(sortedUnits.length * 0.75))];
    const halfSpread = Math.max(fairUnitMid * 0.035, (p75 - p25) * 0.4);
    const fairUnitLow = round2(fairUnitMid - halfSpread);
    const fairUnitHigh = round2(fairUnitMid + halfSpread);

    const fairTotalLow = Math.round(fairUnitLow * subjHousePing + subjParkPrice);
    const fairTotalMid = Math.round(fairUnitMid * subjHousePing + subjParkPrice);
    const fairTotalHigh = Math.round(fairUnitHigh * subjHousePing + subjParkPrice);

    const gapPct = round1(((askingUnit - fairUnitMid) / fairUnitMid) * 100);
    const gapWan = Math.round((Number(subj.askingTotal) || 0) - fairTotalMid);

    const suggestedBidLow = Math.round(fairTotalLow * 0.985);
    const suggestedBidHigh = Math.round(fairTotalMid * 1.005);
    const potentialNegotiationWan = Math.max(0, Math.round((Number(subj.askingTotal) || 0) - suggestedBidHigh));

    let verdict, verdictLabel, verdictBadge;
    if (gapPct < -8) {
      verdict = 'very_low'; verdictLabel = '明顯低於行情'; verdictBadge = 'badge-positive';
    } else if (gapPct < -3) {
      verdict = 'low'; verdictLabel = '低於行情（具議價優勢）'; verdictBadge = 'badge-positive';
    } else if (gapPct <= 5) {
      verdict = 'fair'; verdictLabel = '合理行情區間'; verdictBadge = 'badge-sage';
    } else if (gapPct <= 12) {
      verdict = 'high'; verdictLabel = '高於行情（宜積極議價）'; verdictBadge = 'badge-warning';
    } else {
      verdict = 'very_high'; verdictLabel = '明顯高於行情（溢價過高）'; verdictBadge = 'badge-danger';
    }

    const confidence = (sampleCount >= 8 && sameComps.length >= 3) ? '高'
      : (sampleCount >= 5 || sameComps.length >= 2) ? '中' : '低';

    const rationale = [
      `納入 ${sampleCount} 筆有效實登樣本（其中同社區 ${sameComps.length} 筆，已排除 ${specialCount} 筆特殊交易），去車位樣本中位數 ${sampleMedian} 萬/坪、加權基準 ${round2(baseWeightedUnit)} 萬/坪。`,
      `依樓層（${subj.floor}/${subj.totalFloors}F，調整 ${floorAdjPct >= 0 ? '+' : ''}${floorAdjPct}%）與屋況裝潢（調整 ${decorAdjPct >= 0 ? '+' : ''}${decorAdjPct}%）校正後，推估合理單價為 ${fairUnitLow}–${fairUnitHigh} 萬/坪（中值 ${fairUnitMid} 萬/坪）。`,
      `本案扣除車位 ${subjParkPrice} 萬（${subj.parkingPing} 坪）後，房屋開價單價為 ${askingUnit} 萬/坪，較合理中值${gapPct >= 0 ? '高出' : '低於'} ${Math.abs(gapPct)}%（約 ${Math.abs(gapWan)} 萬元）。`,
      `建議第一輪出價落在 ${suggestedBidLow.toLocaleString()}–${suggestedBidHigh.toLocaleString()} 萬元（潛在議價空間約 ${potentialNegotiationWan} 萬元）；分析可信度：${confidence}。`
    ];
    if (v.demoModeActive) {
      rationale.unshift('⚠ 注意：目前載入的為系統演練用假設樣本（非真實實價登錄），僅供測試模型運算，請替換為您自行匯入之內政部實登 CSV。');
    }

    return {
      sufficient: true,
      isDemo: !!v.demoModeActive,
      sampleCount,
      totalInputCount: allComps.length,
      specialCount,
      sameCommunityCount: sameComps.length,
      subjHousePing,
      subjHouseAsk,
      askingUnit,
      regionAvg,
      regionName: `${region.city}${region.district}・${region.zone}`,
      regionRange: region.newBuildRange,
      sampleMean,
      sampleMedian,
      sameCommunityAvg,
      fairUnitLow,
      fairUnitMid,
      fairUnitHigh,
      fairTotalLow,
      fairTotalMid,
      fairTotalHigh,
      gapWan,
      gapPct,
      suggestedBidLow,
      suggestedBidHigh,
      potentialNegotiationWan,
      confidence,
      verdict,
      verdictLabel,
      verdictBadge,
      rationale,
      enrichedComps: allComps
    };
  }

  // ---------------------------------------------------------------------------
  // 4. MORTGAGE AMORTIZATION ENGINE (Section 10 & 7)
  // ---------------------------------------------------------------------------
  function pmt(principal, monthlyRate, nMonths) {
    if (nMonths <= 0 || principal <= 0) return 0;
    if (monthlyRate <= 0) return principal / nMonths;
    const f = Math.pow(1 + monthlyRate, nMonths);
    return (principal * monthlyRate * f) / (f - 1);
  }

  function simulateAmortization(opts) {
    const principalNtd = Math.max(0, Number(opts.loanAmountNtd) || 0);
    const totalMonths = Math.max(12, Math.round((Number(opts.loanYears) || 30) * 12));
    const graceMonths = clamp(Math.round((Number(opts.graceYears) || 0) * 12), 0, Math.min(60, totalMonths - 12));
    const baseRate = Math.max(0, Number(opts.annualRate) || 2.312);
    const rateDelta = Number(opts.rateDelta) || 0;
    const method = opts.method || 'equal_pi'; // equal_pi | equal_principal
    const useQinganSteps = !!opts.useQinganSteps;
    const qinganCapNtd = Number(opts.qinganCapNtd) || 10000000;
    const earlyPayMonth = (Number(opts.earlyPayYear) || 0) > 0 ? Math.round(Number(opts.earlyPayYear) * 12) : 0;
    const earlyPayAmountNtd = Math.max(0, (Number(opts.earlyPayAmountWan) || 0) * 10000);
    const extraMonthlyPrincipal = Math.max(0, Number(opts.extraMonthlyPrincipal) || 0);

    function getAnnualRateAtMonth(m) {
      if (!useQinganSteps) return Math.max(0, baseRate + rateDelta);
      const yr = Math.ceil(m / 12);
      const step = DATA.MORTGAGE_POLICIES.qingan3Steps.find(st => yr >= st.yearStart && yr <= st.yearEnd);
      const qRate = (step ? step.rate : 2.275) + rateDelta;
      // Blended rate if loan exceeds Qingan 3.0 cap
      if (principalNtd <= qinganCapNtd || principalNtd === 0) return Math.max(0, qRate);
      const wQ = qinganCapNtd / principalNtd;
      return Math.max(0, qRate * wQ + (baseRate + rateDelta) * (1 - wQ));
    }

    let balance = principalNtd;
    let cumPrincipal = 0;
    let cumInterest = 0;
    let payoffMonth = totalMonths;
    let firstGracePayment = 0;
    let firstAmortPayment = 0;
    let firstMonthInterest = 0;
    let firstAmortInterest = 0;
    let firstAmortPrincipal = 0;

    const yearly = [];
    let yrPrincipal = 0;
    let yrInterest = 0;
    let yrPayment = 0;

    const amortMonthsTotal = Math.max(1, totalMonths - graceMonths);
    const fixedEqualPrincipal = principalNtd / amortMonthsTotal;
    let contractPmt = 0;
    let lastRate = null;

    for (let m = 1; m <= totalMonths; m++) {
      if (balance <= 1) {
        if (payoffMonth === totalMonths) payoffMonth = m - 1;
        break;
      }

      const annualRate = getAnnualRateAtMonth(m);
      const r = annualRate / 100 / 12;
      const interest = balance * r;
      let principalPaid = 0;

      if (m <= graceMonths) {
        principalPaid = 0;
      } else if (method === 'equal_principal') {
        principalPaid = Math.min(balance, fixedEqualPrincipal);
      } else {
        if (contractPmt === 0 || (lastRate !== null && Math.abs(annualRate - lastRate) > 1e-6)) {
          const remMonths = totalMonths - m + 1;
          contractPmt = pmt(balance, r, remMonths);
        }
        principalPaid = Math.min(balance, Math.max(0, contractPmt - interest));
      }
      lastRate = annualRate;

      // Extra monthly principal (after grace period or anytime)
      if (extraMonthlyPrincipal > 0 && balance - principalPaid > 0) {
        principalPaid = Math.min(balance, principalPaid + extraMonthlyPrincipal);
      }

      // Lump-sum early repayment
      let lumpPaid = 0;
      if (earlyPayMonth > 0 && m === earlyPayMonth && earlyPayAmountNtd > 0 && balance - principalPaid > 0) {
        lumpPaid = Math.min(balance - principalPaid, earlyPayAmountNtd);
        principalPaid += lumpPaid;
      }

      const totalPaid = interest + principalPaid;
      balance = Math.max(0, balance - principalPaid);
      cumPrincipal += principalPaid;
      cumInterest += interest;

      if (m === 1) {
        firstMonthInterest = interest;
        if (graceMonths > 0) firstGracePayment = totalPaid;
      }
      if (m === graceMonths + 1) {
        firstAmortPayment = totalPaid - lumpPaid;
        firstAmortInterest = interest;
        firstAmortPrincipal = principalPaid - lumpPaid;
      }

      yrPrincipal += principalPaid;
      yrInterest += interest;
      yrPayment += totalPaid;

      if (m % 12 === 0 || balance <= 1 || m === totalMonths) {
        const yearNum = Math.ceil(m / 12);
        yearly.push({
          year: yearNum,
          annualRate: round2(annualRate),
          principal: Math.round(yrPrincipal),
          interest: Math.round(yrInterest),
          totalPayment: Math.round(yrPayment),
          avgMonthlyPayment: Math.round(yrPayment / (m % 12 === 0 ? 12 : m % 12)),
          cumPrincipal: Math.round(cumPrincipal),
          cumInterest: Math.round(cumInterest),
          remainingBalance: Math.round(balance)
        });
        yrPrincipal = 0;
        yrInterest = 0;
        yrPayment = 0;
      }

      if (balance <= 1) {
        payoffMonth = m;
        break;
      }
    }

    if (graceMonths === 0) {
      firstGracePayment = firstAmortPayment;
    }

    const milestone = (yr) => {
      const rec = yearly.find(y => y.year === yr) || yearly[yearly.length - 1];
      if (!rec) return { year: yr, cumPrincipal: 0, cumInterest: 0, remainingBalance: 0 };
      return rec;
    };

    return {
      principalNtd,
      totalMonths,
      graceMonths,
      payoffMonth,
      payoffYearsText: `${Math.floor(payoffMonth / 12)} 年 ${payoffMonth % 12} 個月`,
      firstGracePayment: Math.round(firstGracePayment),
      firstAmortPayment: Math.round(firstAmortPayment),
      firstMonthInterest: Math.round(firstMonthInterest),
      firstAmortInterest: Math.round(firstAmortInterest),
      firstAmortPrincipal: Math.max(0, Math.round(firstAmortPayment) - Math.round(firstAmortInterest)),
      totalInterest: Math.round(cumInterest),
      totalRepaid: Math.round(cumPrincipal + cumInterest),
      yearly,
      milestones: {
        y5: milestone(5),
        y10: milestone(10),
        y20: milestone(20),
        y30: milestone(30)
      }
    };
  }

  // ---------------------------------------------------------------------------
  // 5. RENOVATION, FURNITURE & APPLIANCES ENGINE (Section 9)
  // ---------------------------------------------------------------------------
  function computeRenovation(state, eff) {
    const r = state.renovation;
    // STRICT: default construction area = actual main building interior ping (never public area or parking!)
    const interiorPing = r.useAutoInteriorPing
      ? Math.max(1, eff.mainBuildingPing)
      : Math.max(1, Number(r.customInteriorPing) || eff.mainBuildingPing);

    // Mode 1: Per-ping calculation
    const baseWorkNtd = interiorPing * (Number(r.customPerPing) || 0) * 10000 * (Number(r.conditionFactor) || 1);
    const designNtd = interiorPing * (Number(r.designPerPing) || 0) * 10000;
    const mgmtNtd = baseWorkNtd * ((Number(r.mgmtPct) || 0) / 100);
    const perPingTotalNtd = Math.round(baseWorkNtd + designNtd + mgmtNtd);

    // Mode 2: Itemized engineering calculation
    let itemizedBudgetNtd = 0;
    let itemizedEffectiveNtd = 0;
    (r.items || []).forEach(it => {
      if (!it.enabled) return;
      const bVal = Math.max(0, Number(it.budget) || 0);
      const aVal = Math.max(0, Number(it.actual) || 0);
      itemizedBudgetNtd += bVal;
      itemizedEffectiveNtd += (aVal > 0 ? aVal : bVal);
    });

    // STRICT: Mutually exclusive — NEVER double-count per_ping + itemized!
    const engineeringNtd = r.calcMode === 'itemized' ? itemizedEffectiveNtd : perPingTotalNtd;
    const contingencyNtd = Math.round(engineeringNtd * (clamp(r.contingencyPct, 0, 40) / 100));
    const totalRenoWithContingencyNtd = engineeringNtd + contingencyNtd;

    // Furniture & Appliances (deducting owned items, separating essential vs deferred)
    const calcList = (list) => {
      let totalNeeded = 0, essentialNeeded = 0, optionalNeeded = 0, ownedSaved = 0, budgetSum = 0, actualDiff = 0;
      const enriched = (list || []).map(item => {
        const qty = Math.max(0, Number(item.qty) || 0);
        const unit = Math.max(0, Number(item.unitPrice) || 0);
        const budget = qty * unit;
        const actual = Math.max(0, Number(item.actual) || 0);
        const effective = actual > 0 ? actual : budget;
        if (item.owned) {
          ownedSaved += effective;
        } else {
          totalNeeded += effective;
          budgetSum += budget;
          if (actual > 0) actualDiff += (actual - budget);
          if (item.essential) essentialNeeded += effective;
          else optionalNeeded += effective;
        }
        return { ...item, budget, effective };
      });
      return { enriched, totalNeeded, essentialNeeded, optionalNeeded, ownedSaved, budgetSum, actualDiff };
    };

    const furniture = calcList(r.furniture);
    const appliances = calcList(r.appliances);
    const movingCostNtd = Math.max(0, Number(r.movingCost) || 0);

    const furnitureApplianceTotalNtd = furniture.totalNeeded + appliances.totalNeeded;
    const essentialFurnitureApplianceNtd = furniture.essentialNeeded + appliances.essentialNeeded;
    const optionalFurnitureApplianceNtd = furniture.optionalNeeded + appliances.optionalNeeded;
    const totalMoveInInteriorNtd = totalRenoWithContingencyNtd + furnitureApplianceTotalNtd + movingCostNtd;

    return {
      calcMode: r.calcMode,
      interiorPing,
      perPingBreakdown: { baseWorkNtd: Math.round(baseWorkNtd), designNtd: Math.round(designNtd), mgmtNtd: Math.round(mgmtNtd), totalNtd: perPingTotalNtd },
      itemizedBudgetNtd: Math.round(itemizedBudgetNtd),
      itemizedEffectiveNtd: Math.round(itemizedEffectiveNtd),
      engineeringNtd,
      contingencyNtd,
      totalRenoWithContingencyNtd,
      furniture,
      appliances,
      furnitureApplianceTotalNtd,
      essentialFurnitureApplianceNtd,
      optionalFurnitureApplianceNtd,
      ownedSavedTotalNtd: furniture.ownedSaved + appliances.ownedSaved,
      movingCostNtd,
      totalMoveInInteriorNtd
    };
  }

  // ---------------------------------------------------------------------------
  // 6. ONE-TIME TRANSACTION COSTS ENGINE (Section 8)
  // ---------------------------------------------------------------------------
  function computeOneTimeCosts(state, totalPriceNtd, actualLoanNtd) {
    const tb = state.budget.taxBases;
    const items = state.budget.oneTimeItems;

    const assessedHouse = Math.max(0, Number(tb.assessedHouseValue) || 0);
    const announcedLand = Math.max(0, Number(tb.announcedLandValue) || 0);
    const declaredLand = Math.max(0, Number(tb.declaredLandValue) || 0);

    const rows = Object.keys(items).map(key => {
      const cfg = items[key];
      let amount = 0;
      let formulaHint = '';

      if (cfg.mode === 'deed_tax') {
        amount = Math.round(assessedHouse * (Number(cfg.ratePct) / 100));
        formulaHint = `房屋評定現值 ${Math.round(assessedHouse / 10000)}萬 × ${cfg.ratePct}%（僅課房屋，不含土地）`;
      } else if (cfg.mode === 'stamp_tax') {
        amount = Math.round((assessedHouse + announcedLand) * (Number(cfg.ratePct) / 100));
        formulaHint = `(房屋評定＋土地公告現值) ${(Math.round((assessedHouse + announcedLand) / 10000))}萬 × ${cfg.ratePct}%`;
      } else if (cfg.mode === 'transfer_reg') {
        amount = Math.round((assessedHouse + declaredLand) * (Number(cfg.ratePct) / 100)) + (Number(cfg.fixed) || 0);
        formulaHint = `(房屋評定＋土地申報地價) × ${cfg.ratePct}% ＋ 書狀費 ${cfg.fixed}元`;
      } else if (cfg.mode === 'mortgage_reg') {
        amount = Math.round(actualLoanNtd * 1.2 * (Number(cfg.ratePct) / 100)) + (Number(cfg.fixed) || 0);
        formulaHint = `貸款 ${Math.round(actualLoanNtd / 10000)}萬 × 1.2倍債權 × ${cfg.ratePct}% ＋ 書狀 ${cfg.fixed}元`;
      } else if (cfg.mode === 'pct_total') {
        amount = Math.round(totalPriceNtd * (Number(cfg.ratePct) / 100));
        formulaHint = `成交總價 ${Math.round(totalPriceNtd / 10000)}萬 × ${cfg.ratePct}%`;
      } else {
        amount = Math.round(Number(cfg.fixed) || 0);
        formulaHint = '固定費用（可自由修改）';
      }

      return {
        key,
        ...cfg,
        amount: cfg.enabled ? amount : 0,
        rawAmount: amount,
        formulaHint
      };
    });

    const totalOneTimeNtd = rows.reduce((sum, r) => sum + r.amount, 0);
    return { rows, totalOneTimeNtd };
  }

  // ---------------------------------------------------------------------------
  // 7. BUDGET, LOAN POLICY & REVERSE AFFORDABILITY (Sections 7 & 8)
  // ---------------------------------------------------------------------------
  function computeBudgetAndMortgage(state, eff, reno) {
    const b = state.budget;
    const region = getActiveRegion(state);
    const city = region.city || '桃園市';

    const housePriceWan = Math.max(0, Number(b.housePrice) || 0);
    const parkingPriceWan = Math.max(0, Number(b.parkingPrice) || 0);
    const totalPriceWan = round1(housePriceWan + parkingPriceWan);
    const totalPriceNtd = totalPriceWan * 10000;
    const appraisalWan = Math.max(100, Number(b.bankAppraisal) || totalPriceWan);

    // CBC Policy & Luxury Cap & Qingan 3.0 Validation
    const policyTier = DATA.MORTGAGE_POLICIES.borrowerTiers[b.borrowerTier] || DATA.MORTGAGE_POLICIES.borrowerTiers.first_general;
    const luxCap = DATA.MORTGAGE_POLICIES.luxuryThresholds[city] || DATA.MORTGAGE_POLICIES.luxuryThresholds.其他縣市;
    const isLuxury = Math.max(totalPriceWan, appraisalWan) >= luxCap;

    const qinganCap = DATA.MORTGAGE_POLICIES.qingan3PriceCap[city] || DATA.MORTGAGE_POLICIES.qingan3PriceCap.其他縣市;
    const qinganLoanCapMap = { general: 1000, newlywed: 1200, child: 1500 };
    const qinganLoanCapWan = qinganLoanCapMap[b.qinganFamilyType] || 1000;
    const isQinganSelected = b.borrowerTier === 'first_qingan3';
    const qinganEligibleByPrice = Math.max(totalPriceWan, appraisalWan) <= qinganCap;

    const policyAlerts = [];
    let policyMaxLtv = policyTier.maxLtv;
    let allowGrace = policyTier.allowGrace;
    let maxGraceYears = policyTier.maxGraceYears;

    if (isLuxury) {
      policyMaxLtv = Math.min(policyMaxLtv, DATA.MORTGAGE_POLICIES.luxuryMaxLtv);
      allowGrace = false;
      maxGraceYears = 0;
      policyAlerts.push(`觸及央行高價住宅（豪宅線）門檻：${city} ≥ ${luxCap.toLocaleString()} 萬，法定貸款成數上限為 3 成且無寬限期！`);
    }
    if (isQinganSelected && !qinganEligibleByPrice) {
      policyAlerts.push(`總價／鑑價高於青安3.0 ${city}房價上限（${qinganCap.toLocaleString()} 萬），不符青安3.0資格，將依一般首購條件推估。`);
    }
    if (!allowGrace && (Number(b.graceYears) || 0) > 0) {
      policyAlerts.push(`依目前申貸身分（${policyTier.label}），央行規定不得享有寬限期，系統已自動以 0 年寬限期計入。`);
    }

    const effectiveLtvPct = Math.min(clamp(b.requestedLtv, 10, 85), policyMaxLtv);
    if (Number(b.requestedLtv) > policyMaxLtv) {
      policyAlerts.push(`您輸入的申請成數 ${b.requestedLtv}% 超過政策上限 ${policyMaxLtv}%，系統已自動壓縮至 ${policyMaxLtv}%。`);
    }

    // Bank appraisal governs actual maximum loan!
    const loanBasisWan = Math.min(totalPriceWan, appraisalWan);
    const actualLoanWan = round1(loanBasisWan * (effectiveLtvPct / 100));
    const expectedLoanIfFullAppraisalWan = round1(totalPriceWan * (effectiveLtvPct / 100));
    const appraisalShortfallWan = round1(Math.max(0, expectedLoanIfFullAppraisalWan - actualLoanWan));
    if (appraisalShortfallWan > 0) {
      policyAlerts.push(`銀行鑑價（${appraisalWan} 萬）低於成交總價（${totalPriceWan} 萬），產生鑑價落差須額外自備現金 ${appraisalShortfallWan} 萬。`);
    }

    const actualLoanNtd = Math.round(actualLoanWan * 10000);
    const downPaymentWan = round1(totalPriceWan - actualLoanWan);
    const downPaymentNtd = Math.round(downPaymentWan * 10000);

    const effectiveGraceYears = allowGrace ? clamp(b.graceYears, 0, maxGraceYears) : 0;
    const useQinganSteps = isQinganSelected && qinganEligibleByPrice && !!b.useQinganSteps;

    // Primary amortization & baseline comparison (for early repayment savings)
    const mortgage = simulateAmortization({
      loanAmountNtd: actualLoanNtd,
      loanYears: b.loanYears,
      graceYears: effectiveGraceYears,
      annualRate: b.interestRate,
      method: b.repaymentMethod,
      useQinganSteps,
      qinganCapNtd: qinganLoanCapWan * 10000,
      earlyPayYear: b.earlyPayYear,
      earlyPayAmountWan: b.earlyPayAmount,
      extraMonthlyPrincipal: b.extraMonthlyPrincipal
    });

    const baselineMortgage = (b.earlyPayYear > 0 || b.extraMonthlyPrincipal > 0)
      ? simulateAmortization({
        loanAmountNtd: actualLoanNtd,
        loanYears: b.loanYears,
        graceYears: effectiveGraceYears,
        annualRate: b.interestRate,
        method: b.repaymentMethod,
        useQinganSteps,
        qinganCapNtd: qinganLoanCapWan * 10000,
        earlyPayYear: 0,
        earlyPayAmountWan: 0,
        extraMonthlyPrincipal: 0
      })
      : mortgage;

    const earlyRepayInterestSaved = Math.max(0, baselineMortgage.totalInterest - mortgage.totalInterest);
    const earlyRepayMonthsSaved = Math.max(0, baselineMortgage.payoffMonth - mortgage.payoffMonth);

    // Also compute alternate repayment method for side-by-side comparison
    const altMethod = b.repaymentMethod === 'equal_pi' ? 'equal_principal' : 'equal_pi';
    const altMortgage = simulateAmortization({
      loanAmountNtd: actualLoanNtd,
      loanYears: b.loanYears,
      graceYears: effectiveGraceYears,
      annualRate: b.interestRate,
      method: altMethod,
      useQinganSteps,
      qinganCapNtd: qinganLoanCapWan * 10000
    });

    // One-time costs
    const oneTime = computeOneTimeCosts(state, totalPriceNtd, actualLoanNtd);
    const totalUpfrontCashNtd = downPaymentNtd + oneTime.totalOneTimeNtd + reno.totalMoveInInteriorNtd;

    // Presale vs Existing Home Payment Timeline (Section 8 & Chart 10)
    const isPresale = b.buildingType === 'presale';
    const timeline = [];
    let cumCash = 0;
    if (isPresale) {
      const sched = b.presaleSchedule || [];
      const pctSum = sched.reduce((s, x) => s + (Number(x.pct) || 0), 0);
      const downPct = (downPaymentNtd / Math.max(1, totalPriceNtd)) * 100;
      const diffPct = round1(downPct - pctSum);
      sched.forEach((st, idx) => {
        const usePct = (idx === sched.length - 1 && Math.abs(diffPct) > 0.1) ? Math.max(0, st.pct + diffPct) : st.pct;
        const amt = Math.round(totalPriceNtd * (usePct / 100));
        cumCash += amt;
        timeline.push({
          stage: st.stage + (idx === sched.length - 1 && diffPct > 0.1 ? `（含成數/鑑價補差 ${diffPct}%）` : ''),
          timing: st.timing,
          amount: amt,
          cumCash,
          type: 'downpayment'
        });
      });
      cumCash += oneTime.totalOneTimeNtd;
      timeline.push({ stage: '交屋稅費・代書・驗屋・代收款', timing: '交屋對保前', amount: oneTime.totalOneTimeNtd, cumCash, type: 'tax' });
      timeline.push({ stage: '銀行房貸撥款（非自備現金）', timing: '過戶後撥貸', amount: actualLoanNtd, cumCash, type: 'loan' });
      cumCash += reno.totalMoveInInteriorNtd;
      timeline.push({ stage: '裝潢工程・家具家電・搬家', timing: '交屋後 2–4 個月', amount: reno.totalMoveInInteriorNtd, cumCash, type: 'reno' });
    } else {
      const signAmt = Math.round(totalPriceNtd * 0.10);
      const sealAmt = Math.round(totalPriceNtd * 0.10);
      const taxStageAmt = Math.max(0, downPaymentNtd - signAmt - sealAmt) + oneTime.totalOneTimeNtd;
      cumCash += signAmt;
      timeline.push({ stage: '簽約款（含斡旋/訂金 10%）', timing: '第 1 週', amount: signAmt, cumCash, type: 'downpayment' });
      cumCash += sealAmt;
      timeline.push({ stage: '用印款（10%）', timing: '第 2–3 週', amount: sealAmt, cumCash, type: 'downpayment' });
      cumCash += taxStageAmt;
      timeline.push({ stage: '完稅款（剩餘自備款＋全額稅費規費）', timing: '第 4–6 週', amount: taxStageAmt, cumCash, type: 'tax' });
      timeline.push({ stage: '銀行核貸撥款（交屋尾款）', timing: '第 6–8 週', amount: actualLoanNtd, cumCash, type: 'loan' });
      cumCash += reno.totalMoveInInteriorNtd;
      timeline.push({ stage: '裝潢施工・家具家電・入住', timing: '交屋後 2–4 個月', amount: reno.totalMoveInInteriorNtd, cumCash, type: 'reno' });
    }

    return {
      city,
      housePriceWan,
      parkingPriceWan,
      totalPriceWan,
      totalPriceNtd,
      appraisalWan,
      isLuxury,
      luxCap,
      isQinganSelected,
      qinganCap,
      qinganEligibleByPrice,
      qinganLoanCapWan,
      policyTier,
      policyMaxLtv,
      effectiveLtvPct,
      effectiveGraceYears,
      actualLoanWan,
      actualLoanNtd,
      appraisalShortfallWan,
      downPaymentWan,
      downPaymentNtd,
      policyAlerts,
      mortgage,
      baselineMortgage,
      altMortgage,
      earlyRepayInterestSaved,
      earlyRepayMonthsSaved,
      oneTime,
      totalUpfrontCashNtd,
      timeline,
      isPresale
    };
  }

  // ---------------------------------------------------------------------------
  // 8. OWNERSHIP COST ENGINE (Section 10)
  // ---------------------------------------------------------------------------
  function computeOwnership(state, eff, budgetRes) {
    const o = state.ownership;
    const tb = state.budget.taxBases;

    const houseTaxRate = tb.singleSelfUseHouseTax ? 0.01 : 0.012; // 囤房稅2.0：單一自住 1.0% / 一般自住 1.2%
    const calcHouseTax = Math.round((Number(tb.assessedHouseValue) || 0) * houseTaxRate);
    const calcLandTax = Math.round((Number(tb.declaredLandValue) || 0) * 0.002); // 自用住宅 2‰

    const annualHouseTax = (o.overrideHouseTax !== null && o.overrideHouseTax !== '' && !isNaN(Number(o.overrideHouseTax)))
      ? Number(o.overrideHouseTax) : calcHouseTax;
    const annualLandTax = (o.overrideLandTax !== null && o.overrideLandTax !== '' && !isNaN(Number(o.overrideLandTax)))
      ? Number(o.overrideLandTax) : calcLandTax;

    const monthlyMgmt = Math.round(eff.houseTitlePing * (Number(o.mgmtFeePerPing) || 0));
    const monthlyParkingMgmt = Math.round((Number(state.space.parkingCount) || 1) * (Number(o.parkingMgmtFee) || 0));
    const monthlyHouseTax = Math.round(annualHouseTax / 12);
    const monthlyLandTax = Math.round(annualLandTax / 12);
    const monthlyInsurance = Math.round((Number(o.annualInsurance) || 0) / 12);
    const monthlyUtilities = Math.round(Number(o.monthlyUtilities) || 0);
    const monthlyInternet = Math.round(Number(o.monthlyInternet) || 0);
    const monthlyPublicRepair = Math.round((Number(o.annualPublicRepair) || 0) / 12);
    const monthlyHomeMaint = Math.round((Number(o.annualHomeMaintenance) || 0) / 12);
    const monthlyAppReplace = Math.round((Number(o.annualApplianceReplace) || 0) / 12);

    const nonMortgageMonthly = monthlyMgmt + monthlyParkingMgmt + monthlyHouseTax + monthlyLandTax +
      monthlyInsurance + monthlyUtilities + monthlyInternet + monthlyPublicRepair + monthlyHomeMaint + monthlyAppReplace;

    // STRICT ACCOUNTING SEPARATION:
    // Cash outflow includes principal repayment; True holding expense EXCLUDES principal repayment (principal builds net worth!)
    const monthlyMortgageAmort = budgetRes.mortgage.firstAmortPayment;
    const monthlyMortgageGrace = budgetRes.mortgage.firstGracePayment;
    const monthlyInterestFirst = budgetRes.mortgage.firstAmortInterest;
    const monthlyPrincipalFirst = budgetRes.mortgage.firstAmortPrincipal;

    const monthlyCashOutflow = monthlyMortgageAmort + nonMortgageMonthly;
    const monthlyCashOutflowGrace = monthlyMortgageGrace + nonMortgageMonthly;
    const monthlyTrueHoldingCost = monthlyInterestFirst + nonMortgageMonthly;

    const horizonSummary = [5, 10, 20, 30].map(yr => {
      const m = budgetRes.mortgage.milestones['y' + yr] || { cumPrincipal: 0, cumInterest: 0, remainingBalance: 0 };
      const cumNonMortgage = nonMortgageMonthly * 12 * yr;
      const cumTrueHolding = m.cumInterest + cumNonMortgage;
      const cumCashOutflow = m.cumPrincipal + m.cumInterest + cumNonMortgage;
      return {
        years: yr,
        cumPrincipal: m.cumPrincipal,
        cumInterest: m.cumInterest,
        remainingBalance: m.remainingBalance,
        cumNonMortgage,
        cumTrueHolding,
        cumCashOutflow
      };
    });

    return {
      houseTaxRatePct: houseTaxRate * 100,
      annualHouseTax,
      annualLandTax,
      monthlyMgmt,
      monthlyParkingMgmt,
      monthlyHouseTax,
      monthlyLandTax,
      monthlyInsurance,
      monthlyUtilities,
      monthlyInternet,
      monthlyPublicRepair,
      monthlyHomeMaint,
      monthlyAppReplace,
      nonMortgageMonthly,
      nonMortgageAnnual: nonMortgageMonthly * 12,
      monthlyMortgageAmort,
      monthlyMortgageGrace,
      monthlyInterestFirst,
      monthlyPrincipalFirst,
      monthlyCashOutflow,
      monthlyCashOutflowGrace,
      monthlyTrueHoldingCost,
      annualCashOutflow: monthlyCashOutflow * 12,
      annualTrueHoldingCost: monthlyTrueHoldingCost * 12,
      horizonSummary
    };
  }

  // ---------------------------------------------------------------------------
  // 9. REVERSE AFFORDABILITY ENGINE (Section 7 Mode B)
  // ---------------------------------------------------------------------------
  function computeReverseBudget(state, budgetRes, reno, own) {
    const f = state.budget.finance;
    const b = state.budget;

    const monthlySalary = (Number(f.husbandMonthlyNet) || 0) + (Number(f.wifeMonthlyNet) || 0);
    const monthlyBonusAvg = (Number(f.annualBonus) || 0) / 12;
    const monthlyInvestAvg = (Number(f.annualInvestIncome) || 0) / 12;
    const monthlyEffectiveIncome = Math.round(monthlySalary + monthlyBonusAvg + monthlyInvestAvg);
    const annualEffectiveIncome = monthlyEffectiveIncome * 12;

    const totalLiquidAssets = (Number(f.cashAssets) || 0) + (Number(f.liquidInvestAssets) || 0);
    const emergencyReserveNtd = Math.round((Number(f.emergencyMonths) || 12) * (Number(f.monthlyLivingExpense) || 50000));
    const keepInvestNtd = Math.max(0, Number(f.keepInvestPrincipal) || 0);
    const maxWillingCash = Math.max(0, Number(f.maxCashForHome) || 0);

    // Available cash under conservative / comfort / max rules
    const maxSafeSpendableCash = Math.max(0, Math.min(maxWillingCash, totalLiquidAssets - emergencyReserveNtd - keepInvestNtd));
    const maxStretchSpendableCash = Math.max(0, Math.min(Math.max(maxWillingCash, totalLiquidAssets - emergencyReserveNtd), totalLiquidAssets - emergencyReserveNtd));

    // Invert monthly payment to loan principal (for equal P+I over loanYears @ interestRate)
    const r = (Number(b.interestRate) || 2.312) / 100 / 12;
    const n = Math.max(12, (Number(b.loanYears) || 30) * 12);
    const annuityFactor = r > 0 ? (r * Math.pow(1 + r, n)) / (Math.pow(1 + r, n) - 1) : (1 / n);
    const ltv = clamp(budgetRes.effectiveLtvPct, 30, 80) / 100;
    const variableTxRate = (b.oneTimeItems.brokerFee.enabled ? (Number(b.oneTimeItems.brokerFee.ratePct) || 0) / 100 : 0) + 0.008; // broker + ~0.8% est legal/tax
    const fixedInteriorNtd = reno.totalMoveInInteriorNtd;

    function solveTier(label, ratioPct, cashBudgetNtd, respectHousingCap) {
      let maxHousingBudget = monthlyEffectiveIncome * (ratioPct / 100) - (Number(f.existingMonthlyDebt) || 0);
      if (respectHousingCap && Number(f.maxMonthlyHousingCap) > 0) {
        maxHousingBudget = Math.min(maxHousingBudget, Number(f.maxMonthlyHousingCap));
      }
      const availForMortgage = Math.max(0, maxHousingBudget - own.nonMortgageMonthly);
      const maxLoanByCashflow = availForMortgage / annuityFactor;
      const maxPriceByCashflowNtd = maxLoanByCashflow / ltv;

      // Upfront cash must cover (1 - ltv + variableTxRate) * Price + fixedInteriorNtd
      const cashAfterInterior = Math.max(0, cashBudgetNtd - fixedInteriorNtd);
      const maxPriceByCashNtd = cashAfterInterior / Math.max(0.15, (1 - ltv + variableTxRate));

      const finalPriceNtd = Math.max(0, Math.min(maxPriceByCashflowNtd, maxPriceByCashNtd));
      const bottleneck = maxPriceByCashNtd < maxPriceByCashflowNtd ? '自備款現金受限' : '每月收支比受限';
      const totalPriceWan = Math.round(finalPriceNtd / 10000);
      const loanWan = Math.round(totalPriceWan * ltv);
      const estUpfrontNtd = Math.round(finalPriceNtd * (1 - ltv + variableTxRate) + fixedInteriorNtd);
      const estMonthlyPmt = Math.round(loanWan * 10000 * annuityFactor);
      const remainingLiquidNtd = Math.max(0, totalLiquidAssets - estUpfrontNtd);

      return {
        label,
        ratioPct,
        totalPriceWan,
        maxPriceByCashflowWan: Math.round(maxPriceByCashflowNtd / 10000),
        maxPriceByCashWan: Math.round(maxPriceByCashNtd / 10000),
        bottleneck,
        loanWan,
        estUpfrontWan: Math.round(estUpfrontNtd / 10000),
        estMonthlyPmt,
        remainingLiquidWan: Math.round(remainingLiquidNtd / 10000)
      };
    }

    const conservative = solveTier('保守購屋預算', clamp(f.conservativeRatio, 15, 50), maxSafeSpendableCash * 0.85, true);
    const comfort = solveTier('舒適購屋預算', clamp(f.comfortRatio, 20, 55), maxSafeSpendableCash, true);
    const maxTier = solveTier('最高可承受預算', clamp(f.maxRatio, 25, 65), maxStretchSpendableCash, false);

    // Remaining assets & monthly disposable income under CURRENT simulated property (Mode A)
    const remainingLiquidAfterPurchaseNtd = totalLiquidAssets - budgetRes.totalUpfrontCashNtd;
    const monthlyTravelAvg = Math.round((Number(f.annualTravelBudget) || 0) / 12);
    const monthlyDisposableAfterAll = Math.round(
      monthlyEffectiveIncome
      - (Number(f.monthlyLivingExpense) || 0)
      - (Number(f.existingMonthlyDebt) || 0)
      - own.monthlyCashOutflow
      - monthlyTravelAvg
      - (Number(f.monthlyInvestGoal) || 0)
    );
    const monthlyDisposableBeforeInvest = monthlyDisposableAfterAll + (Number(f.monthlyInvestGoal) || 0);
    const housingToIncomePct = round1((own.monthlyCashOutflow / Math.max(1, monthlyEffectiveIncome)) * 100);
    const mortgageToIncomePct = round1((own.monthlyMortgageAmort / Math.max(1, monthlyEffectiveIncome)) * 100);

    // Regional affordable ping table (for Comfort budget, deducting regional parking price)
    const regionalBuyPower = getAllRegions(state).slice(0, 12).map(reg => {
      const houseBudgetComfort = Math.max(0, comfort.totalPriceWan - (reg.parkingPrice || 200));
      const houseBudgetMax = Math.max(0, maxTier.totalPriceWan - (reg.parkingPrice || 200));
      const pr = ((reg.publicRatioRange ? (reg.publicRatioRange[0] + reg.publicRatioRange[1]) / 2 : 34)) / 100;
      const comfortGrossPing = round1(houseBudgetComfort / Math.max(10, reg.buildingAvg));
      const comfortInteriorPing = round1(comfortGrossPing * (1 - pr));
      const maxGrossPing = round1(houseBudgetMax / Math.max(10, reg.buildingAvg));
      return {
        id: reg.id,
        name: `${reg.city}${reg.district}・${reg.zone}`,
        unitPrice: reg.buildingAvg,
        parkingPrice: reg.parkingPrice || 200,
        comfortGrossPing,
        comfortInteriorPing,
        maxGrossPing
      };
    });

    // Max acceptable unit price for different gross house pings (under Comfort budget)
    const targetPings = [28, 32, 36, 40, 44, 48];
    const parkRef = Number(b.parkingPrice) || 220;
    const maxUnitByPing = targetPings.map(p => ({
      housePing: p,
      estInteriorPing: round1(p * (1 - state.space.targetPublicRatio / 100)),
      conservativeUnit: round1(Math.max(0, conservative.totalPriceWan - parkRef) / p),
      comfortUnit: round1(Math.max(0, comfort.totalPriceWan - parkRef) / p),
      maxUnit: round1(Math.max(0, maxTier.totalPriceWan - parkRef) / p)
    }));

    return {
      monthlySalary,
      monthlyEffectiveIncome,
      annualEffectiveIncome,
      totalLiquidAssets,
      emergencyReserveNtd,
      keepInvestNtd,
      maxSafeSpendableCash,
      conservative,
      comfort,
      maxTier,
      remainingLiquidAfterPurchaseNtd,
      monthlyTravelAvg,
      monthlyDisposableAfterAll,
      monthlyDisposableBeforeInvest,
      housingToIncomePct,
      mortgageToIncomePct,
      regionalBuyPower,
      maxUnitByPing
    };
  }

  // ---------------------------------------------------------------------------
  // 10. FINANCIAL HEALTH, STRESS TEST & OPPORTUNITY COST (Section 11)
  // ---------------------------------------------------------------------------
  function computeStressAndHealth(state, budgetRes, reno, own, rev) {
    const st = state.stress;
    const f = state.budget.finance;
    const b = state.budget;

    // 1. Stressed monthly income
    let baseMonthlySalary = (Number(f.husbandMonthlyNet) || 0) + (Number(f.wifeMonthlyNet) || 0);
    if (st.singleEarnerOut === 'husband') baseMonthlySalary = Number(f.wifeMonthlyNet) || 0;
    else if (st.singleEarnerOut === 'wife') baseMonthlySalary = Number(f.husbandMonthlyNet) || 0;

    const stressedSalary = baseMonthlySalary * (1 - clamp(st.incomeDropPct, 0, 70) / 100);
    const stressedBonusAvg = ((Number(f.annualBonus) || 0) / 12) * (1 - clamp(st.incomeDropPct, 0, 70) / 100);
    const stressedInvestAvg = ((Number(f.annualInvestIncome) || 0) / 12) * (1 - clamp(st.investIncomeDropPct, 0, 100) / 100);
    const stressedMonthlyIncome = Math.round(stressedSalary + stressedBonusAvg + stressedInvestAvg);

    // 2. Stressed upfront cash (reno overrun + appraisal cut + emergency shock)
    const renoOverrunNtd = Math.round(reno.engineeringNtd * (clamp(st.renoOverrunPct, 0, 50) / 100));
    const appraisalCutNtd = Math.round(budgetRes.totalPriceNtd * (clamp(st.appraisalCutPct, 0, 30) / 100) * (budgetRes.effectiveLtvPct / 100));
    const emergencyShockNtd = Math.max(0, Number(st.emergencyShock) || 0);

    const stressedLoanNtd = Math.max(0, budgetRes.actualLoanNtd - appraisalCutNtd);
    const stressedUpfrontCashNtd = budgetRes.totalUpfrontCashNtd + renoOverrunNtd + appraisalCutNtd + emergencyShockNtd;
    const stressedRemainingCashNtd = rev.totalLiquidAssets - stressedUpfrontCashNtd;

    // 3. Stressed mortgage payment (rate hike)
    const stressedMortgage = simulateAmortization({
      loanAmountNtd: stressedLoanNtd,
      loanYears: b.loanYears,
      graceYears: 0, // stress test evaluates post-grace full amortization pressure
      annualRate: b.interestRate,
      rateDelta: Number(st.rateHike) || 0,
      method: b.repaymentMethod
    });
    const stressedMonthlyHousing = stressedMortgage.firstAmortPayment + own.nonMortgageMonthly;
    const stressedEssentialBurn = (Number(f.monthlyLivingExpense) || 0) + (Number(f.existingMonthlyDebt) || 0) + stressedMonthlyHousing;
    const stressedFullLifestyleBurn = stressedEssentialBurn + rev.monthlyTravelAvg + (Number(f.monthlyInvestGoal) || 0);

    const stressedEssentialSurplus = stressedMonthlyIncome - stressedEssentialBurn;
    const stressedFullSurplus = stressedMonthlyIncome - stressedFullLifestyleBurn;

    // Cash runway calculation
    // If monthly essential surplus < 0, how many months can remaining liquid assets sustain the deficit?
    // If singleEarnerOut is set, also show burn over that outage + absolute survival months if zero income.
    let runwayMonths;
    if (stressedRemainingCashNtd <= 0) {
      runwayMonths = 0;
    } else if (stressedEssentialSurplus < 0) {
      runwayMonths = round1(stressedRemainingCashNtd / Math.abs(stressedEssentialSurplus));
    } else {
      // Cashflow positive under stress — report full-burn survival months if ALL income stopped
      runwayMonths = round1(stressedRemainingCashNtd / Math.max(1, stressedEssentialBurn));
    }
    const zeroIncomeRunwayMonths = stressedRemainingCashNtd > 0
      ? round1(stressedRemainingCashNtd / Math.max(1, stressedEssentialBurn)) : 0;

    // Home equity under price drop
    const stressedHomeValueNtd = Math.round(budgetRes.totalPriceNtd * (1 - clamp(st.homeValueDropPct, 0, 40) / 100));
    const stressedHomeEquityNtd = stressedHomeValueNtd - stressedLoanNtd;
    const isUnderwater = stressedHomeEquityNtd < 0;

    // Quality of life checks
    const canKeepLiving = stressedEssentialSurplus >= 0;
    const canKeepTravel = (stressedEssentialSurplus - rev.monthlyTravelAvg) >= 0;
    const canKeepInvest = stressedFullSurplus >= 0;
    const reserveAdequate = stressedRemainingCashNtd >= rev.emergencyReserveNtd;

    // Asset allocation Before vs After Purchase (Chart 9)
    const beforeCash = Number(f.cashAssets) || 0;
    const beforeInvest = Number(f.liquidInvestAssets) || 0;
    const spendFromCash = Math.min(beforeCash, budgetRes.totalUpfrontCashNtd);
    const spendFromInvest = Math.max(0, budgetRes.totalUpfrontCashNtd - spendFromCash);
    const afterCash = Math.max(0, beforeCash - spendFromCash);
    const afterInvest = Math.max(0, beforeInvest - spendFromInvest);
    const afterHomeValue = budgetRes.totalPriceNtd;
    const afterDebt = budgetRes.actualLoanNtd;
    const afterHomeEquity = afterHomeValue - afterDebt;

    // 30-Year Long-Term Cashflow & Wealth Trajectory (Chart 8: Base vs Stressed)
    const opp = st.opp;
    const investR = (Number(opp.investReturnRate) || 5) / 100;
    const homeAppR = (Number(opp.homeAppreciationPct) || 2) / 100;
    const rentInfR = (Number(opp.rentInflationPct) || 2) / 100;

    let buyLiquidBase = Math.max(0, rev.remainingLiquidAfterPurchaseNtd);
    let buyLiquidStress = Math.max(0, stressedRemainingCashNtd);
    let rentPortfolio = rev.totalLiquidAssets;
    let curRentMonthly = Number(opp.monthlyRent) || 28000;

    const projection30 = [];
    for (let yr = 1; yr <= 30; yr++) {
      const mRec = budgetRes.mortgage.yearly[yr - 1] || { totalPayment: 0, remainingBalance: 0 };
      const sRec = stressedMortgage.yearly[yr - 1] || { totalPayment: 0, remainingBalance: 0 };

      const annualBaseSave = (rev.monthlyEffectiveIncome - (Number(f.monthlyLivingExpense) || 0) - (Number(f.existingMonthlyDebt) || 0) - rev.monthlyTravelAvg - own.nonMortgageMonthly) * 12 - mRec.totalPayment;
      const annualStressSave = (stressedMonthlyIncome - (Number(f.monthlyLivingExpense) || 0) - (Number(f.existingMonthlyDebt) || 0) - own.nonMortgageMonthly) * 12 - sRec.totalPayment;

      buyLiquidBase = buyLiquidBase * (1 + investR * 0.7) + annualBaseSave;
      buyLiquidStress = buyLiquidStress * (1 + investR * 0.5) + annualStressSave;

      const homeValYr = budgetRes.totalPriceNtd * Math.pow(1 + homeAppR, yr);
      const buyNetWorth = Math.round(buyLiquidBase + homeValYr - mRec.remainingBalance);

      // Rent + Invest alternative: invests all saved upfront cash + annual housing difference
      const annualRentCost = curRentMonthly * 12;
      const annualRentSave = (rev.monthlyEffectiveIncome - (Number(f.monthlyLivingExpense) || 0) - (Number(f.existingMonthlyDebt) || 0) - rev.monthlyTravelAvg) * 12 - annualRentCost;
      rentPortfolio = rentPortfolio * (1 + investR) + annualRentSave;
      curRentMonthly = curRentMonthly * (1 + rentInfR);

      projection30.push({
        year: yr,
        buyLiquidBaseWan: Math.round(buyLiquidBase / 10000),
        buyLiquidStressWan: Math.round(buyLiquidStress / 10000),
        buyNetWorthWan: Math.round(buyNetWorth / 10000),
        rentNetWorthWan: Math.round(rentPortfolio / 10000),
        homeEquityWan: Math.round((homeValYr - mRec.remainingBalance) / 10000),
        annualBaseSaveWan: Math.round(annualBaseSave / 10000),
        annualStressSaveWan: Math.round(annualStressSave / 10000)
      });
    }

    const oppHorizonIdx = clamp((Number(opp.horizonYears) || 20) - 1, 0, 29);
    const oppSnapshot = projection30[oppHorizonIdx];

    // Quick rate sensitivity table (+0%, +0.5%, +1.0%, +2.0%)
    const rateSensitivity = [0, 0.5, 1.0, 2.0].map(d => {
      const sim = simulateAmortization({
        loanAmountNtd: budgetRes.actualLoanNtd,
        loanYears: b.loanYears,
        graceYears: 0,
        annualRate: b.interestRate,
        rateDelta: d,
        method: b.repaymentMethod
      });
      const monthlyHousing = sim.firstAmortPayment + own.nonMortgageMonthly;
      return {
        delta: d,
        rate: round2((Number(b.interestRate) || 2.312) + d),
        monthlyPmt: sim.firstAmortPayment,
        pmtIncrease: sim.firstAmortPayment - budgetRes.mortgage.firstAmortPayment,
        totalInterestWan: Math.round(sim.totalInterest / 10000),
        housingRatioPct: round1((monthlyHousing / Math.max(1, rev.monthlyEffectiveIncome)) * 100)
      };
    });

    return {
      stressedMonthlyIncome,
      stressedMortgagePayment: stressedMortgage.firstAmortPayment,
      stressedMonthlyHousing,
      stressedEssentialSurplus,
      stressedFullSurplus,
      stressedUpfrontCashNtd,
      stressedRemainingCashNtd,
      renoOverrunNtd,
      appraisalCutNtd,
      runwayMonths,
      zeroIncomeRunwayMonths,
      stressedHomeValueNtd,
      stressedHomeEquityNtd,
      isUnderwater,
      canKeepLiving,
      canKeepTravel,
      canKeepInvest,
      reserveAdequate,
      assetAllocation: {
        before: { cash: beforeCash, invest: beforeInvest, equity: 0, debt: 0, netWorth: beforeCash + beforeInvest },
        after: { cash: afterCash, invest: afterInvest, equity: afterHomeEquity, debt: afterDebt, netWorth: afterCash + afterInvest + afterHomeEquity }
      },
      projection30,
      oppSnapshot,
      rateSensitivity
    };
  }

  // ---------------------------------------------------------------------------
  // 11. PROPERTY COMPARISON MULTI-DIMENSIONAL ENGINE (Section 12)
  // ---------------------------------------------------------------------------
  function evaluateProperty(prop, state, spaceRes, rev) {
    const housePing = Math.max(1, round2((Number(prop.totalPing) || 40) - (Number(prop.parkingPing) || 0)));
    const housePrice = Math.max(0, (Number(prop.totalPrice) || 0) - (Number(prop.parkingPrice) || 0));
    const unitPerTitle = round2(housePrice / housePing);
    const mainPing = Math.max(1, Number(prop.mainPing) || round2(housePing * (1 - (Number(prop.publicRatio) || 34) / 100) * 0.91));
    const costPerMainPing = round2(housePrice / mainPing);
    const ltv = clamp(prop.ltv || 80, 30, 80);
    const loanWan = round1(prop.totalPrice * (ltv / 100));
    const downWan = round1(prop.totalPrice - loanWan);
    const brokerWan = prop.buildingType === 'used' ? round1(prop.totalPrice * 0.015) : 0;
    const taxMiscWan = round1(prop.totalPrice * 0.009 + 12);
    const renoWan = Number(prop.renoBudget) || 0;
    const totalMoveInCashWan = round1(downWan + brokerWan + taxMiscWan + renoWan);
    const remainingAssetsWan = round1(rev.totalLiquidAssets / 10000 - totalMoveInCashWan);

    const sim = simulateAmortization({
      loanAmountNtd: loanWan * 10000,
      loanYears: prop.loanYears || 30,
      graceYears: 0,
      annualRate: prop.rate || 2.312,
      method: 'equal_pi'
    });
    const monthlyMortgage = sim.firstAmortPayment;
    const monthlyMgmt = Math.round(housePing * (prop.mgmtFeePerPing || 80) + 500);
    const monthlyHolding = sim.firstAmortInterest + monthlyMgmt + 8500; // taxes/ins/util/maint est
    const monthlyCashflow = monthlyMortgage + monthlyMgmt + 8500;
    const cashflowRatio = round1((monthlyCashflow / Math.max(1, rev.monthlyEffectiveIncome)) * 100);

    // 5 Dimension scores (0-100) with transparent formula basis
    const fairHouse = Number(prop.fairHousePrice) || housePrice;
    const priceGapPct = round1(((housePrice - fairHouse) / Math.max(1, fairHouse)) * 100);
    const priceFairnessScore = round1(clamp(82 - priceGapPct * 2.2, 20, 100));

    const spaceMatchPct = round1(Math.min(115, (mainPing / Math.max(1, spaceRes.comfortableMainPing)) * 100));
    const spaceComfortScore = round1(clamp((Math.min(spaceMatchPct, 105) / 105) * 75 + ((prop.scores?.layout || 4) / 5) * 25, 20, 100));

    const reserveTargetWan = rev.emergencyReserveNtd / 10000;
    const safetyRatioScore = clamp(100 - Math.max(0, cashflowRatio - 25) * 2.5, 15, 100);
    const safetyAssetScore = remainingAssetsWan >= reserveTargetWan * 1.5 ? 100 : remainingAssetsWan >= reserveTargetWan ? 75 : remainingAssetsWan > 0 ? 45 : 10;
    const financialSafetyScore = round1(safetyRatioScore * 0.6 + safetyAssetScore * 0.4);

    const livingQualityScore = round1((((prop.scores?.transit || 3.5) + (prop.scores?.amenity || 3.5) + (prop.scores?.layout || 3.5)) / 15) * 100);
    const ageBonus = (Number(prop.age) || 0) <= 5 ? 95 : (Number(prop.age) || 0) <= 15 ? 80 : 62;
    const assetQualityScore = round1((((prop.scores?.builder || 3.5) + (prop.scores?.resale || 3.5)) / 10) * 75 + ageBonus * 0.25);

    const w = state.comparison.weights;
    const wSum = Math.max(1, (Number(w.priceFairness) || 0) + (Number(w.spaceComfort) || 0) + (Number(w.financialSafety) || 0) + (Number(w.livingQuality) || 0) + (Number(w.assetQuality) || 0));
    const totalScore = round1(
      (priceFairnessScore * w.priceFairness +
       spaceComfortScore * w.spaceComfort +
       financialSafetyScore * w.financialSafety +
       livingQualityScore * w.livingQuality +
       assetQualityScore * w.assetQuality) / wSum
    );

    const scoreBasis = [
      `房價合理性 ${priceFairnessScore}分：不含車位價 ${housePrice}萬 vs 合理參考 ${fairHouse}萬（差 ${priceGapPct >= 0 ? '+' : ''}${priceGapPct}%）`,
      `空間舒適度 ${spaceComfortScore}分：主建物 ${mainPing}坪，達夫妻舒適需求（${spaceRes.comfortableMainPing}坪）之 ${spaceMatchPct}%`,
      `財務安全性 ${financialSafetyScore}分：月房支佔所得 ${cashflowRatio}%，買後剩餘流動資產 ${remainingAssetsWan}萬`,
      `居住品質 ${livingQualityScore}分：交通 ${prop.scores?.transit}/5・機能 ${prop.scores?.amenity}/5・格局 ${prop.scores?.layout}/5`,
      `資產品質 ${assetQualityScore}分：建商 ${prop.scores?.builder}/5・轉售 ${prop.scores?.resale}/5・屋齡 ${prop.age}年`
    ];

    return {
      ...prop,
      housePing,
      housePrice,
      unitPerTitle,
      mainPing,
      costPerMainPing,
      loanWan,
      downWan,
      totalMoveInCashWan,
      remainingAssetsWan,
      monthlyMortgage,
      monthlyHolding,
      monthlyCashflow,
      cashflowRatio,
      priceGapPct,
      spaceMatchPct,
      dimScores: {
        priceFairness: priceFairnessScore,
        spaceComfort: spaceComfortScore,
        financialSafety: financialSafetyScore,
        livingQuality: livingQualityScore,
        assetQuality: assetQualityScore
      },
      totalScore,
      scoreBasis
    };
  }

  function computeComparison(state, spaceRes, rev) {
    const evaluated = (state.comparison.properties || []).map(p => evaluateProperty(p, state, spaceRes, rev));
    const ranked = [...evaluated].sort((a, b) => b.totalScore - a.totalScore);

    // Same-property multi-scenario matrix (offer -10%, -5%, ask; and LTV/Reno variants)
    const target = evaluated.find(p => p.id === state.comparison.scenarioTargetId) || evaluated[0] || null;
    const samePropScenarios = target ? [
      { label: '積極議價（-8%）＋8成貸', totalPrice: Math.round(target.totalPrice * 0.92), ltv: target.ltv, renoBudget: target.renoBudget },
      { label: '合理議價（-4%）＋8成貸', totalPrice: Math.round(target.totalPrice * 0.96), ltv: target.ltv, renoBudget: target.renoBudget },
      { label: '目前基準開價', totalPrice: target.totalPrice, ltv: target.ltv, renoBudget: target.renoBudget },
      { label: '銀行保守核貸（7成）', totalPrice: target.totalPrice, ltv: 70, renoBudget: target.renoBudget },
      { label: '精簡裝潢（省30%）', totalPrice: target.totalPrice, ltv: target.ltv, renoBudget: Math.round(target.renoBudget * 0.7) }
    ].map(sc => {
      const ev = evaluateProperty({ ...target, totalPrice: sc.totalPrice, ltv: sc.ltv, renoBudget: sc.renoBudget }, state, spaceRes, rev);
      return { label: sc.label, ...ev };
    }) : [];

    return { evaluated, ranked, target, samePropScenarios };
  }

  // ---------------------------------------------------------------------------
  // 12. EXECUTIVE DECISION REPORT SYNTHESIZER (Section 16)
  // ---------------------------------------------------------------------------
  function computeDecisionReport(state, space, eff, val, budget, reno, own, rev, stress, comp) {
    const region = getActiveRegion(state);
    const pr = space.targetPublicRatio;
    const comfortPrice = rev.comfort.totalPriceWan;
    const conservativePrice = rev.conservative.totalPriceWan;
    const maxPrice = rev.maxTier.totalPriceWan;
    const curPrice = budget.totalPriceWan;

    // Overall risk grade
    let riskLevel = '穩健可控';
    let riskBadge = 'badge-positive';
    const riskFlags = [];

    if (rev.remainingLiquidAfterPurchaseNtd < rev.emergencyReserveNtd) {
      riskFlags.push(`買後剩餘流動資產（${Math.round(rev.remainingLiquidAfterPurchaseNtd / 10000)}萬）低於緊急預備金目標（${Math.round(rev.emergencyReserveNtd / 10000)}萬）`);
    }
    if (rev.housingToIncomePct > state.budget.finance.comfortRatio) {
      riskFlags.push(`每月房屋總支出佔所得 ${rev.housingToIncomePct}%，高於舒適門檻 ${state.budget.finance.comfortRatio}%`);
    }
    if (rev.monthlyDisposableAfterAll < 0) {
      riskFlags.push(`扣除既有生活費、旅遊與每月投資目標後，每月現金流出現缺口 ${Math.abs(rev.monthlyDisposableAfterAll).toLocaleString()} 元`);
    }
    if (budget.policyAlerts.length > 0) {
      riskFlags.push(budget.policyAlerts[0]);
    }
    if (eff.mainBuildingPing < space.minMainPing) {
      riskFlags.push(`目前模擬物件主建物（${eff.mainBuildingPing}坪）低於夫妻最低可接受室內坪數（${space.minMainPing}坪）`);
    }

    if (riskFlags.length >= 3 || rev.remainingLiquidAfterPurchaseNtd < 0 || rev.housingToIncomePct > state.budget.finance.maxRatio) {
      riskLevel = '高財務壓力（建議下修預算或拉長籌備期）';
      riskBadge = 'badge-danger';
    } else if (riskFlags.length >= 1) {
      riskLevel = '中度留意（具可調整空間）';
      riskBadge = 'badge-warning';
    }

    // Tradeoff matrix: -15% Lower Budget vs Base vs +15% Higher Budget
    const park = budget.parkingPriceWan;
    const unitRef = val.sufficient ? val.fairUnitMid : region.buildingAvg;
    const ltv = budget.effectiveLtvPct / 100;
    const r = (Number(state.budget.interestRate) || 2.312) / 100 / 12;
    const n = (Number(state.budget.loanYears) || 30) * 12;
    const makeTradeoff = (label, mult) => {
      const totWan = Math.round(curPrice * mult);
      const houseWan = Math.max(0, totWan - park);
      const grossPing = round1(houseWan / Math.max(10, unitRef));
      const mainPing = round1(grossPing * (1 - pr / 100) * 0.91);
      const loanNtd = Math.round(totWan * ltv * 10000);
      const monthlyPmt = Math.round(pmt(loanNtd, r, n));
      const estUpfrontWan = Math.round(totWan * (1 - ltv + 0.015) + reno.totalMoveInInteriorNtd / 10000);
      const remAssetsWan = Math.round(rev.totalLiquidAssets / 10000 - estUpfrontWan);
      const ratio = round1(((monthlyPmt + own.nonMortgageMonthly) / Math.max(1, rev.monthlyEffectiveIncome)) * 100);

      let impactNote = '';
      if (mult < 1) {
        impactNote = mainPing < space.comfortableMainPing
          ? `室內約減 ${round1(space.comfortableMainPing - mainPing)} 坪（可能須取捨獨立更衣室／客房或改選屋齡10–15年中古大樓換取坪效），但可多保留約 ${Math.round(remAssetsWan - rev.remainingLiquidAfterPurchaseNtd / 10000)} 萬投資資金，月付更從容。`
          : `仍能維持基本空間尺度，同時顯著提升資產緩衝與投資自由度。`;
      } else if (mult > 1) {
        impactNote = `可多換取約 ${round1(mainPing - eff.mainBuildingPing)} 坪室內空間（輕鬆容納雙人書房＋更衣室＋寬裕客餐廳或升級核心地段），但入住現金多耗約 ${Math.round(estUpfrontWan - budget.totalUpfrontCashNtd / 10000)} 萬，房支佔比升至 ${ratio}%，需留意利率上升風險。`;
      } else {
        impactNote = `目前模擬基準配置：空間達成率 ${round1((eff.mainBuildingPing / Math.max(1, space.comfortableMainPing)) * 100)}%，房支佔家庭有效月收 ${rev.housingToIncomePct}%。`;
      }
      return { label, totWan, grossPing, mainPing, monthlyPmt, estUpfrontWan, remAssetsWan, ratio, impactNote };
    };

    const tradeoffs = [
      makeTradeoff('降低預算（-15%）', 0.85),
      makeTradeoff('目前基準方案', 1.0),
      makeTradeoff('提高預算（+15%）', 1.15)
    ];

    const topProperty = comp.ranked[0] || null;

    const assumptions = [
      `市場行情基準：${region.city}${region.district}（${region.zone}）大樓均價 ${region.buildingAvg} 萬/坪（來源：${region.source}，更新：${region.updatedDate}）。`,
      `房貸參數：核貸成數 ${budget.effectiveLtvPct}%（依成交價與鑑價取低）、利率 ${state.budget.interestRate}%、年限 ${state.budget.loanYears} 年、有效寬限期 ${budget.effectiveGraceYears} 年。`,
      `稅費基礎：房屋評定現值 ${Math.round(state.budget.taxBases.assessedHouseValue / 10000)} 萬、土地公告現值 ${Math.round(state.budget.taxBases.announcedLandValue / 10000)} 萬、申報地價 ${Math.round(state.budget.taxBases.declaredLandValue / 10000)} 萬（實際金額以地方稅務局核定契稅與稅單為準）。`,
      `裝潢估算：採${reno.calcMode === 'itemized' ? '逐項報價' : '每坪單價'}模式，基準為室內施工面積 ${reno.interiorPing} 坪（不含公設與車位），含 ${state.renovation.contingencyPct}% 工程追加預備金。`,
      `不確定性提醒：央行信用管制、銀行鑑價認定、利率升息循環、家庭收入變動與未來房價漲跌皆具不確定性；機會成本模擬之投資報酬率（${state.stress.opp.investReturnRate}%）僅為假設情境，非保證收益。`
    ];

    return {
      generatedAt: new Date().toISOString().slice(0, 16).replace('T', ' '),
      regionLabel: `${region.city}${region.district}・${region.zone}`,
      recommendedMainPingRange: `${space.minMainPing} ～ ${space.comfortableMainPing} 坪（理想 ${space.idealMainPing} 坪）`,
      recommendedGrossPingRange: `${space.targetHouseGrossMin} ～ ${space.targetHouseGrossComfort} 坪（不含車位，公設比 ${pr}%）`,
      recommendedBudgetRange: `${conservativePrice.toLocaleString()} ～ ${comfortPrice.toLocaleString()} 萬（最高承受 ${maxPrice.toLocaleString()} 萬）`,
      fairUnitPriceText: val.sufficient
        ? `${val.fairUnitLow} ～ ${val.fairUnitHigh} 萬/坪（${val.sampleCount} 筆實登推估）`
        : `實登樣本不足（區域均價參考 ${region.buildingAvg} 萬/坪）`,
      upfrontCashWan: round1(budget.totalUpfrontCashNtd / 10000),
      renoAndFurnitureWan: round1(reno.totalMoveInInteriorNtd / 10000),
      monthlyHoldingNtd: own.monthlyTrueHoldingCost,
      monthlyCashOutflowNtd: own.monthlyCashOutflow,
      riskLevel,
      riskBadge,
      riskFlags,
      tradeoffs,
      topProperty,
      assumptions
    };
  }

  // ---------------------------------------------------------------------------
  // MASTER REACTIVE COMPUTE PIPELINE
  // ---------------------------------------------------------------------------
  function computeAll(state) {
    const region = getActiveRegion(state);
    const space = computeSpace(state);
    const efficiency = computeEfficiency(state);
    const valuation = computeValuation(state);
    const renovation = computeRenovation(state, efficiency);
    const budget = computeBudgetAndMortgage(state, efficiency, renovation);
    const ownership = computeOwnership(state, efficiency, budget);
    const reverse = computeReverseBudget(state, budget, renovation, ownership);
    const health = computeStressAndHealth(state, budget, renovation, ownership, reverse);
    const comparison = computeComparison(state, space, reverse);
    const report = computeDecisionReport(state, space, efficiency, valuation, budget, renovation, ownership, reverse, health, comparison);

    return {
      region,
      space,
      efficiency,
      valuation,
      renovation,
      budget,
      ownership,
      reverse,
      health,
      comparison,
      report
    };
  }

  return {
    getAllRegions,
    getActiveRegion,
    computeSpace,
    computeEfficiency,
    parseLvrCsv,
    computeValuation,
    simulateAmortization,
    computeRenovation,
    computeOneTimeCosts,
    computeBudgetAndMortgage,
    computeOwnership,
    computeReverseBudget,
    computeStressAndHealth,
    evaluateProperty,
    computeComparison,
    computeDecisionReport,
    computeAll
  };
})();

if (typeof module !== 'undefined' && module.exports) {
  module.exports = HB_ENGINE;
}
