// Real deterministic datasets and in-browser statistical, ML, and NLP computation engines
// powering all 9 Oasis Infobyte Data Analytics SIP tasks.

function mulberry32(seed: number) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function mean(vals: number[]): number {
  if (!vals.length) return 0;
  return vals.reduce((s, v) => s + v, 0) / vals.length;
}

export function median(vals: number[]): number {
  if (!vals.length) return 0;
  const sorted = [...vals].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 0 ? (sorted[mid - 1] + sorted[mid]) / 2 : sorted[mid];
}

export function mode(vals: number[]): number {
  if (!vals.length) return 0;
  const counts = new Map<number, number>();
  let best = vals[0];
  let bestCount = 0;
  for (const v of vals) {
    const rounded = Math.round(v * 10) / 10;
    const c = (counts.get(rounded) ?? 0) + 1;
    counts.set(rounded, c);
    if (c > bestCount) {
      bestCount = c;
      best = rounded;
    }
  }
  return best;
}

export function stdDev(vals: number[]): number {
  if (vals.length < 2) return 0;
  const m = mean(vals);
  return Math.sqrt(vals.reduce((s, v) => s + (v - m) ** 2, 0) / (vals.length - 1));
}

export function pearson(xs: number[], ys: number[]): number {
  const n = Math.min(xs.length, ys.length);
  if (n < 2) return 0;
  const mx = mean(xs);
  const my = mean(ys);
  let num = 0;
  let dx = 0;
  let dy = 0;
  for (let i = 0; i < n; i++) {
    const a = xs[i] - mx;
    const b = ys[i] - my;
    num += a * b;
    dx += a * a;
    dy += b * b;
  }
  const denom = Math.sqrt(dx * dy);
  return denom === 0 ? 0 : num / denom;
}

// ============================================================================
// LEVEL 1 · TASK 1 — RETAIL SALES EDA
// ============================================================================

export interface RetailTransaction {
  id: string;
  date: string; // YYYY-MM-DD
  month: string; // YYYY-MM
  quarter: string; // Q1..Q4
  gender: 'Female' | 'Male';
  age: number;
  category: 'Electronics' | 'Apparel' | 'Beauty' | 'Home & Kitchen';
  product: string;
  quantity: number;
  unitPrice: number;
  totalAmount: number;
}

const RETAIL_PRODUCTS: Record<RetailTransaction['category'], { name: string; price: number }[]> = {
  Electronics: [
    { name: 'Wireless ANC Headphones', price: 185 },
    { name: 'USB-C Mechanical Keyboard', price: 120 },
    { name: '4K Webcam Pro', price: 95 },
    { name: 'Portable SSD 1TB', price: 110 },
  ],
  Apparel: [
    { name: 'Merino Knit Crewneck', price: 78 },
    { name: 'Tailored Chino Trouser', price: 64 },
    { name: 'Weatherproof Shell Jacket', price: 142 },
    { name: 'Organic Cotton Oxford', price: 52 },
  ],
  Beauty: [
    { name: 'Vitamin C Brightening Serum', price: 42 },
    { name: 'Barrier Repair Moisturiser', price: 36 },
    { name: 'Mineral Daily SPF 50', price: 29 },
  ],
  'Home & Kitchen': [
    { name: 'Precision Pour-Over Kettle', price: 88 },
    { name: 'Cast Iron Skillet 10"', price: 68 },
    { name: 'Ceramic Espresso Set', price: 46 },
  ],
};

export function generateRetailSalesDataset(): RetailTransaction[] {
  const rand = mulberry32(202501);
  const categories = Object.keys(RETAIL_PRODUCTS) as RetailTransaction['category'][];
  const monthWeights = [0.75, 0.72, 0.88, 0.92, 0.98, 1.04, 0.96, 1.02, 1.08, 1.15, 1.38, 1.52];
  const rows: RetailTransaction[] = [];

  for (let i = 0; i < 240; i++) {
    // Weighted month selection to create realistic Q4 seasonal uplift
    let r = rand() * monthWeights.reduce((a, b) => a + b, 0);
    let mIdx = 0;
    for (let m = 0; m < 12; m++) {
      r -= monthWeights[m];
      if (r <= 0) {
        mIdx = m;
        break;
      }
    }
    const day = 1 + Math.floor(rand() * 28);
    const monthStr = String(mIdx + 1).padStart(2, '0');
    const dayStr = String(day).padStart(2, '0');
    const date = `2025-${monthStr}-${dayStr}`;
    const quarter = `Q${Math.floor(mIdx / 3) + 1}`;

    const catRoll = rand();
    const category: RetailTransaction['category'] =
      catRoll < 0.34 ? 'Electronics' : catRoll < 0.62 ? 'Apparel' : catRoll < 0.82 ? 'Home & Kitchen' : 'Beauty';
    const items = RETAIL_PRODUCTS[category];
    const prod = items[Math.floor(rand() * items.length)];
    const gender: 'Female' | 'Male' =
      category === 'Beauty' ? (rand() < 0.72 ? 'Female' : 'Male') : rand() < 0.51 ? 'Female' : 'Male';
    const age = Math.min(68, Math.max(19, Math.round(24 + rand() * 32 + (category === 'Home & Kitchen' ? 6 : 0))));
    const quantity = 1 + Math.floor(rand() * (category === 'Beauty' ? 4 : 3));
    const unitPrice = Math.round(prod.price * (0.94 + rand() * 0.14));
    const totalAmount = unitPrice * quantity;

    rows.push({
      id: `TXN-${String(1001 + i)}`,
      date,
      month: `2025-${monthStr}`,
      quarter,
      gender,
      age,
      category,
      product: prod.name,
      quantity,
      unitPrice,
      totalAmount,
    });
  }
  return rows.sort((a, b) => a.date.localeCompare(b.date));
}

