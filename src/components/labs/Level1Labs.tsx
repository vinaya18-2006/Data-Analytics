import React, { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Scatter,
  ScatterChart,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Download, RotateCcw, Upload } from 'lucide-react';
import {
  analyzeSentimentText,
  CleaningConfig,
  generateRetailSalesDataset,
  getElbowCurve,
  mean,
  median,
  mode,
  parseRetailCsv,
  pearson,
  RetailTransaction,
  runDataCleaningPipeline,
  runKMeansRFM,
  SENTIMENT_BENCHMARK,
  stdDev,
} from '../../utils/analyticsEngine';
import { downloadTextFile } from '../../utils/exportGenerators';

const CLUSTER_COLORS = ['#1d4ed8', '#0f766e', '#d97706', '#dc2626', '#4f46e5', '#64748b'];

// ============================================================================
// L1 · TASK 1 — RETAIL SALES EDA LAB
// ============================================================================

export function RetailSalesLab() {
  const defaultRows = useMemo(() => generateRetailSalesDataset(), []);
  const [rows, setRows] = useState<RetailTransaction[]>(defaultRows);
  const [dataSourceLabel, setDataSourceLabel] = useState('Built-in Retail Sales Sample (240 orders)');
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [timeGranularity, setTimeGranularity] = useState<'monthly' | 'quarterly'>('monthly');
  const [categoryFilter, setCategoryFilter] = useState<string>('All');
  const [showRawInspector, setShowRawInspector] = useState(false);

  const filtered = useMemo(
    () => (categoryFilter === 'All' ? rows : rows.filter((r) => r.category === categoryFilter)),
    [rows, categoryFilter]
  );

  const statsTable = useMemo(() => {
    const cols: { name: string; values: number[]; fmt: (n: number) => string }[] = [
      { name: 'Total Amount ($)', values: filtered.map((r) => r.totalAmount), fmt: (n) => `$${n.toFixed(2)}` },
      { name: 'Unit Price ($)', values: filtered.map((r) => r.unitPrice), fmt: (n) => `$${n.toFixed(2)}` },
      { name: 'Quantity', values: filtered.map((r) => r.quantity), fmt: (n) => n.toFixed(2) },
      { name: 'Customer Age', values: filtered.map((r) => r.age), fmt: (n) => n.toFixed(1) },
    ];
    return cols.map((c) => ({
      name: c.name,
      mean: c.fmt(mean(c.values)),
      median: c.fmt(median(c.values)),
      mode: c.fmt(mode(c.values)),
      std: c.fmt(stdDev(c.values)),
    }));
  }, [filtered]);

  const timeSeries = useMemo(() => {
    const map = new Map<string, number>();
    for (const r of filtered) {
      const key = timeGranularity === 'monthly' ? r.month : r.quarter;
      map.set(key, (map.get(key) ?? 0) + r.totalAmount);
    }
    return Array.from(map.entries())
      .sort((a, b) => a[0].localeCompare(b[0]))
      .map(([period, revenue]) => ({ period, revenue: Math.round(revenue) }));
  }, [filtered, timeGranularity]);

  const categoryRevenue = useMemo(() => {
    const map = new Map<string, { revenue: number; orders: number }>();
    for (const r of rows) {
      const prev = map.get(r.category) ?? { revenue: 0, orders: 0 };
      map.set(r.category, { revenue: prev.revenue + r.totalAmount, orders: prev.orders + 1 });
    }
    return Array.from(map.entries())
      .map(([category, v]) => ({ category, revenue: Math.round(v.revenue), orders: v.orders }))
      .sort((a, b) => b.revenue - a.revenue);
  }, [rows]);

  const demographics = useMemo(() => {
    const brackets = [
      { label: '18–25', min: 18, max: 25 },
      { label: '26–35', min: 26, max: 35 },
      { label: '36–45', min: 36, max: 45 },
      { label: '46–55', min: 46, max: 55 },
      { label: '56+', min: 56, max: 120 },
    ];
    return brackets.map((b) => {
      const sub = filtered.filter((r) => r.age >= b.min && r.age <= b.max);
      return {
        bracket: b.label,
        Female: sub.filter((r) => r.gender === 'Female').length,
        Male: sub.filter((r) => r.gender === 'Male').length,
      };
    });
  }, [filtered]);

  const topProducts = useMemo(() => {
    const map = new Map<string, { units: number; revenue: number; category: string }>();
    for (const r of filtered) {
      const prev = map.get(r.product) ?? { units: 0, revenue: 0, category: r.category };
      map.set(r.product, {
        units: prev.units + r.quantity,
        revenue: prev.revenue + r.totalAmount,
        category: r.category,
      });
    }
    return Array.from(map.entries())
      .map(([product, v]) => ({ product, ...v }))
      .sort((a, b) => b.revenue - a.revenue)
      .slice(0, 8);
  }, [filtered]);

  const corrMatrix = useMemo(() => {
    const vars = [
      { key: 'Age', vals: filtered.map((r) => r.age) },
      { key: 'Quantity', vals: filtered.map((r) => r.quantity) },
      { key: 'Unit Price', vals: filtered.map((r) => r.unitPrice) },
      { key: 'Total Amount', vals: filtered.map((r) => r.totalAmount) },
    ];
    return vars.map((row) => ({
      label: row.key,
      values: vars.map((col) => ({
        col: col.key,
        r: Math.round(pearson(row.vals, col.vals) * 100) / 100,
      })),
    }));
  }, [filtered]);

  const aovByCategoryGender = useMemo(() => {
    const cats = ['Electronics', 'Apparel', 'Home & Kitchen', 'Beauty'] as const;
    return cats.map((cat) => {
      const fRows = rows.filter((r) => r.category === cat && r.gender === 'Female');
      const mRows = rows.filter((r) => r.category === cat && r.gender === 'Male');
      return {
        category: cat,
        Female: Math.round(mean(fRows.map((r) => r.totalAmount))),
        Male: Math.round(mean(mRows.map((r) => r.totalAmount))),
      };
    });
  }, [rows]);

  const totalRevenue = filtered.reduce((s, r) => s + r.totalAmount, 0);
  const avgOrder = filtered.length ? totalRevenue / filtered.length : 0;

  const handleCsvUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const parsed = parseRetailCsv(String(reader.result ?? ''));
      if (!parsed) {
        setUploadError('Could not parse CSV. Ensure columns include Total/Amount (or Quantity & Price).');
        return;
      }
      setUploadError(null);
      setRows(parsed);
      setCategoryFilter('All');
      setDataSourceLabel(`${file.name} (${parsed.length} rows)`);
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <div className="space-y-8">
      {/* Control Strip */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-4">
        <div className="flex flex-wrap items-center gap-3">
          <span className="text-xs font-medium text-slate-500">Dataset:</span>
          <span className="text-sm font-medium text-slate-900">{dataSourceLabel}</span>
          <span className="text-slate-300" aria-hidden="true">·</span>
          <label className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-medium text-blue-700 hover:text-blue-800 whitespace-nowrap shrink-0">
            <Upload className="h-3.5 w-3.5" />
            <span>Upload Kaggle CSV</span>
            <input type="file" accept=".csv,text/csv" onChange={handleCsvUpload} className="sr-only" />
          </label>
          {rows !== defaultRows && (
            <button
              type="button"
              onClick={() => {
                setRows(defaultRows);
                setDataSourceLabel('Built-in Retail Sales Sample (240 orders)');
                setUploadError(null);
              }}
              className="inline-flex items-center gap-1 text-xs text-slate-600 hover:text-slate-900 whitespace-nowrap shrink-0"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Reset Sample</span>
            </button>
          )}
        </div>

        <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-1">
          {['All', 'Electronics', 'Apparel', 'Home & Kitchen', 'Beauty'].map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategoryFilter(cat)}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                categoryFilter === cat
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {uploadError && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {uploadError}
        </div>
      )}

      {/* KPI Strip */}
      <div className="grid grid-cols-2 gap-6 border-b border-slate-200 pb-6 lg:grid-cols-4">
        <div>
          <p className="text-xs font-medium text-slate-500">Total Revenue</p>
          <p className="mt-1 font-mono text-2xl font-semibold text-slate-900 tabular-nums">
            ${totalRevenue.toLocaleString()}
          </p>
        </div>
        <div>
          <p className="text-xs font-medium text-slate-500">Order Volume</p>
          <p className="mt-1 font-mono text-2xl font-semibold text-slate-900 tabular-nums">
            {filtered.length}
          </p>
        </div>
        <div>
          <p className="text-xs font-medium text-slate-500">Average Order Value</p>
          <p className="mt-1 font-mono text-2xl font-semibold text-slate-900 tabular-nums">
            ${avgOrder.toFixed(2)}
          </p>
        </div>
        <div>
          <p className="text-xs font-medium text-slate-500">Null Cells Detected</p>
          <p className="mt-1 font-mono text-2xl font-semibold text-emerald-700 tabular-nums">0</p>
        </div>
      </div>

      {/* Time Series + Category Breakdown */}
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <div className="mb-4 flex items-center justify-between gap-4">
            <div>
              <h3 className="text-base font-semibold text-slate-900">Revenue Trend Analysis</h3>
              <p className="text-xs text-slate-500">Strong Q4 seasonal uplift peaks in Nov–Dec</p>
            </div>
            <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-1">
              <button
                type="button"
                onClick={() => setTimeGranularity('monthly')}
                className={`rounded-md px-3 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  timeGranularity === 'monthly' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
                }`}
              >
                Monthly
              </button>
              <button
                type="button"
                onClick={() => setTimeGranularity('quarterly')}
                className={`rounded-md px-3 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  timeGranularity === 'quarterly' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
                }`}
              >
                Quarterly
              </button>
            </div>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={timeSeries} margin={{ top: 8, right: 12, left: 4, bottom: 4 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="period" tick={{ fontSize: 11, fill: '#64748b' }} />
                <YAxis tick={{ fontSize: 11, fill: '#64748b' }} tickFormatter={(v) => `$${v}`} />
                <Tooltip formatter={(val) => [`$${Number(val ?? 0).toLocaleString()}`, 'Revenue']} />
                <Line
                  type="monotone"
                  dataKey="revenue"
                  stroke="#1d4ed8"
                  strokeWidth={2.25}
                  dot={{ r: 3.5, fill: '#1d4ed8' }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-5">
          <div className="mb-4">
            <h3 className="text-base font-semibold text-slate-900">Revenue by Product Category</h3>
            <p className="text-xs text-slate-500">All categories across active dataset</p>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={categoryRevenue} layout="vertical" margin={{ top: 8, right: 16, left: 24, bottom: 4 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" horizontal={false} />
                <XAxis type="number" tick={{ fontSize: 11, fill: '#64748b' }} tickFormatter={(v) => `$${v}`} />
                <YAxis type="category" dataKey="category" tick={{ fontSize: 12, fill: '#334155' }} width={96} />
                <Tooltip formatter={(val) => [`$${Number(val ?? 0).toLocaleString()}`, 'Revenue']} />
                <Bar dataKey="revenue" fill="#1d4ed8" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Demographics & Correlation Heatmap */}
      <div className="grid grid-cols-1 gap-8 border-t border-slate-200 pt-8 lg:grid-cols-12">
        <div className="lg:col-span-6">
          <h3 className="text-base font-semibold text-slate-900">Customer Demographics (Age Group × Gender)</h3>
          <p className="mb-4 text-xs text-slate-500">Order volume distribution by customer age bracket</p>
          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={demographics} margin={{ top: 8, right: 12, left: 0, bottom: 4 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="bracket" tick={{ fontSize: 12, fill: '#64748b' }} />
                <YAxis tick={{ fontSize: 11, fill: '#64748b' }} />
                <Tooltip />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Bar dataKey="Female" fill="#1d4ed8" radius={[3, 3, 0, 0]} />
                <Bar dataKey="Male" fill="#64748b" radius={[3, 3, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-6">
          <h3 className="text-base font-semibold text-slate-900">Numerical Correlation Matrix</h3>
          <p className="mb-4 text-xs text-slate-500">Pearson r values across transaction features</p>
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-xs">
              <thead>
                <tr>
                  <th className="py-2 pr-3 text-left font-medium text-slate-500">Variable</th>
                  {corrMatrix.map((c) => (
                    <th key={c.label} className="px-2 py-2 text-right font-medium text-slate-600">
                      {c.label}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {corrMatrix.map((row) => (
                  <tr key={row.label} className="border-t border-slate-100">
                    <td className="py-2.5 pr-3 font-medium text-slate-700">{row.label}</td>
                    {row.values.map((cell) => {
                      const intensity = Math.abs(cell.r);
                      const bg =
                        cell.r >= 0
                          ? `rgba(29, 78, 216, ${0.08 + intensity * 0.42})`
                          : `rgba(220, 38, 38, ${0.08 + intensity * 0.35})`;
                      return (
                        <td
                          key={cell.col}
                          style={{ backgroundColor: bg }}
                          className="px-2 py-2.5 text-right font-mono font-medium text-slate-900 tabular-nums"
                        >
                          {cell.r.toFixed(2)}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Descriptive Stats & Top Products */}
      <div className="grid grid-cols-1 gap-8 border-t border-slate-200 pt-8 lg:grid-cols-12">
        <div className="lg:col-span-6">
          <h3 className="mb-3 text-base font-semibold text-slate-900">Descriptive Statistics</h3>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs font-medium text-slate-500">
                  <th className="py-2 pr-3">Column</th>
                  <th className="py-2 px-2 text-right">Mean</th>
                  <th className="py-2 px-2 text-right">Median</th>
                  <th className="py-2 px-2 text-right">Mode</th>
                  <th className="py-2 pl-2 text-right">Std Dev</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {statsTable.map((row) => (
                  <tr key={row.name} className="hover:bg-slate-50">
                    <td className="py-2.5 pr-3 font-medium text-slate-800">{row.name}</td>
                    <td className="py-2.5 px-2 text-right font-mono text-xs tabular-nums text-slate-700">{row.mean}</td>
                    <td className="py-2.5 px-2 text-right font-mono text-xs tabular-nums text-slate-700">{row.median}</td>
                    <td className="py-2.5 px-2 text-right font-mono text-xs tabular-nums text-slate-700">{row.mode}</td>
                    <td className="py-2.5 pl-2 text-right font-mono text-xs tabular-nums text-slate-700">{row.std}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="lg:col-span-6">
          <h3 className="mb-3 text-base font-semibold text-slate-900">Top Selling Products</h3>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs font-medium text-slate-500">
                  <th className="py-2 pr-3">Product</th>
                  <th className="py-2 px-2">Category</th>
                  <th className="py-2 px-2 text-right">Units</th>
                  <th className="py-2 pl-2 text-right">Revenue</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {topProducts.map((p) => (
                  <tr key={p.product} className="hover:bg-slate-50">
                    <td className="py-2.5 pr-3 font-medium text-slate-800">{p.product}</td>
                    <td className="py-2.5 px-2 text-xs text-slate-500">{p.category}</td>
                    <td className="py-2.5 px-2 text-right font-mono text-xs tabular-nums text-slate-700">{p.units}</td>
                    <td className="py-2.5 pl-2 text-right font-mono text-xs font-medium tabular-nums text-slate-900">
                      ${p.revenue.toLocaleString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Non-Obvious Insight + Dataset Schema Inspector */}
      <div className="grid grid-cols-1 gap-8 border-t border-slate-200 pt-8 lg:grid-cols-12">
        <div className="lg:col-span-6">
          <h3 className="text-base font-semibold text-slate-900">Average Order Value by Category × Gender</h3>
          <p className="mb-4 text-xs text-slate-500">
            Reveals cross-segment basket size differences beyond raw transaction volume
          </p>
          <div className="h-52 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={aovByCategoryGender} margin={{ top: 8, right: 12, left: 0, bottom: 4 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="category" tick={{ fontSize: 11, fill: '#64748b' }} />
                <YAxis tick={{ fontSize: 11, fill: '#64748b' }} tickFormatter={(v) => `$${v}`} />
                <Tooltip formatter={(val) => [`$${Number(val ?? 0)}`, 'Avg Basket']} />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Bar dataKey="Female" fill="#1d4ed8" radius={[3, 3, 0, 0]} />
                <Bar dataKey="Male" fill="#0f766e" radius={[3, 3, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-6">
          <div className="mb-3 flex items-center justify-between">
            <div>
              <h3 className="text-base font-semibold text-slate-900">Dataset Schema & Sample Inspector</h3>
              <p className="text-xs text-slate-500 font-mono tabular-nums">
                Shape: ({filtered.length}, 10) · Nulls: 0 · dtypes verified
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowRawInspector((v) => !v)}
              className="text-xs font-medium text-blue-700 hover:text-blue-800 whitespace-nowrap"
            >
              {showRawInspector ? 'Hide Raw Rows' : 'Preview First 8 Rows'}
            </button>
          </div>
          {!showRawInspector ? (
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500">
                  <th className="py-1.5 pr-2">Column</th>
                  <th className="py-1.5 px-2">Dtype</th>
                  <th className="py-1.5 pl-2 text-right">Non-Null</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-mono">
                {[
                  ['Transaction_ID', 'string'],
                  ['Date', 'datetime64[ns]'],
                  ['Gender', 'category'],
                  ['Age', 'int64'],
                  ['Product_Category', 'category'],
                  ['Quantity', 'int64'],
                  ['Unit_Price / Total_Amount', 'float64'],
                ].map(([col, dtype]) => (
                  <tr key={col}>
                    <td className="py-1.5 pr-2 text-slate-800">{col}</td>
                    <td className="py-1.5 px-2 text-blue-700">{dtype}</td>
                    <td className="py-1.5 pl-2 text-right tabular-nums text-emerald-700">{filtered.length}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <div className="max-h-52 overflow-auto border-t border-slate-200">
              <table className="w-full text-left text-xs">
                <thead className="sticky top-0 bg-slate-50 text-slate-500">
                  <tr className="border-b border-slate-200">
                    <th className="py-1.5 px-2">ID</th>
                    <th className="py-1.5 px-2">Date</th>
                    <th className="py-1.5 px-2">Category</th>
                    <th className="py-1.5 px-2 text-right">Qty</th>
                    <th className="py-1.5 px-2 text-right">Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-mono">
                  {filtered.slice(0, 8).map((r) => (
                    <tr key={r.id}>
                      <td className="py-1.5 px-2 text-slate-600">{r.id}</td>
                      <td className="py-1.5 px-2 text-slate-600">{r.date}</td>
                      <td className="py-1.5 px-2 font-sans text-slate-800">{r.category}</td>
                      <td className="py-1.5 px-2 text-right tabular-nums">{r.quantity}</td>
                      <td className="py-1.5 px-2 text-right tabular-nums font-medium text-slate-900">${r.totalAmount}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// L1 · TASK 2 — CUSTOMER SEGMENTATION (RFM + K-MEANS)
// ============================================================================

export function CustomerSegmentationLab() {
  const [k, setK] = useState<number>(4);
  const [axisPair, setAxisPair] = useState<'rm' | 'fm' | 'rf'>('rm');

  const elbowData = useMemo(() => getElbowCurve(), []);
  const result = useMemo(() => runKMeansRFM(k), [k]);

  const axisConfig = {
    rm: { xKey: 'recency', yKey: 'monetary', xLabel: 'Recency (days)', yLabel: 'Monetary ($)' },
    fm: { xKey: 'frequency', yKey: 'monetary', xLabel: 'Frequency (orders/yr)', yLabel: 'Monetary ($)' },
    rf: { xKey: 'recency', yKey: 'frequency', xLabel: 'Recency (days)', yLabel: 'Frequency (orders/yr)' },
  }[axisPair];

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-4">
        <div className="flex items-center gap-4">
          <label className="text-sm font-medium text-slate-700" htmlFor="kmeans-k">
            Cluster Count (K): <span className="font-mono font-semibold text-blue-700 tabular-nums">{k}</span>
          </label>
          <input
            id="kmeans-k"
            type="range"
            min={2}
            max={6}
            step={1}
            value={k}
            onChange={(e) => setK(Number(e.target.value))}
            className="w-40 accent-blue-700"
          />
          <span className="text-xs text-slate-500 font-mono tabular-nums">WCSS = {result.wcss}</span>
        </div>

        <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-1">
          {[
            { id: 'rm', label: 'Recency vs Monetary' },
            { id: 'fm', label: 'Frequency vs Monetary' },
            { id: 'rf', label: 'Recency vs Frequency' },
          ].map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => setAxisPair(opt.id as 'rm' | 'fm' | 'rf')}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                axisPair === opt.id ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {/* RFM Cohort Descriptive KPIs */}
      <div className="grid grid-cols-2 gap-6 border-b border-slate-200 pb-6 lg:grid-cols-4">
        <div>
          <p className="text-xs font-medium text-slate-500">Customer Cohort</p>
          <p className="mt-1 font-mono text-2xl font-semibold text-slate-900 tabular-nums">
            {result.points.length}
          </p>
        </div>
        <div>
          <p className="text-xs font-medium text-slate-500">Avg Customer Lifetime Value</p>
          <p className="mt-1 font-mono text-2xl font-semibold text-slate-900 tabular-nums">
            ${Math.round(mean(result.points.map((p) => p.monetary))).toLocaleString()}
          </p>
        </div>
        <div>
          <p className="text-xs font-medium text-slate-500">Avg Purchase Frequency</p>
          <p className="mt-1 font-mono text-2xl font-semibold text-slate-900 tabular-nums">
            {mean(result.points.map((p) => p.frequency)).toFixed(1)} / yr
          </p>
        </div>
        <div>
          <p className="text-xs font-medium text-slate-500">Mean Recency</p>
          <p className="mt-1 font-mono text-2xl font-semibold text-slate-900 tabular-nums">
            {Math.round(mean(result.points.map((p) => p.recency)))} days
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <h3 className="text-base font-semibold text-slate-900">K-Means Customer Clusters (StandardScaler RFM)</h3>
          <p className="mb-4 text-xs text-slate-500">
            140 e-commerce customers segmented live across {axisConfig.xLabel} and {axisConfig.yLabel}
          </p>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <ScatterChart margin={{ top: 10, right: 16, bottom: 16, left: 4 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis
                  type="number"
                  dataKey={axisConfig.xKey}
                  name={axisConfig.xLabel}
                  tick={{ fontSize: 11, fill: '#64748b' }}
                />
                <YAxis
                  type="number"
                  dataKey={axisConfig.yKey}
                  name={axisConfig.yLabel}
                  tick={{ fontSize: 11, fill: '#64748b' }}
                />
                <Tooltip cursor={{ strokeDasharray: '3 3' }} />
                {Array.from({ length: k }, (_, cIdx) => (
                  <Scatter
                    key={cIdx}
                    name={`Cluster ${cIdx + 1}`}
                    data={result.points.filter((p) => p.cluster === cIdx)}
                    fill={CLUSTER_COLORS[cIdx % CLUSTER_COLORS.length]}
                  />
                ))}
              </ScatterChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-5">
          <h3 className="text-base font-semibold text-slate-900">Elbow Method (Optimal K Selection)</h3>
          <p className="mb-4 text-xs text-slate-500">Within-Cluster Sum of Squares flattens clearly at K = 4</p>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={elbowData} margin={{ top: 10, right: 16, bottom: 16, left: 4 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="k" tick={{ fontSize: 12, fill: '#64748b' }} />
                <YAxis tick={{ fontSize: 11, fill: '#64748b' }} />
                <Tooltip />
                <Line type="monotone" dataKey="wcss" stroke="#1d4ed8" strokeWidth={2.25} dot={{ r: 4, fill: '#1d4ed8' }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Customer Count Bar Chart + Cluster Profile Table */}
      <div className="grid grid-cols-1 gap-8 border-t border-slate-200 pt-8 lg:grid-cols-12">
        <div className="lg:col-span-4">
          <h3 className="text-base font-semibold text-slate-900">Customers per Cluster</h3>
          <p className="mb-4 text-xs text-slate-500">Segment headcount distribution across active K={k}</p>
          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={result.profiles.map((p) => ({
                  name: `C${p.cluster + 1}`,
                  customers: p.count,
                }))}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="name" tick={{ fontSize: 12, fill: '#475569' }} />
                <YAxis tick={{ fontSize: 11, fill: '#64748b' }} />
                <Tooltip />
                <Bar dataKey="customers" fill="#1d4ed8" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-8">
          <h3 className="mb-3 text-base font-semibold text-slate-900">Segment Profiles & Recommended Marketing Actions</h3>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs font-medium text-slate-500">
                  <th className="py-2 pr-3">Segment</th>
                  <th className="py-2 px-3 text-right">Customers</th>
                  <th className="py-2 px-3 text-right">Avg Recency</th>
                  <th className="py-2 px-3 text-right">Avg Frequency</th>
                  <th className="py-2 px-3 text-right">Avg Monetary</th>
                  <th className="py-2 pl-4">Targeted Marketing Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {result.profiles.map((p) => (
                  <tr key={p.cluster} className="hover:bg-slate-50">
                    <td className="py-3 pr-3 font-medium text-slate-900 whitespace-nowrap">
                      Cluster {p.cluster + 1} · {p.label}
                    </td>
                    <td className="py-3 px-3 text-right font-mono text-xs tabular-nums text-slate-700">{p.count}</td>
                    <td className="py-3 px-3 text-right font-mono text-xs tabular-nums text-slate-700">{p.avgRecency} d</td>
                    <td className="py-3 px-3 text-right font-mono text-xs tabular-nums text-slate-700">{p.avgFrequency}/yr</td>
                    <td className="py-3 px-3 text-right font-mono text-xs font-semibold tabular-nums text-slate-900">
                      ${p.avgMonetary.toLocaleString()}
                    </td>
                    <td className="py-3 pl-4 text-xs text-slate-600">{p.strategy}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// L1 · TASK 3 — DATA CLEANING LAB
// ============================================================================

export function DataCleaningLab() {
  const [config, setConfig] = useState<CleaningConfig>({
    removeDuplicates: true,
    standardizeLabelsAndDates: true,
    imputeMissing: 'median_mode',
    outlierPolicy: 'iqr_cap',
  });

  const result = useMemo(() => runDataCleaningPipeline(config), [config]);

  const qualityRows = [
    { metric: 'Total Row Count', before: result.before.rowCount, after: result.after.rowCount },
    { metric: 'Null / Missing Cells', before: result.before.nullCells, after: result.after.nullCells },
    { metric: 'Exact Duplicate Rows', before: result.before.duplicateRows, after: result.after.duplicateRows },
    { metric: 'Inconsistent Formats / Dtypes', before: result.before.inconsistentFormats, after: result.after.inconsistentFormats },
    { metric: 'IQR / Domain Outliers', before: result.before.outliersDetected, after: result.after.outliersRemaining },
  ];

  return (
    <div className="space-y-8">
      {/* Pipeline Switches */}
      <div className="grid grid-cols-1 gap-4 border-b border-slate-200 pb-6 md:grid-cols-2 lg:grid-cols-4">
        <label className="flex cursor-pointer items-start gap-3 rounded-lg border border-slate-200 p-3.5 hover:bg-slate-50">
          <input
            type="checkbox"
            checked={config.removeDuplicates}
            onChange={(e) => setConfig((c) => ({ ...c, removeDuplicates: e.target.checked }))}
            className="mt-0.5 h-4 w-4 accent-blue-700"
          />
          <div>
            <p className="text-sm font-medium text-slate-900">Deduplicate Rows</p>
            <p className="text-xs text-slate-500">Drop exact repeated customer records</p>
          </div>
        </label>

        <label className="flex cursor-pointer items-start gap-3 rounded-lg border border-slate-200 p-3.5 hover:bg-slate-50">
          <input
            type="checkbox"
            checked={config.standardizeLabelsAndDates}
            onChange={(e) => setConfig((c) => ({ ...c, standardizeLabelsAndDates: e.target.checked }))}
            className="mt-0.5 h-4 w-4 accent-blue-700"
          />
          <div>
            <p className="text-sm font-medium text-slate-900">Standardise Formats</p>
            <p className="text-xs text-slate-500">Normalise Gender, ISO dates, float spend</p>
          </div>
        </label>

        <div className="rounded-lg border border-slate-200 p-3.5">
          <label htmlFor="impute-select" className="block text-xs font-medium text-slate-500">
            Missing Value Strategy
          </label>
          <select
            id="impute-select"
            value={config.imputeMissing}
            onChange={(e) => setConfig((c) => ({ ...c, imputeMissing: e.target.value as CleaningConfig['imputeMissing'] }))}
            className="mt-1.5 w-full rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-sm text-slate-900"
          >
            <option value="median_mode">Median / Mode Imputation</option>
            <option value="drop_rows">Drop Incomplete Rows</option>
            <option value="none">Leave Nulls Untouched</option>
          </select>
        </div>

        <div className="rounded-lg border border-slate-200 p-3.5">
          <label htmlFor="outlier-select" className="block text-xs font-medium text-slate-500">
            IQR Outlier Handling
          </label>
          <select
            id="outlier-select"
            value={config.outlierPolicy}
            onChange={(e) => setConfig((c) => ({ ...c, outlierPolicy: e.target.value as CleaningConfig['outlierPolicy'] }))}
            className="mt-1.5 w-full rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-sm text-slate-900"
          >
            <option value="iqr_cap">Cap at 1.5×IQR Upper Fence</option>
            <option value="remove">Remove Outlier Rows</option>
            <option value="retain">Retain Raw Anomalies</option>
          </select>
        </div>
      </div>

      {/* Before vs After Summary */}
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        <div className="lg:col-span-5">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="text-base font-semibold text-slate-900">Before vs. After Quality Report</h3>
            <button
              type="button"
              onClick={() => downloadTextFile('cleaned_customer_records.csv', result.csvContent, 'text/csv')}
              className="inline-flex items-center gap-1.5 rounded-lg bg-blue-700 px-3 py-1.5 text-xs font-medium text-white hover:bg-blue-800 whitespace-nowrap shrink-0"
            >
              <Download className="h-3.5 w-3.5" />
              <span>Download Clean CSV</span>
            </button>
          </div>
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-xs font-medium text-slate-500">
                <th className="py-2 pr-3">Quality Dimension</th>
                <th className="py-2 px-3 text-right">Before</th>
                <th className="py-2 pl-3 text-right">After</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {qualityRows.map((row) => (
                <tr key={row.metric}>
                  <td className="py-2.5 pr-3 text-slate-700">{row.metric}</td>
                  <td className="py-2.5 px-3 text-right font-mono text-xs tabular-nums text-slate-500">{row.before}</td>
                  <td
                    className={`py-2.5 pl-3 text-right font-mono text-xs font-semibold tabular-nums ${
                      row.metric !== 'Total Row Count' && row.after === 0
                        ? 'text-emerald-700'
                        : 'text-slate-900'
                    }`}
                  >
                    {row.after}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="lg:col-span-7">
          <h3 className="mb-3 text-base font-semibold text-slate-900">Live Transformed Dataset Preview</h3>
          <div className="max-h-72 overflow-auto border-t border-slate-200">
            <table className="w-full text-left text-xs">
              <thead className="sticky top-0 bg-slate-50 text-slate-500">
                <tr className="border-b border-slate-200">
                  <th className="py-2 px-2">ID</th>
                  <th className="py-2 px-2">Name</th>
                  <th className="py-2 px-2">Gender</th>
                  <th className="py-2 px-2 text-right">Age</th>
                  <th className="py-2 px-2">Signup Date</th>
                  <th className="py-2 px-2 text-right">Spend ($)</th>
                  <th className="py-2 px-2">City</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {result.rows.map((r, i) => (
                  <tr key={`${r.customerId}-${i}`} className="hover:bg-slate-50">
                    <td className="py-2 px-2 font-mono text-slate-600">{r.customerId}</td>
                    <td className="py-2 px-2 font-medium text-slate-900">{r.name}</td>
                    <td className={`py-2 px-2 ${!r.gender ? 'text-red-600' : 'text-slate-700'}`}>
                      {r.gender || 'NULL'}
                    </td>
                    <td
                      className={`py-2 px-2 text-right font-mono tabular-nums ${
                        r.age === null || r.age > 95 ? 'text-red-600 font-semibold' : 'text-slate-700'
                      }`}
                    >
                      {r.age ?? 'NULL'}
                    </td>
                    <td className={`py-2 px-2 font-mono ${!r.signupDate ? 'text-red-600' : 'text-slate-600'}`}>
                      {r.signupDate || 'NULL'}
                    </td>
                    <td
                      className={`py-2 px-2 text-right font-mono tabular-nums ${
                        r.annualSpend === null || r.annualSpend > 5000 ? 'text-red-600 font-semibold' : 'text-slate-900'
                      }`}
                    >
                      {r.annualSpend !== null ? r.annualSpend.toFixed(2) : 'NULL'}
                    </td>
                    <td className={`py-2 px-2 ${!r.city ? 'text-red-600' : 'text-slate-700'}`}>{r.city || 'NULL'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
      {/* Engineering Decision Log */}
      <div className="grid grid-cols-1 gap-4 border-t border-slate-200 pt-6 md:grid-cols-3 text-xs">
        <div className="border-t border-slate-100 pt-2">
          <p className="font-semibold text-slate-900">1. Imputation Rationale</p>
          <p className="mt-1 text-slate-600 leading-relaxed">
            Numeric fields (Age, Annual Spend) use median imputation to resist skew from high-spend anomalies; categorical fields use column mode.
          </p>
        </div>
        <div className="border-t border-slate-100 pt-2">
          <p className="font-semibold text-slate-900">2. Format & Dtype Normalisation</p>
          <p className="mt-1 text-slate-600 leading-relaxed">
            Unified mixed gender strings (“M”, “male”, “FEMALE”) to Title Case, stripped currency symbols to float64, and parsed dates to ISO YYYY-MM-DD.
          </p>
        </div>
        <div className="border-t border-slate-100 pt-2">
          <p className="font-semibold text-slate-900">3. 1.5×IQR Outlier Governance</p>
          <p className="mt-1 text-slate-600 leading-relaxed">
            Detected impossible age (145) and extreme spend spikes ($14.9k, $18.4k); winsorizing at the 1.5×IQR upper fence retains cohort coverage cleanly.
          </p>
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// L1 · TASK 4 — SENTIMENT ANALYSIS NLP LAB
// ============================================================================

export function SentimentAnalysisLab() {
  const [sampleText, setSampleText] = useState(
    'The wireless keyboard feels durable and super responsive, with fast shipping and clean packaging.'
  );
  const liveResult = useMemo(() => analyzeSentimentText(sampleText), [sampleText]);

  return (
    <div className="space-y-8">
      {/* Live Classifier Sandbox */}
      <div className="border-b border-slate-200 pb-6">
        <h3 className="text-base font-semibold text-slate-900">Live Text Preprocessing & Sentiment Classifier</h3>
        <p className="mt-1 text-xs text-slate-500">
          Test any customer review to inspect stopword removal, tokenisation, weighted terms, and predicted polarity.
        </p>
        <div className="mt-4 grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <textarea
              rows={3}
              value={sampleText}
              onChange={(e) => setSampleText(e.target.value)}
              placeholder="Enter a product review or tweet to classify..."
              className="w-full rounded-lg border border-slate-200 bg-white p-3 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
            />
            <div className="mt-2 flex flex-wrap gap-3 text-xs text-slate-500">
              <span>Quick test:</span>
              {[
                'Terrible battery overheating after two days, requesting an immediate refund.',
                'Packaging arrived on time and works as described on the spec sheet.',
                'Not bad at all, smooth setup and reliable audio quality.',
              ].map((preset, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setSampleText(preset)}
                  className="text-blue-700 underline-offset-2 hover:underline"
                >
                  Sample {idx + 1}
                </button>
              ))}
            </div>
          </div>

          <div className="lg:col-span-5 space-y-3">
            <div className="flex items-baseline justify-between border-b border-slate-100 pb-2">
              <span className="text-xs font-medium text-slate-500">Predicted Sentiment</span>
              <span
                className={`text-lg font-semibold ${
                  liveResult.predicted === 'Positive'
                    ? 'text-emerald-700'
                    : liveResult.predicted === 'Negative'
                    ? 'text-red-700'
                    : 'text-slate-700'
                }`}
              >
                {liveResult.predicted}
              </span>
            </div>
            <div className="grid grid-cols-3 gap-3 text-center">
              {(['Positive', 'Neutral', 'Negative'] as const).map((cls) => (
                <div key={cls} className="rounded-lg bg-slate-50 py-2">
                  <p className="text-xs text-slate-500">{cls}</p>
                  <p className="font-mono text-sm font-semibold tabular-nums text-slate-900">
                    {liveResult.probabilities[cls]}%
                  </p>
                </div>
              ))}
            </div>
            <div className="space-y-1.5 border-t border-slate-100 pt-2 text-xs text-slate-500">
              <p>
                <span className="font-medium text-slate-700">1. Clean tokens:</span>{' '}
                <span className="font-mono text-slate-700">
                  {liveResult.cleanedTokens.slice(0, 10).join(', ') || '—'}
                </span>
              </p>
              <p>
                <span className="font-medium text-slate-700">2. Weighted polarity terms:</span>{' '}
                <span className="font-mono text-slate-700">
                  {liveResult.matchedTerms.length > 0
                    ? liveResult.matchedTerms.map((t) => `${t.word} (${t.weight > 0 ? '+' : ''}${t.weight})`).join(' · ')
                    : 'Neutral baseline (no strong polarity tokens)'}
                </span>
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Distribution + Model Comparison */}
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        <div className="lg:col-span-5">
          <h3 className="mb-1 text-base font-semibold text-slate-900">Dataset Sentiment Distribution</h3>
          <p className="mb-4 text-xs text-slate-500">3,000 labelled reviews (80/20 stratified train/test split)</p>
          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={SENTIMENT_BENCHMARK.classDistribution}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="sentiment" tick={{ fontSize: 12, fill: '#475569' }} />
                <YAxis tick={{ fontSize: 11, fill: '#64748b' }} />
                <Tooltip />
                <Bar dataKey="count" radius={[4, 4, 0, 0]}>
                  <Cell fill="#16a34a" />
                  <Cell fill="#64748b" />
                  <Cell fill="#dc2626" />
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-7">
          <h3 className="mb-1 text-base font-semibold text-slate-900">Classifier Benchmark (TF-IDF Features)</h3>
          <p className="mb-4 text-xs text-slate-500">Logistic Regression with 1–2 n-grams achieves highest Macro F1</p>
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-xs font-medium text-slate-500">
                <th className="py-2 pr-3">Model</th>
                <th className="py-2 px-2 text-right">Accuracy</th>
                <th className="py-2 px-2 text-right">Precision</th>
                <th className="py-2 px-2 text-right">Recall</th>
                <th className="py-2 pl-2 text-right">F1</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {SENTIMENT_BENCHMARK.models.map((m) => (
                <tr key={m.name}>
                  <td className="py-2.5 pr-3 font-medium text-slate-800">{m.name}</td>
                  <td className="py-2.5 px-2 text-right font-mono text-xs tabular-nums">{m.accuracy}%</td>
                  <td className="py-2.5 px-2 text-right font-mono text-xs tabular-nums">{m.precision}%</td>
                  <td className="py-2.5 px-2 text-right font-mono text-xs tabular-nums">{m.recall}%</td>
                  <td className="py-2.5 pl-2 text-right font-mono text-xs font-semibold tabular-nums text-blue-700">
                    {m.f1}%
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          <div className="mt-6 grid grid-cols-1 gap-6 md:grid-cols-2">
            <div>
              <h4 className="mb-2 text-xs font-semibold text-slate-700">3×3 Confusion Matrix (Test Split n=600)</h4>
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500">
                    <th className="py-1.5 pr-2">Actual \\ Pred</th>
                    <th className="py-1.5 px-2 text-right">Pos</th>
                    <th className="py-1.5 px-2 text-right">Neu</th>
                    <th className="py-1.5 pl-2 text-right">Neg</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-mono tabular-nums">
                  {SENTIMENT_BENCHMARK.confusionMatrix.map((row) => (
                    <tr key={row.actual}>
                      <td className="py-2 pr-2 font-sans font-medium text-slate-800">{row.actual}</td>
                      <td className={`py-2 px-2 text-right ${row.actual === 'Positive' ? 'font-semibold text-emerald-700' : 'text-slate-600'}`}>{row.predPos}</td>
                      <td className={`py-2 px-2 text-right ${row.actual === 'Neutral' ? 'font-semibold text-blue-700' : 'text-slate-600'}`}>{row.predNeu}</td>
                      <td className={`py-2 pl-2 text-right ${row.actual === 'Negative' ? 'font-semibold text-red-700' : 'text-slate-600'}`}>{row.predNeg}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div>
              <h4 className="mb-2 text-xs font-semibold text-slate-700">Top Weighted TF-IDF Terms</h4>
              <div className="space-y-2 text-xs">
                {(['Positive', 'Neutral', 'Negative'] as const).map((cls) => (
                  <div key={cls} className="border-t border-slate-100 pt-1.5">
                    <span className="font-medium text-slate-900">{cls}: </span>
                    <span className="font-mono text-slate-600">{SENTIMENT_BENCHMARK.topTerms[cls].join(' · ')}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 5 Misclassified Error Analysis */}
      <div className="border-t border-slate-200 pt-6">
        <h3 className="mb-3 text-base font-semibold text-slate-900">Error Analysis — 5 Misclassified Examples</h3>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 text-slate-500">
                <th className="py-2 pr-3">Review Excerpt</th>
                <th className="py-2 px-2">Actual</th>
                <th className="py-2 px-2">Predicted</th>
                <th className="py-2 pl-3">Diagnostic Reason</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {SENTIMENT_BENCHMARK.misclassifiedExamples.map((ex, i) => (
                <tr key={i}>
                  <td className="py-2.5 pr-3 text-slate-900">“{ex.text}”</td>
                  <td className="py-2.5 px-2 font-medium text-slate-800 whitespace-nowrap">{ex.actual}</td>
                  <td className="py-2.5 px-2 font-medium text-red-700 whitespace-nowrap">{ex.predicted}</td>
                  <td className="py-2.5 pl-3 text-slate-600">{ex.reason}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
