// Automated mathematical & business-logic unit tests for Home Blueprint Engine
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const HB_DATA = require('../src/data.js');
const HB_ENGINE = require('../src/engine.js');

console.log('Running Home Blueprint Engine Unit Tests...\n');

// Test 1: Space Planner & Efficiency Separation
{
  const state = HB_DATA.createDefaultState();
  const sp = HB_ENGINE.computeSpace(state);
  assert(sp.minMainPing < sp.comfortableMainPing && sp.comfortableMainPing < sp.idealMainPing, 'Space tiers should be strictly ordered');
  assert(sp.targetHouseGrossComfort > sp.comfortableExclusivePing, 'Gross title ping must exceed exclusive ping when public ratio > 0');
  assert(sp.marginalItems.length >= 6, 'Should calculate marginal cost per added space');

  const eff = HB_ENGINE.computeEfficiency(state);
  assert.equal(eff.houseTitlePing, 40.0, '49.5 total - 9.5 parking = 40.0 house title ping');
  assert.equal(eff.exclusivePing, 26.4, '24.2 main + 2.2 balcony = 26.4 exclusive ping');
  assert.equal(eff.sharedPing, 13.6, '40.0 - 26.4 = 13.6 shared ping');
  assert.equal(eff.publicRatioPct, 34.0, '13.6 / 40.0 = 34.0% public ratio');
  assert(eff.usableFurnishablePing < eff.mainBuildingPing, 'Usable area must deduct wall/column loss and exclude balcony');
  // Unit price MUST exclude parking price (2050 / 40 = 51.25)
  assert.equal(eff.pricePerTitlePing, 51.25, 'Price per title ping must exclude parking price & ping');
  console.log('✓ Test 1 PASSED: Space Planner & 8-layer Efficiency separation');
}

// Test 2: Valuation Engine Strict Sample Sufficiency & MOI Official CSV Parser
{
  const state = HB_DATA.createDefaultState();
  const valEmpty = HB_ENGINE.computeValuation(state);
  assert.equal(valEmpty.sufficient, false, 'Default comparables must be empty and NOT fabricate transactions');
  assert.equal(valEmpty.verdict, 'insufficient', 'Must refuse to force fair price when < 3 samples');

  // Test Official MOI CSV format (sqm -> ping, NTD -> Wan, parking deducted, special trade auto-detected)
  const moiCsv = [
    '鄉鎮市區,土地位置建物門牌,交易年月日,移轉層次,總樓層數,建築完成年月,建物移轉總面積平方公尺,總價元,車位移轉總面積平方公尺,車位總價元,備註',
    'district,address,tx_date,floor,total_floor,build_date,area_sqm,price_ntd,park_sqm,park_ntd,note',
    '桃園區,正光路100號,1150915,九層,十五層,1130501,163.64,22500000,31.40,2300000,',
    '桃園區,正光路102號,1150820,八層,十五層,1130501,160.33,21800000,31.40,2300000,',
    '桃園區,正光路106號,1150710,十二層,十五層,1130501,165.29,23100000,31.40,2300000,',
    '桃園區,正光路108號,1150610,六層,十五層,1130501,163.64,17500000,31.40,2300000,親友、員工、共有人或其他特殊關係間之交易'
  ].join('\n');

  const parsed = HB_ENGINE.parseLvrCsv(moiCsv, '正光路');
  assert.equal(parsed.records.length, 4, 'Should parse 4 official MOI rows');
  assert.equal(parsed.records[3].isSpecial, true, 'Must auto-detect special relationship trade from 備註');
  assert(Math.abs(parsed.records[0].totalPing - 49.5) < 0.1, '163.64 sqm should convert to ~49.5 ping');

  state.valuation.comparables = parsed.records;
  const valFull = HB_ENGINE.computeValuation(state);
  assert.equal(valFull.sufficient, true, '3 valid non-special comps must unlock valuation');
  assert.equal(valFull.sampleCount, 3, 'Special trade must be excluded from sampleCount');
  assert.equal(valFull.specialCount, 1, 'Special trade count = 1');
  assert(valFull.fairUnitMid > 48 && valFull.fairUnitMid < 56, `Fair unit price (${valFull.fairUnitMid}) should accurately reflect ~50.5-52萬/坪`);
  assert(valFull.rationale.length >= 4, 'Must provide multi-point written rationale, not just a score');
  console.log('✓ Test 2 PASSED: Valuation sample sufficiency guard, MOI CSV parser & parking-excluded pricing');
}