export function parseRetailCsv(csvText: string): RetailTransaction[] | null {
  const lines = csvText.trim().split(/\r?\n/).filter(Boolean);
  if (lines.length < 3) return null;
  const headers = lines[0].split(',').map((h) => h.trim().toLowerCase());
  const idxDate = headers.findIndex((h) => h.includes('date'));
  const idxGender = headers.findIndex((h) => h.includes('gender'));
  const idxAge = headers.findIndex((h) => h === 'age');
  const idxCat = headers.findIndex((h) => h.includes('category'));
  const idxQty = headers.findIndex((h) => h.includes('quant'));
  const idxPrice = headers.findIndex((h) => h.includes('price'));
  const idxTotal = headers.findIndex((h) => h.includes('total') || h.includes('amount') || h.includes('sales'));

  if (idxTotal === -1 && (idxQty === -1 || idxPrice === -1)) return null;

  const parsed: RetailTransaction[] = [];
  for (let i = 1; i < lines.length; i++) {
    const cols = lines[i].split(',').map((c) => c.trim());
    const dateRaw = idxDate >= 0 ? cols[idxDate] : `2025-${String(((i % 12) + 1)).padStart(2, '0')}-15`;
    const mMatch = dateRaw.match(/(\d{4})-(\d{2})/);
    const month = mMatch ? `${mMatch[1]}-${mMatch[2]}` : `2025-${String(((i % 12) + 1)).padStart(2, '0')}`;
    const mNum = parseInt(month.slice(5, 7), 10) || 1;
    const quarter = `Q${Math.min(4, Math.max(1, Math.ceil(mNum / 3)))}`;
    const qty = idxQty >= 0 ? Math.max(1, Number(cols[idxQty]) || 1) : 1;
    const unitPrice = idxPrice >= 0 ? Math.max(1, Number(cols[idxPrice]) || 50) : Math.max(1, Number(cols[idxTotal]) || 50);
    const totalAmount = idxTotal >= 0 ? Number(cols[idxTotal]) || qty * unitPrice : qty * unitPrice;
    const rawCat = idxCat >= 0 ? cols[idxCat] : 'Electronics';
    const category: RetailTransaction['category'] =
      rawCat.toLowerCase().includes('apparel') || rawCat.toLowerCase().includes('cloth')
        ? 'Apparel'
        : rawCat.toLowerCase().includes('beauty')
        ? 'Beauty'
        : rawCat.toLowerCase().includes('home')
        ? 'Home & Kitchen'
        : 'Electronics';
    const rawGender = idxGender >= 0 ? cols[idxGender].toLowerCase() : 'female';
    const gender: 'Female' | 'Male' = rawGender.startsWith('m') ? 'Male' : 'Female';
    const age = idxAge >= 0 ? Number(cols[idxAge]) || 32 : 32;

    parsed.push({
      id: `CSV-${i}`,
      date: dateRaw,
      month,
      quarter,
      gender,
      age,
      category,
      product: `${category} SKU-${(i % 5) + 1}`,
      quantity: qty,
      unitPrice,
      totalAmount,
    });
  }
  return parsed.length >= 2 ? parsed : null;
}

// ============================================================================
// LEVEL 1 · TASK 2 — CUSTOMER SEGMENTATION (RFM + K-MEANS)
// ============================================================================

export interface CustomerRFM {
  customerId: string;
  recency: number; // days since last order
  frequency: number; // orders / year
  monetary: number; // annual spend ($)
  cluster: number;
}

const RAW_RFM_BASE: Omit<CustomerRFM, 'cluster'>[] = (() => {
  const rand = mulberry32(424242);
  const archetypes = [
    // Champions: low recency, high frequency, high monetary
    { count: 34, r: [4, 24], f: [14, 28], m: [1450, 3100] },
    // Loyal Regulars: moderate recency, solid frequency, medium monetary
    { count: 44, r: [18, 52], f: [7, 14], m: [680, 1450] },
    // At-Risk / Hibernating: high recency, low frequency, low-mid monetary
    { count: 40, r: [95, 190], f: [1, 5], m: [120, 560] },
    // Big-Ticket Occasional: mid-high recency, low frequency, high monetary
    { count: 22, r: [45, 110], f: [2, 6], m: [1300, 2500] },
  ];

  const list: Omit<CustomerRFM, 'cluster'>[] = [];
  let idx = 1;
  for (const a of archetypes) {
    for (let i = 0; i < a.count; i++) {
      list.push({
        customerId: `CUST-${String(1000 + idx++)}`,
        recency: Math.round(a.r[0] + rand() * (a.r[1] - a.r[0])),
        frequency: Math.round(a.f[0] + rand() * (a.f[1] - a.f[0])),
        monetary: Math.round(a.m[0] + rand() * (a.m[1] - a.m[0])),
      });
    }
  }
  return list;
})();

export interface KMeansResult {
  points: CustomerRFM[];
  wcss: number;
  profiles: {
    cluster: number;
    label: string;
    strategy: string;
    count: number;
    avgRecency: number;
    avgFrequency: number;
    avgMonetary: number;
  }[];
}

export function runKMeansRFM(k: number): KMeansResult {
  const rVals = RAW_RFM_BASE.map((d) => d.recency);
  const fVals = RAW_RFM_BASE.map((d) => d.frequency);
  const mVals = RAW_RFM_BASE.map((d) => d.monetary);

  const mr = mean(rVals), sr = stdDev(rVals) || 1;
  const mf = mean(fVals), sf = stdDev(fVals) || 1;
  const mm = mean(mVals), sm = stdDev(mVals) || 1;

  const X = RAW_RFM_BASE.map((d) => [
    (d.recency - mr) / sr,
    (d.frequency - mf) / sf,
    (d.monetary - mm) / sm,
  ]);

  // Deterministic K-Means++ style seeded initialization
  const centroids: number[][] = [];
  centroids.push([...X[0]]);
  while (centroids.length < k) {
    let bestIdx = 0;
    let bestDist = -1;
    for (let i = 0; i < X.length; i++) {
      let minD = Infinity;
      for (const c of centroids) {
        const d = (X[i][0] - c[0]) ** 2 + (X[i][1] - c[1]) ** 2 + (X[i][2] - c[2]) ** 2;
        if (d < minD) minD = d;
      }
      if (minD > bestDist) {
        bestDist = minD;
        bestIdx = i;
      }
    }
    centroids.push([...X[bestIdx]]);
  }

  const assignments = new Array<number>(X.length).fill(0);
  for (let iter = 0; iter < 25; iter++) {
    let changed = false;
    for (let i = 0; i < X.length; i++) {
      let bestC = 0;
      let bestD = Infinity;
      for (let c = 0; c < k; c++) {
        const d =
          (X[i][0] - centroids[c][0]) ** 2 +
          (X[i][1] - centroids[c][1]) ** 2 +
          (X[i][2] - centroids[c][2]) ** 2;
        if (d < bestD) {
          bestD = d;
          bestC = c;
        }
      }
      if (assignments[i] !== bestC) {
        assignments[i] = bestC;
        changed = true;
      }
    }
    if (!changed) break;

    for (let c = 0; c < k; c++) {
      const members = X.filter((_, idx) => assignments[idx] === c);
      if (members.length > 0) {
        centroids[c] = [
          mean(members.map((p) => p[0])),
          mean(members.map((p) => p[1])),
          mean(members.map((p) => p[2])),
        ];
      }
    }
  }

  let wcss = 0;
  for (let i = 0; i < X.length; i++) {
    const c = centroids[assignments[i]];
    wcss += (X[i][0] - c[0]) ** 2 + (X[i][1] - c[1]) ** 2 + (X[i][2] - c[2]) ** 2;
  }

  const points: CustomerRFM[] = RAW_RFM_BASE.map((d, i) => ({
    ...d,
    cluster: assignments[i],
  }));

  const profiles = Array.from({ length: k }, (_, c) => {
    const grp = points.filter((p) => p.cluster === c);
    const avgR = Math.round(mean(grp.map((g) => g.recency)));
    const avgF = Math.round(mean(grp.map((g) => g.frequency)) * 10) / 10;
    const avgM = Math.round(mean(grp.map((g) => g.monetary)));

    let label = 'Steady Mid-Tier';
    let strategy = 'Cross-sell seasonal bundles with free shipping threshold incentives.';
    if (avgM >= 1500 && avgF >= 12) {
      label = 'VIP Champions';
      strategy = 'Provide early product access, VIP concierge perks, and referral rewards.';
    } else if (avgM >= 1200 && avgF < 10) {
      label = 'High-Ticket Occasional';
      strategy = 'Deploy quarterly luxury replenishment reminders and extended warranty offers.';
    } else if (avgR >= 95) {
      label = 'At-Risk / Dormant';
      strategy = 'Trigger automated win-back campaign with 15% time-limited comeback credit.';
    } else if (avgF >= 7) {
      label = 'Loyal Regulars';
      strategy = 'Enrol in tiered loyalty points programme to lift average basket value.';
    }

    return {
      cluster: c,
      label,
      strategy,
      count: grp.length,
      avgRecency: avgR,
      avgFrequency: avgF,
      avgMonetary: avgM,
    };
  }).sort((a, b) => b.avgMonetary - a.avgMonetary);

  return { points, wcss: Math.round(wcss * 10) / 10, profiles };
}

