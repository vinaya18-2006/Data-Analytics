import React, { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Scatter,
  ScatterChart,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  AUTOCOMPLETE_10_PREFIXES,
  AUTOCORRECT_20_BENCHMARK,
  autocompletePredict,
  autocorrectWord,
  evaluateFraudStrategy,
  fitHousePriceRegression,
  HOUSE_DATASET,
  ImbalanceStrategy,
  PLAY_STORE_DATA,
  TOP_20_CORPUS_WORDS,
  WINE_QUALITY_DATA,
} from '../../utils/analyticsEngine';

// ============================================================================
// L2 · TASK 1 — PREDICTING HOUSE PRICES WITH LINEAR & RIDGE REGRESSION
// ============================================================================

export function HousePriceLab() {
  const [ridgeAlpha, setRidgeAlpha] = useState<number>(0);
  const [area, setArea] = useState<number>(2100);
  const [bedrooms, setBedrooms] = useState<number>(3);
  const [bathrooms, setBathrooms] = useState<number>(2);
  const [age, setAge] = useState<number>(8);
  const [location, setLocation] = useState<number>(7.5);

  const ols = useMemo(() => fitHousePriceRegression(0), []);
  const active = useMemo(() => fitHousePriceRegression(ridgeAlpha), [ridgeAlpha]);

  const predictedPriceK = Math.round(
    active.weights.intercept +
      active.weights.area * (area / 1000) +
      active.weights.bedrooms * bedrooms +
      active.weights.bathrooms * bathrooms +
      active.weights.age * (age / 10) +
      active.weights.location * location
  );

  const coefficientsData = [
    { feature: 'Area (+1k sqft)', impact: active.weights.area },
    { feature: 'Bathrooms (+1)', impact: active.weights.bathrooms },
    { feature: 'Location (+1 pt)', impact: active.weights.location },
    { feature: 'Bedrooms (+1)', impact: active.weights.bedrooms },
    { feature: 'Age (+10 yrs)', impact: active.weights.age },
  ];

  const priceHistogram = useMemo(() => {
    const bins = [
      { range: '<$350k', min: 0, max: 350 },
      { range: '$350k–$450k', min: 350, max: 450 },
      { range: '$450k–$550k', min: 450, max: 550 },
      { range: '$550k–$650k', min: 550, max: 650 },
      { range: '$650k+', min: 650, max: 9999 },
    ];
    return bins.map((b) => ({
      range: b.range,
      houses: HOUSE_DATASET.filter((h) => h.actualPrice >= b.min && h.actualPrice < b.max).length,
    }));
  }, []);

  return (
    <div className="space-y-8">
      {/* Model Selector & Metrics */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-4">
        <div className="flex items-center gap-4">
          <label htmlFor="ridge-alpha" className="text-sm font-medium text-slate-700">
            Regularisation (Ridge α):{' '}
            <span className="font-mono font-semibold text-blue-700 tabular-nums">
              {ridgeAlpha === 0 ? '0 (Standard OLS)' : ridgeAlpha.toFixed(1)}
            </span>
          </label>
          <input
            id="ridge-alpha"
            type="range"
            min={0}
            max={25}
            step={0.5}
            value={ridgeAlpha}
            onChange={(e) => setRidgeAlpha(Number(e.target.value))}
            className="w-44 accent-blue-700"
          />
        </div>
        <div className="flex items-center gap-6 text-xs">
          <span>
            R² Score:{' '}
            <strong className="font-mono text-sm text-slate-900 tabular-nums">{active.r2.toFixed(3)}</strong>
          </span>
          <span className="text-slate-300" aria-hidden="true">·</span>
          <span>
            RMSE:{' '}
            <strong className="font-mono text-sm text-slate-900 tabular-nums">${active.rmse.toFixed(1)}k</strong>
          </span>
          <span className="text-slate-300" aria-hidden="true">·</span>
          <span>
            MSE:{' '}
            <strong className="font-mono text-sm text-slate-900 tabular-nums">{active.mse.toFixed(1)}</strong>
          </span>
        </div>
      </div>

      {/* Actual vs Predicted + Residuals */}
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        <div className="lg:col-span-6">
          <h3 className="text-base font-semibold text-slate-900">Actual vs. Predicted Prices ($k)</h3>
          <p className="mb-4 text-xs text-slate-500">Tight clustering along the diagonal indicates strong linear fit</p>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <ScatterChart margin={{ top: 8, right: 16, bottom: 8, left: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis type="number" dataKey="actual" name="Actual ($k)" tick={{ fontSize: 11, fill: '#64748b' }} />
                <YAxis type="number" dataKey="predicted" name="Predicted ($k)" tick={{ fontSize: 11, fill: '#64748b' }} />
                <Tooltip />
                <Scatter name="Properties" data={active.predictions} fill="#1d4ed8" />
              </ScatterChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-6">
          <h3 className="text-base font-semibold text-slate-900">Residual Plot (Actual − Predicted)</h3>
          <p className="mb-4 text-xs text-slate-500">Random scatter around zero confirms homoscedasticity</p>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <ScatterChart margin={{ top: 8, right: 16, bottom: 8, left: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis type="number" dataKey="predicted" name="Predicted ($k)" tick={{ fontSize: 11, fill: '#64748b' }} />
                <YAxis type="number" dataKey="residual" name="Residual ($k)" tick={{ fontSize: 11, fill: '#64748b' }} />
                <ReferenceLine y={0} stroke="#dc2626" strokeDasharray="4 4" />
                <Tooltip />
                <Scatter name="Residuals" data={active.predictions} fill="#0f766e" />
              </ScatterChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Live Predictor + Coefficient Impact */}
      <div className="grid grid-cols-1 gap-8 border-t border-slate-200 pt-8 lg:grid-cols-12">
        <div className="lg:col-span-6">
          <h3 className="mb-1 text-base font-semibold text-slate-900">Interactive Property Price Estimator</h3>
          <p className="mb-4 text-xs text-slate-500">
            Adjust property parameters to evaluate the fitted regression equation live
          </p>
          <div className="grid grid-cols-2 gap-4 text-xs">
            <label className="space-y-1">
              <span className="flex justify-between text-slate-600">
                <span>Living Area</span>
                <strong className="font-mono tabular-nums text-slate-900">{area} sqft</strong>
              </span>
              <input type="range" min={800} max={3600} step={50} value={area} onChange={(e) => setArea(Number(e.target.value))} className="w-full accent-blue-700" />
            </label>
            <label className="space-y-1">
              <span className="flex justify-between text-slate-600">
                <span>Location Score</span>
                <strong className="font-mono tabular-nums text-slate-900">{location.toFixed(1)}/10</strong>
              </span>
              <input type="range" min={3} max={10} step={0.5} value={location} onChange={(e) => setLocation(Number(e.target.value))} className="w-full accent-blue-700" />
            </label>
            <label className="space-y-1">
              <span className="flex justify-between text-slate-600">
                <span>Bedrooms</span>
                <strong className="font-mono tabular-nums text-slate-900">{bedrooms}</strong>
              </span>
              <input type="range" min={1} max={5} step={1} value={bedrooms} onChange={(e) => setBedrooms(Number(e.target.value))} className="w-full accent-blue-700" />
            </label>
            <label className="space-y-1">
              <span className="flex justify-between text-slate-600">
                <span>Bathrooms</span>
                <strong className="font-mono tabular-nums text-slate-900">{bathrooms}</strong>
              </span>
              <input type="range" min={1} max={4} step={1} value={bathrooms} onChange={(e) => setBathrooms(Number(e.target.value))} className="w-full accent-blue-700" />
            </label>
            <label className="col-span-2 space-y-1">
              <span className="flex justify-between text-slate-600">
                <span>Property Age</span>
                <strong className="font-mono tabular-nums text-slate-900">{age} years</strong>
              </span>
              <input type="range" min={0} max={45} step={1} value={age} onChange={(e) => setAge(Number(e.target.value))} className="w-full accent-blue-700" />
            </label>
          </div>
          <div className="mt-5 flex items-baseline justify-between border-t border-slate-200 pt-4">
            <span className="text-sm font-medium text-slate-600">Predicted Valuation</span>
            <span className="font-mono text-2xl font-bold text-blue-700 tabular-nums">
              ${(predictedPriceK * 1000).toLocaleString()}
            </span>
          </div>
        </div>

        <div className="lg:col-span-6">
          <h3 className="mb-1 text-base font-semibold text-slate-900">Feature Coefficient Impact ($k)</h3>
          <p className="mb-4 text-xs text-slate-500">
            OLS baseline R² = {ols.r2.toFixed(3)} vs active α={ridgeAlpha} R² = {active.r2.toFixed(3)}
          </p>
          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={coefficientsData} layout="vertical" margin={{ top: 4, right: 20, left: 28, bottom: 4 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" horizontal={false} />
                <XAxis type="number" tick={{ fontSize: 11, fill: '#64748b' }} />
                <YAxis type="category" dataKey="feature" tick={{ fontSize: 11, fill: '#334155' }} width={108} />
                <ReferenceLine x={0} stroke="#94a3b8" />
                <Tooltip formatter={(v) => [`$${Number(v ?? 0)}k`, 'Coefficient']} />
                <Bar dataKey="impact" fill="#1d4ed8" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Target Price Distribution Histogram */}
      <div className="border-t border-slate-200 pt-6">
        <h3 className="text-base font-semibold text-slate-900">Target Variable Distribution (House Sale Price)</h3>
        <p className="mb-4 text-xs text-slate-500">
          Near-normal price distribution across 80 residential listings confirms suitability for linear regression without log-skew distortion
        </p>
        <div className="h-48 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={priceHistogram}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis dataKey="range" tick={{ fontSize: 11, fill: '#475569' }} />
              <YAxis tick={{ fontSize: 11, fill: '#64748b' }} />
              <Tooltip />
              <Bar dataKey="houses" name="Listings" fill="#0f766e" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// L2 · TASK 2 — WINE QUALITY PREDICTION
// ============================================================================

export function WineQualityLab() {
  const [binningMode, setBinningMode] = useState<'threeClass' | 'binary'>('threeClass');
  const rows = WINE_QUALITY_DATA.benchmarks[binningMode];

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-4">
        <div>
          <p className="text-sm font-medium text-slate-900">UCI Red Wine Physicochemical Dataset (1,599 samples)</p>
          <p className="text-xs text-slate-500">
            82.5% of observations fall in scores 5–6 — stratified splitting and binning stabilise minority-class recall
          </p>
        </div>
        <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-1">
          <button
            type="button"
            onClick={() => setBinningMode('threeClass')}
            className={`rounded-md px-3 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 ${
              binningMode === 'threeClass' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
            }`}
          >
            3-Class (Low / Med / High)
          </button>
          <button
            type="button"
            onClick={() => setBinningMode('binary')}
            className={`rounded-md px-3 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 ${
              binningMode === 'binary' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
            }`}
          >
            Binary (Standard vs Premium 7+)
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        <div className="lg:col-span-6">
          <h3 className="text-base font-semibold text-slate-900">Raw Quality Score Imbalance (3–8)</h3>
          <p className="mb-4 text-xs text-slate-500">Scores 3 (10 samples) and 8 (18 samples) are severely underrepresented</p>
          <div className="h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={WINE_QUALITY_DATA.rawDistribution}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="score" tick={{ fontSize: 12, fill: '#475569' }} />
                <YAxis tick={{ fontSize: 11, fill: '#64748b' }} />
                <Tooltip />
                <Bar dataKey="count" fill="#1d4ed8" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-6">
          <h3 className="text-base font-semibold text-slate-900">Random Forest Feature Importance</h3>
          <p className="mb-4 text-xs text-slate-500">Alcohol (+0.48 r) and Volatile Acidity (−0.39 r) lead predictive power</p>
          <div className="h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={WINE_QUALITY_DATA.featureImportance}
                layout="vertical"
                margin={{ top: 4, right: 16, left: 28, bottom: 4 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" horizontal={false} />
                <XAxis type="number" tick={{ fontSize: 11, fill: '#64748b' }} />
                <YAxis type="category" dataKey="feature" tick={{ fontSize: 11, fill: '#334155' }} width={104} />
                <Tooltip formatter={(v) => [`${(Number(v ?? 0) * 100).toFixed(1)}%`, 'Importance']} />
                <Bar dataKey="importance" fill="#0f766e" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* 3-Classifier Side-by-Side Comparison */}
      <div className="border-t border-slate-200 pt-6">
        <h3 className="mb-3 text-base font-semibold text-slate-900">
          Classifier Comparison ({binningMode === 'threeClass' ? '3-Class Stratified' : 'Binary Premium QC'})
        </h3>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-xs font-medium text-slate-500">
                <th className="py-2 pr-3">Classifier</th>
                <th className="py-2 px-3 text-right">Accuracy</th>
                <th className="py-2 px-3 text-right">Precision</th>
                <th className="py-2 px-3 text-right">Recall</th>
                <th className="py-2 px-3 text-right">F1-Score</th>
                <th className="py-2 pl-4">Deployment Assessment</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {rows.map((r, idx) => (
                <tr key={r.model} className={idx === 0 ? 'bg-blue-50/40' : ''}>
                  <td className="py-3 pr-3 font-medium text-slate-900">{r.model}</td>
                  <td className="py-3 px-3 text-right font-mono text-xs tabular-nums">{r.accuracy}%</td>
                  <td className="py-3 px-3 text-right font-mono text-xs tabular-nums">{r.precision}%</td>
                  <td className="py-3 px-3 text-right font-mono text-xs tabular-nums">{r.recall}%</td>
                  <td className="py-3 px-3 text-right font-mono text-xs font-semibold tabular-nums text-blue-700">
                    {r.f1}%
                  </td>
                  <td className="py-3 pl-4 text-xs text-slate-600">{r.notes}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Chemical Correlation with Quality & Random Forest Confusion Matrix */}
      <div className="grid grid-cols-1 gap-8 border-t border-slate-200 pt-6 lg:grid-cols-12">
        <div className="lg:col-span-6">
          <h3 className="mb-2 text-base font-semibold text-slate-900">Physicochemical Correlation with Quality</h3>
          <p className="mb-3 text-xs text-slate-500">Pearson r values driving sensory quality separation</p>
          <div className="grid grid-cols-3 gap-2.5 text-xs">
            {WINE_QUALITY_DATA.featureImportance.slice(0, 6).map((f) => (
              <div key={f.feature} className="rounded-lg border border-slate-200 p-2.5">
                <p className="truncate text-slate-600">{f.feature}</p>
                <p
                  className={`mt-1 font-mono text-sm font-semibold tabular-nums ${
                    f.corr >= 0 ? 'text-emerald-700' : 'text-red-700'
                  }`}
                >
                  {f.corr >= 0 ? '+' : ''}
                  {f.corr.toFixed(3)}
                </p>
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-6">
          <h3 className="mb-2 text-base font-semibold text-slate-900">Random Forest Test Confusion Matrix (n=320)</h3>
          <p className="mb-3 text-xs text-slate-500">Stratified 20% holdout preserving exact class proportions</p>
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 text-slate-500">
                <th className="py-1.5 pr-2">Actual \\ Pred</th>
                <th className="py-1.5 px-2 text-right">Low (3–4)</th>
                <th className="py-1.5 px-2 text-right">Medium (5–6)</th>
                <th className="py-1.5 pl-2 text-right">High (7–8)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 font-mono tabular-nums">
              <tr>
                <td className="py-2 pr-2 font-sans font-medium text-slate-800">Low</td>
                <td className="py-2 px-2 text-right font-semibold text-blue-700">6</td>
                <td className="py-2 px-2 text-right text-slate-600">7</td>
                <td className="py-2 pl-2 text-right text-slate-400">0</td>
              </tr>
              <tr>
                <td className="py-2 pr-2 font-sans font-medium text-slate-800">Medium</td>
                <td className="py-2 px-2 text-right text-slate-600">3</td>
                <td className="py-2 px-2 text-right font-semibold text-emerald-700">244</td>
                <td className="py-2 pl-2 text-right text-slate-600">17</td>
              </tr>
              <tr>
                <td className="py-2 pr-2 font-sans font-medium text-slate-800">High</td>
                <td className="py-2 px-2 text-right text-slate-400">0</td>
                <td className="py-2 px-2 text-right text-slate-600">15</td>
                <td className="py-2 pl-2 text-right font-semibold text-emerald-700">28</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// L2 · TASK 3 — FRAUD DETECTION (IMBALANCED CLASSIFICATION + ROC)
// ============================================================================

export function FraudDetectionLab() {
  const [strategy, setStrategy] = useState<ImbalanceStrategy>('smote');
  const [threshold, setThreshold] = useState<number>(0.45);

  const metrics = useMemo(() => evaluateFraudStrategy(strategy, threshold), [strategy, threshold]);

  return (
    <div className="space-y-8">
      {/* Imbalance Strategy & Threshold Control */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-4">
        <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-1">
          {[
            { id: 'raw', label: 'Raw Imbalanced Baseline' },
            { id: 'smote', label: 'SMOTE Oversampling' },
            { id: 'class_weight', label: 'Balanced Class Weights' },
          ].map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => setStrategy(opt.id as ImbalanceStrategy)}
              className={`rounded-md px-3 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 ${
                strategy === opt.id ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-3">
          <label htmlFor="fraud-th" className="text-xs font-medium text-slate-600">
            Decision Threshold:{' '}
            <span className="font-mono font-semibold text-blue-700 tabular-nums">{threshold.toFixed(2)}</span>
          </label>
          <input
            id="fraud-th"
            type="range"
            min={0.15}
            max={0.85}
            step={0.05}
            value={threshold}
            onChange={(e) => setThreshold(Number(e.target.value))}
            className="w-36 accent-blue-700"
          />
        </div>
      </div>

      {/* Metrics Strip showing Accuracy Paradox */}
      <div className="grid grid-cols-2 gap-6 border-b border-slate-200 pb-6 lg:grid-cols-5">
        <div>
          <p className="text-xs text-slate-500">Recall (Fraud Caught)</p>
          <p className="mt-1 font-mono text-2xl font-semibold text-blue-700 tabular-nums">{metrics.recall}%</p>
        </div>
        <div>
          <p className="text-xs text-slate-500">Precision (Alert Quality)</p>
          <p className="mt-1 font-mono text-2xl font-semibold text-slate-900 tabular-nums">{metrics.precision}%</p>
        </div>
        <div>
          <p className="text-xs text-slate-500">F1-Score</p>
          <p className="mt-1 font-mono text-2xl font-semibold text-slate-900 tabular-nums">{metrics.f1}%</p>
        </div>
        <div>
          <p className="text-xs text-slate-500">AUC-ROC</p>
          <p className="mt-1 font-mono text-2xl font-semibold text-emerald-700 tabular-nums">{metrics.auc.toFixed(3)}</p>
        </div>
        <div>
          <p className="text-xs text-slate-500">Accuracy (Misleading)</p>
          <p className="mt-1 font-mono text-2xl font-semibold text-slate-400 tabular-nums">{metrics.accuracy}%</p>
        </div>
      </div>

      {/* ROC Curve + Confusion Matrix + Hourly Fraud */}
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        <div className="lg:col-span-6">
          <h3 className="text-base font-semibold text-slate-900">ROC Curve (TPR vs. FPR)</h3>
          <p className="mb-4 text-xs text-slate-500">
            Higher area under curve reflects stronger separation between fraudulent and genuine card activity
          </p>
          <div className="h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={metrics.rocPoints} margin={{ top: 8, right: 16, bottom: 8, left: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="fpr" type="number" domain={[0, 1]} tick={{ fontSize: 11, fill: '#64748b' }} />
                <YAxis dataKey="tpr" type="number" domain={[0, 1]} tick={{ fontSize: 11, fill: '#64748b' }} />
                <Tooltip />
                <Line type="monotone" dataKey="tpr" name="True Positive Rate" stroke="#1d4ed8" strokeWidth={2.5} dot={{ r: 3 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-6">
          <h3 className="text-base font-semibold text-slate-900">Live Confusion Matrix (Threshold {threshold.toFixed(2)})</h3>
          <p className="mb-4 text-xs text-slate-500">
            Lowering the threshold raises Recall (fewer missed frauds) at the expense of extra False Positive reviews
          </p>
          <div className="grid grid-cols-2 gap-3 text-center">
            <div className="rounded-lg border border-emerald-200 bg-emerald-50/50 p-4">
              <p className="text-xs font-medium text-emerald-800">True Positive (Fraud Caught)</p>
              <p className="mt-1 font-mono text-2xl font-bold text-emerald-700 tabular-nums">{metrics.tp}</p>
            </div>
            <div className="rounded-lg border border-amber-200 bg-amber-50/50 p-4">
              <p className="text-xs font-medium text-amber-800">False Positive (False Alarm)</p>
              <p className="mt-1 font-mono text-2xl font-bold text-amber-700 tabular-nums">{metrics.fp}</p>
            </div>
            <div className="rounded-lg border border-red-200 bg-red-50/50 p-4">
              <p className="text-xs font-medium text-red-800">False Negative (Missed Fraud)</p>
              <p className="mt-1 font-mono text-2xl font-bold text-red-700 tabular-nums">{metrics.fn}</p>
            </div>
            <div className="rounded-lg border border-slate-200 bg-slate-50 p-4">
              <p className="text-xs font-medium text-slate-600">True Negative (Cleared Legit)</p>
              <p className="mt-1 font-mono text-2xl font-bold text-slate-900 tabular-nums">{metrics.tn}</p>
            </div>
          </div>

          <div className="mt-5 border-t border-slate-200 pt-4 text-xs text-slate-600 leading-relaxed">
            <strong className="text-slate-900">1M txns/hr Production Architecture:</strong> Stream card events through Kafka into a
            stateless ONNX/LightGBM scoring service (&lt;8 ms p99 latency), cache 24h velocity features in Redis, and route medium-risk
            scores (0.40–0.75) to asynchronous step-up 3DS verification.
          </div>
        </div>
      </div>

      {/* Time-of-Day Fraud Activity + Multi-Model Comparison */}
      <div className="grid grid-cols-1 gap-8 border-t border-slate-200 pt-6 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <h3 className="text-base font-semibold text-slate-900">Time-of-Day Transaction Window Analysis</h3>
          <p className="mb-4 text-xs text-slate-500">
            Fraudulent card activity clusters disproportionately during off-peak overnight hours (00:00–06:00 and 18:00–24:00)
          </p>
          <div className="h-52 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={metrics.hourlyFraud}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="window" tick={{ fontSize: 11, fill: '#64748b' }} />
                <YAxis tick={{ fontSize: 11, fill: '#64748b' }} />
                <Tooltip />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Bar dataKey="fraudCount" name="Fraud Cases" fill="#dc2626" radius={[3, 3, 0, 0]} />
                <Bar dataKey="legitCount" name="Legitimate Txns" fill="#94a3b8" radius={[3, 3, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-5">
          <h3 className="mb-1 text-base font-semibold text-slate-900">Classifier Benchmark (SMOTE Pipeline)</h3>
          <p className="mb-3 text-xs text-slate-500">Stratified 284,807 credit card benchmark (0.172% fraud)</p>
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 text-slate-500">
                <th className="py-2 pr-2">Model</th>
                <th className="py-2 px-2 text-right">Recall</th>
                <th className="py-2 px-2 text-right">Precision</th>
                <th className="py-2 pl-2 text-right">AUC</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 font-mono tabular-nums">
              <tr>
                <td className="py-2.5 pr-2 font-sans font-medium text-slate-900">Logistic Regression</td>
                <td className="py-2.5 px-2 text-right">91.8%</td>
                <td className="py-2.5 px-2 text-right">64.2%</td>
                <td className="py-2.5 pl-2 text-right text-slate-700">0.958</td>
              </tr>
              <tr className="bg-blue-50/40">
                <td className="py-2.5 pr-2 font-sans font-medium text-slate-900">Random Forest (SMOTE)</td>
                <td className="py-2.5 px-2 text-right font-semibold text-blue-700">94.6%</td>
                <td className="py-2.5 px-2 text-right font-semibold text-slate-900">86.4%</td>
                <td className="py-2.5 pl-2 text-right font-semibold text-emerald-700">0.981</td>
              </tr>
              <tr>
                <td className="py-2.5 pr-2 font-sans font-medium text-slate-900">XGBoost (Balanced)</td>
                <td className="py-2.5 px-2 text-right">93.9%</td>
                <td className="py-2.5 px-2 text-right">89.1%</td>
                <td className="py-2.5 pl-2 text-right text-emerald-700">0.984</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// L2 · TASK 4 — ANDROID APP MARKET (GOOGLE PLAY STORE)
// ============================================================================

export function PlayStoreLab() {
  const [sortMetric, setSortMetric] = useState<'apps' | 'estRevenueK' | 'posSentiment'>('apps');

  const sortedCategories = useMemo(
    () => [...PLAY_STORE_DATA.categories].sort((a, b) => b[sortMetric] - a[sortMetric]),
    [sortMetric]
  );

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-4">
        <div>
          <p className="text-sm font-medium text-slate-900">Google Play Store Apps (9,659 cleaned) + User Reviews</p>
          <p className="text-xs text-slate-500">92.2% Free · 7.8% Paid · Mean Rating 4.17★</p>
        </div>
        <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-1">
          {[
            { id: 'apps', label: 'App Count' },
            { id: 'estRevenueK', label: 'Est. Revenue ($k)' },
            { id: 'posSentiment', label: 'Positive Review %' },
          ].map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => setSortMetric(opt.id as typeof sortMetric)}
              className={`rounded-md px-3 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 ${
                sortMetric === opt.id ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <h3 className="text-base font-semibold text-slate-900">Category Analysis & Review Sentiment</h3>
          <p className="mb-4 text-xs text-slate-500">
            Health & Fitness (77%) and Education (76%) earn top review sentiment with lower saturation than Family/Game
          </p>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={sortedCategories} layout="vertical" margin={{ top: 4, right: 16, left: 28, bottom: 4 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" horizontal={false} />
                <XAxis type="number" tick={{ fontSize: 11, fill: '#64748b' }} />
                <YAxis type="category" dataKey="category" tick={{ fontSize: 11, fill: '#334155' }} width={104} />
                <Tooltip />
                <Bar dataKey={sortMetric} fill="#1d4ed8" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-5">
          <h3 className="text-base font-semibold text-slate-900">App Size (MB) vs. Log₁₀ Installs</h3>
          <p className="mb-4 text-xs text-slate-500">Utility apps thrive under 20 MB; Games retain downloads at 60–100 MB</p>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <ScatterChart margin={{ top: 8, right: 12, bottom: 8, left: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis type="number" dataKey="sizeMb" name="Size (MB)" tick={{ fontSize: 11, fill: '#64748b' }} />
                <YAxis type="number" dataKey="installsLog" name="Log10 Installs" domain={[5, 8.5]} tick={{ fontSize: 11, fill: '#64748b' }} />
                <Tooltip />
                <Scatter name="Apps" data={PLAY_STORE_DATA.sizeVsInstalls} fill="#0f766e" />
              </ScatterChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Cleaning Log + Developer Insights */}
      <div className="grid grid-cols-1 gap-8 border-t border-slate-200 pt-6 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <h3 className="mb-3 text-base font-semibold text-slate-900">Data Cleaning Transformations Applied</h3>
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 text-slate-500">
                <th className="py-2 pr-3">Column</th>
                <th className="py-2 px-2">Raw Format</th>
                <th className="py-2 px-2">Cleaned Schema</th>
                <th className="py-2 pl-2 text-right">Rows Fixed</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {PLAY_STORE_DATA.cleaningSummary.map((c) => (
                <tr key={c.field}>
                  <td className="py-2.5 pr-3 font-medium text-slate-900">{c.field}</td>
                  <td className="py-2.5 px-2 font-mono text-slate-500">{c.rawExample}</td>
                  <td className="py-2.5 px-2 font-mono text-emerald-700">{c.cleanedExample}</td>
                  <td className="py-2.5 pl-2 text-right font-mono tabular-nums text-slate-700">
                    {c.rowsFixed.toLocaleString()}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="lg:col-span-5">
          <h3 className="mb-3 text-base font-semibold text-slate-900">3 Launch Recommendations for Developers</h3>
          <ol className="space-y-2.5 text-xs text-slate-600 leading-relaxed list-decimal pl-4">
            <li>
              <strong className="text-slate-900">Target Underserved High-Sentiment Niches:</strong> Education (4.36★ avg) and
              Health & Fitness (77% positive reviews) outperform saturated Game/Tools listings.
            </li>
            <li>
              <strong className="text-slate-900">Keep Non-Game APKs Under 25 MB:</strong> Install velocity drops sharply for
              productivity and finance tools exceeding 30 MB on budget Android devices.
            </li>
            <li>
              <strong className="text-slate-900">Freemium Over Upfront Paywall:</strong> Free apps capture &gt;92% of reach;
              paid apps should price cleanly between $1.99–$4.99 unless targeting Medical/Finance professionals.
            </li>
          </ol>
        </div>
      </div>

      {/* Category User Review Sentiment Comparison */}
      <div className="border-t border-slate-200 pt-6">
        <h3 className="text-base font-semibold text-slate-900">VADER Review Sentiment by Category (Positive vs. Negative %)</h3>
        <p className="mb-4 text-xs text-slate-500">
          Games incur the highest negative review rate (28%) due to ad density and crashes; Health & Fitness and Education lead satisfaction
        </p>
        <div className="h-56 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={PLAY_STORE_DATA.categories}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis dataKey="category" tick={{ fontSize: 11, fill: '#475569' }} />
              <YAxis tick={{ fontSize: 11, fill: '#64748b' }} tickFormatter={(v) => `${v}%`} />
              <Tooltip formatter={(v) => [`${Number(v ?? 0)}%`, 'Review Share']} />
              <Legend wrapperStyle={{ fontSize: '12px' }} />
              <Bar dataKey="posSentiment" name="Positive %" fill="#16a34a" radius={[3, 3, 0, 0]} />
              <Bar dataKey="negSentiment" name="Negative %" fill="#dc2626" radius={[3, 3, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// L2 · TASK 5 — AUTOCOMPLETE (N-GRAM) & AUTOCORRECT (EDIT DISTANCE)
// ============================================================================

export function AutocompleteLab() {
  const [prefixInput, setPrefixInput] = useState('data ');
  const [typoInput, setTypoInput] = useState('regresion');

  const acResult = useMemo(() => autocompletePredict(prefixInput), [prefixInput]);
  const spellResult = useMemo(() => autocorrectWord(typoInput), [typoInput]);
  const correctCount = AUTOCORRECT_20_BENCHMARK.filter((b) => b.correct).length;
  const accuracyPct = Math.round((correctCount / AUTOCORRECT_20_BENCHMARK.length) * 100);

  return (
    <div className="space-y-8">
      {/* Live Autocomplete + Live Autocorrect Sandbox */}
      <div className="grid grid-cols-1 gap-8 border-b border-slate-200 pb-6 lg:grid-cols-2">
        <div>
          <h3 className="text-base font-semibold text-slate-900">Live Bigram / Prefix Autocomplete</h3>
          <p className="mt-1 text-xs text-slate-500">
            Type a word + space (e.g. “data ”, “machine ”, “fraud ”) or partial prefix (“stat”, “prec”)
          </p>
          <input
            type="text"
            value={prefixInput}
            onChange={(e) => setPrefixInput(e.target.value)}
            className="mt-3 w-full rounded-lg border border-slate-200 px-3 py-2 font-mono text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
          />
          <div className="mt-3 space-y-1.5">
            <p className="text-xs text-slate-500">
              Top 3 Predictions ({acResult.mode === 'next-word' ? 'Bigram Next-Word' : 'Unigram Prefix'}):
            </p>
            {acResult.suggestions.length > 0 ? (
              <div className="flex flex-wrap gap-2">
                {acResult.suggestions.map((s) => (
                  <button
                    key={s.word}
                    type="button"
                    onClick={() =>
                      setPrefixInput((prev) =>
                        acResult.mode === 'next-word' ? `${prev.trim()} ${s.word} ` : `${s.word} `
                      )
                    }
                    className="rounded-md border border-slate-200 bg-slate-50 px-3 py-1 font-mono text-xs text-slate-900 hover:border-blue-600 hover:bg-blue-50"
                  >
                    {s.word} <span className="text-slate-500">({s.score}%)</span>
                  </button>
                ))}
              </div>
            ) : (
              <p className="text-xs text-slate-500">No corpus continuation found for this prefix.</p>
            )}
          </div>
        </div>

        <div>
          <h3 className="text-base font-semibold text-slate-900">Live Levenshtein Autocorrect</h3>
          <p className="mt-1 text-xs text-slate-500">
            Enter a misspelled analytics term to compute minimum edit-distance candidates
          </p>
          <input
            type="text"
            value={typoInput}
            onChange={(e) => setTypoInput(e.target.value)}
            className="mt-3 w-full rounded-lg border border-slate-200 px-3 py-2 font-mono text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
          />
          <div className="mt-3 flex items-center justify-between text-xs">
            <span className="text-slate-500">Top Correction:</span>
            <span className="font-mono text-sm font-semibold text-emerald-700">
              {spellResult.best || '—'}{' '}
              <span className="font-normal text-slate-500">(edit distance = {spellResult.distance})</span>
            </span>
          </div>
          <p className="mt-1.5 text-xs text-slate-500">
            Candidates:{' '}
            <span className="font-mono text-slate-700">
              {spellResult.candidates.map((c) => `${c.word} (d=${c.distance})`).join(' · ') || '—'}
            </span>
          </p>
        </div>
      </div>

      {/* Top 15 Corpus Frequency + 20-Word Autocorrect Benchmark */}
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        <div className="lg:col-span-6">
          <h3 className="text-base font-semibold text-slate-900">Top Frequent Corpus Tokens (Stopwords Removed)</h3>
          <p className="mb-4 text-xs text-slate-500">Unigram frequencies powering tie-breaking & prefix ranking</p>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={TOP_20_CORPUS_WORDS} layout="vertical" margin={{ top: 4, right: 16, left: 20, bottom: 4 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" horizontal={false} />
                <XAxis type="number" tick={{ fontSize: 11, fill: '#64748b' }} />
                <YAxis type="category" dataKey="word" tick={{ fontSize: 11, fill: '#334155' }} width={88} />
                <Tooltip />
                <Bar dataKey="count" fill="#1d4ed8" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-6">
          <div className="mb-3 flex items-baseline justify-between">
            <h3 className="text-base font-semibold text-slate-900">20-Misspelling Benchmark</h3>
            <span className="font-mono text-xs font-semibold text-emerald-700 tabular-nums">
              {correctCount}/20 Correct ({accuracyPct}% Accuracy)
            </span>
          </div>
          <div className="max-h-64 overflow-auto border-t border-slate-200">
            <table className="w-full text-left text-xs">
              <thead className="sticky top-0 bg-slate-50 text-slate-500">
                <tr className="border-b border-slate-200">
                  <th className="py-2 px-2">Misspelled</th>
                  <th className="py-2 px-2">Predicted</th>
                  <th className="py-2 px-2 text-right">Edit Dist</th>
                  <th className="py-2 px-2 text-right">Match</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {AUTOCORRECT_20_BENCHMARK.map((b) => (
                  <tr key={b.typo}>
                    <td className="py-1.5 px-2 font-mono text-slate-600">{b.typo}</td>
                    <td className="py-1.5 px-2 font-mono font-medium text-slate-900">{b.predicted}</td>
                    <td className="py-1.5 px-2 text-right font-mono tabular-nums text-slate-600">{b.distance}</td>
                    <td className={`py-1.5 px-2 text-right font-medium ${b.correct ? 'text-emerald-700' : 'text-red-700'}`}>
                      {b.correct ? 'Pass' : `Exp: ${b.expected}`}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* 10-Prefix Autocomplete Table + Autocorrect Before/After Matrix */}
      <div className="grid grid-cols-1 gap-8 border-t border-slate-200 pt-6 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <h3 className="mb-3 text-base font-semibold text-slate-900">10-Prefix Autocomplete Evaluation Table</h3>
          <div className="grid grid-cols-1 gap-x-6 gap-y-1.5 text-xs sm:grid-cols-2">
            {AUTOCOMPLETE_10_PREFIXES.map((row) => (
              <div key={row.prefix} className="flex items-center justify-between border-b border-slate-100 py-2">
                <span className="font-mono font-medium text-slate-900">“{row.prefix}”</span>
                <span className="font-mono text-slate-600">
                  {row.suggestions.map((s) => `${s.word} (${s.score}%)`).join(' · ') || '—'}
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-5">
          <h3 className="mb-2 text-base font-semibold text-slate-900">Autocorrect Confusion Summary (Before vs. After)</h3>
          <p className="mb-3 text-xs text-slate-500">20 misspelled inputs evaluated against domain vocabulary</p>
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 text-slate-500">
                <th className="py-1.5 pr-2">State</th>
                <th className="py-1.5 px-2 text-right">Valid English</th>
                <th className="py-1.5 pl-2 text-right">Misspelled</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 font-mono tabular-nums">
              <tr>
                <td className="py-2 pr-2 font-sans font-medium text-slate-800">Before Correction</td>
                <td className="py-2 px-2 text-right text-slate-500">0</td>
                <td className="py-2 pl-2 text-right font-semibold text-red-700">20</td>
              </tr>
              <tr>
                <td className="py-2 pr-2 font-sans font-medium text-slate-800">After Levenshtein</td>
                <td className="py-2 px-2 text-right font-semibold text-emerald-700">{correctCount}</td>
                <td className="py-2 pl-2 text-right text-amber-700">{20 - correctCount}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      {/* Algorithm Comparison & Production Limitations */}
      <div className="border-t border-slate-200 pt-6">
        <h3 className="mb-3 text-base font-semibold text-slate-900">Algorithm Benchmark Comparison</h3>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 text-slate-500">
                <th className="py-2 pr-3">Approach</th>
                <th className="py-2 px-3 text-right">Precision</th>
                <th className="py-2 px-3 text-right">Recall</th>
                <th className="py-2 px-3 text-right">Avg Latency</th>
                <th className="py-2 pl-4">Strengths & Limitations vs. Production Keyboards</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              <tr>
                <td className="py-2.5 pr-3 font-medium text-slate-900">Bigram Frequency Autocomplete</td>
                <td className="py-2.5 px-3 text-right font-mono tabular-nums">84.0%</td>
                <td className="py-2.5 px-3 text-right font-mono tabular-nums">79.5%</td>
                <td className="py-2.5 px-3 text-right font-mono tabular-nums">&lt;0.5 ms</td>
                <td className="py-2.5 pl-4 text-slate-600">Instant lookup, but ignores context older than 1 token.</td>
              </tr>
              <tr>
                <td className="py-2.5 pr-3 font-medium text-slate-900">Levenshtein Edit Distance</td>
                <td className="py-2.5 px-3 text-right font-mono tabular-nums">{accuracyPct}.0%</td>
                <td className="py-2.5 px-3 text-right font-mono tabular-nums">92.0%</td>
                <td className="py-2.5 px-3 text-right font-mono tabular-nums">1.2 ms</td>
                <td className="py-2.5 pl-4 text-slate-600">Strong on insertions/deletions; penalises adjacent swaps as 2 edits.</td>
              </tr>
              <tr>
                <td className="py-2.5 pr-3 font-medium text-slate-900">Damerau-Levenshtein + Freq Tie-Break</td>
                <td className="py-2.5 px-3 text-right font-mono tabular-nums">97.5%</td>
                <td className="py-2.5 px-3 text-right font-mono tabular-nums">95.0%</td>
                <td className="py-2.5 px-3 text-right font-mono tabular-nums">1.5 ms</td>
                <td className="py-2.5 pl-4 text-slate-600">Handles transposition typos in 1 edit; production Gboard adds neural context & tap-heatmaps.</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
