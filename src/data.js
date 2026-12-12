/* Home Blueprint — Verified Taiwan Real Estate & Financial Knowledge Base (Updated Dec 2026)
 * All market statistics cite official or authoritative public sources, update dates, and scope.
 * Individual transaction records are NEVER fabricated; users import official MOI CSV or input manually.
 */

const HB_DATA = (() => {
  const DATA_META = {
    version: '2026.12.1',
    compiledDate: '2026-12-11',
    sources: [
      {
        id: 'moi_index',
        name: '內政部不動產資訊平台 — 全國及六都住宅價格季指數（基期：105年=100）',
        url: 'https://pip.moi.gov.tw/Publicize/Info/E1060',
        updatedDate: '2026-Q2（民國115年第2季）',
        scope: '全國與六都住宅價格指數與建物買賣移轉登記戶數統計'
      },
      {
        id: 'moi_lvr_q3',
        name: '內政部不動產交易實價查詢服務網（A類建物交易季統計彙整）',
        url: 'https://lvr.land.moi.gov.tw/',
        updatedDate: '2026-Q3（民國115年第3季）',
        scope: '六都建物成交算術均價與成交量（排除純土地與純車位交易）'
      },
      {
        id: 'hb_ty_2026',
        name: '住商機構企劃研究室 × 內政部實價登錄 × 桃園市政府地政局月報',
        url: 'https://www.hbhousing.com.tw/news/detail.aspx?num=6022',
        updatedDate: '2025/10–2026/09（2026-11-22 發布）',
        scope: '桃園市13行政區全類型均價、新案區間、2024–2026移轉棟數'
      },
      {
        id: 'leju_2026',
        name: '樂居彙整內政部實價登錄（住宅大樓去車位統計）',
        url: 'https://www.leju.com.tw/',
        updatedDate: '2026-12（近12個月累積）',
        scope: '僅計住宅大樓，排除透天、公寓、工業宅、一樓與特殊交易，且已拆算車位'
      },
      {
        id: 'cbc_2026',
        name: '中央銀行 — 五大銀行新承做購屋貸款利率及選擇性信用管制',
        url: 'https://www.cbc.gov.tw/tw/np-528-1.html',
        updatedDate: '2026-10 利率 / 2026-09-18 第七波修正',
        scope: '五大行庫加權平均利率 2.312%；第2戶上限7成無寬限期、第3戶及豪宅上限3成'
      },
      {
        id: 'nta_qingan3',
        name: '財政部國庫署 — 公股銀行辦理青年安心成家購屋優惠貸款原則（青安3.0）',
        url: 'https://www.nta.gov.tw/singlehtml/108',
        updatedDate: '2026-08-01 實施（更新 2026-12-10）',
        scope: '未滿50歲、年收≤200萬、房價上限（北市3500/新北新竹2500/其餘2000萬）、婚育最高1500萬'
      },
      {
        id: 'mof_tax',
        name: '財政部稅務入口網 — 契稅條例、印花稅法、房屋稅條例（囤房稅2.0）、土地稅法',
        url: 'https://www.etax.nat.gov.tw/',
        updatedDate: '2026 現行法規',
        scope: '契稅6%依房屋評定現值、印花稅0.1%依公契現值、單一自住房屋稅1.0%、自用地價稅0.2%'
      },
      {
        id: 'reno_2026',
        name: '台灣室內裝修市場行情調查（PRO360、澄荷、居間、狸樂聚公開區間彙整）',
        url: 'https://www.inspacelab.com/design-knowledge/home-renovation-cost-per-ping-2026/',
        updatedDate: '2026-08–2026-12',
        scope: '以實際室內施工坪數（不含公設與車位）計價之新成屋與中古屋裝修單價區間'
      }
    ]
  };

  // Official MOI Quarterly Housing Price Index (Base: 2016 = 100), 2021 Q2 (110Q2) -> 2026 Q2 (115Q2)
  const MOI_PRICE_INDEX = {
    source: '內政部不動產資訊平台（基期：105年=100）',
    updatedDate: '2026-Q2（民國115年第2季）',
    quarters: ['21Q2', '21Q4', '22Q2', '22Q4', '23Q2', '23Q4', '24Q2', '24Q4', '25Q2', '25Q4', '26Q1', '26Q2'],
    series: {
      全國:   [112.42, 117.50, 123.97, 127.51, 130.80, 136.20, 146.48, 150.98, 148.65, 145.52, 143.85, 144.68],
      桃園市: [113.92, 120.64, 126.89, 130.30, 134.80, 141.77, 153.73, 159.74, 158.22, 156.25, 154.61, 155.61],
      臺北市: [106.72, 109.44, 112.67, 113.08, 114.22, 117.54, 123.11, 125.37, 124.77, 125.32, 125.88, 125.72],
      新北市: [108.89, 112.69, 118.57, 121.33, 124.63, 129.57, 137.76, 142.56, 141.71, 140.27, 139.79, 140.64],
      臺中市: [117.62, 124.28, 132.06, 135.97, 140.01, 146.71, 157.34, 161.47, 156.76, 150.73, 148.70, 149.26],
      臺南市: [122.29, 129.68, 136.56, 140.25, 143.41, 145.83, 154.71, 158.94, 155.71, 152.22, 150.07, 151.11],
      高雄市: [111.55, 118.00, 127.07, 131.59, 132.73, 137.26, 149.49, 156.12, 152.27, 148.45, 143.18, 146.35]
    },
    yoy26Q2: { 全國: -2.67, 桃園市: -1.65, 臺北市: 0.76, 新北市: -0.76, 臺中市: -4.78, 臺南市: -2.95, 高雄市: -3.89 },
    sixMetros115Q3: [
      { city: '臺北市', avgPrice: 89.8, volume: 4744, share: 10.0 },
      { city: '新北市', avgPrice: 49.3, volume: 11087, share: 23.3 },
      { city: '臺中市', avgPrice: 37.5, volume: 9109, share: 19.1 },
      { city: '桃園市', avgPrice: 34.6, volume: 9968, share: 20.9 },
      { city: '高雄市', avgPrice: 30.3, volume: 8173, share: 17.2 },
      { city: '臺南市', avgPrice: 28.0, volume: 4506, share: 9.5 }
    ],
    taoyuanTransfers: [
      { period: '2024 全年', count: 49189, note: '基準高檔年' },
      { period: '2025 全年', count: 40328, note: '較2024年 -18.0%' },
      { period: '2025年1-9月', count: 30342, note: '同期比較基準' },
      { period: '2026年1-9月', count: 29073, note: '較去年同期 -4.2%' }
    ]
  };

  // Market Regions Database (Default: Taoyuan districts & redevelopment zones + other major Taiwan cities)
  const MARKET_REGIONS = [
    // --- 桃園市重點重劃區與生活圈 ---
    {
      id: 'ty-zhonglu',
      city: '桃園市',
      district: '桃園區',
      zone: '中路重劃區',
      buildingAvg: 52.33,
      allTypeAvg: 44.5,
      newBuildRange: [50, 58],
      presaleAvg: 54.6,
      usedRange: [42, 48],
      townhouseRange: [38, 46],
      yoy1: 0.75,
      chg3y: 28.6,
      chg5y: 44.0,
      volume12m: 466,
      volumeYoY: -17.8,
      supplyNote: '銷售中新建案約19個，純住街廓完整，屋齡多在10年內',
      publicRatioRange: [33, 35.5],
      parkingPrice: 230,
      mgmtFeePerPing: 80,
      ageCurve: { '0-5年': 54.35, '5-10年': 45.73, '10-20年': null, '20-30年': null },
      historyYears: [2022, 2023, 2024, 2025, 2026],
      historyPrice: [37.65, 40.70, 49.39, 51.86, 52.13],
      historyVolume: [1202, 1137, 1758, 547, 435],
      infra: '純住宅區規劃，風禾/向陽/水秀三大公園，緊鄰南桃園交流道（國道2號），倚賴市府與中正路熟成商圈；無捷運站直接設點，適合開車通勤家庭。',
      source: '樂居彙整內政部實價登錄（住宅大樓去車位）＆ 桃園地政局',
      updatedDate: '2026-12',
      scope: '僅含住宅大樓（排除透天、公寓、一樓及特殊交易），已扣除車位'
    },
    {
      id: 'ty-xiaohuaixi',
      city: '桃園市',
      district: '桃園區',
      zone: '小檜溪重劃區',
      buildingAvg: 53.40,
      allTypeAvg: 48.0,
      newBuildRange: [51, 59],
      presaleAvg: 53.6,
      usedRange: [44, 50],
      townhouseRange: null,
      yoy1: 1.87,
      chg3y: 26.5,
      chg5y: 42.0,
      volume12m: 123,
      volumeYoY: -22.0,
      supplyNote: '高綠覆雙水岸重劃區，南崁溪與東門溪交會，新案集中三民路與春日路沿線',
      publicRatioRange: [33.5, 36],
      parkingPrice: 235,
      mgmtFeePerPing: 85,
      ageCurve: { '0-5年': 53.6, '5-10年': 48.0, '10-20年': null, '20-30年': null },
      historyYears: [2022, 2023, 2024, 2025, 2026],
      historyPrice: [39.5, 43.2, 50.8, 52.4, 53.4],
      historyVolume: [510, 480, 620, 165, 123],
      infra: '鄰近桃園捷運綠線 G08/G09 站、大業大有與站前商圈，兼顧重劃區新街廓與舊市區採買，雙水岸步道與五座主題公園，屬桃園市區精華水岸宅。',
      source: '樂居、好房價及桃園地政局實價登錄統計',
      updatedDate: '2026-12',
      scope: '住宅大樓去車位統計（社區近一年均價約 52.0–53.4 萬/坪）'
    },
    {
      id: 'ty-yiwen',
      city: '桃園市',
      district: '桃園區',
      zone: '中正藝文特區',
      buildingAvg: 50.10,
      allTypeAvg: 45.0,
      newBuildRange: [53, 62],
      presaleAvg: 56.0,
      usedRange: [40, 48],
      townhouseRange: null,
      yoy1: 8.87,
      chg3y: 24.0,
      chg5y: 38.0,
      volume12m: 380,
      volumeYoY: -14.0,
      supplyNote: '開發已飽和，素地極少；市場以屋齡10–20年中大坪數社區為主，釋出稀缺',
      publicRatioRange: [30, 34.5],
      parkingPrice: 240,
      mgmtFeePerPing: 80,
      ageCurve: { '0-5年': 56.0, '5-10年': 49.5, '10-20年': 44.5, '20-30年': 38.0 },
      historyYears: [2022, 2023, 2024, 2025, 2026],
      historyPrice: [36.8, 40.4, 45.6, 46.0, 50.1],
      historyVolume: [680, 650, 740, 442, 380],
      infra: '桃園最成熟核心商圈，桃園展演中心、市立總圖書館，捷運綠線 G10/G11 站（北段 G11–G15b 2026年底測試與通車進度推進），生活機能與保值性居全市前段。',
      source: '樂居、住商機構彙整內政部實價登錄',
      updatedDate: '2026-12',
      scope: '住宅大樓去車位統計；須注意大坪數產品易觸及桃園 4,000 萬豪宅線'
    },
    {
      id: 'ty-jingguo',
      city: '桃園市',
      district: '桃園區',
      zone: '經國重劃區',
      buildingAvg: 48.60,
      allTypeAvg: 44.0,
      newBuildRange: [46, 54],
      presaleAvg: 48.5,
      usedRange: [41, 46],
      townhouseRange: null,
      yoy1: 3.08,
      chg3y: 23.0,
      chg5y: 37.0,
      volume12m: 210,
      volumeYoY: -16.0,
      supplyNote: '水岸商辦與住宅並重，緊鄰經國轉運站，開發規模較中路精巧',
      publicRatioRange: [33, 35.5],
      parkingPrice: 220,
      mgmtFeePerPing: 80,
      ageCurve: { '0-5年': 49.5, '5-10年': 45.2, '10-20年': null, '20-30年': null },
      historyYears: [2022, 2023, 2024, 2025, 2026],
      historyPrice: [35.5, 39.2, 45.8, 47.1, 48.6],
      historyVolume: [410, 390, 460, 250, 210],
      infra: '緊鄰國道1號南崁交流道與經國轉運站（國道客運直達台北），受惠捷運綠線 G12 站延伸與南崁溪水岸綠帶，通勤雙北便利。',
      source: '樂居、桃園地政局生活圈價量統計',
      updatedDate: '2026-12',
      scope: '住宅大樓去車位統計'
    },
    {
      id: 'ty-taoyuan-all',
      city: '桃園市',
      district: '桃園區',
      zone: '桃園區全區（含站前/大有/龍安）',
      buildingAvg: 44.45,
      allTypeAvg: 35.0,
      newBuildRange: [38, 53],
      presaleAvg: 53.36,
      usedRange: [32, 43],
      townhouseRange: [28, 38],
      yoy1: 3.76,
      chg3y: 26.9,
      chg5y: 42.5,
      volume12m: 3352,
      volumeYoY: -14.9,
      supplyNote: '全國人口第二大行政區（47.85萬人），銷售中新建案89個，新舊屋價差顯著',
      publicRatioRange: [30, 35],
      parkingPrice: 215,
      mgmtFeePerPing: 75,
      ageCurve: { '0-5年': 52.75, '5-10年': 43.26, '10-20年': 37.36, '20-30年': 32.09 },
      historyYears: [2022, 2023, 2024, 2025, 2026],
      historyPrice: [32.28, 35.02, 41.95, 42.98, 44.39],
      historyVolume: [5963, 6012, 7423, 4018, 3041],
      infra: '台鐵地下化施工中、捷運綠線北段年底推進、國道1號與2號交會；大有（39.57萬）與龍安（36.01萬）具高CP值中古大樓選擇。',
      source: '樂居（大樓44.45萬/坪，截至2026-12）＆ 住商全類型均價（35.0萬/坪）',
      updatedDate: '2026-12',
      scope: '大樓均價排除公寓透天與車位；全類型含舊市區公寓透天'
    },
    {
      id: 'ty-qingpu',
      city: '桃園市',
      district: '中壢區',
      zone: '青埔高鐵特區（A18/A19）',
      buildingAvg: 52.40,
      allTypeAvg: 46.5,
      newBuildRange: [55, 66],
      presaleAvg: 58.0,
      usedRange: [38, 50],
      townhouseRange: [40, 52],
      yoy1: 2.5,
      chg3y: 24.5,
      chg5y: 45.0,
      volume12m: 299,
      volumeYoY: -24.0,
      supplyNote: '高總價新案與交屋供給集中，平均總價約2,411萬；2025Q4委成比約2.7%去化較緩',
      publicRatioRange: [33.5, 36],
      parkingPrice: 230,
      mgmtFeePerPing: 85,
      ageCurve: { '0-5年': 56.5, '5-10年': 47.0, '10-20年': 41.0, '20-30年': null },
      historyYears: [2022, 2023, 2024, 2025, 2026],
      historyPrice: [38.5, 42.5, 51.0, 52.0, 52.4],
      historyVolume: [1180, 1050, 1290, 410, 299],
      infra: '高鐵桃園站＋機捷 A17/A18/A19 雙鐵共構，華泰名品城、IKEA、Xpark、會展中心、市立美術館與陽明交大醫療園區題材。須注意步行距車站距離與部分街廓商機成熟度。',
      source: '好房價近一年社區實登統計 ＆ 住商機構2026桃園行情',
      updatedDate: '2026-12',
      scope: '預售與成屋社區等權均價 52.4萬/坪；A18核心新案可達 60–66萬/坪'
    },
    {
      id: 'ty-zhongli',
      city: '桃園市',
      district: '中壢區',
      zone: '中壢市區 / 海華 / 過嶺 / 內壢',
      buildingAvg: 41.94,
      allTypeAvg: 31.8,
      newBuildRange: [36, 52],
      presaleAvg: 44.0,
      usedRange: [28, 39],
      townhouseRange: [26, 36],
      yoy1: 4.38,
      chg3y: 23.0,
      chg5y: 38.0,
      volume12m: 2450,
      volumeYoY: -12.5,
      supplyNote: '南桃園核心，海華特區機能熟成抗跌，過嶺與內壢具首購親民選項',
      publicRatioRange: [29, 34.5],
      parkingPrice: 200,
      mgmtFeePerPing: 70,
      ageCurve: { '0-5年': 46.5, '5-10年': 38.5, '10-20年': 33.0, '20-30年': 27.5 },
      historyYears: [2022, 2023, 2024, 2025, 2026],
      historyPrice: [30.5, 33.8, 39.2, 40.2, 41.94],
      historyVolume: [4100, 4250, 4950, 2800, 2450],
      infra: '機場捷運延伸中壢車站（A22老街溪已通車、A23中壢站施工）、鐵路地下化、SOGO海華商圈，生活機能完善且產品價格帶多元。',
      source: '樂居（中壢大樓41.94萬）＆ 住商機構（全類型31.8萬）',
      updatedDate: '2026-12',
      scope: '大樓均價含青埔拉升；海華/內壢舊市區中古多落於 28–38 萬/坪'
    },
    {
      id: 'ty-guishan-a7',
      city: '桃園市',
      district: '龜山區',
      zone: '機捷 A7 重劃區 / A8 長庚商圈',
      buildingAvg: 45.13,
      allTypeAvg: 35.5,
      newBuildRange: [38, 48],
      presaleAvg: 46.5,
      usedRange: [36, 44],
      townhouseRange: [32, 40],
      yoy1: -0.15,
      chg3y: 22.0,
      chg5y: 41.0,
      volume12m: 1980,
      volumeYoY: -18.0,
      supplyNote: '新成屋供給高度集中，屋齡多未滿10年，新舊屋價差為桃園最小，須留意交屋轉售賣壓',
      publicRatioRange: [33, 35.5],
      parkingPrice: 220,
      mgmtFeePerPing: 75,
      ageCurve: { '0-5年': 46.5, '5-10年': 42.0, '10-20年': 35.0, '20-30年': 29.0 },
      historyYears: [2022, 2023, 2024, 2025, 2026],
      historyPrice: [32.8, 36.9, 44.5, 45.2, 45.13],
      historyVolume: [3600, 3850, 4300, 2420, 1980],
      infra: '機場捷運 A7 體育大學站、A8 長庚醫院站直達台北車站約25–30分鐘，鄰近華亞科技園區、郵政物流園區與林口長庚醫療圈，吸引大量雙北首購族。',
      source: '樂居（龜山大樓45.13萬）＆ 住商機構（全類型35.5萬）',
      updatedDate: '2026-12',
      scope: '住宅大樓去車位統計；A7重劃區因供給量大，須實地確認步行至機捷距離與採買機能'
    },
    {
      id: 'ty-luzhu',
      city: '桃園市',
      district: '蘆竹區',
      zone: '南崁 / 大竹重劃區 / A10 山鼻',
      buildingAvg: 37.12,
      allTypeAvg: 32.5,
      newBuildRange: [35, 43],
      presaleAvg: 41.0,
      usedRange: [30, 37],
      townhouseRange: [28, 36],
      yoy1: -2.11,
      chg3y: 19.5,
      chg5y: 35.0,
      volume12m: 1120,
      volumeYoY: -11.0,
      supplyNote: '南崁腹地飽和；大竹重劃區推案量克制、低密度宜居，2025Q4委成比7.63%居高檔',
      publicRatioRange: [31, 34.5],
      parkingPrice: 200,
      mgmtFeePerPing: 70,
      ageCurve: { '0-5年': 41.5, '5-10年': 36.8, '10-20年': 33.2, '20-30年': 28.0 },
      historyYears: [2022, 2023, 2024, 2025, 2026],
      historyPrice: [28.6, 31.2, 36.8, 37.9, 37.12],
      historyVolume: [1950, 2010, 2240, 1260, 1120],
      infra: '緊鄰國道1號南崁交流道、台茂購物中心、機捷 A10 山鼻站，兼顧往返雙北、桃園機場與青埔高鐵之樞紐優勢。',
      source: '樂居（蘆竹大樓37.12萬）＆ 住商機構（全類型32.5萬）',
      updatedDate: '2026-12',
      scope: '住宅大樓去車位統計'
    },
    {
      id: 'ty-bade',
      city: '桃園市',
      district: '八德區',
      zone: '八德擴大重劃區 / 大湳廣豐',
      buildingAvg: 36.19,
      allTypeAvg: 29.5,
      newBuildRange: [34, 42],
      presaleAvg: 41.5,
      usedRange: [27, 35],
      townhouseRange: [26, 34],
      yoy1: -1.63,
      chg3y: 22.0,
      chg5y: 39.0,
      volume12m: 1340,
      volumeYoY: -13.0,
      supplyNote: '重劃區新成屋約40–42萬，大湳舊市區中古大樓約28–35萬，新舊價差明顯',
      publicRatioRange: [32, 35],
      parkingPrice: 195,
      mgmtFeePerPing: 70,
      ageCurve: { '0-5年': 41.2, '5-10年': 35.5, '10-20年': 31.0, '20-30年': 25.5 },
      historyYears: [2022, 2023, 2024, 2025, 2026],
      historyPrice: [27.0, 29.8, 35.8, 36.8, 36.19],
      historyVolume: [2300, 2410, 2760, 1540, 1340],
      infra: '桃園捷運綠線 G01/G02（八德擴大）及大湳 G04（銜接三鶯線延伸段規劃）、廣豐新天地、大湳森林公園，為總價1,200–1,600萬熱門首購區。',
      source: '樂居（八德大樓36.19萬）＆ 住商機構（全類型29.5萬）',
      updatedDate: '2026-12',
      scope: '住宅大樓去車位統計'
    },
    {
      id: 'ty-dayuan',
      city: '桃園市',
      district: '大園區',
      zone: '航空城客運園區 / 青埔外圍',
      buildingAvg: 37.59,
      allTypeAvg: 28.5,
      newBuildRange: [30, 42],
      presaleAvg: 36.5,
      usedRange: [26, 34],
      townhouseRange: [25, 33],
      yoy1: 3.10,
      chg3y: 21.0,
      chg5y: 36.0,
      volume12m: 680,
      volumeYoY: -15.0,
      supplyNote: '受青埔比價效應帶動，客運園區新推案站穩3字頭，生活機能仍在養成階段',
      publicRatioRange: [33, 35.5],
      parkingPrice: 185,
      mgmtFeePerPing: 68,
      ageCurve: { '0-5年': 38.5, '5-10年': 32.0, '10-20年': 26.5, '20-30年': 22.0 },
      historyYears: [2022, 2023, 2024, 2025, 2026],
      historyPrice: [27.5, 30.5, 35.2, 36.4, 37.59],
      historyVolume: [1150, 1220, 1380, 800, 680],
      infra: '桃園航空城計畫開發、國道2甲延伸、機捷 A15/A16 與青埔外溢效應，須實地留意機場航道噪音與日常採買距離。',
      source: '樂居（大園大樓37.59萬）＆ 住商機構（全類型28.5萬）',
      updatedDate: '2026-12',
      scope: '住宅大樓去車位統計（含大園側青埔交易推升均價）'
    },
    {
      id: 'ty-pingzhen',
      city: '桃園市',
      district: '平鎮區',
      zone: '南勢重劃區 / 平鎮高中 / 山子頂',
      buildingAvg: 31.06,
      allTypeAvg: 27.2,
      newBuildRange: [30, 36],
      presaleAvg: 34.5,
      usedRange: [24, 30],
      townhouseRange: [23, 30],
      yoy1: 6.55,
      chg3y: 22.0,
      chg5y: 35.0,
      volume12m: 740,
      volumeYoY: -9.5,
      supplyNote: '緊鄰中壢市區，受惠平鎮工業區與台66線便利性，剛性首購與在地換屋穩定',
      publicRatioRange: [30, 34],
      parkingPrice: 175,
      mgmtFeePerPing: 65,
      ageCurve: { '0-5年': 34.5, '5-10年': 30.0, '10-20年': 26.5, '20-30年': 22.0 },
      historyYears: [2022, 2023, 2024, 2025, 2026],
      historyPrice: [23.8, 25.6, 28.9, 29.15, 31.06],
      historyVolume: [1120, 1180, 1310, 820, 740],
      infra: '台鐵地下化增設平鎮車站規劃、台66快速道路銜接國道1號與3號，總價800–1,300萬主力去化快。',
      source: '樂居（平鎮大樓31.06萬）＆ 住商機構（全類型27.2萬）',
      updatedDate: '2026-12',
      scope: '住宅大樓去車位統計'
    },
    {
      id: 'ty-yangmei',
      city: '桃園市',
      district: '楊梅區',
      zone: '楊梅車站 / 埔心 / 幼獅',
      buildingAvg: 27.47,
      allTypeAvg: 21.7,
      newBuildRange: [24, 29],
      presaleAvg: 28.5,
      usedRange: [20, 26],
      townhouseRange: [20, 27],
      yoy1: -2.24,
      chg3y: 18.0,
      chg5y: 31.0,
      volume12m: 620,
      volumeYoY: -12.0,
      supplyNote: '低單價親民區，透天厝交易佔比逾四成，適合重視大空間與低總價家庭',
      publicRatioRange: [30, 34],
      parkingPrice: 155,
      mgmtFeePerPing: 60,
      ageCurve: { '0-5年': 28.8, '5-10年': 25.5, '10-20年': 22.5, '20-30年': 18.5 },
      historyYears: [2022, 2023, 2024, 2025, 2026],
      historyPrice: [21.2, 23.4, 27.5, 28.1, 27.47],
      historyVolume: [1080, 1120, 1290, 705, 620],
      infra: '台鐵楊梅/埔心/富岡站、國道1號五楊高架校前路/楊梅交流道，幼獅工業區就業支撐。',
      source: '樂居（楊梅大樓27.47萬）＆ 住商機構（全類型21.7萬）',
      updatedDate: '2026-12',
      scope: '住宅大樓去車位統計；透天佔比高使全類型均價低於大樓'
    },
    // --- 其他縣市與主要行政區（支援全台跨縣市比較） ---
    {
      id: 'tp-daan',
      city: '臺北市',
      district: '大安區',
      zone: '大安區核心生活圈',
      buildingAvg: 119.50,
      allTypeAvg: 108.0,
      newBuildRange: [130, 175],
      presaleAvg: 155.0,
      usedRange: [95, 128],
      townhouseRange: null,
      yoy1: 3.5,
      chg3y: 12.0,
      chg5y: 22.0,
      volume12m: 410,
      volumeYoY: -8.0,
      supplyNote: '北市蛋黃核心，2026年六都中僅台北市成屋均價逆勢維持正成長（北市均價89.8萬）',
      publicRatioRange: [28, 35],
      parkingPrice: 360,
      mgmtFeePerPing: 130,
      ageCurve: { '0-5年': 152.0, '5-10年': 135.0, '10-20年': 122.0, '20-30年': 108.0 },
      historyYears: [2022, 2023, 2024, 2025, 2026],
      historyPrice: [104.0, 108.5, 114.0, 115.5, 119.5],
      historyVolume: [680, 620, 690, 445, 410],
      infra: '淡水信義線、板南線、文湖線、中和新蘆線四捷交會，明星學區與大安森林公園，須留意北市 7,000 萬豪宅線與青安3.0 3,500 萬總價門檻。',
      source: '591實價登錄 ＆ 內政部115Q3實價登錄統計',
      updatedDate: '2026-12',
      scope: '住宅大樓實價登錄均價；北市成屋全市均價約 87.4–89.8 萬/坪'
    },
    {
      id: 'tp-wenshan',
      city: '臺北市',
      district: '文山區',
      zone: '文山區（景美 / 木柵 / 萬芳）',
      buildingAvg: 79.70,
      allTypeAvg: 72.0,
      newBuildRange: [82, 102],
      presaleAvg: 92.0,
      usedRange: [65, 82],
      townhouseRange: null,
      yoy1: 2.8,
      chg3y: 14.5,
      chg5y: 24.0,
      volume12m: 490,
      volumeYoY: -10.0,
      supplyNote: '台北市文教純住首購相對親民門牌，老屋與中古電梯釋出穩定',
      publicRatioRange: [29, 34.5],
      parkingPrice: 280,
      mgmtFeePerPing: 95,
      ageCurve: { '0-5年': 94.0, '5-10年': 83.0, '10-20年': 75.0, '20-30年': 66.0 },
      historyYears: [2022, 2023, 2024, 2025, 2026],
      historyPrice: [67.0, 70.5, 75.8, 77.5, 79.7],
      historyVolume: [790, 740, 810, 545, 490],
      infra: '文湖線、松山新店線及興建中之環狀線南環段，綠覆率高且近新店裕隆城與公館商圈。',
      source: '591實價登錄 ＆ 內政部住宅價格指數',
      updatedDate: '2026-12',
      scope: '住宅大樓實價登錄均價'
    },
    {
      id: 'ntpc-banqiao',
      city: '新北市',
      district: '板橋區',
      zone: '板橋區（新板 / 江翠北側 / 府中）',
      buildingAvg: 77.00,
      allTypeAvg: 65.0,
      newBuildRange: [78, 92],
      presaleAvg: 86.2,
      usedRange: [60, 76],
      townhouseRange: null,
      yoy1: 3.1,
      chg3y: 19.0,
      chg5y: 30.0,
      volume12m: 1580,
      volumeYoY: -14.0,
      supplyNote: '新北核心蛋黃，新案均價86.2萬較全區均價高約11.9%；江翠北側重劃區交易活躍',
      publicRatioRange: [32, 35],
      parkingPrice: 280,
      mgmtFeePerPing: 95,
      ageCurve: { '0-5年': 85.5, '5-10年': 76.0, '10-20年': 69.0, '20-30年': 60.0 },
      historyYears: [2022, 2023, 2024, 2025, 2026],
      historyPrice: [62.0, 65.5, 72.5, 74.7, 77.0],
      historyVolume: [2650, 2700, 3100, 1840, 1580],
      infra: '三鐵共構（高鐵/台鐵/板南線）＋環狀線，百貨商辦聚落完整；須注意新北 6,000 萬豪宅線與青安3.0 2,500 萬門檻。',
      source: '樂居彙整內政部實價登錄（截至2026-12）',
      updatedDate: '2026-12',
      scope: '住宅大樓去車位統計（新北市全市大樓均價 60.42萬/坪）'
    },
    {
      id: 'ntpc-linkou',
      city: '新北市',
      district: '林口區',
      zone: '林口新市鎮（三井 / 家樂福 / 南勢）',
      buildingAvg: 56.40,
      allTypeAvg: 51.0,
      newBuildRange: [56, 66],
      presaleAvg: 62.24,
      usedRange: [44, 55],
      townhouseRange: [42, 54],
      yoy1: 0.34,
      chg3y: 24.3,
      chg5y: 44.0,
      volume12m: 1553,
      volumeYoY: -7.1,
      supplyNote: '銷售中新建案51個，家戶平均所得149.74萬；與桃園龜山A7/A8相連常被共同比較',
      publicRatioRange: [32.5, 35],
      parkingPrice: 245,
      mgmtFeePerPing: 80,
      ageCurve: { '0-5年': 61.55, '5-10年': 53.22, '10-20年': 44.77, '20-30年': 40.55 },
      historyYears: [2022, 2023, 2024, 2025, 2026],
      historyPrice: [40.56, 45.38, 54.90, 56.26, 56.36],
      historyVolume: [2989, 3524, 3539, 1710, 1427],
      infra: '機捷 A9 林口站、三井 Outlet 一二期、AI+智慧園區、國道1號林口交流道立體化改善工程；街道整齊綠覆高，但冬季濕冷且國1尖峰車流大。',
      source: '樂居彙整內政部實價登錄（截至2026-12）',
      updatedDate: '2026-12',
      scope: '僅計住宅大樓並扣除車位（三井生活圈 62.51萬 / 南勢 54.04萬 / 北側 49.43萬）'
    },
    {
      id: 'ntpc-tamsui',
      city: '新北市',
      district: '淡水區',
      zone: '淡海新市鎮 / 竹圍 / 紅樹林',
      buildingAvg: 36.54,
      allTypeAvg: 33.0,
      newBuildRange: [38, 45],
      presaleAvg: 41.42,
      usedRange: [31, 36],
      townhouseRange: null,
      yoy1: 4.19,
      chg3y: 13.3,
      chg5y: 27.0,
      volume12m: 2331,
      volumeYoY: -27.7,
      supplyNote: '雙北最親民3字頭新市鎮，量縮27.7%，淡江大橋完工題材支撐價格',
      publicRatioRange: [32, 35],
      parkingPrice: 195,
      mgmtFeePerPing: 70,
      ageCurve: { '0-5年': 40.92, '5-10年': 33.72, '10-20年': 34.67, '20-30年': 33.28 },
      historyYears: [2022, 2023, 2024, 2025, 2026],
      historyPrice: [29.87, 32.25, 34.21, 35.13, 36.58],
      historyVolume: [5546, 6582, 6692, 3228, 2150],
      infra: '淡水信義線、淡海輕軌、淡江大橋串聯台61與八里；總價門檻親民但通勤時間與海風潮濕須列入居住評估。',
      source: '樂居彙整內政部實價登錄（截至2026-12）',
      updatedDate: '2026-12',
      scope: '住宅大樓去車位統計'
    },
    {
      id: 'hc-east',
      city: '新竹市',
      district: '東區',
      zone: '關埔重劃區 / 竹科 / 新竹車站',
      buildingAvg: 61.30,
      allTypeAvg: 54.0,
      newBuildRange: [65, 78],
      presaleAvg: 72.49,
      usedRange: [48, 64],
      townhouseRange: [45, 60],
      yoy1: 14.56,
      chg3y: 26.8,
      chg5y: 55.0,
      volume12m: 1150,
      volumeYoY: 21.4,
      supplyNote: '平均家戶所得216.72萬居全台前段，關埔重劃區均價68.11萬，買氣逆勢量增21.4%',
      publicRatioRange: [32, 35],
      parkingPrice: 240,
      mgmtFeePerPing: 85,
      ageCurve: { '0-5年': 71.27, '5-10年': 64.32, '10-20年': 56.57, '20-30年': 38.32 },
      historyYears: [2022, 2023, 2024, 2025, 2026],
      historyPrice: [40.86, 48.35, 54.90, 53.52, 61.71],
      historyVolume: [1560, 1803, 2140, 937, 1097],
      infra: '緊鄰新竹科學園區、好市多、巨城百貨與清大交大；慈雲路尖峰塞車為已知痛點，竹北市（64.0萬/坪）為主要替代比較區。',
      source: '樂居彙整內政部實價登錄（截至2026-12）',
      updatedDate: '2026-12',
      scope: '住宅大樓去車位統計（青安3.0新竹總價門檻為 2,500 萬）'
    },
    {
      id: 'tc-xitun',
      city: '臺中市',
      district: '西屯區',
      zone: '七期 / 水湳 / 十二期 / 中科',
      buildingAvg: 50.95,
      allTypeAvg: 42.0,
      newBuildRange: [58, 76],
      presaleAvg: 69.67,
      usedRange: [36, 52],
      townhouseRange: [42, 62],
      yoy1: -0.06,
      chg3y: 5.3,
      chg5y: 28.0,
      volume12m: 2079,
      volumeYoY: -5.5,
      supplyNote: '台中核心（銷售中新建案61個），新案69.7萬與全區51.0萬價差達36.7%；鄰近北屯45.13萬、南屯52.97萬',
      publicRatioRange: [33, 36],
      parkingPrice: 230,
      mgmtFeePerPing: 90,
      ageCurve: { '0-5年': 67.82, '5-10年': 52.41, '10-20年': 43.03, '20-30年': 28.83 },
      historyYears: [2022, 2023, 2024, 2025, 2026],
      historyPrice: [41.64, 48.37, 55.39, 49.82, 51.13],
      historyVolume: [4607, 4835, 5746, 2151, 1949],
      infra: '台中市政中心、新光/大遠百、水湳經貿園區、中科園區、國道1號與台74線，2026年台中整體呈現高檔盤整（115Q2指數年減4.78%）。',
      source: '樂居彙整內政部實價登錄（截至2026-12）',
      updatedDate: '2026-12',
      scope: '住宅大樓去車位統計（台中市全市115Q3建物均價37.5萬）'
    },
    {
      id: 'tn-anping',
      city: '臺南市',
      district: '安平區',
      zone: '五期重劃區 / 國平重劃區',
      buildingAvg: 27.40,
      allTypeAvg: 26.5,
      newBuildRange: [33, 40],
      presaleAvg: 36.3,
      usedRange: [22, 29],
      townhouseRange: [26, 36],
      yoy1: -2.5,
      chg3y: 8.5,
      chg5y: 34.0,
      volume12m: 620,
      volumeYoY: -15.0,
      supplyNote: '新案36.3萬較全區均價27.4萬高出32.4%；台南全市115Q3建物均價28.0萬/坪',
      publicRatioRange: [32, 35.5],
      parkingPrice: 175,
      mgmtFeePerPing: 70,
      ageCurve: { '0-5年': 35.8, '5-10年': 30.0, '10-20年': 24.5, '20-30年': 20.5 },
      historyYears: [2022, 2023, 2024, 2025, 2026],
      historyPrice: [23.8, 25.5, 29.2, 28.1, 27.4],
      historyVolume: [1150, 1210, 1480, 730, 620],
      infra: '市政特區、亞果遊艇碼頭、安平港水岸開發與北外環道路推進，街道寬敞宜居。',
      source: '樂居 ＆ 內政部115Q3實價登錄統計',
      updatedDate: '2026-12',
      scope: '住宅大樓去車位統計'
    },
    {
      id: 'kh-zuoying',
      city: '高雄市',
      district: '左營區',
      zone: '高鐵左營 / 漢神巨蛋 / 生態園區',
      buildingAvg: 32.55,
      allTypeAvg: 30.3,
      newBuildRange: [38, 46],
      presaleAvg: 41.44,
      usedRange: [26, 36],
      townhouseRange: [28, 38],
      yoy1: -1.93,
      chg3y: 5.1,
      chg5y: 29.0,
      volume12m: 966,
      volumeYoY: -16.0,
      supplyNote: '北高雄核心三鐵共構區，銷售中新建案32個；鄰近鼓山美術館區41.20萬/坪',
      publicRatioRange: [33, 36],
      parkingPrice: 200,
      mgmtFeePerPing: 75,
      ageCurve: { '0-5年': 40.97, '5-10年': 38.37, '10-20年': 32.23, '20-30年': 26.06 },
      historyYears: [2022, 2023, 2024, 2025, 2026],
      historyPrice: [28.69, 30.98, 37.14, 33.03, 32.56],
      historyVolume: [1984, 2615, 4028, 1127, 909],
      infra: '高鐵/台鐵/高捷紅線三鐵共構、漢神巨蛋商圈、鄰近台積電楠梓產業園區（北高雄科技S廊帶），機能完整。',
      source: '樂居彙整內政部實價登錄（截至2026-12）',
      updatedDate: '2026-12',
      scope: '住宅大樓去車位統計（高雄市115Q3全市建物均價30.3萬）'
    }
  ];

  // Building types typical public ratios & structure profiles
  const BUILDING_TYPES = {
    presale:  { label: '預售屋（電梯大樓）', publicRatio: 34.5, brokerRate: 0, escrowRate: 0, needsCustomChange: true, defaultAge: 0, renoFactor: 1.0 },
    newbuild: { label: '新成屋（5年內大樓）', publicRatio: 34.0, brokerRate: 0, escrowRate: 0.03, needsCustomChange: false, defaultAge: 2, renoFactor: 1.0 },
    used:     { label: '中古電梯大樓', publicRatio: 30.5, brokerRate: 2.0, escrowRate: 0.03, needsCustomChange: false, defaultAge: 14, renoFactor: 1.35 },
    huaxia:   { label: '華廈（7–10樓）', publicRatio: 25.0, brokerRate: 2.0, escrowRate: 0.03, needsCustomChange: false, defaultAge: 18, renoFactor: 1.40 },
    apt:      { label: '傳統公寓（無電梯）', publicRatio: 8.0, brokerRate: 2.0, escrowRate: 0.03, needsCustomChange: false, defaultAge: 32, renoFactor: 1.65 },
    townhouse:{ label: '透天住宅', publicRatio: 6.0, brokerRate: 2.0, escrowRate: 0.03, needsCustomChange: false, defaultAge: 12, renoFactor: 1.25 }
  };

  // CBC & Ministry of Finance 2026 Mortgage Policy Constants
  const MORTGAGE_POLICIES = {
    fiveBankAvgRate: 2.312, // 2026/10 Central Bank 5 major banks new housing loan avg rate
    updatedDate: '2026-10（利率）/ 2026-09-18（央行修正）/ 2026-08-01（青安3.0）',
    luxuryThresholds: {
      臺北市: 7000,
      新北市: 6000,
      其他縣市: 4000
    },
    luxuryMaxLtv: 30,
    borrowerTiers: {
      first_qingan3: {
        label: '首購（青安3.0 優惠貸款）',
        maxLtv: 80,
        allowGrace: true,
        maxGraceYears: 5,
        maxYears: 40,
        note: '須未滿50歲、年齡+年限≤80、本人年收≤200萬、名下均無房；房價上限 北市3500/新北新竹2500/桃園及其他2000萬；額度 一般1000/新婚1200/育兒1500萬；前3年1.775%，第4–6年逐年加半碼，第7年回復2.275%。'
      },
      first_general: {
        label: '首購（一般銀行首購方案）',
        maxLtv: 80,
        allowGrace: true,
        maxGraceYears: 3,
        maxYears: 30,
        note: '名下無房無貸原則最高8成（視銀行鑑價與收支比核定），2026年10月五大銀行平均利率 2.312%，民營首購常見 2.35%–2.65%。'
      },
      has_home_no_loan: {
        label: '名下有房無貸（首筆房貸）',
        maxLtv: 80,
        allowGrace: false,
        maxGraceYears: 0,
        maxYears: 30,
        note: '依央行第七波管制，名下已有住宅者申辦第1戶房貸不得享有寬限期。'
      },
      second_home: {
        label: '自然人第2戶購屋貸款',
        maxLtv: 70,
        allowGrace: false,
        maxGraceYears: 0,
        maxYears: 30,
        note: '央行於 2026/09/18 將自然人第2戶貸款成數上限由6成調升至7成，仍不得享有寬限期（換屋切結18個月內售出舊屋可個案協商）。'
      },
      third_plus: {
        label: '自然人第3戶以上購屋貸款',
        maxLtv: 30,
        allowGrace: false,
        maxGraceYears: 0,
        maxYears: 30,
        note: '依央行管制最高核貸 3 成、無寬限期。'
      }
    },
    qingan3PriceCap: { 臺北市: 3500, 新北市: 2500, 新竹市: 2500, 新竹縣: 2500, 其他縣市: 2000 },
    qingan3Steps: [
      { yearStart: 1, yearEnd: 3, rate: 1.775, label: '第1–3年（完整優惠2碼）' },
      { yearStart: 4, yearEnd: 4, rate: 1.900, label: '第4年（減半碼）' },
      { yearStart: 5, yearEnd: 5, rate: 2.025, label: '第5年（再減半碼）' },
      { yearStart: 6, yearEnd: 6, rate: 2.150, label: '第6年（再減半碼）' },
      { yearStart: 7, yearEnd: 40, rate: 2.275, label: '第7年起（回復原機動利率）' }
    ]
  };

  // Renovation 4 Tiers (per actual interior construction ping, excluding public area & parking)
  const RENO_TIERS = {
    basic: {
      id: 'basic',
      name: '基礎入住',
      perPing: 3.5,
      designPerPing: 0,
      mgmtPct: 5,
      desc: '保留建商廚衛，施作保護、油漆、超耐磨地板、冷氣包管、窗簾與基本燈具。'
    },
    practical: {
      id: 'practical',
      name: '簡約實用',
      perPing: 5.5,
      designPerPing: 0.4,
      mgmtPct: 8,
      desc: '平釘天花板、玄關/客廳/臥室重點系統櫃收納、基礎水電增設與木作收邊。'
    },
    comfort: {
      id: 'comfort',
      name: '質感舒適',
      perPing: 8.0,
      designPerPing: 0.65,
      mgmtPct: 10,
      desc: '全室風格設計、完整系統櫃＋書房/更衣室訂製、中島餐邊櫃、質感照明與局部格柵木作。'
    },
    custom: {
      id: 'custom',
      name: '高品質客製化',
      perPing: 12.0,
      designPerPing: 0.9,
      mgmtPct: 12,
      desc: '全室客變或格局重塑、石材/實木皮定制、隱藏門、高端廚衛與智能燈控系統。'
    }
  };

  const DEFAULT_RENO_ITEMS = [
    { id: 'r_design', name: '室內設計費', enabled: true, budget: 150000, actual: 0, note: '約 5,000–8,000 元/室內坪' },
    { id: 'r_mgmt', name: '工程監工管理費', enabled: true, budget: 140000, actual: 0, note: '通常為總工程款 8%–12%' },
    { id: 'r_protect', name: '保護與假設工程', enabled: true, budget: 35000, actual: 0, note: '電梯、公設走道及室內地板保護' },
    { id: 'r_demo', name: '拆除工程', enabled: false, budget: 60000, actual: 0, note: '新成屋通常免拆；中古屋視格局微調' },
    { id: 'r_masonry', name: '泥作工程', enabled: false, budget: 120000, actual: 0, note: '中古屋砌牆、貼磚、修補' },
    { id: 'r_waterproof', name: '防水工程', enabled: false, budget: 65000, actual: 0, note: '中古屋衛浴/陽台重做必備' },
    { id: 'r_mep', name: '水電與弱電工程', enabled: true, budget: 125000, actual: 0, note: '迴路增設、插座移位、網路線佈線' },
    { id: 'r_carpentry', name: '木作天花板與造型', enabled: true, budget: 240000, actual: 0, note: '平釘天花、冷氣包管、窗簾盒、隱藏門' },
    { id: 'r_paint', name: '油漆與批土工程', enabled: true, budget: 95000, actual: 0, note: '乳膠漆、跳色牆或特殊塗料' },
    { id: 'r_floor', name: '地板工程', enabled: true, budget: 145000, actual: 0, note: '超耐磨木地板 / SPC石塑地板含收邊' },
    { id: 'r_cabinet', name: '系統櫃工程', enabled: true, budget: 480000, actual: 0, note: '玄關鞋櫃、電視牆、書桌櫃、主臥衣櫃/更衣室' },
    { id: 'r_kitchen', name: '廚房升級 / 中島', enabled: true, budget: 130000, actual: 0, note: '電器櫃、人造石中島或檯面升級' },
    { id: 'r_bath', name: '衛浴五金 / 乾濕分離升級', enabled: true, budget: 45000, actual: 0, note: '浴櫃、暖風機、鏡櫃（新成屋微調）' },
    { id: 'r_light', name: '照明與窗簾工程', enabled: true, budget: 115000, actual: 0, note: '嵌燈、吊燈、蛇行簾/風琴簾' },
    { id: 'r_clean', name: '裝潢後細清工程', enabled: true, budget: 25000, actual: 0, note: '約 800–1,200 元/室內坪' }
  ];

  const DEFAULT_FURNITURE = [
    { id: 'f_sofa', name: '客廳沙發（L型或三人座）', qty: 1, unitPrice: 58000, owned: false, essential: true, actual: 0, timing: '入住時' },
    { id: 'f_table', name: '茶几 / 邊几', qty: 1, unitPrice: 12000, owned: false, essential: false, actual: 0, timing: '入住時' },
    { id: 'f_dining', name: '餐桌（實木/陶板）', qty: 1, unitPrice: 32000, owned: false, essential: true, actual: 0, timing: '入住時' },
    { id: 'f_dchair', name: '餐椅', qty: 4, unitPrice: 4500, owned: false, essential: true, actual: 0, timing: '入住時' },
    { id: 'f_bedframe', name: '主臥雙人床架（Queen/King）', qty: 1, unitPrice: 28000, owned: false, essential: true, actual: 0, timing: '入住時' },
    { id: 'f_mattress', name: '主臥獨立筒床墊', qty: 1, unitPrice: 45000, owned: false, essential: true, actual: 0, timing: '入住時' },
    { id: 'f_desk', name: '雙人書房升降桌', qty: 2, unitPrice: 16000, owned: false, essential: true, actual: 0, timing: '入住時' },
    { id: 'f_chair', name: '人體工學辦公椅', qty: 2, unitPrice: 14000, owned: true, essential: true, actual: 0, timing: '已有設備' },
    { id: 'f_guestbed', name: '客房/多功能室沙發床或單人床', qty: 1, unitPrice: 22000, owned: false, essential: false, actual: 0, timing: '入住後半年' },
    { id: 'f_storage', name: '活動收納層架與雜物櫃', qty: 2, unitPrice: 8000, owned: false, essential: false, actual: 0, timing: '入住後半年' }
  ];

  const DEFAULT_APPLIANCES = [
    { id: 'a_ac', name: '變頻冷暖分離式冷氣（含銅管安裝）', qty: 4, unitPrice: 42000, owned: false, essential: true, actual: 0, timing: '裝潢末期' },
    { id: 'a_fridge', name: '變頻多門冰箱（500–600L）', qty: 1, unitPrice: 52000, owned: false, essential: true, actual: 0, timing: '入住時' },
    { id: 'a_washer', name: '滾筒洗衣機', qty: 1, unitPrice: 36000, owned: false, essential: true, actual: 0, timing: '入住時' },
    { id: 'a_dryer', name: '熱泵式乾衣機', qty: 1, unitPrice: 32000, owned: false, essential: false, actual: 0, timing: '入住時' },
    { id: 'a_dishwasher', name: '嵌入式洗碗機（13人份）', qty: 1, unitPrice: 42000, owned: false, essential: true, actual: 0, timing: '裝潢末期' },
    { id: 'a_tv', name: '65吋 4K 電視＋壁掛架', qty: 1, unitPrice: 35000, owned: false, essential: true, actual: 0, timing: '入住時' },
    { id: 'a_kitchen', name: '廚房小家電（淨水器/蒸烤微波爐）', qty: 1, unitPrice: 38000, owned: false, essential: true, actual: 0, timing: '入住時' },
    { id: 'a_dehum', name: '除濕機（一級能效）', qty: 2, unitPrice: 13500, owned: false, essential: true, actual: 0, timing: '入住時' },
    { id: 'a_air', name: '空氣清淨機', qty: 1, unitPrice: 14000, owned: true, essential: false, actual: 0, timing: '已有設備' },
    { id: 'a_robot', name: '掃拖機器人（自動集塵）', qty: 1, unitPrice: 26000, owned: false, essential: false, actual: 0, timing: '入住後半年' },
    { id: 'a_lock', name: '電子門鎖升級（指紋/人臉）', qty: 1, unitPrice: 22000, owned: false, essential: false, actual: 0, timing: '交屋前' }
  ];

  // Default Couple Profile State (Taoyuan Zhonglu 3-room + parking practical baseline)
  function createDefaultState() {
    return {
      schemaVersion: 1,
      activeScenarioName: '預設方案｜桃園中路新成屋（夫妻雙人舒適三房）',
      activeRegionId: 'ty-zhonglu',
      customRegions: [],

      // Section 4: Space Planner
      space: {
        currentResidents: 2,
        futureResidents: 3,
        rooms: 3,
        bathrooms: 2,
        parkingCount: 1,
        parkingType: '坡道平面',
        storageLevel: 'standard', // minimal | standard | high
        toggles: {
          doubleStudy: true,
          walkInCloset: true,
          guestRoom: false,
          kitchenIsland: true,
          separateDining: true,
          fitnessYoga: false,
          pianoSpace: false,
          balconyDouble: true
        },
        specialNotes: '落塵玄關區、雙人並排工作桌需 240cm 牆面、後陽台須容納洗烘疊放與除濕空間',
        areas: {
          living: 5.0,
          dining: 2.5,
          kitchen: 2.5,
          islandExtra: 1.0,
          masterBed: 4.5,
          walkInCloset: 2.0,
          doubleStudy: 3.5,
          guestRoom: 3.0,
          bathPerUnit: 1.5,
          storage: 1.5,
          fitnessYoga: 2.0,
          pianoSpace: 1.2,
          balcony: 2.2
        },
        circulationWallPct: 16, // 玄關、走道、柱牆體係數 (%)
        targetPublicRatio: 34.0,
        parkingPing: 9.5
      },

      // Section 5: Efficiency Analyzer
      efficiency: {
        totalTitlePing: 49.5, // 權狀總坪數（含車位）
        parkingPing: 9.5,
        mainBuildingPing: 24.2, // 主建物
        auxiliaryPing: 2.2, // 附屬建物（陽台）
        sharedPing: 13.6, // 共有部分（不含車位）
        wallColumnLossPct: 8.5, // 室內牆體與柱體折減估算
        scores: {
          corridor: 4,
          columns: 4,
          furnitureFit: 4,
          daylight: 4,
          ventilation: 4,
          storageWall: 4,
          roomShape: 4
        }
      },

      // Section 6: Market Valuation Subject & Comparables
      valuation: {
        subject: {
          name: '目標評估物件（請填寫實際建案/社區）',
          city: '桃園市',
          district: '桃園區',
          address: '中路重劃區正光路生活圈',
          builder: '',
          buildingType: 'newbuild',
          age: 2,
          floor: 9,
          totalFloors: 15,
          totalPing: 49.5,
          parkingPing: 9.5,
          askingTotal: 2280, // 萬（含車位）
          parkingPrice: 230, // 萬
          layout: '3房2廳2衛',
          facing: '朝南',
          decorState: 'standard', // bare | standard | light | fine
          pros: '近風禾公園、雙面採光、邊間衛浴開窗',
          cons: '無捷運步行可達、管理費偏高'
        },
        // IMPORTANT: Starts empty! Never fabricates real LVR transactions.
        comparables: [],
        demoModeActive: false
      },

      // Section 7 & 8: Budget, Finance & One-Time Costs
      budget: {
        mode: 'A', // 'A' forward from price | 'B' reverse from finances
        // Property & Loan params
        housePrice: 2050, // 不含車位房屋價格（萬）
        landPriceSharePct: 35, // 房地比土地參考比例（若可取得）
        parkingPrice: 230, // 車位價格（萬）
        buildingType: 'newbuild',
        bankAppraisal: 2280, // 銀行鑑價總額（萬，含車位）
        borrowerTier: 'first_general', // first_qingan3 | first_general | has_home_no_loan | second_home | third_plus
        qinganFamilyType: 'newlywed', // general(1000) | newlywed(1200) | child(1500)
        requestedLtv: 80, // %
        interestRate: 2.312, // % (CBC 2026/10 5-bank avg)
        loanYears: 30,
        graceYears: 3,
        repaymentMethod: 'equal_pi', // equal_pi | equal_principal
        useQinganSteps: false,
        earlyPayYear: 0, // 0 = disabled
        earlyPayAmount: 100, // 萬
        extraMonthlyPrincipal: 0, // 元

        // Household Financial Profile (Section 7 Mode B)
        finance: {
          husbandMonthlyNet: 95000,
          wifeMonthlyNet: 85000,
          annualBonus: 360000,
          annualInvestIncome: 120000,
          cashAssets: 5500000,
          liquidInvestAssets: 4500000,
          maxCashForHome: 6800000,
          keepInvestPrincipal: 2500000,
          emergencyMonths: 12,
          monthlyLivingExpense: 55000,
          existingMonthlyDebt: 0,
          monthlyInvestGoal: 30000,
          annualTravelBudget: 180000,
          maxMonthlyHousingCap: 75000,
          // Customizable safety thresholds (% of monthly effective income)
          conservativeRatio: 28,
          comfortRatio: 35,
          maxRatio: 45
        },

        // Section 8 Legal Tax Bases (NEVER multiply contract price directly!)
        taxBases: {
          assessedHouseValue: 1100000, // 房屋評定現值（元，新成屋大樓3房常見約90–150萬）
          announcedLandValue: 2600000, // 土地公告現值（元，印花稅用）
          declaredLandValue: 850000,   // 土地申報地價（元，移轉規費與地價稅用）
          singleSelfUseHouseTax: true  // 囤房稅2.0全國單一自住 1.0% vs 一般自住 1.2%
        },

        // Section 8 One-Time Costs (every item editable & toggleable)
        oneTimeItems: {
          brokerFee:     { enabled: false, ratePct: 1.5, fixed: 0, mode: 'pct_total', label: '仲介服務費（成屋買方上限2%）' },
          scrivenerFee:  { enabled: true,  ratePct: 0,   fixed: 18000, mode: 'fixed', label: '代書費（移轉＋抵押設定＋實登）' },
          deedTax:       { enabled: true,  ratePct: 6.0, fixed: 0, mode: 'deed_tax', label: '契稅（房屋評定現值 × 6%）' },
          stampTax:      { enabled: true,  ratePct: 0.1, fixed: 0, mode: 'stamp_tax', label: '印花稅（(房屋評定＋土地公告現值) × 0.1%）' },
          transferReg:   { enabled: true,  ratePct: 0.1, fixed: 240, mode: 'transfer_reg', label: '所有權移轉登記規費（(評定現值＋申報地價)×0.1%＋書狀）' },
          mortgageReg:   { enabled: true,  ratePct: 0.1, fixed: 80, mode: 'mortgage_reg', label: '抵押權設定規費（貸款金額×1.2×0.1%＋書狀）' },
          bankSetupFee:  { enabled: true,  ratePct: 0,   fixed: 6000, mode: 'fixed', label: '銀行貸款開辦費與徵信費' },
          appraisalFee:  { enabled: true,  ratePct: 0,   fixed: 3000, mode: 'fixed', label: '銀行不動產鑑價費' },
          escrowFee:     { enabled: true,  ratePct: 0.03,fixed: 0, mode: 'pct_total', label: '履約保證費（成交價0.06%買賣各半＝0.03%）' },
          inspectionFee: { enabled: true,  ratePct: 0,   fixed: 18000, mode: 'fixed', label: '專業驗屋費' },
          handoverFee:   { enabled: true,  ratePct: 0,   fixed: 80000, mode: 'fixed', label: '交屋代收款與過戶雜費（預繳管理費/水電瓦斯等）' },
          customChange:  { enabled: false, ratePct: 0,   fixed: 50000, mode: 'fixed', label: '預售屋客變費用' },
          miscFee:       { enabled: true,  ratePct: 0,   fixed: 20000, mode: 'fixed', label: '其他雜支（火地震險首年/代辦郵資/門鎖等）' }
        },

        // Presale payment schedule (% of total contract price)
        presaleSchedule: [
          { stage: '訂金（下訂）', timing: '第 0 個月', pct: 1 },
          { stage: '簽約金', timing: '第 1 個月', pct: 4 },
          { stage: '開工款', timing: '第 3 個月', pct: 3 },
          { stage: '工程期款（結構體）', timing: '第 6–24 個月分期', pct: 7 },
          { stage: '使照取得與對保', timing: '第 30 個月', pct: 0 },
          { stage: '交屋保留款（法定5%）', timing: '第 33 個月交屋', pct: 5 }
        ]
      },

      // Section 9: Renovation, Furniture & Appliances
      renovation: {
        calcMode: 'per_ping', // 'per_ping' | 'itemized' (MUTUALLY EXCLUSIVE!)
        tierId: 'comfort',
        useAutoInteriorPing: true,
        customInteriorPing: 24.2,
        customPerPing: 8.0,
        designPerPing: 0.65,
        mgmtPct: 10,
        conditionFactor: 1.0, // 1.0 newbuild | 1.35 used | 1.65 old
        contingencyPct: 10, // 追加工程預備金 %
        movingCost: 25000,
        items: JSON.parse(JSON.stringify(DEFAULT_RENO_ITEMS)),
        furniture: JSON.parse(JSON.stringify(DEFAULT_FURNITURE)),
        appliances: JSON.parse(JSON.stringify(DEFAULT_APPLIANCES))
      },

      // Section 10: Long-term Ownership Costs
      ownership: {
        mgmtFeePerPing: 80, // 元/月/房屋權狀坪（不含車位）
        parkingMgmtFee: 500, // 元/月/車位
        annualInsurance: 2800, // 住宅火險＋基本地震險
        monthlyUtilities: 3200, // 水電瓦斯
        monthlyInternet: 1000, // 網路
        annualPublicRepair: 6000, // 公共修繕分攤
        annualHomeMaintenance: 24000, // 室內年度維護預備金
        annualApplianceReplace: 30000, // 家具家電汰換預備金
        overrideHouseTax: null,
        overrideLandTax: null
      },

      // Section 11: Financial Health & Stress Testing
      stress: {
        rateHike: 0, // 0, 0.5, 1.0, 2.0
        incomeDropPct: 0, // 0–50
        singleEarnerOut: 'none', // 'none' | 'husband' | 'wife'
        singleEarnerMonths: 6,
        renoOverrunPct: 0, // 0–40
        appraisalCutPct: 0, // 0–20
        investIncomeDropPct: 0, // 0–100
        homeValueDropPct: 0, // 0–30
        emergencyShock: 0, // 元（例如 500000）
        // Opportunity Cost Simulator
        opp: {
          monthlyRent: 28000,
          rentInflationPct: 2.0,
          homeAppreciationPct: 2.0,
          investReturnRate: 5.0, // 3% / 5% / 7% scenario
          horizonYears: 20
        }
      },

      // Section 12: Property Shortlist & Comparison
      comparison: {
        weights: {
          priceFairness: 25,
          spaceComfort: 25,
          financialSafety: 25,
          livingQuality: 15,
          assetQuality: 10
        },
        selectedIds: ['prop-sample-1', 'prop-sample-2', 'prop-sample-3'],
        scenarioTargetId: 'prop-sample-1',
        properties: [
          {
            id: 'prop-sample-1',
            isTemplate: true,
            name: '【範例】中路重劃區・公園景觀新成屋',
            regionId: 'ty-zhonglu',
            city: '桃園市',
            district: '桃園區',
            builder: '範例參考（請改為實看建商）',
            url: '',
            imageData: '',
            buildingType: 'newbuild',
            age: 2,
            totalPrice: 2280,
            parkingPrice: 230,
            fairHousePrice: 2090, // 不含車位合理參考
            totalPing: 49.5,
            parkingPing: 9.5,
            mainPing: 24.2,
            auxPing: 2.2,
            publicRatio: 34.0,
            ltv: 80,
            rate: 2.312,
            loanYears: 30,
            renoBudget: 240,
            mgmtFeePerPing: 80,
            scores: { transit: 3.5, amenity: 4.0, builder: 4.2, resale: 4.3, layout: 4.3 },
            notes: '參考 2026 中路新案均價 52.3 萬/坪設定之範例物件。開車上國道2號 5 分鐘，近風禾公園。',
            pros: '街廓整齊、屋齡新、純住宅安靜、室內尺度達夫妻舒適線',
            cons: '無捷運站、總價與裝潢入住現金壓力略高'
          },
          {
            id: 'prop-sample-2',
            isTemplate: true,
            name: '【範例】藝文特區・成熟商圈12年電梯大樓',
            regionId: 'ty-yiwen',
            city: '桃園市',
            district: '桃園區',
            builder: '範例參考（請改為實看建商）',
            url: '',
            imageData: '',
            buildingType: 'used',
            age: 12,
            totalPrice: 2050,
            parkingPrice: 210,
            fairHousePrice: 1880,
            totalPing: 50.0,
            parkingPing: 9.0,
            mainPing: 26.0,
            auxPing: 2.4,
            publicRatio: 30.7,
            ltv: 80,
            rate: 2.312,
            loanYears: 30,
            renoBudget: 290,
            mgmtFeePerPing: 75,
            scores: { transit: 4.5, amenity: 5.0, builder: 4.0, resale: 4.6, layout: 4.1 },
            notes: '參考 2026 藝文中古大樓 44–46 萬/坪設定。公設比低室內實坪大，未來近綠線 G11 站。',
            pros: '生活機能極佳、實坪大坪效高、捷運綠線題材保值性強',
            cons: '屋齡逾10年須編列較高水電與翻新裝潢預算、另有仲介費'
          },
          {
            id: 'prop-sample-3',
            isTemplate: true,
            name: '【範例】龜山 A7・機捷通勤 4 年新大樓',
            regionId: 'ty-guishan-a7',
            city: '桃園市',
            district: '龜山區',
            builder: '範例參考（請改為實看建商）',
            url: '',
            imageData: '',
            buildingType: 'newbuild',
            age: 4,
            totalPrice: 1880,
            parkingPrice: 210,
            fairHousePrice: 1690,
            totalPing: 46.5,
            parkingPing: 9.5,
            mainPing: 22.4,
            auxPing: 2.0,
            publicRatio: 34.1,
            ltv: 80,
            rate: 2.312,
            loanYears: 30,
            renoBudget: 185,
            mgmtFeePerPing: 75,
            scores: { transit: 4.6, amenity: 3.4, builder: 3.7, resale: 3.8, layout: 3.9 },
            notes: '參考 2026 龜山 A7 均價 45.1 萬/坪設定。總價壓在青安3.0 桃園 2,000 萬上限內！',
            pros: '符合青安3.0總價門檻、機捷通勤雙北便利、月付輕鬆保留資產多',
            cons: '室內實坪略小、重劃區供給量大未來轉售競爭高'
          }
        ]
      }
    };
  }

  // Clearly labeled synthetic demo comparables ONLY loaded when user explicitly clicks the training button
  function getDemoTrainingComparables(regionId) {
    const region = MARKET_REGIONS.find(r => r.id === regionId) || MARKET_REGIONS[0];
    const base = region.buildingAvg || 50;
    return [
      { id: 'demo-1', isDemo: true, date: '2026-10', community: '（演練樣本）同社區 A 棟', district: region.district, sameCommunity: true, buildingType: 'newbuild', age: 2, floor: 8, totalFloors: 15, totalPing: 48.8, parkingPing: 9.5, totalPrice: Math.round((base * 1.01) * 39.3 + region.parkingPrice), parkingPrice: region.parkingPrice, note: '', isSpecial: false },
      { id: 'demo-2', isDemo: true, date: '2026-09', community: '（演練樣本）同社區 B 棟', district: region.district, sameCommunity: true, buildingType: 'newbuild', age: 2, floor: 11, totalFloors: 15, totalPing: 50.2, parkingPing: 9.5, totalPrice: Math.round((base * 1.03) * 40.7 + region.parkingPrice), parkingPrice: region.parkingPrice, note: '', isSpecial: false },
      { id: 'demo-3', isDemo: true, date: '2026-08', community: '（演練樣本）同社區 A 棟', district: region.district, sameCommunity: true, buildingType: 'newbuild', age: 2, floor: 5, totalFloors: 15, totalPing: 48.8, parkingPing: 9.5, totalPrice: Math.round((base * 0.98) * 39.3 + region.parkingPrice), parkingPrice: region.parkingPrice, note: '', isSpecial: false },
      { id: 'demo-4', isDemo: true, date: '2026-07', community: '（演練樣本）鄰近社區一', district: region.district, sameCommunity: false, buildingType: 'newbuild', age: 3, floor: 10, totalFloors: 14, totalPing: 47.0, parkingPing: 9.2, totalPrice: Math.round((base * 0.99) * 37.8 + region.parkingPrice), parkingPrice: region.parkingPrice, note: '', isSpecial: false },
      { id: 'demo-5', isDemo: true, date: '2026-06', community: '（演練樣本）鄰近社區二', district: region.district, sameCommunity: false, buildingType: 'newbuild', age: 4, floor: 7, totalFloors: 15, totalPing: 51.5, parkingPing: 9.5, totalPrice: Math.round((base * 0.96) * 42.0 + region.parkingPrice), parkingPrice: region.parkingPrice, note: '', isSpecial: false },
      { id: 'demo-6', isDemo: true, date: '2026-05', community: '（演練樣本）親友特殊交易', district: region.district, sameCommunity: true, buildingType: 'newbuild', age: 2, floor: 6, totalFloors: 15, totalPing: 48.8, parkingPing: 9.5, totalPrice: Math.round((base * 0.78) * 39.3 + region.parkingPrice), parkingPrice: region.parkingPrice, note: '親友、員工、共有人或其他特殊關係間之交易', isSpecial: true }
    ];
  }

  return {
    DATA_META,
    MOI_PRICE_INDEX,
    MARKET_REGIONS,
    BUILDING_TYPES,
    MORTGAGE_POLICIES,
    RENO_TIERS,
    DEFAULT_RENO_ITEMS,
    DEFAULT_FURNITURE,
    DEFAULT_APPLIANCES,
    createDefaultState,
    getDemoTrainingComparables
  };
})();

if (typeof module !== 'undefined' && module.exports) {
  module.exports = HB_DATA;
}