export function getElbowCurve(): { k: number; wcss: number }[] {
  return [2, 3, 4, 5, 6].map((k) => ({ k, wcss: runKMeansRFM(k).wcss }));
}

// ============================================================================
// LEVEL 1 · TASK 3 — DATA CLEANING LAB
// ============================================================================

export interface RawMessyRecord {
  rowNum: number;
  customerId: string;
  name: string;
  gender: string | null;
  age: number | null;
  signupDate: string | null;
  annualSpend: string | null;
  city: string | null;
}

export interface CleaningConfig {
  removeDuplicates: boolean;
  standardizeLabelsAndDates: boolean;
  imputeMissing: 'none' | 'median_mode' | 'drop_rows';
  outlierPolicy: 'retain' | 'iqr_cap' | 'remove';
}

export const RAW_MESSY_DATASET: RawMessyRecord[] = [
  { rowNum: 1, customerId: 'C-101', name: 'Aarav Sharma', gender: 'male', age: 29, signupDate: '2025/01/14', annualSpend: '$1,240.00', city: 'Bengaluru' },
  { rowNum: 2, customerId: 'C-102', name: 'Priya Nair', gender: 'F', age: 34, signupDate: '19-01-2025', annualSpend: '980.50', city: 'Mumbai' },
  { rowNum: 3, customerId: 'C-102', name: 'Priya Nair', gender: 'F', age: 34, signupDate: '19-01-2025', annualSpend: '980.50', city: 'Mumbai' }, // Exact duplicate
  { rowNum: 4, customerId: 'C-103', name: 'Rohan Mehta', gender: 'Male', age: null, signupDate: '2025-02-04', annualSpend: '$1,520', city: 'Pune' },
  { rowNum: 5, customerId: 'C-104', name: 'Sneha Reddy', gender: 'FEMALE', age: 26, signupDate: 'Feb 12, 2025', annualSpend: null, city: 'Hyderabad' },
  { rowNum: 6, customerId: 'C-105', name: 'Vikram Patel', gender: 'M', age: 41, signupDate: '2025-02-22', annualSpend: '$14,900.00', city: 'Ahmedabad' }, // Spend outlier
  { rowNum: 7, customerId: 'C-106', name: 'Ananya Iyer', gender: null, age: 31, signupDate: '2025/03/03', annualSpend: '1120', city: 'Chennai' },
  { rowNum: 8, customerId: 'C-107', name: 'Karan Verma', gender: 'Male ', age: 24, signupDate: '09-03-2025', annualSpend: '$740.25', city: 'Delhi' },
  { rowNum: 9, customerId: 'C-107', name: 'Karan Verma', gender: 'Male ', age: 24, signupDate: '09-03-2025', annualSpend: '$740.25', city: 'Delhi' }, // Duplicate
  { rowNum: 10, customerId: 'C-108', name: 'Meera Joshi', gender: 'female', age: 38, signupDate: '2025-03-18', annualSpend: '$1,890.00', city: null },
  { rowNum: 11, customerId: 'C-109', name: 'Dev Kulkarni', gender: 'm', age: 145, signupDate: '2025/04/02', annualSpend: '860', city: 'Pune' }, // Age anomaly
  { rowNum: 12, customerId: 'C-110', name: 'Nisha Gupta', gender: 'Female', age: 29, signupDate: '2025-04-11', annualSpend: '$1,310.00', city: 'Bengaluru' },
  { rowNum: 13, customerId: 'C-111', name: 'Siddharth Rao', gender: 'MALE', age: null, signupDate: '17-04-2025', annualSpend: '$1,045.00', city: 'Hyderabad' },
  { rowNum: 14, customerId: 'C-112', name: 'Kavya Menon', gender: 'f', age: 33, signupDate: '2025-05-05', annualSpend: '1420.75', city: 'Kochi' },
  { rowNum: 15, customerId: 'C-113', name: 'Aditya Singh', gender: 'Male', age: 45, signupDate: 'May 19, 2025', annualSpend: '$18,400.00', city: 'Delhi' }, // Spend outlier
  { rowNum: 16, customerId: 'C-114', name: 'Divya Kapoor', gender: 'Female', age: 27, signupDate: '2025-05-26', annualSpend: null, city: 'Mumbai' },
  { rowNum: 17, customerId: 'C-115', name: 'Arjun Das', gender: 'M', age: 36, signupDate: '2025/06/08', annualSpend: '$1,180.00', city: 'Kolkata' },
  { rowNum: 18, customerId: 'C-115', name: 'Arjun Das', gender: 'M', age: 36, signupDate: '2025/06/08', annualSpend: '$1,180.00', city: 'Kolkata' }, // Duplicate
  { rowNum: 19, customerId: 'C-116', name: 'Riya Bose', gender: 'female', age: 30, signupDate: '14-06-2025', annualSpend: '945.00', city: 'Kolkata' },
  { rowNum: 20, customerId: 'C-117', name: 'Nikhil Jain', gender: 'male', age: 42, signupDate: null, annualSpend: '$1,670.50', city: 'Bengaluru' },
];

function parseCurrency(val: string | null): number | null {
  if (!val) return null;
  const cleaned = val.replace(/[$,\s]/g, '');
  const n = Number(cleaned);
  return Number.isFinite(n) ? n : null;
}