// Test 3: Legal Taiwan Tax Bases (NEVER multiply contract price by 6%!)
{
  const state = HB_DATA.createDefaultState();
  const res = HB_ENGINE.computeAll(state);
  const deedRow = res.budget.oneTime.rows.find(r => r.key === 'deedTax');
  const stampRow = res.budget.oneTime.rows.find(r => r.key === 'stampTax');
  const mortRegRow = res.budget.oneTime.rows.find(r => r.key === 'mortgageReg');
  // Assessed house value = 1,100,000 -> Deed tax = 66,000 (NOT 22,800,000 * 6% = 1,368,000!)
  assert.equal(deedRow.amount, 66000, 'Deed tax must be 6% of assessed house value (1,100,000 * 6% = 66,000)');
  // Stamp tax = (1,100,000 + 2,600,000) * 0.1% = 3,700
  assert.equal(stampRow.amount, 3700, 'Stamp tax must be 0.1% of (assessedHouse + announcedLand)');
  // Mortgage reg = actualLoan(18,240,000) * 1.2 * 0.1% + 80 = 21,968
  assert.equal(mortRegRow.amount, Math.round(18240000 * 1.2 * 0.001) + 80, 'Mortgage registration fee must use 1.2x loan amount * 0.1% + 80');
  console.log('✓ Test 3 PASSED: Taiwan legal tax bases (Deed 6%, Stamp 0.1%, Reg 0.1%, Mortgage 1.2x)');
}

// Test 4: CBC Credit Control, Luxury Threshold & Bank Appraisal Shortfall
{
  const state = HB_DATA.createDefaultState();
  // Case A: Bank appraisal lower than contract price
  state.budget.housePrice = 2050;
  state.budget.parkingPrice = 230; // total 2280
  state.budget.bankAppraisal = 2000;
  state.budget.requestedLtv = 80;
  let res = HB_ENGINE.computeAll(state);
  assert.equal(res.budget.actualLoanWan, 1600, 'Loan must cap at 80% of 2000W appraisal = 1600W');
  assert.equal(res.budget.appraisalShortfallWan, 224, 'Shortfall = 2280*0.8 (1824) - 1600 = 224W');
  assert.equal(res.budget.downPaymentWan, 680, 'Down payment must cover shortfall (2280 - 1600 = 680W)');

  // Case B: Taoyuan 4,000W luxury threshold triggers 30% max LTV & 0 grace years
  state.budget.housePrice = 3900;
  state.budget.parkingPrice = 250; // total 4150 >= 4000
  state.budget.bankAppraisal = 4150;
  state.budget.requestedLtv = 80;
  state.budget.graceYears = 3;
  res = HB_ENGINE.computeAll(state);
  assert.equal(res.budget.isLuxury, true, 'Taoyuan >= 4000W must trigger CBC luxury cap');
  assert.equal(res.budget.effectiveLtvPct, 30, 'Luxury LTV must cap at 30%');
  assert.equal(res.budget.effectiveGraceYears, 0, 'Luxury loans cannot have grace period');

  // Case C: 2nd Home (Sept 2026 CBC rule: max 70% LTV, 0 grace)
  const s2 = HB_DATA.createDefaultState();
  s2.budget.borrowerTier = 'second_home';
  s2.budget.requestedLtv = 80;
  s2.budget.graceYears = 3;
  const r2 = HB_ENGINE.computeAll(s2);
  assert.equal(r2.budget.effectiveLtvPct, 70, '2026/09 2nd home max LTV must cap at 70%');
  assert.equal(r2.budget.effectiveGraceYears, 0, '2nd home cannot have grace period');
  console.log('✓ Test 4 PASSED: Bank appraisal shortfall, CBC luxury 4000W cap & 2nd-home 70% rules');
}

