/* Home Blueprint — Bespoke Interactive SVG Charting Library (Zero External Dependencies)
 * Supports desktop mouse hover AND mobile touch tap tooltips.
 */

const HB_CHARTS = (() => {
  const PALETTE = {
    forest: '#34483D',
    sage: '#728A7A',
    sageLight: '#A8BBA9',
    gold: '#C4A77D',
    goldLight: '#E0CFAF',
    slate: '#6C7D82',
    sand: '#D4CFC3',
    danger: '#B35647',
    positive: '#4E7A5E',
    grid: '#ECE9E1',
    text: '#303630',
    muted: '#7B837C'
  };

  let tooltipEl = null;

  function ensureTooltip() {
    if (!tooltipEl) {
      tooltipEl = document.getElementById('hb-tooltip');
      if (!tooltipEl) {
        tooltipEl = document.createElement('div');
        tooltipEl.id = 'hb-tooltip';
        tooltipEl.className = 'hb-tooltip';
        document.body.appendChild(tooltipEl);
      }
      document.addEventListener('touchstart', (e) => {
        if (!e.target.closest('[data-tip]')) hideTooltip();
      }, { passive: true });
    }
    return tooltipEl;
  }

  function showTooltip(evt, title, bodyHtml) {
    const el = ensureTooltip();
    el.innerHTML = `<div class="hb-tooltip-title">${title}</div><div>${bodyHtml}</div>`;
    el.classList.add('visible');
    const pt = evt.touches ? evt.touches[0] : evt;
    const x = pt ? pt.clientX : 120;
    const y = pt ? pt.clientY : 120;
    const w = el.offsetWidth || 220;
    const h = el.offsetHeight || 70;
    const left = Math.min(window.innerWidth - w - 12, Math.max(12, x + 14));
    const top = (y - h - 14 > 10) ? (y - h - 14) : Math.min(window.innerHeight - h - 12, y + 18);
    el.style.left = left + 'px';
    el.style.top = top + 'px';
  }

  function hideTooltip() {
    if (tooltipEl) tooltipEl.classList.remove('visible');
  }

  function bindInteractiveTips(container) {
    if (!container) return;
    const nodes = container.querySelectorAll('[data-tip]');
    nodes.forEach(node => {
      node.addEventListener('mouseenter', (e) => {
        showTooltip(e, node.getAttribute('data-tip-title') || '', node.getAttribute('data-tip') || '');
      });
      node.addEventListener('mousemove', (e) => {
        showTooltip(e, node.getAttribute('data-tip-title') || '', node.getAttribute('data-tip') || '');
      });
      node.addEventListener('mouseleave', hideTooltip);
      node.addEventListener('click', (e) => {
        showTooltip(e, node.getAttribute('data-tip-title') || '', node.getAttribute('data-tip') || '');
      });
    });
  }

  const fmtWan = (ntd) => `${(ntd / 10000).toFixed(1)} 萬`;
  const fmtNtd = (ntd) => `$${Math.round(ntd).toLocaleString()}`;

  // ---------------------------------------------------------------------------
  // CHART 1: Cash Demand Donut Chart (購屋資金需求環形圖)
  // ---------------------------------------------------------------------------
  function renderCashDonut(container, slices, centerLabel, centerVal) {
    if (!container) return;
    const total = slices.reduce((s, d) => s + Math.max(0, d.value), 0) || 1;
    const size = 240, cx = 120, cy = 120, r = 82, strokeW = 30;
    const circ = 2 * Math.PI * r;
    let offset = 0;

    const paths = slices.filter(s => s.value > 0).map(s => {
      const pct = (s.value / total) * 100;
      const len = (s.value / total) * circ;
      const dash = `${Math.max(1, len - 1.5)} ${circ}`;
      const curOffset = -offset;
      offset += len;
      return `<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${s.color}" stroke-width="${strokeW}"
        stroke-dasharray="${dash}" stroke-dashoffset="${curOffset}" transform="rotate(-90 ${cx} ${cy})"
        style="cursor:pointer;transition:opacity .15s"
        data-tip-title="${s.label}" data-tip="金額：${fmtWan(s.value)}（${fmtNtd(s.value)}）<br>佔入住總現金：${pct.toFixed(1)}%"></circle>`;
    }).join('');

    const legend = slices.map(s => {
      const pct = ((s.value / total) * 100).toFixed(1);
      return `<div class="legend-item">
        <span class="legend-swatch" style="background:${s.color}"></span>
        <span>${s.label}</span>
        <strong class="tabular" style="color:var(--secondary)">${fmtWan(s.value)}</strong>
        <span style="color:var(--text-muted)">(${pct}%)</span>
      </div>`;
    }).join('');

    container.innerHTML = `
      <div style="display:flex;align-items:center;gap:20px;flex-wrap:wrap;justify-content:center;">
        <svg viewBox="0 0 ${size} ${size}" style="width:210px;max-width:100%;flex-shrink:0;" role="img" aria-label="購屋資金需求環形圖">
          <circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${PALETTE.grid}" stroke-width="${strokeW}"></circle>
          ${paths}
          <text x="${cx}" y="${cy - 8}" text-anchor="middle" font-size="11.5" fill="${PALETTE.muted}">${centerLabel}</text>
          <text x="${cx}" y="${cy + 16}" text-anchor="middle" font-size="20" font-weight="700" fill="${PALETTE.forest}">${centerVal}</text>
        </svg>
        <div class="chart-legend" style="flex-direction:column;gap:8px;margin-top:0;min-width:190px;">${legend}</div>
      </div>
    `;
    bindInteractiveTips(container);
  }

  // ---------------------------------------------------------------------------
  // CHART 9: Before vs After Asset Allocation (買房前後資產配置比較圖)
  // ---------------------------------------------------------------------------
  function renderAssetComparison(container, alloc) {
    if (!container || !alloc) return;
    const W = 460, H = 220, padL = 62, padR = 20, padT = 22, padB = 34;
    const plotW = W - padL - padR, plotH = H - padT - padB;

    const groups = [
      {
        label: '買房前資產',
        bars: [
          { name: '現金存款', val: alloc.before.cash / 10000, color: PALETTE.sage },
          { name: '投資資產', val: alloc.before.invest / 10000, color: PALETTE.gold }
        ]
      },
      {
        label: '買房後資產',
        bars: [
          { name: '剩餘現金', val: alloc.after.cash / 10000, color: PALETTE.sage },
          { name: '保留投資', val: alloc.after.invest / 10000, color: PALETTE.gold },
          { name: '房屋淨值', val: alloc.after.equity / 10000, color: PALETTE.forest }
        ]
      },
      {
        label: '買房後負債',
        bars: [
          { name: '房貸本金負債', val: alloc.after.debt / 10000, color: PALETTE.danger }
        ]
      }
    ];

    const totals = groups.map(g => g.bars.reduce((s, b) => s + Math.max(0, b.val), 0));
    const maxVal = Math.max(500, ...totals) * 1.15;
    const yScale = v => padT + plotH - (v / maxVal) * plotH;

    let gridSvg = '';
    for (let i = 0; i <= 4; i++) {
      const v = (maxVal / 4) * i;
      const y = yScale(v);
      gridSvg += `<line x1="${padL}" y1="${y}" x2="${W - padR}" y2="${y}" stroke="${PALETTE.grid}" stroke-dasharray="${i === 0 ? '' : '3 3'}"/>
        <text x="${padL - 8}" y="${y + 4}" text-anchor="end" font-size="11" fill="${PALETTE.muted}">${Math.round(v)}萬</text>`;
    }

    const colW = plotW / groups.length;
    const barW = Math.min(68, colW * 0.52);

    let barsSvg = '';
    groups.forEach((g, gi) => {
      const cx = padL + colW * (gi + 0.5);
      const x = cx - barW / 2;
      let acc = 0;
      g.bars.forEach(b => {
        if (b.val <= 0) return;
        const yTop = yScale(acc + b.val);
        const yBot = yScale(acc);
        const h = Math.max(2, yBot - yTop);
        acc += b.val;
        barsSvg += `<rect x="${x}" y="${yTop}" width="${barW}" height="${h}" rx="3" fill="${b.color}" style="cursor:pointer"
          data-tip-title="${g.label}・${b.name}" data-tip="金額：${b.val.toFixed(1)} 萬元"></rect>`;
      });
      const totalVal = totals[gi];
      barsSvg += `<text x="${cx}" y="${yScale(totalVal) - 6}" text-anchor="middle" font-size="11.5" font-weight="700" fill="${PALETTE.text}">${Math.round(totalVal).toLocaleString()}萬</text>`;
      barsSvg += `<text x="${cx}" y="${H - 12}" text-anchor="middle" font-size="11.5" fill="${PALETTE.text}">${g.label}</text>`;
    });

    container.innerHTML = `
      <svg viewBox="0 0 ${W} ${H}" role="img" aria-label="買房前後資產配置比較圖">
        ${gridSvg}${barsSvg}
      </svg>
      <div class="chart-legend">
        <span class="legend-item"><span class="legend-swatch" style="background:${PALETTE.sage}"></span>現金存款</span>
        <span class="legend-item"><span class="legend-swatch" style="background:${PALETTE.gold}"></span>投資資產</span>
        <span class="legend-item"><span class="legend-swatch" style="background:${PALETTE.forest}"></span>房屋淨值</span>
        <span class="legend-item"><span class="legend-swatch" style="background:${PALETTE.danger}"></span>房貸負債</span>
      </div>
    `;
    bindInteractiveTips(container);
  }

  // ---------------------------------------------------------------------------
  // CHART 2: Space Area Distribution (Stacked Bar + Treemap + 2D Blueprint Schematic)
  // ---------------------------------------------------------------------------
  function renderSpaceVisuals(stackedEl, treemapEl, blueprintEl, spaceRes) {
    if (!spaceRes) return;
    const dist = spaceRes.distribution || [];
    const total = dist.reduce((s, d) => s + d.area, 0) || 1;

    // 2A. Horizontal Stacked Bar
    if (stackedEl) {
      let x = 0;
      const W = 600, H = 56;
      const shortName = (n) => n.replace(/（.*）/, '').replace(/／.*/, '').replace(/・.*/, '');
      const segs = dist.map(d => {
        const w = (d.area / total) * W;
        const rect = `<rect x="${x}" y="8" width="${Math.max(2, w - 1)}" height="30" rx="3" fill="${d.color}" style="cursor:pointer"
          data-tip-title="${d.name}" data-tip="規劃面積：${d.area.toFixed(1)} 坪<br>佔室內主建物：${d.sharePct}%"></rect>`;
        const sn = shortName(d.name);
        const lbl = w > 58 ? `<text x="${x + w / 2}" y="27" text-anchor="middle" font-size="10.5" font-weight="600" fill="${d.key === 'circulation' || d.key === 'walkInCloset' ? '#303630' : '#FFFFFF'}">${sn}</text>` : '';
        x += w;
        return rect + lbl;
      }).join('');

      const legend = dist.map(d => `<span class="legend-item">
        <span class="legend-swatch" style="background:${d.color}"></span>
        <span>${d.name} ${d.area.toFixed(1)}坪 (${d.sharePct}%)</span>
      </span>`).join('');

      stackedEl.innerHTML = `
        <svg viewBox="0 0 ${W} ${H}" role="img" aria-label="室內空間坪數堆疊圖">${segs}</svg>
        <div class="chart-legend">${legend}</div>
      `;
      bindInteractiveTips(stackedEl);
    }

    // 2B. Proportional Treemap (Simple Recursive Slice-and-Dice Treemap)
    if (treemapEl) {
      const W = 520, H = 230;
      const sorted = [...dist].sort((a, b) => b.area - a.area);
      const rects = [];
      function layout(items, x, y, w, h) {
        if (!items.length) return;
        if (items.length === 1) {
          rects.push({ item: items[0], x, y, w, h });
          return;
        }
        const sum = items.reduce((s, i) => s + i.area, 0) || 1;
        let half = 0, split = 1;
        for (let i = 0; i < items.length - 1; i++) {
          half += items[i].area;
          split = i + 1;
          if (half >= sum * 0.45) break;
        }
        const left = items.slice(0, split);
        const right = items.slice(split);
        const ratio = left.reduce((s, i) => s + i.area, 0) / sum;
        if (w >= h) {
          layout(left, x, y, w * ratio, h);
          layout(right, x + w * ratio, y, w * (1 - ratio), h);
        } else {
          layout(left, x, y, w, h * ratio);
          layout(right, x, y + h * ratio, w, h * (1 - ratio));
        }
      }
      layout(sorted, 2, 2, W - 4, H - 4);

      const cells = rects.map(r => {
        const lightBg = r.item.key === 'circulation' || r.item.key === 'walkInCloset' || r.item.key === 'extraBed';
        const txtCol = lightBg ? '#303630' : '#FFFFFF';
        const showLabel = r.w > 54 && r.h > 32;
        return `<g style="cursor:pointer" data-tip-title="${r.item.name}" data-tip="規劃面積：${r.item.area.toFixed(1)} 坪<br>室內占比：${r.item.sharePct}%">
          <rect x="${r.x + 1.5}" y="${r.y + 1.5}" width="${Math.max(2, r.w - 3)}" height="${Math.max(2, r.h - 3)}" rx="6" fill="${r.item.color}" opacity="0.93"></rect>
          ${showLabel ? `<text x="${r.x + r.w / 2}" y="${r.y + r.h / 2 - 4}" text-anchor="middle" font-size="11.5" font-weight="600" fill="${txtCol}">${r.item.name}</text>
          <text x="${r.x + r.w / 2}" y="${r.y + r.h / 2 + 12}" text-anchor="middle" font-size="11" fill="${txtCol}" opacity="0.9">${r.item.area.toFixed(1)}坪 (${r.item.sharePct}%)</text>` : ''}
        </g>`;
      }).join('');

      treemapEl.innerHTML = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="矩形空間面積圖">${cells}</svg>`;
      bindInteractiveTips(treemapEl);
    }

    // 2C. 2D Architectural Blueprint Schematic (Dynamic Proportional Floorplan Concept)
    if (blueprintEl) {
      const W = 540, H = 260;
      const zones = spaceRes.activeZones;
      const publicZones = zones.filter(z => z.category === 'public' || z.category === 'lifestyle');
      const privateZones = zones.filter(z => z.category === 'private');
      const serviceZones = zones.filter(z => z.category === 'service');

      const pubSum = publicZones.reduce((s, z) => s + z.area, 0) || 1;
      const privSum = privateZones.reduce((s, z) => s + z.area, 0) || 1;
      const svcSum = serviceZones.reduce((s, z) => s + z.area, 0) || 0.5;
      const allSum = pubSum + privSum + svcSum;

      const innerX = 24, innerY = 26, innerW = W - 92, innerH = H - 52;
      const leftW = clampRange((pubSum / allSum) * innerW, innerW * 0.36, innerW * 0.56);
      const rightW = innerW - leftW;
      const privH = clampRange((privSum / (privSum + svcSum)) * innerH, innerH * 0.58, innerH * 0.80);
      const svcH = innerH - privH;

      let roomsSvg = '';
      // Left wing: Public / Social Zone stacked vertically
      let py = innerY;
      publicZones.forEach(z => {
        const rh = (z.area / pubSum) * innerH;
        roomsSvg += blueprintRoom(innerX, py, leftW, rh, z.name, z.area, '#EEF2EF', PALETTE.forest);
        py += rh;
      });

      // Right top: Private Rooms laid out horizontally
      let rx = innerX + leftW;
      privateZones.forEach(z => {
        const rw = (z.area / privSum) * rightW;
        roomsSvg += blueprintRoom(rx, innerY, rw, privH, z.name, z.area, '#F7F3EA', '#665031');
        rx += rw;
      });

      // Right bottom: Service (Bath / Storage)
      let sx = innerX + leftW;
      serviceZones.forEach(z => {
        const sw = (z.area / svcSum) * rightW;
        roomsSvg += blueprintRoom(sx, innerY + privH, sw, svcH, z.name, z.area, '#F0F1EE', '#4D5852');
        sx += sw;
      });

      // Balcony strip on right edge (clearly separated from main building!)
      const balX = innerX + innerW + 4;
      roomsSvg += `<g data-tip-title="附屬建物・陽台" data-tip="估算面積：${spaceRes.balconyPing} 坪<br>屬附屬建物，與室內主建物分開計算">
        <rect x="${balX}" y="${innerY}" width="44" height="${innerH}" rx="4" fill="#E6ECE8" stroke="${PALETTE.sage}" stroke-width="1.5" stroke-dasharray="4 3"/>
        <text x="${balX + 22}" y="${innerY + innerH / 2 - 6}" text-anchor="middle" font-size="11" font-weight="600" fill="${PALETTE.forest}">陽台</text>
        <text x="${balX + 22}" y="${innerY + innerH / 2 + 10}" text-anchor="middle" font-size="10.5" fill="${PALETTE.muted}">${spaceRes.balconyPing}坪</text>
      </g>`;

      blueprintEl.innerHTML = `
        <svg viewBox="0 0 ${W} ${H}" role="img" aria-label="2D 空間配置示意圖">
          <rect x="8" y="8" width="${W - 16}" height="${H - 16}" rx="8" fill="#FCFBF8" stroke="#DDD8CC" stroke-width="1"/>
          <text x="24" y="20" font-size="10.5" fill="${PALETTE.muted}">概念比例配置示意（含玄關走道牆體係數 ${spaceRes.circulationWallPing} 坪｜主建物合計 ${spaceRes.comfortableMainPing} 坪）</text>
          <rect x="${innerX}" y="${innerY}" width="${innerW}" height="${innerH}" fill="none" stroke="${PALETTE.forest}" stroke-width="2.5"/>
          ${roomsSvg}
          <text x="24" y="${H - 11}" font-size="10.5" fill="${PALETTE.muted}">公領域（客餐廚）左側配置 ‧ 私領域（臥室/書房/衛浴）右側配置 ‧ 虛線區為附屬陽台</text>
        </svg>
      `;
      bindInteractiveTips(blueprintEl);
    }
  }

  function clampRange(v, min, max) { return Math.max(min, Math.min(max, v)); }

  function blueprintRoom(x, y, w, h, name, area, fill, stroke) {
    const clean = name.replace(/（.*）/, '').replace(/／.*/, '');
    const maxChars = Math.max(2, Math.floor((w - 10) / 11));
    const display = clean.length > maxChars ? clean.slice(0, maxChars) : clean;
    const showTxt = w > 38 && h > 28;
    return `<g style="cursor:pointer" data-tip-title="${name}" data-tip="規劃淨面積：${area.toFixed(1)} 坪（約 ${(area * 3.3058).toFixed(1)} m²）">
      <rect x="${x + 1}" y="${y + 1}" width="${Math.max(2, w - 2)}" height="${Math.max(2, h - 2)}" fill="${fill}" stroke="${stroke}" stroke-width="1" stroke-opacity="0.45"/>
      ${showTxt ? `<text x="${x + w / 2}" y="${y + h / 2 - 2}" text-anchor="middle" font-size="10.5" font-weight="600" fill="${stroke}">${display}</text>
      <text x="${x + w / 2}" y="${y + h / 2 + 12}" text-anchor="middle" font-size="10" fill="#687069">${area.toFixed(1)}坪</text>` : ''}
    </g>`;
  }

  // ---------------------------------------------------------------------------
  // CHART 7: Regional Price History + Volume Dual Axis & MOI Index (區域房價歷史趨勢圖)
  // ---------------------------------------------------------------------------
  function renderMarketHistory(container, region, moiData, mode = 'region') {
    if (!container) return;
    const W = 620, H = 250, padL = 52, padR = 52, padT = 24, padB = 34;
    const plotW = W - padL - padR, plotH = H - padT - padB;

    if (mode === 'moi') {
      const q = moiData.quarters;
      const cityKey = moiData.series[region.city] ? region.city : '桃園市';
      const sCity = moiData.series[cityKey];
      const sNat = moiData.series['全國'];
      const minV = Math.floor(Math.min(...sCity, ...sNat) - 5);
      const maxV = Math.ceil(Math.max(...sCity, ...sNat) + 5);
      const xPos = i => padL + (i / (q.length - 1)) * plotW;
      const yPos = v => padT + plotH - ((v - minV) / (maxV - minV)) * plotH;

      let grid = '';
      for (let i = 0; i <= 4; i++) {
        const v = minV + ((maxV - minV) / 4) * i;
        const y = yPos(v);
        grid += `<line x1="${padL}" y1="${y}" x2="${W - padR}" y2="${y}" stroke="${PALETTE.grid}"/>
          <text x="${padL - 8}" y="${y + 4}" text-anchor="end" font-size="11" fill="${PALETTE.muted}">${v.toFixed(0)}</text>`;
      }
      const makePath = arr => arr.map((v, i) => `${i === 0 ? 'M' : 'L'}${xPos(i).toFixed(1)},${yPos(v).toFixed(1)}`).join(' ');
      const dots = q.map((lbl, i) => {
        const x = xPos(i);
        const xLbl = i % 2 === 0 || i === q.length - 1 ? `<text x="${x}" y="${H - 12}" text-anchor="middle" font-size="10.5" fill="${PALETTE.muted}">${lbl}</text>` : '';
        return `${xLbl}
          <circle cx="${x}" cy="${yPos(sCity[i])}" r="4.5" fill="${PALETTE.forest}" stroke="#fff" stroke-width="1.5" style="cursor:pointer"
            data-tip-title="${lbl} 住宅價格指數（基期105年=100）" data-tip="${cityKey}：${sCity[i]}<br>全國：${sNat[i]}"/>
          <circle cx="${x}" cy="${yPos(sNat[i])}" r="3.5" fill="${PALETTE.gold}" stroke="#fff" stroke-width="1.5" style="cursor:pointer"
            data-tip-title="${lbl} 全國住宅價格指數" data-tip="全國：${sNat[i]}<br>${cityKey}：${sCity[i]}"/>`;
      }).join('');

      container.innerHTML = `
        <svg viewBox="0 0 ${W} ${H}" role="img" aria-label="內政部住宅價格指數走勢圖">
          ${grid}
          <path d="${makePath(sNat)}" fill="none" stroke="${PALETTE.gold}" stroke-width="2" stroke-dasharray="5 3"/>
          <path d="${makePath(sCity)}" fill="none" stroke="${PALETTE.forest}" stroke-width="2.6"/>
          ${dots}
        </svg>
        <div class="chart-legend">
          <span class="legend-item"><span class="legend-swatch" style="background:${PALETTE.forest}"></span>${cityKey}住宅價格指數（最新 ${sCity[sCity.length - 1]}）</span>
          <span class="legend-item"><span class="legend-swatch" style="background:${PALETTE.gold}"></span>全國住宅價格指數（最新 ${sNat[sNat.length - 1]}）</span>
          <span style="color:var(--text-muted)">資料來源：${moiData.source}（${moiData.updatedDate}）</span>
        </div>
      `;
      bindInteractiveTips(container);
      return;
    }

    // Regional 5-Year Unit Price (Line) + Volume (Bars)
    const yrs = region.historyYears || [2022, 2023, 2024, 2025, 2026];
    const prices = region.historyPrice || [35, 38, 42, 44, 45];
    const vols = region.historyVolume || [1000, 1100, 1300, 700, 600];

    const minP = Math.floor(Math.min(...prices) * 0.82);
    const maxP = Math.ceil(Math.max(...prices) * 1.12);
    const maxV = Math.max(100, ...vols) * 1.25;

    const stepX = plotW / yrs.length;
    const cx = i => padL + stepX * (i + 0.5);
    const yP = v => padT + plotH - ((v - minP) / Math.max(1, maxP - minP)) * plotH;
    const yV = v => padT + plotH - (v / maxV) * plotH;

    let grid = '';
    for (let i = 0; i <= 4; i++) {
      const vp = minP + ((maxP - minP) / 4) * i;
      const vv = (maxV / 4) * i;
      const y = yP(vp);
      grid += `<line x1="${padL}" y1="${y}" x2="${W - padR}" y2="${y}" stroke="${PALETTE.grid}"/>
        <text x="${padL - 8}" y="${y + 4}" text-anchor="end" font-size="11" fill="${PALETTE.muted}">${vp.toFixed(0)}萬</text>
        <text x="${W - padR + 8}" y="${y + 4}" text-anchor="start" font-size="10.5" fill="${PALETTE.gold}">${Math.round(vv)}戶</text>`;
    }

    const barW = Math.min(36, stepX * 0.42);
    const bars = vols.map((v, i) => {
      const y = yV(v);
      const h = Math.max(2, padT + plotH - y);
      return `<rect x="${cx(i) - barW / 2}" y="${y}" width="${barW}" height="${h}" rx="3" fill="${PALETTE.goldLight}" opacity="0.72" style="cursor:pointer"
        data-tip-title="${yrs[i]} 年・${region.zone}" data-tip="住宅大樓均價：${prices[i]} 萬/坪<br>年成交量：${v.toLocaleString()} 戶"/>`;
    }).join('');

    const pathD = prices.map((p, i) => `${i === 0 ? 'M' : 'L'}${cx(i).toFixed(1)},${yP(p).toFixed(1)}`).join(' ');
    const dots = prices.map((p, i) => `
      <circle cx="${cx(i)}" cy="${yP(p)}" r="5" fill="${PALETTE.forest}" stroke="#fff" stroke-width="2" style="cursor:pointer"
        data-tip-title="${yrs[i]} 年・${region.zone}" data-tip="大樓成交均價：${p} 萬/坪<br>成交量：${vols[i].toLocaleString()} 戶"/>
      <text x="${cx(i)}" y="${yP(p) - 10}" text-anchor="middle" font-size="11" font-weight="700" fill="${PALETTE.forest}">${p}萬</text>
      <text x="${cx(i)}" y="${H - 12}" text-anchor="middle" font-size="11.5" fill="${PALETTE.text}">${yrs[i]}</text>
    `).join('');

    container.innerHTML = `
      <svg viewBox="0 0 ${W} ${H}" role="img" aria-label="區域歷年房價與成交量趨勢圖">
        ${grid}${bars}
        <path d="${pathD}" fill="none" stroke="${PALETTE.forest}" stroke-width="2.6"/>
        ${dots}
      </svg>
      <div class="chart-legend">
        <span class="legend-item"><span class="legend-swatch" style="background:${PALETTE.forest}"></span>住宅大樓均價（萬/坪，左軸）</span>
        <span class="legend-item"><span class="legend-swatch" style="background:${PALETTE.goldLight}"></span>年成交戶數（右軸）</span>
      </div>
    `;
    bindInteractiveTips(container);
  }

  // ---------------------------------------------------------------------------
  // CHART 3: Ping vs Total Price Curve (坪數與購屋總價關係圖)
  // ---------------------------------------------------------------------------
  function renderPingPriceCurve(container, regions, rev, parkingPrice) {
    if (!container) return;
    const W = 560, H = 250, padL = 56, padR = 24, padT = 22, padB = 34;
    const plotW = W - padL - padR, plotH = H - padT - padB;

    const pings = [24, 28, 32, 36, 40, 44, 48, 52];
    const picked = regions.slice(0, 4);
    const colors = [PALETTE.forest, PALETTE.sage, PALETTE.gold, PALETTE.slate];

    const allTotals = [];
    picked.forEach(r => pings.forEach(p => allTotals.push(r.buildingAvg * p + parkingPrice)));
    allTotals.push(rev.maxTier.totalPriceWan * 1.08);
    const maxY = Math.ceil(Math.max(...allTotals) / 500) * 500;
    const minY = 500;

    const xPos = p => padL + ((p - pings[0]) / (pings[pings.length - 1] - pings[0])) * plotW;
    const yPos = v => padT + plotH - ((v - minY) / Math.max(100, maxY - minY)) * plotH;

    let grid = '';
    for (let i = 0; i <= 4; i++) {
      const v = minY + ((maxY - minY) / 4) * i;
      const y = yPos(v);
      grid += `<line x1="${padL}" y1="${y}" x2="${W - padR}" y2="${y}" stroke="${PALETTE.grid}"/>
        <text x="${padL - 8}" y="${y + 4}" text-anchor="end" font-size="10.5" fill="${PALETTE.muted}">${Math.round(v).toLocaleString()}萬</text>`;
    }
    pings.forEach(p => {
      grid += `<text x="${xPos(p)}" y="${H - 12}" text-anchor="middle" font-size="11" fill="${PALETTE.muted}">${p}坪</text>`;
    });

    // Budget horizontal threshold bands (labels placed on left where curves are lower, with crisp backdrop)
    const lines = [
      { v: rev.conservative.totalPriceWan, label: `保守 ${rev.conservative.totalPriceWan.toLocaleString()}萬`, color: PALETTE.positive },
      { v: rev.comfort.totalPriceWan, label: `舒適 ${rev.comfort.totalPriceWan.toLocaleString()}萬`, color: PALETTE.gold },
      { v: rev.maxTier.totalPriceWan, label: `上限 ${rev.maxTier.totalPriceWan.toLocaleString()}萬`, color: PALETTE.danger }
    ].filter(l => l.v >= minY && l.v <= maxY).map(l => {
      const y = yPos(l.v);
      const pillW = l.label.length * 7.8 + 10;
      return `<line x1="${padL}" y1="${y}" x2="${W - padR}" y2="${y}" stroke="${l.color}" stroke-width="1.3" stroke-dasharray="5 4"/>
        <rect x="${padL + 4}" y="${y - 14}" width="${pillW}" height="15" rx="3" fill="#FFFFFF" fill-opacity="0.9"/>
        <text x="${padL + 9}" y="${y - 3}" text-anchor="start" font-size="10.5" font-weight="600" fill="${l.color}">${l.label}</text>`;
    }).join('');

    let curves = '';
    picked.forEach((reg, ri) => {
      const col = colors[ri % colors.length];
      const d = pings.map((p, i) => `${i === 0 ? 'M' : 'L'}${xPos(p).toFixed(1)},${yPos(reg.buildingAvg * p + parkingPrice).toFixed(1)}`).join(' ');
      curves += `<path d="${d}" fill="none" stroke="${col}" stroke-width="2.2"/>`;
      pings.forEach(p => {
        const tot = Math.round(reg.buildingAvg * p + parkingPrice);
        curves += `<circle cx="${xPos(p)}" cy="${yPos(tot)}" r="3.6" fill="${col}" stroke="#fff" stroke-width="1.2" style="cursor:pointer"
          data-tip-title="${reg.zone}（${reg.buildingAvg}萬/坪）" data-tip="房屋權狀 ${p} 坪 ＋ 車位 ${parkingPrice}萬<br>預估總價：<strong>${tot.toLocaleString()} 萬</strong>"/>`;
      });
    });

    const legend = picked.map((r, ri) => `<span class="legend-item">
      <span class="legend-swatch" style="background:${colors[ri % colors.length]}"></span>${r.zone} (${r.buildingAvg}萬)
    </span>`).join('');

    container.innerHTML = `
      <svg viewBox="0 0 ${W} ${H}" role="img" aria-label="坪數與購屋總價關係圖">${grid}${lines}${curves}</svg>
      <div class="chart-legend">${legend}</div>
    `;
    bindInteractiveTips(container);
  }

  // ---------------------------------------------------------------------------
  // CHART 4: Unit Price × Ping Budget Heatmap (不同單價及坪數的預算熱力圖)
  // ---------------------------------------------------------------------------
  function renderBudgetHeatmap(container, rev, state) {
    if (!container) return;
    const unitPrices = [30, 35, 40, 45, 50, 55, 60, 70];
    const housePings = [26, 30, 34, 38, 42, 46, 50];
    const park = Number(state.budget.parkingPrice) || 220;
    const ltv = (Number(state.budget.requestedLtv) || 80) / 100;
    const r = (Number(state.budget.interestRate) || 2.312) / 100 / 12;
    const n = (Number(state.budget.loanYears) || 30) * 12;
    const pmtFactor = r > 0 ? (r * Math.pow(1 + r, n)) / (Math.pow(1 + r, n) - 1) : 1 / n;

    const cCons = rev.conservative.totalPriceWan;
    const cComf = rev.comfort.totalPriceWan;
    const cMax = rev.maxTier.totalPriceWan;

    const headCells = housePings.map(p => `<th class="num">${p} 坪</th>`).join('');
    const rowsHtml = unitPrices.map(u => {
      const cells = housePings.map(p => {
        const tot = Math.round(u * p + park);
        const down = Math.round(tot * (1 - ltv));
        const monthly = Math.round(tot * ltv * 10000 * pmtFactor);
        let cls = 'hm-over', status = '超出最高上限';
        if (tot <= cCons) { cls = 'hm-safe'; status = '保守安全區'; }
        else if (tot <= cComf) { cls = 'hm-comfort'; status = '舒適負擔區'; }
        else if (tot <= cMax) { cls = 'hm-tight'; status = '偏緊警戒區'; }
        return `<td style="padding:3px;">
          <div class="heatmap-cell ${cls}" data-tip-title="${u}萬/坪 × ${p}坪（含車位${park}萬）"
            data-tip="預估總價：<strong>${tot.toLocaleString()} 萬</strong><br>預估頭期（${Math.round((1 - ltv) * 100)}%）：${down.toLocaleString()} 萬<br>預估月房貸：$${monthly.toLocaleString()}/月<br>財務分級：${status}">
            ${tot.toLocaleString()}
          </div>
        </td>`;
      }).join('');
      return `<tr><td style="font-weight:600;white-space:nowrap;">${u} 萬/坪</td>${cells}</tr>`;
    }).join('');

    container.innerHTML = `
      <div class="table-wrap">
        <table>
          <thead><tr><th>單價 ╲ 房屋坪數</th>${headCells}</tr></thead>
          <tbody>${rowsHtml}</tbody>
        </table>
      </div>
      <div class="chart-legend">
        <span class="legend-item"><span class="legend-swatch" style="background:#E3EEE6;border:1px solid #C2D7C8"></span>保守安全（≤${cCons.toLocaleString()}萬）</span>
        <span class="legend-item"><span class="legend-swatch" style="background:#EDF3EC;border:1px solid #C9D8C8"></span>舒適可買（≤${cComf.toLocaleString()}萬）</span>
        <span class="legend-item"><span class="legend-swatch" style="background:#FBF1DD;border:1px solid #E8D2A4"></span>偏緊警戒（≤${cMax.toLocaleString()}萬）</span>
        <span class="legend-item"><span class="legend-swatch" style="background:#F8E5E1;border:1px solid #E5BCB3"></span>超出最高負擔</span>
      </div>
    `;
    bindInteractiveTips(container);
  }

  // ---------------------------------------------------------------------------
  // CHART 5: Mortgage Principal & Interest Stacked Chart (房貸本金及利息堆疊圖)
  // ---------------------------------------------------------------------------
  function renderMortgageStacked(container, mortgage) {
    if (!container || !mortgage || !mortgage.yearly.length) return;
    const W = 660, H = 260, padL = 54, padR = 54, padT = 22, padB = 34;
    const plotW = W - padL - padR, plotH = H - padT - padB;
    const yrs = mortgage.yearly;

    const maxAnnual = Math.max(100000, ...yrs.map(y => y.totalPayment)) * 1.15;
    const maxBal = Math.max(100000, mortgage.principalNtd) * 1.05;

    const stepX = plotW / yrs.length;
    const barW = Math.max(4, stepX * 0.68);
    const xPos = i => padL + stepX * (i + 0.5);
    const yPay = v => padT + plotH - (v / maxAnnual) * plotH;
    const yBal = v => padT + plotH - (v / maxBal) * plotH;

    let grid = '';
    for (let i = 0; i <= 4; i++) {
      const vp = (maxAnnual / 4) * i;
      const vb = (maxBal / 4) * i;
      const y = yPay(vp);
      grid += `<line x1="${padL}" y1="${y}" x2="${W - padR}" y2="${y}" stroke="${PALETTE.grid}"/>
        <text x="${padL - 8}" y="${y + 4}" text-anchor="end" font-size="10.5" fill="${PALETTE.muted}">${Math.round(vp / 10000)}萬/年</text>
        <text x="${W - padR + 8}" y="${y + 4}" text-anchor="start" font-size="10.5" fill="${PALETTE.gold}">${Math.round(vb / 10000)}萬</text>`;
    }

    let bars = '';
    let balPath = '';
    yrs.forEach((y, i) => {
      const cx = xPos(i);
      const yIntTop = yPay(y.interest);
      const hInt = Math.max(0, padT + plotH - yIntTop);
      const yTotTop = yPay(y.interest + y.principal);
      const hPrin = Math.max(0, yIntTop - yTotTop);

      const tip = `年繳合計：${fmtWan(y.totalPayment)}（均月付 ${fmtNtd(y.avgMonthlyPayment)}）<br>償還本金：${fmtWan(y.principal)}<br>支付利息：${fmtWan(y.interest)}（利率 ${y.annualRate}%）<br>年底剩餘本金：${fmtWan(y.remainingBalance)}`;
      bars += `<g style="cursor:pointer" data-tip-title="第 ${y.year} 年房貸攤還" data-tip="${tip}">
        <rect x="${cx - barW / 2}" y="${yIntTop}" width="${barW}" height="${hInt}" fill="${PALETTE.gold}"/>
        <rect x="${cx - barW / 2}" y="${yTotTop}" width="${barW}" height="${hPrin}" fill="${PALETTE.sage}"/>
      </g>`;

      balPath += `${i === 0 ? 'M' : 'L'}${cx.toFixed(1)},${yBal(y.remainingBalance).toFixed(1)}`;
      if (y.year === 1 || y.year % 5 === 0 || i === yrs.length - 1) {
        bars += `<text x="${cx}" y="${H - 12}" text-anchor="middle" font-size="10.5" fill="${PALETTE.muted}">Y${y.year}</text>`;
      }
    });

    container.innerHTML = `
      <svg viewBox="0 0 ${W} ${H}" role="img" aria-label="房貸本金與利息逐年堆疊圖">
        ${grid}${bars}
        <path d="${balPath}" fill="none" stroke="${PALETTE.forest}" stroke-width="2.2"/>
      </svg>
      <div class="chart-legend">
        <span class="legend-item"><span class="legend-swatch" style="background:${PALETTE.sage}"></span>年還本金（資產累積）</span>
        <span class="legend-item"><span class="legend-swatch" style="background:${PALETTE.gold}"></span>年付利息（融資成本）</span>
        <span class="legend-item"><span class="legend-swatch" style="background:${PALETTE.forest}"></span>剩餘貸款本金（右軸）</span>
      </div>
    `;
    bindInteractiveTips(container);
  }

  // ---------------------------------------------------------------------------
  // CHART 6: 30-Year Long-Term Cashflow & Net Worth Trend (家庭長期現金流趨勢圖)
  // ---------------------------------------------------------------------------
  function renderLongTermCashflow(container, proj) {
    if (!container || !proj || !proj.length) return;
    const W = 660, H = 260, padL = 60, padR = 22, padT = 22, padB = 34;
    const plotW = W - padL - padR, plotH = H - padT - padB;

    const vals = [];
    proj.forEach(p => vals.push(p.buyLiquidBaseWan, p.buyLiquidStressWan, p.buyNetWorthWan, p.rentNetWorthWan));
    const minV = Math.min(0, ...vals);
    const maxV = Math.max(500, ...vals) * 1.08;

    const xPos = i => padL + (i / (proj.length - 1)) * plotW;
    const yPos = v => padT + plotH - ((v - minV) / Math.max(100, maxV - minV)) * plotH;

    let grid = '';
    for (let i = 0; i <= 4; i++) {
      const v = minV + ((maxV - minV) / 4) * i;
      const y = yPos(v);
      grid += `<line x1="${padL}" y1="${y}" x2="${W - padR}" y2="${y}" stroke="${PALETTE.grid}"/>
        <text x="${padL - 8}" y="${y + 4}" text-anchor="end" font-size="10.5" fill="${PALETTE.muted}">${Math.round(v).toLocaleString()}萬</text>`;
    }
    if (minV < 0) {
      const y0 = yPos(0);
      grid += `<line x1="${padL}" y1="${y0}" x2="${W - padR}" y2="${y0}" stroke="${PALETTE.danger}" stroke-width="1.2" stroke-dasharray="4 3"/>`;
    }

    const line = (key) => proj.map((p, i) => `${i === 0 ? 'M' : 'L'}${xPos(i).toFixed(1)},${yPos(p[key]).toFixed(1)}`).join(' ');

    const interactives = proj.map((p, i) => {
      const x = xPos(i);
      const lbl = (p.year === 1 || p.year % 5 === 0) ? `<text x="${x}" y="${H - 12}" text-anchor="middle" font-size="10.5" fill="${PALETTE.muted}">第${p.year}年</text>` : '';
      return `${lbl}<circle cx="${x}" cy="${yPos(p.buyNetWorthWan)}" r="4" fill="${PALETTE.forest}" opacity="0.85" style="cursor:pointer"
        data-tip-title="第 ${p.year} 年家庭財務推估"
        data-tip="買房總淨資產：<strong>${p.buyNetWorthWan.toLocaleString()} 萬</strong><br>租屋＋投資淨資產：${p.rentNetWorthWan.toLocaleString()} 萬<br>基準流動現金/投資：${p.buyLiquidBaseWan.toLocaleString()} 萬<br>壓力情境流動資產：${p.buyLiquidStressWan.toLocaleString()} 萬"/>`;
    }).join('');

    container.innerHTML = `
      <svg viewBox="0 0 ${W} ${H}" role="img" aria-label="家庭30年長期現金流與淨資產趨勢圖">
        ${grid}
        <path d="${line('rentNetWorthWan')}" fill="none" stroke="${PALETTE.gold}" stroke-width="2" stroke-dasharray="5 3"/>
        <path d="${line('buyNetWorthWan')}" fill="none" stroke="${PALETTE.forest}" stroke-width="2.5"/>
        <path d="${line('buyLiquidBaseWan')}" fill="none" stroke="${PALETTE.sage}" stroke-width="2"/>
        <path d="${line('buyLiquidStressWan')}" fill="none" stroke="${PALETTE.danger}" stroke-width="1.8" stroke-dasharray="3 3"/>
        ${interactives}
      </svg>
      <div class="chart-legend">
        <span class="legend-item"><span class="legend-swatch" style="background:${PALETTE.forest}"></span>買房總淨資產（含房屋淨值）</span>
        <span class="legend-item"><span class="legend-swatch" style="background:${PALETTE.gold}"></span>租屋＋投資對照淨資產</span>
        <span class="legend-item"><span class="legend-swatch" style="background:${PALETTE.sage}"></span>買房後流動資產（基準）</span>
        <span class="legend-item"><span class="legend-swatch" style="background:${PALETTE.danger}"></span>買房後流動資產（壓力情境）</span>
      </div>
    `;
    bindInteractiveTips(container);
  }

  // ---------------------------------------------------------------------------
  // CHART 8: Multi-Dimensional Property Comparison Radar (物件多維度比較雷達圖)
  // ---------------------------------------------------------------------------
  function renderComparisonRadar(container, props) {
    if (!container) return;
    const list = (props || []).slice(0, 4);
    if (!list.length) {
      container.innerHTML = `<div class="callout">請至少勾選 1 筆候選物件以顯示多維度雷達圖。</div>`;
      return;
    }

    const W = 380, H = 300, cx = 190, cy = 152, R = 102;
    const axes = [
      { key: 'priceFairness', label: '房價合理性' },
      { key: 'spaceComfort', label: '空間舒適度' },
      { key: 'financialSafety', label: '財務安全性' },
      { key: 'livingQuality', label: '居住品質' },
      { key: 'assetQuality', label: '資產品質' }
    ];
    const colors = [PALETTE.forest, PALETTE.gold, PALETTE.sage, '#8E6B5E'];

    const pt = (idx, score) => {
      const ang = -Math.PI / 2 + (idx * 2 * Math.PI) / axes.length;
      const r = (score / 100) * R;
      return [cx + Math.cos(ang) * r, cy + Math.sin(ang) * r];
    };

    let grid = '';
    [25, 50, 75, 100].forEach(lv => {
      const pts = axes.map((_, i) => pt(i, lv).join(',')).join(' ');
      grid += `<polygon points="${pts}" fill="none" stroke="${PALETTE.grid}" stroke-width="1"/>`;
    });

    axes.forEach((ax, i) => {
      const [x, y] = pt(i, 100);
      const [lx, ly] = pt(i, 122);
      grid += `<line x1="${cx}" y1="${cy}" x2="${x}" y2="${y}" stroke="${PALETTE.grid}"/>
        <text x="${lx}" y="${ly + 4}" text-anchor="middle" font-size="11.5" font-weight="600" fill="${PALETTE.text}">${ax.label}</text>`;
    });

    let polys = '';
    list.forEach((p, pi) => {
      const col = colors[pi % colors.length];
      const pts = axes.map((ax, i) => pt(i, p.dimScores[ax.key] || 0).join(',')).join(' ');
      polys += `<polygon points="${pts}" fill="${col}" fill-opacity="0.16" stroke="${col}" stroke-width="2.2"/>`;
      axes.forEach((ax, i) => {
        const sc = p.dimScores[ax.key] || 0;
        const [x, y] = pt(i, sc);
        polys += `<circle cx="${x}" cy="${y}" r="4" fill="${col}" stroke="#fff" stroke-width="1.4" style="cursor:pointer"
          data-tip-title="${p.name}" data-tip="${ax.label}：<strong>${sc} 分</strong><br>加權總分：${p.totalScore} 分"/>`;
      });
    });

    const legend = list.map((p, pi) => `<span class="legend-item">
      <span class="legend-swatch" style="background:${colors[pi % colors.length]}"></span>
      <span>${p.name.slice(0, 14)}（${p.totalScore}分）</span>
    </span>`).join('');

    container.innerHTML = `
      <svg viewBox="0 0 ${W} ${H}" style="max-width:420px;margin:0 auto;" role="img" aria-label="物件多維度比較雷達圖">${grid}${polys}</svg>
      <div class="chart-legend" style="justify-content:center;">${legend}</div>
    `;
    bindInteractiveTips(container);
  }

  // ---------------------------------------------------------------------------
  // CHART 10: Interactive Purchase Payment Timeline (購屋付款時間軸)
  // ---------------------------------------------------------------------------
  function renderPaymentTimeline(container, timeline, totalUpfrontNtd) {
    if (!container || !timeline) return;
    const rows = timeline.map(item => {
      const isLoan = item.type === 'loan';
      const pctOfUpfront = isLoan ? 0 : Math.min(100, (item.cumCash / Math.max(1, totalUpfrontNtd)) * 100);
      const dotColor = isLoan ? PALETTE.gold : (item.type === 'reno' ? PALETTE.sage : PALETTE.forest);
      const badgeCls = isLoan ? 'badge-gold' : (item.type === 'reno' ? 'badge-sage' : 'badge-neutral');
      return `<div class="timeline-item" style="cursor:pointer" data-tip-title="${item.stage}"
        data-tip="時間點：${item.timing}<br>本階段金額：<strong>${fmtWan(item.amount)}</strong>（${fmtNtd(item.amount)}）${isLoan ? '<br>（銀行撥貸，不計入自備現金）' : `<br>累計投入自備現金：${fmtWan(item.cumCash)}（${pctOfUpfront.toFixed(0)}%）`}">
        <div style="font-size:11.5px;color:var(--text-muted);font-weight:500;">${item.timing}</div>
        <div><div class="timeline-node" style="background:${dotColor};box-shadow:0 0 0 2px ${dotColor};"></div></div>
        <div>
          <div style="font-weight:600;font-size:13px;color:var(--text);">${item.stage}</div>
          ${!isLoan ? `<div class="meter-bar" style="margin-top:5px;max-width:260px;"><div class="meter-fill" style="width:${pctOfUpfront}%;background:${dotColor};"></div></div>` : '<span class="badge badge-gold" style="margin-top:3px;">銀行撥款</span>'}
        </div>
        <div class="num" style="text-align:right;">
          <div class="tabular" style="font-weight:700;font-size:13.5px;color:${isLoan ? '#8A6A3A' : 'var(--secondary)'};">${fmtWan(item.amount)}</div>
          ${!isLoan ? `<div class="tabular" style="font-size:11px;color:var(--text-muted);">累計 ${fmtWan(item.cumCash)}</div>` : '<div style="font-size:11px;color:var(--text-muted);">非現金支出</div>'}
        </div>
      </div>`;
    }).join('');

    container.innerHTML = `<div class="timeline-list">${rows}</div>`;
    bindInteractiveTips(container);
  }

  return {
    PALETTE,
    renderCashDonut,
    renderAssetComparison,
    renderSpaceVisuals,
    renderMarketHistory,
    renderPingPriceCurve,
    renderBudgetHeatmap,
    renderMortgageStacked,
    renderLongTermCashflow,
    renderComparisonRadar,
    renderPaymentTimeline
  };
})();