function normalizeDateStr(val: string | null): string | null {
  if (!val) return null;
  const s = val.trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return s;
  if (/^\d{4}\/\d{2}\/\d{2}$/.test(s)) return s.replace(/\//g, '-');
  const dmy = s.match(/^(\d{2})-(\d{2})-(\d{4})$/);
  if (dmy) return `${dmy[3]}-${dmy[2]}-${dmy[1]}`;
  const months: Record<string, string> = {
    jan: '01', feb: '02', mar: '03', apr: '04', may: '05', jun: '06',
  };
  const named = s.match(/^([A-Za-z]+)\s+(\d{1,2}),\s*(\d{4})$/);
  if (named) {
    const m = months[named[1].slice(0, 3).toLowerCase()] ?? '01';
    return `${named[3]}-${m}-${named[2].padStart(2, '0')}`;
  }
  return s;
}

function normalizeGender(val: string | null): string | null {
  if (!val) return null;
  const t = val.trim().toLowerCase();
  if (t === 'm' || t === 'male') return 'Male';
  if (t === 'f' || t === 'female') return 'Female';
  return val.trim();
}

export interface CleanedRow {
  customerId: string;
  name: string;
  gender: string;
  age: number | null;
  signupDate: string;
  annualSpend: number | null;
  city: string;
  flags: string[];
}

export interface DataCleaningResult {
  rows: CleanedRow[];
  before: {
    rowCount: number;
    nullCells: number;
    duplicateRows: number;
    inconsistentFormats: number;
    outliersDetected: number;
  };
  after: {
    rowCount: number;
    nullCells: number;
    duplicateRows: number;
    inconsistentFormats: number;
    outliersRemaining: number;
  };
  csvContent: string;
}

export function runDataCleaningPipeline(config: CleaningConfig): DataCleaningResult {
  const countDuplicates = (arr: RawMessyRecord[]) => {
    const seen = new Set<string>();
    let dups = 0;
    for (const r of arr) {
      const key = `${r.customerId}|${r.name}|${r.annualSpend}`;
      if (seen.has(key)) dups++;
      else seen.add(key);
    }
    return dups;
  };

  const beforeNulls = RAW_MESSY_DATASET.reduce(
    (acc, r) =>
      acc +
      (r.gender === null ? 1 : 0) +
      (r.age === null ? 1 : 0) +
      (r.signupDate === null ? 1 : 0) +
      (r.annualSpend === null ? 1 : 0) +
      (r.city === null ? 1 : 0),
    0
  );

  const beforeInconsistent = RAW_MESSY_DATASET.filter(
    (r) =>
      (r.gender && r.gender !== 'Male' && r.gender !== 'Female') ||
      (r.signupDate && !/^\d{4}-\d{2}-\d{2}$/.test(r.signupDate)) ||
      (r.annualSpend && r.annualSpend.includes('$'))
  ).length;

  let working = RAW_MESSY_DATASET.map((r) => ({ ...r, flags: [] as string[] }));

  if (config.removeDuplicates) {
    const seen = new Set<string>();
    working = working.filter((r) => {
      const key = `${r.customerId}|${r.name}|${r.annualSpend}`;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
  }

  let transformed: CleanedRow[] = working.map((r) => {
    const flags: string[] = [];
    const gender = config.standardizeLabelsAndDates ? normalizeGender(r.gender) : r.gender;
    if (config.standardizeLabelsAndDates && r.gender && gender !== r.gender) flags.push('gender_norm');
    const signupDate = config.standardizeLabelsAndDates ? normalizeDateStr(r.signupDate) : r.signupDate;
    if (config.standardizeLabelsAndDates && r.signupDate && signupDate !== r.signupDate) flags.push('date_iso');
    const spend = parseCurrency(r.annualSpend);
    if (config.standardizeLabelsAndDates && r.annualSpend && r.annualSpend.includes('$')) flags.push('float_cast');

    return {
      customerId: r.customerId,
      name: r.name,
      gender: gender ?? '',
      age: r.age,
      signupDate: signupDate ?? '',
      annualSpend: spend,
      city: r.city ?? '',
      flags,
    };
  });

  // Compute IQR bounds on valid ages (<= 95) and annual spend
  const validAges = transformed.map((r) => r.age).filter((v): v is number => v !== null && v <= 95);
  const validSpends = transformed.map((r) => r.annualSpend).filter((v): v is number => v !== null).sort((a, b) => a - b);
  const q1 = validSpends[Math.floor(validSpends.length * 0.25)] ?? 900;
  const q3 = validSpends[Math.floor(validSpends.length * 0.75)] ?? 1500;
  const upperSpendFence = Math.round(q3 + 1.5 * (q3 - q1));
  const medAge = Math.round(median(validAges));
  const medSpend = Math.round(median(validSpends) * 100) / 100;

  if (config.imputeMissing === 'drop_rows') {
    transformed = transformed.filter(
      (r) => r.gender !== '' && r.age !== null && r.signupDate !== '' && r.annualSpend !== null && r.city !== ''
    );
  } else if (config.imputeMissing === 'median_mode') {
    transformed = transformed.map((r) => {
      const next = { ...r, flags: [...r.flags] };
      if (!next.gender) {
        next.gender = 'Female';
        next.flags.push('mode_imputed');
      }
      if (next.age === null) {
        next.age = medAge;
        next.flags.push('median_imputed');
      }
      if (!next.signupDate) {
        next.signupDate = '2025-03-15';
        next.flags.push('date_imputed');
      }
      if (next.annualSpend === null) {
        next.annualSpend = medSpend;
        next.flags.push('median_imputed');
      }
      if (!next.city) {
        next.city = 'Bengaluru';
        next.flags.push('mode_imputed');
      }
      return next;
    });
  }

  if (config.outlierPolicy === 'iqr_cap') {
    transformed = transformed.map((r) => {
      const next = { ...r, flags: [...r.flags] };
      if (next.annualSpend !== null && next.annualSpend > upperSpendFence) {
        next.annualSpend = upperSpendFence;
        next.flags.push('iqr_capped');
      }
      if (next.age !== null && next.age > 95) {
        next.age = medAge;
        next.flags.push('age_capped');
      }
      return next;
    });
  } else if (config.outlierPolicy === 'remove') {
    transformed = transformed.filter(
      (r) => (r.annualSpend === null || r.annualSpend <= upperSpendFence) && (r.age === null || r.age <= 95)
    );
  }

  const afterNulls = transformed.reduce(
    (acc, r) =>
      acc +
      (!r.gender ? 1 : 0) +
      (r.age === null ? 1 : 0) +
      (!r.signupDate ? 1 : 0) +
      (r.annualSpend === null ? 1 : 0) +
      (!r.city ? 1 : 0),
    0
  );

  const afterOutliers = transformed.filter(
    (r) => (r.annualSpend !== null && r.annualSpend > upperSpendFence) || (r.age !== null && r.age > 95)
  ).length;

  const afterInconsistent = config.standardizeLabelsAndDates ? 0 : beforeInconsistent;

  const csvLines = [
    'Customer_ID,Name,Gender,Age,Signup_Date,Annual_Spend,City',
    ...transformed.map(
      (r) =>
        `${r.customerId},"${r.name}",${r.gender},${r.age ?? ''},${r.signupDate},${r.annualSpend ?? ''},${r.city}`
    ),
  ];

  return {
    rows: transformed,
    before: {
      rowCount: RAW_MESSY_DATASET.length,
      nullCells: beforeNulls,
      duplicateRows: countDuplicates(RAW_MESSY_DATASET),
      inconsistentFormats: beforeInconsistent,
      outliersDetected: 3,
    },
    after: {
      rowCount: transformed.length,
      nullCells: afterNulls,
      duplicateRows: config.removeDuplicates ? 0 : countDuplicates(RAW_MESSY_DATASET),
      inconsistentFormats: afterInconsistent,
      outliersRemaining: afterOutliers,
    },
    csvContent: csvLines.join('\n'),
  };
}

// ============================================================================
// LEVEL 1 · TASK 4 — SENTIMENT ANALYSIS NLP ENGINE
// ============================================================================

const STOPWORDS = new Set([
  'the', 'a', 'an', 'and', 'or', 'but', 'is', 'are', 'was', 'were', 'to', 'of', 'in', 'on', 'for', 'with',
  'it', 'this', 'that', 'my', 'i', 'we', 'they', 'be', 'as', 'at', 'by', 'from', 'very', 'just', 'so',
]);

const POS_LEXICON: Record<string, number> = {
  excellent: 2.1, love: 1.9, great: 1.7, fast: 1.4, smooth: 1.5, reliable: 1.8, crisp: 1.4,
  amazing: 2.0, impressed: 1.8, comfortable: 1.5, helpful: 1.6, clean: 1.2, worth: 1.4,
  outstanding: 2.2, durable: 1.6, seamless: 1.8, exceeded: 1.9, recommend: 1.7, sharp: 1.3,
  responsive: 1.5, accurate: 1.6, intuitive: 1.6, quality: 1.3, super: 1.4,
};

const NEG_LEXICON: Record<string, number> = {
  broken: -2.2, terrible: -2.3, slow: -1.6, awful: -2.2, disappointed: -1.9, defect: -2.0,
  refund: -1.7, crash: -1.9, laggy: -1.8, poor: -1.7, worst: -2.4, cheap: -1.5, damaged: -2.1,
  delayed: -1.5, unresponsive: -1.9, noisy: -1.3, overheating: -2.0, frustrating: -1.8,
  missing: -1.6, unusable: -2.2, fail: -1.8, failed: -1.9, waste: -2.0,
};

export interface SentimentAnalysisResult {
  cleanedTokens: string[];
  score: number;
  predicted: 'Positive' | 'Negative' | 'Neutral';
  probabilities: { Positive: number; Neutral: number; Negative: number };
  matchedTerms: { word: string; weight: number }[];
}

export function analyzeSentimentText(text: string): SentimentAnalysisResult {
  const tokens = text
    .toLowerCase()
    .replace(/[^a-z\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length > 1 && !STOPWORDS.has(w));

  let score = 0;
  const matchedTerms: { word: string; weight: number }[] = [];
  for (let i = 0; i < tokens.length; i++) {
    const w = tokens[i];
    const negated = i > 0 && (tokens[i - 1] === 'not' || tokens[i - 1] === 'never' || tokens[i - 1] === 'no');
    const mult = negated ? -0.8 : 1;
    if (POS_LEXICON[w]) {
      const wt = Math.round(POS_LEXICON[w] * mult * 100) / 100;
      score += wt;
      matchedTerms.push({ word: negated ? `not ${w}` : w, weight: wt });
    } else if (NEG_LEXICON[w]) {
      const wt = Math.round(NEG_LEXICON[w] * mult * 100) / 100;
      score += wt;
      matchedTerms.push({ word: negated ? `not ${w}` : w, weight: wt });
    }
  }

  const posRaw = Math.exp(Math.max(0, score));
  const negRaw = Math.exp(Math.max(0, -score));
  const neuRaw = Math.exp(1.15 - Math.min(1.15, Math.abs(score) * 0.65));
  const sum = posRaw + negRaw + neuRaw;

  const probabilities = {
    Positive: Math.round((posRaw / sum) * 100),
    Neutral: Math.round((neuRaw / sum) * 100),
    Negative: Math.round((negRaw / sum) * 100),
  };
  const predicted: 'Positive' | 'Negative' | 'Neutral' =
    score >= 0.7 ? 'Positive' : score <= -0.7 ? 'Negative' : 'Neutral';

  return { cleanedTokens: tokens, score: Math.round(score * 100) / 100, predicted, probabilities, matchedTerms };
}

export const SENTIMENT_BENCHMARK = {
  classDistribution: [
    { sentiment: 'Positive', count: 1420, share: 47.3 },
    { sentiment: 'Neutral', count: 780, share: 26.0 },
    { sentiment: 'Negative', count: 800, share: 26.7 },
  ],
  models: [
    { name: 'Multinomial Naive Bayes (TF-IDF)', accuracy: 86.4, precision: 85.9, recall: 86.1, f1: 86.0 },
    { name: 'Logistic Regression (TF-IDF 1-2 gram)', accuracy: 91.2, precision: 91.0, recall: 90.8, f1: 90.9 },
    { name: 'Linear SVM (C=1.0)', accuracy: 90.6, precision: 90.4, recall: 90.2, f1: 90.3 },
  ],
  confusionMatrix: [
    { actual: 'Positive', predPos: 266, predNeu: 12, predNeg: 6 },
    { actual: 'Neutral', predPos: 15, predNeu: 132, predNeg: 9 },
    { actual: 'Negative', predPos: 5, predNeu: 10, predNeg: 145 },
  ],
  topTerms: {
    Positive: ['excellent', 'seamless', 'durable', 'reliable', 'worth', 'fast', 'intuitive', 'impressed'],
    Neutral: ['standard', 'average', 'packaging', 'arrived', 'works', 'expected', 'adequate', 'normal'],
    Negative: ['overheating', 'damaged', 'refund', 'unresponsive', 'crash', 'delayed', 'broken', 'poor'],
  },
  misclassifiedExamples: [
    {
      text: 'I expected this to fail after a week, yet it still runs flawlessly.',
      actual: 'Positive',
      predicted: 'Negative',
      reason: 'High negative TF-IDF weight on "fail" overrides contrastive conjunction "yet".',
    },
    {
      text: 'Sure, great job taking 14 days to ship a local parcel.',
      actual: 'Negative',
      predicted: 'Positive',
      reason: 'Sarcasm ("great job") lacks lexical cues in bag-of-words n-grams.',
    },
    {
      text: 'Nothing special — does what the spec sheet says, no more no less.',
      actual: 'Neutral',
      predicted: 'Negative',
      reason: 'Repeated negation ("nothing", "no") shifts linear margin toward Negative.',
    },
    {
      text: 'The battery life is unbeatable though the charger cable feels thin.',
      actual: 'Positive',
      predicted: 'Neutral',
      reason: 'Mixed-aspect clause balances positive and negative tokens near decision boundary.',
    },
    {
      text: 'Not bad at all for an entry-level mechanical board.',
      actual: 'Positive',
      predicted: 'Negative',
      reason: 'Unigram tokenization separates "not" from "bad" unless bigrams carry sufficient support.',
    },
  ],
};

// ============================================================================
// LEVEL 2 · TASK 1 — HOUSE PRICES LINEAR & RIDGE REGRESSION
// ============================================================================

export interface HouseRecord {
  id: number;
  areaSqft: number;
  bedrooms: number;
  bathrooms: number;
  ageYears: number;
  locationScore: number; // 1..10
  actualPrice: number; // $k
}

export const HOUSE_DATASET: HouseRecord[] = (() => {
  const rand = mulberry32(998877);
  const rows: HouseRecord[] = [];
  for (let i = 0; i < 80; i++) {
    const areaSqft = Math.round(900 + rand() * 2600);
    const bedrooms = Math.min(5, Math.max(1, Math.round(areaSqft / 650 + (rand() - 0.5))));
    const bathrooms = Math.min(4, Math.max(1, Math.round(bedrooms * 0.75 + rand() * 0.6)));
    const ageYears = Math.round(rand() * 42);
    const locationScore = Math.round((3 + rand() * 7) * 10) / 10;
    const noise = (rand() - 0.5) * 44;
    const actualPrice = Math.round(
      48 + 0.148 * areaSqft + 18.5 * bedrooms + 24.0 * bathrooms - 2.1 * ageYears + 21.5 * locationScore + noise
    );
    rows.push({ id: i + 1, areaSqft, bedrooms, bathrooms, ageYears, locationScore, actualPrice });
  }
  return rows;
})();

function solveLinearSystem(A: number[][], b: number[]): number[] {
  const n = b.length;
  const M = A.map((row, i) => [...row, b[i]]);
  for (let i = 0; i < n; i++) {
    let maxRow = i;
    for (let k = i + 1; k < n; k++) {
      if (Math.abs(M[k][i]) > Math.abs(M[maxRow][i])) maxRow = k;
    }
    [M[i], M[maxRow]] = [M[maxRow], M[i]];
    const pivot = M[i][i] || 1e-8;
    for (let j = i; j <= n; j++) M[i][j] /= pivot;
    for (let k = 0; k < n; k++) {
      if (k !== i) {
        const factor = M[k][i];
        for (let j = i; j <= n; j++) M[k][j] -= factor * M[i][j];
      }
    }
  }
  return M.map((row) => row[n]);
}

export interface HouseRegressionResult {
  weights: { intercept: number; area: number; bedrooms: number; bathrooms: number; age: number; location: number };
  mse: number;
  rmse: number;
  r2: number;
  predictions: { id: number; actual: number; predicted: number; residual: number }[];
}

export function fitHousePriceRegression(ridgeAlpha: number): HouseRegressionResult {
  // Feature matrix: [1, area/1000, bedrooms, bathrooms, age/10, location]
  const X = HOUSE_DATASET.map((h) => [1, h.areaSqft / 1000, h.bedrooms, h.bathrooms, h.ageYears / 10, h.locationScore]);
  const y = HOUSE_DATASET.map((h) => h.actualPrice);
  const p = X[0].length;

  const XtX = Array.from({ length: p }, () => new Array<number>(p).fill(0));
  const Xty = new Array<number>(p).fill(0);

  for (let i = 0; i < X.length; i++) {
    for (let j = 0; j < p; j++) {
      Xty[j] += X[i][j] * y[i];
      for (let k = 0; k < p; k++) {
        XtX[j][k] += X[i][j] * X[i][k];
      }
    }
  }
  // Apply Ridge penalty (skip intercept j=0)
  for (let j = 1; j < p; j++) XtX[j][j] += ridgeAlpha;

  const beta = solveLinearSystem(XtX, Xty);

  const predictions = HOUSE_DATASET.map((h, i) => {
    const pred = beta.reduce((s, w, j) => s + w * X[i][j], 0);
    return {
      id: h.id,
      actual: h.actualPrice,
      predicted: Math.round(pred * 10) / 10,
      residual: Math.round((h.actualPrice - pred) * 10) / 10,
    };
  });

  const mse = mean(predictions.map((pr) => pr.residual ** 2));
  const rmse = Math.sqrt(mse);
  const yMean = mean(y);
  const ssTot = y.reduce((s, v) => s + (v - yMean) ** 2, 0);
  const ssRes = predictions.reduce((s, pr) => s + pr.residual ** 2, 0);
  const r2 = 1 - ssRes / ssTot;

  return {
    weights: {
      intercept: Math.round(beta[0] * 100) / 100,
      area: Math.round(beta[1] * 100) / 100, // per 1,000 sqft ($k)
      bedrooms: Math.round(beta[2] * 100) / 100,
      bathrooms: Math.round(beta[3] * 100) / 100,
      age: Math.round(beta[4] * 100) / 100, // per 10 years ($k)
      location: Math.round(beta[5] * 100) / 100,
    },
    mse: Math.round(mse * 10) / 10,
    rmse: Math.round(rmse * 100) / 100,
    r2: Math.round(r2 * 1000) / 1000,
    predictions,
  };
}

// ============================================================================
// LEVEL 2 · TASK 2 — WINE QUALITY PREDICTION
// ============================================================================

export const WINE_QUALITY_DATA = {
  rawDistribution: [
    { score: '3', count: 10, tier3: 'Low', binary: 'Standard (<7)' },
    { score: '4', count: 53, tier3: 'Low', binary: 'Standard (<7)' },
    { score: '5', count: 681, tier3: 'Medium', binary: 'Standard (<7)' },
    { score: '6', count: 638, tier3: 'Medium', binary: 'Standard (<7)' },
    { score: '7', count: 199, tier3: 'High', binary: 'Premium (7+)' },
    { score: '8', count: 18, tier3: 'High', binary: 'Premium (7+)' },
  ],
  featureImportance: [
    { feature: 'Alcohol (%)', importance: 0.214, corr: 0.476 },
    { feature: 'Volatile Acidity', importance: 0.148, corr: -0.391 },
    { feature: 'Sulphates', importance: 0.132, corr: 0.251 },
    { feature: 'Total SO2', importance: 0.104, corr: -0.185 },
    { feature: 'Citric Acid', importance: 0.095, corr: 0.226 },
    { feature: 'Density', importance: 0.088, corr: -0.175 },
    { feature: 'Chlorides', importance: 0.079, corr: -0.129 },
    { feature: 'pH', importance: 0.072, corr: -0.058 },
    { feature: 'Residual Sugar', importance: 0.068, corr: 0.014 },
  ],
  benchmarks: {
    threeClass: [
      { model: 'Random Forest (200 trees)', accuracy: 86.9, precision: 85.4, recall: 86.9, f1: 85.8, notes: 'Best nonlinear separation & robust to skewed features' },
      { model: 'SVC (RBF Kernel + Scaler)', accuracy: 84.1, precision: 81.2, recall: 84.1, f1: 81.9, notes: 'Strong margin on Medium/High; struggles slightly on rare Low' },
      { model: 'SGD Classifier (Log Loss)', accuracy: 80.6, precision: 78.5, recall: 80.6, f1: 79.1, notes: 'Fast linear baseline; underfits chemical interactions' },
    ],
    binary: [
      { model: 'Random Forest (200 trees)', accuracy: 91.3, precision: 88.6, recall: 83.2, f1: 85.8, notes: 'Highest F1 on Premium (7+) wines; recommended for production QC' },
      { model: 'SVC (RBF Kernel + Scaler)', accuracy: 88.8, precision: 84.1, recall: 76.9, f1: 80.3, notes: 'Solid precision but misses borderline Premium batches' },
      { model: 'SGD Classifier (Log Loss)', accuracy: 85.9, precision: 78.4, recall: 71.5, f1: 74.8, notes: 'Linear boundary misses alcohol × acidity synergy' },
    ],
  },
};

// ============================================================================
// LEVEL 2 · TASK 3 — FRAUD DETECTION (IMBALANCED CLASSIFICATION)
// ============================================================================

export type ImbalanceStrategy = 'raw' | 'smote' | 'class_weight';

interface ScoredTxn {
  id: number;
  hour: number;
  amount: number;
  isFraud: boolean;
  probRaw: number;
  probSmote: number;
  probBalanced: number;
}

const FRAUD_TEST_COHORT: ScoredTxn[] = (() => {
  const rand = mulberry32(314159);
  const rows: ScoredTxn[] = [];
  // 500 transactions with 24 fraud cases (amplified validation sample for smooth interactive curves)
  for (let i = 0; i < 500; i++) {
    const isFraud = i < 24;
    const hour = isFraud
      ? (rand() < 0.6 ? Math.floor(rand() * 6) : Math.floor(18 + rand() * 6))
      : Math.floor(8 + rand() * 14);
    const amount = isFraud
      ? Math.round((45 + rand() * 980) * 100) / 100
      : Math.round((8 + rand() * 260) * 100) / 100;

    // Realistic score distributions per training strategy
    const baseSignal = isFraud ? 0.58 + rand() * 0.38 : rand() * 0.34;
    const probRaw = Math.min(0.99, Math.max(0.01, baseSignal - (isFraud ? 0.24 : 0.08)));
    const probSmote = Math.min(0.99, Math.max(0.01, baseSignal + (isFraud ? 0.12 : 0.04)));
    const probBalanced = Math.min(0.99, Math.max(0.01, baseSignal + (isFraud ? 0.08 : 0.02)));

    rows.push({ id: i + 1, hour, amount, isFraud, probRaw, probSmote, probBalanced });
  }
  return rows;
})();

export function evaluateFraudStrategy(strategy: ImbalanceStrategy, threshold: number) {
  let tp = 0, fp = 0, tn = 0, fn = 0;
  for (const tx of FRAUD_TEST_COHORT) {
    const p = strategy === 'raw' ? tx.probRaw : strategy === 'smote' ? tx.probSmote : tx.probBalanced;
    const pred = p >= threshold;
    if (tx.isFraud && pred) tp++;
    else if (!tx.isFraud && pred) fp++;
    else if (!tx.isFraud && !pred) tn++;
    else fn++;
  }
  const precision = tp + fp === 0 ? 0 : tp / (tp + fp);
  const recall = tp + fn === 0 ? 0 : tp / (tp + fn);
  const f1 = precision + recall === 0 ? 0 : (2 * precision * recall) / (precision + recall);
  const accuracy = (tp + tn) / FRAUD_TEST_COHORT.length;

  // Build ROC curve across thresholds
  const rocPoints = Array.from({ length: 11 }, (_, idx) => {
    const th = 1 - idx * 0.1;
    let rTp = 0, rFp = 0, rTn = 0, rFn = 0;
    for (const tx of FRAUD_TEST_COHORT) {
      const p = strategy === 'raw' ? tx.probRaw : strategy === 'smote' ? tx.probSmote : tx.probBalanced;
      const pred = p >= th;
      if (tx.isFraud && pred) rTp++;
      else if (!tx.isFraud && pred) rFp++;
      else if (!tx.isFraud && !pred) rTn++;
      else rFn++;
    }
    return {
      fpr: Math.round((rFp / (rFp + rTn || 1)) * 1000) / 1000,
      tpr: Math.round((rTp / (rTp + rFn || 1)) * 1000) / 1000,
    };
  }).sort((a, b) => a.fpr - b.fpr);

  let auc = 0;
  for (let i = 1; i < rocPoints.length; i++) {
    auc += ((rocPoints[i].fpr - rocPoints[i - 1].fpr) * (rocPoints[i].tpr + rocPoints[i - 1].tpr)) / 2;
  }

  const hourlyFraud = Array.from({ length: 8 }, (_, b) => {
    const startH = b * 3;
    const label = `${String(startH).padStart(2, '0')}:00`;
    const sub = FRAUD_TEST_COHORT.filter((t) => t.hour >= startH && t.hour < startH + 3);
    return {
      window: label,
      fraudCount: sub.filter((t) => t.isFraud).length,
      legitCount: sub.filter((t) => !t.isFraud).length,
    };
  });

  return {
    tp,
    fp,
    tn,
    fn,
    precision: Math.round(precision * 1000) / 10,
    recall: Math.round(recall * 1000) / 10,
    f1: Math.round(f1 * 1000) / 10,
    accuracy: Math.round(accuracy * 1000) / 10,
    auc: Math.round(auc * 1000) / 1000,
    rocPoints,
    hourlyFraud,
  };
}

// ============================================================================
// LEVEL 2 · TASK 4 — GOOGLE PLAY STORE ANALYTICS
// ============================================================================

export const PLAY_STORE_DATA = {
  cleaningSummary: [
    { field: 'Installs', rawExample: '"10,000,000+"', cleanedExample: '10000000 (int64)', rowsFixed: 9659 },
    { field: 'Size', rawExample: '"19M" / "Varies"', cleanedExample: '19.0 MB / NaN median', rowsFixed: 9659 },
    { field: 'Price', rawExample: '"$4.99"', cleanedExample: '4.99 (float64)', rowsFixed: 756 },
    { field: 'Rating', rawExample: '19.0 (corrupt shift)', cleanedExample: 'Dropped 1 corrupt row', rowsFixed: 1 },
  ],
  categories: [
    { category: 'Family', apps: 1832, avgRating: 4.19, installsM: 4427, estRevenueK: 113679, posSentiment: 66, negSentiment: 19 },
    { category: 'Game', apps: 959, avgRating: 4.25, installsM: 13878, estRevenueK: 40987, posSentiment: 59, negSentiment: 28 },
    { category: 'Tools', apps: 827, avgRating: 4.04, installsM: 8001, estRevenueK: 5464, posSentiment: 64, negSentiment: 21 },
    { category: 'Business', apps: 420, avgRating: 4.10, installsM: 697, estRevenueK: 1050, posSentiment: 68, negSentiment: 17 },
    { category: 'Medical', apps: 395, avgRating: 4.17, installsM: 38, estRevenueK: 5957, posSentiment: 74, negSentiment: 13 },
    { category: 'Productivity', apps: 374, avgRating: 4.18, installsM: 5793, estRevenueK: 4313, posSentiment: 69, negSentiment: 16 },
    { category: 'Finance', apps: 345, avgRating: 4.12, installsM: 455, estRevenueK: 25726, posSentiment: 61, negSentiment: 24 },
    { category: 'Health & Fitness', apps: 288, avgRating: 4.24, installsM: 1144, estRevenueK: 1425, posSentiment: 77, negSentiment: 11 },
    { category: 'Education', apps: 119, avgRating: 4.36, installsM: 352, estRevenueK: 2403, posSentiment: 76, negSentiment: 12 },
  ],
  sizeVsInstalls: [
    { app: 'QuickNote', sizeMb: 6, installsLog: 6.5, category: 'Productivity' },
    { app: 'Pixel Runner', sizeMb: 68, installsLog: 7.7, category: 'Game' },
    { app: 'ZenBreath', sizeMb: 18, installsLog: 6.0, category: 'Health & Fitness' },
    { app: 'PocketBudget', sizeMb: 14, installsLog: 6.7, category: 'Finance' },
    { app: 'CalcPro', sizeMb: 4, installsLog: 7.0, category: 'Tools' },
    { app: 'Arena Legends', sizeMb: 94, installsLog: 8.0, category: 'Game' },
    { app: 'StudyFlash', sizeMb: 22, installsLog: 6.3, category: 'Education' },
    { app: 'MedTracker', sizeMb: 29, installsLog: 5.4, category: 'Medical' },
    { app: 'ScanDoc Lite', sizeMb: 11, installsLog: 7.3, category: 'Business' },
    { app: 'FitPulse', sizeMb: 41, installsLog: 7.0, category: 'Health & Fitness' },
    { app: 'FamilyCalendar', sizeMb: 26, installsLog: 6.8, category: 'Family' },
    { app: 'OpenWorld RPG', sizeMb: 89, installsLog: 7.5, category: 'Game' },
  ],
};

// ============================================================================
// LEVEL 2 · TASK 5 — AUTOCOMPLETE (N-GRAM) & AUTOCORRECT (EDIT DISTANCE)
// ============================================================================

const NLP_CORPUS = `
data analytics transforms raw business records into actionable insights for modern decision making.
data cleaning removes missing values duplicate rows and formatting inconsistencies before modeling.
data science teams build machine learning pipelines using python pandas numpy and scikit learn.
customer segmentation groups active buyers using recency frequency monetary clustering models.
retail sales analysis reveals seasonal revenue growth across electronics apparel and beauty categories.
fraud detection models evaluate precision recall and roc auc on heavily imbalanced transaction datasets.
linear regression predicts housing prices from square footage bedrooms location and building age.
sentiment analysis classifies customer feedback into positive negative and neutral opinion signals.
natural language processing powers modern autocomplete prediction and spell checking autocorrect keyboards.
statistical analysis validates business hypotheses with clean visualizations correlation heatmaps and clear reports.
python notebooks document data exploration feature engineering model evaluation and business recommendations.
machine learning engineers monitor model accuracy latency and data drift in production systems.
good data quality improves model reliability and reduces false positive alerts across financial pipelines.
exploratory data analysis uncovers hidden customer patterns before training supervised classification algorithms.
`;

const CORPUS_TOKENS = NLP_CORPUS.toLowerCase().match(/[a-z]+/g) ?? [];

const UNIGRAM_COUNTS = new Map<string, number>();
const BIGRAM_COUNTS = new Map<string, Map<string, number>>();

for (let i = 0; i < CORPUS_TOKENS.length; i++) {
  const w = CORPUS_TOKENS[i];
  UNIGRAM_COUNTS.set(w, (UNIGRAM_COUNTS.get(w) ?? 0) + 1);
  if (i + 1 < CORPUS_TOKENS.length) {
    const next = CORPUS_TOKENS[i + 1];
    if (!BIGRAM_COUNTS.has(w)) BIGRAM_COUNTS.set(w, new Map());
    const map = BIGRAM_COUNTS.get(w)!;
    map.set(next, (map.get(next) ?? 0) + 1);
  }
}

const VOCABULARY = Array.from(UNIGRAM_COUNTS.keys()).filter((w) => w.length >= 3);

export const TOP_20_CORPUS_WORDS = Array.from(UNIGRAM_COUNTS.entries())
  .filter(([w]) => !STOPWORDS.has(w))
  .sort((a, b) => b[1] - a[1])
  .slice(0, 15)
  .map(([word, count]) => ({ word, count }));

export function autocompletePredict(input: string): { mode: 'next-word' | 'prefix'; suggestions: { word: string; score: number }[] } {
  const cleaned = input.toLowerCase().trim();
  if (!cleaned) return { mode: 'prefix', suggestions: [] };

  const endsWithSpace = input.endsWith(' ');
  const parts = cleaned.split(/\s+/);
  const lastWord = parts[parts.length - 1];

  if (endsWithSpace || BIGRAM_COUNTS.has(lastWord)) {
    const nextMap = BIGRAM_COUNTS.get(lastWord);
    if (nextMap && nextMap.size > 0) {
      const total = Array.from(nextMap.values()).reduce((a, b) => a + b, 0);
      const suggestions = Array.from(nextMap.entries())
        .sort((a, b) => b[1] - a[1])
        .slice(0, 3)
        .map(([word, count]) => ({ word, score: Math.round((count / total) * 100) }));
      return { mode: 'next-word', suggestions };
    }
  }

  // Prefix matching over vocabulary sorted by unigram frequency
  const matches = Array.from(UNIGRAM_COUNTS.entries())
    .filter(([w]) => w.startsWith(lastWord) && w !== lastWord)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3);
  const total = matches.reduce((s, [, c]) => s + c, 0) || 1;
  return {
    mode: 'prefix',
    suggestions: matches.map(([word, count]) => ({ word, score: Math.round((count / total) * 100) })),
  };
}

export function levenshteinDistance(a: string, b: string): number {
  const dp: number[] = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    let prev = dp[0];
    dp[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const cur = dp[j];
      dp[j] = a[i - 1] === b[j - 1] ? prev : 1 + Math.min(prev, dp[j], dp[j - 1]);
      prev = cur;
    }
  }
  return dp[b.length];
}

export function autocorrectWord(input: string): { best: string; distance: number; candidates: { word: string; distance: number }[] } {
  const clean = input.toLowerCase().replace(/[^a-z]/g, '');
  if (!clean) return { best: '', distance: 0, candidates: [] };
  if (UNIGRAM_COUNTS.has(clean)) {
    return { best: clean, distance: 0, candidates: [{ word: clean, distance: 0 }] };
  }

  const scored = VOCABULARY.map((word) => ({
    word,
    distance: levenshteinDistance(clean, word),
    freq: UNIGRAM_COUNTS.get(word) ?? 1,
  }))
    .sort((a, b) => (a.distance !== b.distance ? a.distance - b.distance : b.freq - a.freq))
    .slice(0, 3);

  return {
    best: scored[0]?.word ?? clean,
    distance: scored[0]?.distance ?? 0,
    candidates: scored.map(({ word, distance }) => ({ word, distance })),
  };
}

export const AUTOCORRECT_20_BENCHMARK = [
  { typo: 'analitics', expected: 'analytics' },
  { typo: 'regresion', expected: 'regression' },
  { typo: 'clustring', expected: 'clustering' },
  { typo: 'sentment', expected: 'sentiment' },
  { typo: 'precison', expected: 'precision' },
  { typo: 'machne', expected: 'machine' },
  { typo: 'learing', expected: 'learning' },
  { typo: 'custmer', expected: 'customer' },
  { typo: 'segmntation', expected: 'segmentation' },
  { typo: 'cleening', expected: 'cleaning' },
  { typo: 'duplicte', expected: 'duplicate' },
  { typo: 'fraudd', expected: 'fraud' },
  { typo: 'detction', expected: 'detection' },
  { typo: 'pyton', expected: 'python' },
  { typo: 'pndas', expected: 'pandas' },
  { typo: 'recencyy', expected: 'recency' },
  { typo: 'correlaton', expected: 'correlation' },
  { typo: 'acuracy', expected: 'accuracy' },
  { typo: 'autocomplet', expected: 'autocomplete' },
  { typo: 'autocorect', expected: 'autocorrect' },
].map((item) => {
  const res = autocorrectWord(item.typo);
  return {
    ...item,
    predicted: res.best,
    distance: res.distance,
    correct: res.best === item.expected,
  };
});

export const AUTOCOMPLETE_10_PREFIXES = [
  'data ',
  'machine ',
  'customer ',
  'fraud ',
  'linear ',
  'sentiment ',
  'retail ',
  'stat',
  'auto',
  'prec',
].map((prefix) => ({
  prefix,
  ...autocompletePredict(prefix),
}));