// Test 5: Renovation Mutually Exclusive Modes (No Double Counting!)
{
  const state = HB_DATA.createDefaultState();
  state.renovation.calcMode = 'per_ping';
  const r1 = HB_ENGINE.computeAll(state).renovation;
  state.renovation.calcMode = 'itemized';
  const r2 = HB_ENGINE.computeAll(state).renovation;
  assert.equal(r1.engineeringNtd, r1.perPingBreakdown.totalNtd, 'Per-ping mode must ONLY count per-ping total');
  assert.equal(r2.engineeringNtd, r2.itemizedEffectiveNtd, 'Itemized mode must ONLY count itemized total');
  assert(r1.engineeringNtd !== r1.perPingBreakdown.totalNtd + r1.itemizedEffectiveNtd, 'Modes must NEVER double count');
  console.log('✓ Test 5 PASSED: Mutually exclusive renovation per-ping vs itemized calculation');
}

// Test 6: Mortgage Amortization, Early Repayment, & Cashflow vs Holding Cost Separation
{
  const state = HB_DATA.createDefaultState();
  state.budget.graceYears = 0;
  const baseRes = HB_ENGINE.computeAll(state);
  // True holding cost must strictly exclude principal repayment
  assert.equal(
    baseRes.ownership.monthlyCashOutflow - baseRes.ownership.monthlyTrueHoldingCost,
    baseRes.ownership.monthlyPrincipalFirst,
    'Cashflow minus True Holding Cost must equal exact monthly principal repaid'
  );

  // Equal principal total interest must be lower than equal P+I total interest
  assert(baseRes.budget.altMortgage.totalInterest < baseRes.budget.mortgage.totalInterest, 'Equal principal should have lower total interest than equal P+I');

  // Early repayment must reduce total interest and payoff months
  state.budget.earlyPayYear = 5;
  state.budget.earlyPayAmount = 200;
  const earlyRes = HB_ENGINE.computeAll(state);
  assert(earlyRes.budget.earlyRepayInterestSaved > 500000, '200W lump repayment at year 5 should save significant interest');
  assert(earlyRes.budget.earlyRepayMonthsSaved > 30, '200W lump repayment should shorten payoff duration');
  console.log('✓ Test 6 PASSED: Mortgage amortization, early repayment savings & cashflow/holding separation');
}

// Test 7: Reverse Affordability & Stress Test Monotonicity
{
  const state = HB_DATA.createDefaultState();
  const base = HB_ENGINE.computeAll(state);
  assert(base.reverse.conservative.totalPriceWan <= base.reverse.comfort.totalPriceWan, 'Conservative <= Comfort budget');
  assert(base.reverse.comfort.totalPriceWan <= base.reverse.maxTier.totalPriceWan, 'Comfort <= Max budget');

  // Apply stress: +2% rate hike & husband out of income
  state.stress.rateHike = 2.0;
  state.stress.singleEarnerOut = 'husband';
  const stressed = HB_ENGINE.computeAll(state);
  assert(stressed.health.stressedMonthlyHousing > base.health.stressedMonthlyHousing, '+2% rate hike must increase monthly housing cost');
  assert(stressed.health.stressedMonthlyIncome < base.health.stressedMonthlyIncome, 'Single earner outage must reduce income');
  assert(stressed.health.stressedEssentialSurplus < base.health.stressedEssentialSurplus, 'Stress must reduce surplus');
  console.log('✓ Test 7 PASSED: Reverse affordability tiers & 8-factor stress test behavior');
}

console.log('\nALL 7 UNIT TEST SUITES PASSED SUCCESSFULLY!');
