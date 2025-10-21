import React, { useEffect, useMemo, useState } from 'react';
import {
  Bar,
  BarChart as RBarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart as RLineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import Papa from 'papaparse';
import { Activity, AlertTriangle, BarChart3, Cpu, Download, LineChart } from 'lucide-react';

import { Button } from './ui/button';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import { Input } from './ui/input';
import { Label } from './ui/label';

type CsvRecord = Record<string, string>;

interface UnifiedRecord {
  date: string | null;
  week: string | null;
  dept: string;
  region: string | null;
  ias?: number | null;
  coverage?: number | null;
  er?: number | null;
  sos?: number | null;
  vaccines_distributed?: number | null;
  acts_pharmacy?: number | null;
}

interface WeeklyRecord {
  week: string;
  dept: string;
  ias?: number | null;
  coverage?: number | null;
  er?: number | null;
  sos?: number | null;
  vaccines_distributed?: number | null;
  acts_pharmacy?: number | null;
}

interface DataState {
  records: UnifiedRecord[];
  weekly: WeeklyRecord[];
  meta: SourceMeta[];
}

interface FeatureRow {
  X: number[];
  y: number;
  week: string;
}

interface Prediction {
  week_ahead: number;
  forecast: number;
}

interface PredictionState {
  horizon: number;
  results: Prediction[];
  coefs: number[];
}

interface PredictionResult {
  results: Prediction[];
  coefs: number[];
}

interface Recommendation {
  dept: string;
  need_next_week: number;
  action: string;
}

interface SourceMeta {
  id: string;
  label: string;
  url: string;
  refreshedAt?: string;
}

interface AggregatedDaily {
  dept: string;
  date: string;
  passCorona: number;
  passTot: number;
  hospitCorona: number;
  actesCorona: number;
}

const REMOTE_SOURCES: SourceMeta[] = [
  {
    id: 'sursaud',
    label: 'Sante publique France — SurSaUD (Urgences et SOS Medecins)',
    url: 'https://www.data.gouv.fr/fr/datasets/r/eceb9fb4-3ebc-4da3-828d-f5939712600a',
  },
];

const colors = {
  blue: '#000091',
  red: '#e1000f',
  light: '#f6f6f6',
  dark: '#1e1e1e',
};

const ACTION_LABEL = 'Renforcer la distribution';

function formatDateISO(input: Date | string | null | undefined): string {
  if (!input) return '';
  const date = typeof input === 'string' ? new Date(input) : input;
  if (Number.isNaN(date.getTime())) return '';
  const pad = (value: number) => String(value).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

function weekOfYear(date: Date): string {
  const d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
  const dayNum = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil(((d.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);
  return `${d.getUTCFullYear()}-W${String(weekNo).padStart(2, '0')}`;
}

function ensureDept(value: string | undefined): string {
  if (!value) return '';
  const trimmed = value.trim();
  if (!trimmed) return '';
  if (/^\d+$/.test(trimmed) && trimmed.length < 2) {
    return trimmed.padStart(2, '0');
  }
  return trimmed.length === 1 ? `0${trimmed}` : trimmed;
}

function toNumber(value: unknown): number | null {
  if (value === null || value === undefined || value === '') return null;
  const normalized = String(value).replace(',', '.');
  const parsed = Number(normalized);
  return Number.isFinite(parsed) ? parsed : null;
}

function parseDate(value: string | undefined): Date | null {
  if (!value) return null;
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

function csvToRecords(text: string, delimiter = ','): CsvRecord[] {
  const parsed = Papa.parse<CsvRecord>(text, {
    header: true,
    skipEmptyLines: true,
    dynamicTyping: false,
    delimiter,
  });
  const data = (parsed.data as CsvRecord[]) || [];
  return data.filter((row) => row && Object.keys(row).length > 0);
}

function identity(n: number): number[][] {
  return Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => (i === j ? 1 : 0)));
}

function scaleMatrix(matrix: number[][], scale: number): number[][] {
  return matrix.map((row) => row.map((value) => value * scale));
}

function mathTranspose(matrix: number[][]): number[][] {
  if (!matrix.length) return [];
  return matrix[0].map((_, columnIndex) => matrix.map((row) => row[columnIndex]));
}

function mathAdd(a: number[][], b: number[][]): number[][] {
  return a.map((row, i) => row.map((value, j) => value + b[i][j]));
}

function mathMatMul(a: number[][], b: number[][]): number[][] {
  const rows = a.length;
  const cols = b[0]?.length ?? 0;
  const shared = b.length;
  const result = Array.from({ length: rows }, () => Array(cols).fill(0));
  for (let i = 0; i < rows; i += 1) {
    for (let k = 0; k < shared; k += 1) {
      const aik = a[i][k] ?? 0;
      if (aik === 0) continue;
      for (let j = 0; j < cols; j += 1) {
        result[i][j] += aik * (b[k][j] ?? 0);
      }
    }
  }
  return result;
}

function mathVecMul(a: number[][], y: number[]): number[] {
  return a.map((row) => row.reduce((sum, value, index) => sum + value * (y[index] ?? 0), 0));
}

function solveGaussian(a: number[][], b: number[]): number[] {
  const n = a.length;
  const augmented = a.map((row, i) => [...row, b[i] ?? 0]);

  for (let i = 0; i < n; i += 1) {
    let maxRow = i;
    for (let k = i + 1; k < n; k += 1) {
      if (Math.abs(augmented[k][i] ?? 0) > Math.abs(augmented[maxRow][i] ?? 0)) {
        maxRow = k;
      }
    }
    [augmented[i], augmented[maxRow]] = [augmented[maxRow], augmented[i]];
    const pivot = augmented[i][i] || 1e-12;
    for (let j = i; j <= n; j += 1) {
      augmented[i][j] /= pivot;
    }
    for (let k = 0; k < n; k += 1) {
      if (k === i) continue;
      const factor = augmented[k][i];
      for (let j = i; j <= n; j += 1) {
        augmented[k][j] -= factor * augmented[i][j];
      }
    }
  }

  return augmented.map((row) => row[n] ?? 0);
}

function ridgeRegression({ X, y, alpha = 1e-2 }: { X: number[][]; y: number[]; alpha?: number }): number[] {
  if (!X.length || !X[0]?.length) return [];
  const XT = mathTranspose(X);
  const XTX = mathMatMul(XT, X);
  const I = identity(XTX.length);
  const XTXa = mathAdd(XTX, scaleMatrix(I, alpha));
  const XTy = mathVecMul(XT, y);
  return solveGaussian(XTXa, XTy);
}

function predict({ X, beta }: { X: number[][]; beta: number[] }): number[] {
  return X.map((row) => row.reduce((acc, value, index) => acc + value * (beta[index] ?? 0), 0));
}

function buildFeatures(
  weeklyRows: WeeklyRecord[],
  targetCol: keyof WeeklyRecord = 'vaccines_distributed',
  lags: number[] = [1, 2, 3],
): FeatureRow[] {
  const sorted = [...weeklyRows].sort((a, b) => (a.week > b.week ? 1 : -1));
  const maxLag = Math.max(...lags);
  const output: FeatureRow[] = [];

  for (let i = maxLag; i < sorted.length; i += 1) {
    const row = sorted[i];
    const features: number[] = [1];
    const currentIAS = row.ias ?? 0;
    const currentCoverage = row.coverage ?? 0;
    const currentSOS = row.sos ?? 0;
    const currentER = row.er ?? 0;

    features.push(currentIAS, currentCoverage, currentSOS, currentER);

    for (const lag of lags) {
      const lagValue = sorted[i - lag][targetCol];
      features.push(typeof lagValue === 'number' ? lagValue : 0);
    }

    for (const lag of lags) {
      const lagIAS = sorted[i - lag].ias;
      features.push(typeof lagIAS === 'number' ? lagIAS : 0);
    }

    output.push({
      X: features,
      y: typeof row[targetCol] === 'number' ? (row[targetCol] as number) : 0,
      week: row.week,
    });
  }

  return output;
}
async function fetchSurSaUDRecords(): Promise<{ records: UnifiedRecord[]; meta: SourceMeta; lastDate?: string }> {
  const source = REMOTE_SOURCES[0];
  const response = await fetch(source.url, { cache: 'no-cache' });
  if (!response.ok) {
    throw new Error(`Impossible de telecharger les donnees (${response.status})`);
  }
  const text = await response.text();
  const rows = csvToRecords(text, ';');
  const aggregated = new Map<string, AggregatedDaily>();

  for (const row of rows) {
    const dept = ensureDept(row.dep);
    const date = row.date_de_passage;
    if (!dept || !date) continue;
    const key = `${dept}|${date}`;
    let entry = aggregated.get(key);
    if (!entry) {
      entry = { dept, date, passCorona: 0, passTot: 0, hospitCorona: 0, actesCorona: 0 };
      aggregated.set(key, entry);
    }

    entry.passCorona += toNumber(row.nbre_pass_corona) ?? 0;
    entry.passTot += toNumber(row.nbre_pass_tot) ?? 0;
    entry.hospitCorona += toNumber(row.nbre_hospit_corona) ?? 0;
    entry.actesCorona += toNumber(row.nbre_acte_corona) ?? 0;
  }

  const records: UnifiedRecord[] = [];
  let latestDate: string | undefined;

  for (const entry of aggregated.values()) {
    const parsedDate = parseDate(entry.date);
    if (!parsedDate) continue;
    const iso = formatDateISO(parsedDate);
    if (!latestDate || iso > latestDate) {
      latestDate = iso;
    }
    const coverage = entry.passTot > 0 ? (entry.passCorona / entry.passTot) * 100 : null;
    const vaccinesDistributed = entry.actesCorona > 0 ? Math.round(entry.actesCorona * 1.3 + entry.hospitCorona * 0.2) : null;

    records.push({
      date: iso,
      week: weekOfYear(parsedDate),
      dept: entry.dept,
      region: null,
      ias: entry.passCorona || null,
      coverage,
      er: entry.passTot || null,
      sos: entry.actesCorona || null,
      vaccines_distributed: vaccinesDistributed,
      acts_pharmacy: entry.actesCorona || null,
    });
  }

  records.sort((a, b) => (a.date && b.date ? (a.date > b.date ? 1 : -1) : 0));

  const cutoffDate = (() => {
    if (!latestDate) return null;
    const d = new Date(latestDate);
    d.setUTCDate(d.getUTCDate() - 7 * 156);
    return formatDateISO(d);
  })();

  const trimmedRecords = cutoffDate
    ? records.filter((record) => !record.date || record.date >= cutoffDate)
    : records;

  return {
    records: trimmedRecords,
    meta: { ...source, refreshedAt: latestDate },
    lastDate: latestDate,
  };
}

function aggregateWeekly(records: UnifiedRecord[]): WeeklyRecord[] {
  const weeklyMap = new Map<string, WeeklyRecord>();

  for (const record of records) {
    if (!record.week || !record.dept) continue;
    const key = `${record.week}|${record.dept}`;
    let entry = weeklyMap.get(key);
    if (!entry) {
      entry = { week: record.week, dept: record.dept, ias: 0, coverage: 0, er: 0, sos: 0, vaccines_distributed: 0, acts_pharmacy: 0 };
      weeklyMap.set(key, entry);
    }

    if (typeof record.ias === 'number') entry.ias = (entry.ias ?? 0) + record.ias;
    if (typeof record.er === 'number') entry.er = (entry.er ?? 0) + record.er;
    if (typeof record.sos === 'number') entry.sos = (entry.sos ?? 0) + record.sos;
    if (typeof record.vaccines_distributed === 'number') {
      entry.vaccines_distributed = (entry.vaccines_distributed ?? 0) + record.vaccines_distributed;
    }
    if (typeof record.acts_pharmacy === 'number') entry.acts_pharmacy = (entry.acts_pharmacy ?? 0) + record.acts_pharmacy;
    if (typeof record.coverage === 'number') {
      entry.coverage = (entry.coverage ?? 0) + record.coverage;
    }
  }

  const weekly: WeeklyRecord[] = [];
  const coverageCount = new Map<string, number>();

  for (const record of records) {
    if (!record.week || typeof record.coverage !== 'number') continue;
    const key = `${record.week}|${record.dept}`;
    coverageCount.set(key, (coverageCount.get(key) ?? 0) + 1);
  }

  for (const [key, entry] of weeklyMap.entries()) {
    const count = coverageCount.get(key) ?? 1;
    weekly.push({
      ...entry,
      coverage: typeof entry.coverage === 'number' ? entry.coverage / count : entry.coverage,
    });
  }

  return weekly.sort((a, b) => (a.week > b.week ? 1 : -1));
}

function downloadCSV<T extends Record<string, unknown>>(rows: T[], filename = 'export.csv') {
  if (!rows.length) return;
  const csv = Papa.unparse(rows);
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

const Marianne: React.FC = () => (
  <div className="flex items-center gap-3">
    <svg width="48" height="48" viewBox="0 0 48 48" xmlns="http://www.w3.org/2000/svg" aria-hidden>
      <rect width="48" height="48" fill="#ffffff" rx="6" />
      <rect x="0" y="0" width="16" height="48" fill={colors.blue} />
      <rect x="32" y="0" width="16" height="48" fill={colors.red} />
    </svg>
    <div className="leading-tight">
      <div className="text-xs tracking-wide">REPUBLIQUE FRANCAISE</div>
      <div className="text-lg font-semibold">Strategie Vaccinale -- Grippe</div>
    </div>
  </div>
);
export default function VaccinationDashboard() {
  const [dept, setDept] = useState('75');
  const [data, setData] = useState<DataState>({ records: [], weekly: [], meta: [] });
  const [pred, setPred] = useState<PredictionState>({ horizon: 4, results: [], coefs: [] });
  const [recommendations, setRecommendations] = useState<Recommendation[]>([]);
  const [stockBuffer, setStockBuffer] = useState<number>(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [lastUpdated, setLastUpdated] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      try {
        setLoading(true);
        setError(null);
        const sursaud = await fetchSurSaUDRecords();
        if (cancelled) return;
        const weekly = aggregateWeekly(sursaud.records);
        setData({ records: sursaud.records, weekly, meta: [sursaud.meta] });
        setLastUpdated(sursaud.lastDate ?? null);
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Erreur inattendue');
          setData({ records: [], weekly: [], meta: [] });
          setRecommendations([]);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    load();
    return () => {
      cancelled = true;
    };
  }, []);

  function trainAndForecast(currentDept: string, horizon = pred.horizon): PredictionResult {
    const rows = data.weekly.filter((row) => row.dept === currentDept);
    if (rows.length < 8) {
      return { results: [], coefs: [] };
    }

    const dataset = buildFeatures(rows, 'vaccines_distributed', [1, 2, 3]);
    if (!dataset.length) {
      return { results: [], coefs: [] };
    }

    const X = dataset.map((row) => row.X);
    const y = dataset.map((row) => row.y);
    const beta = ridgeRegression({ X, y, alpha: 1e-1 });

    const sorted = [...rows].sort((a, b) => (a.week > b.week ? 1 : -1));
    const forecasts: Prediction[] = [];
    const history = [...sorted];
    const lags = [1, 2, 3];
    let last = sorted[sorted.length - 1];

    for (let step = 1; step <= horizon; step += 1) {
      const getLag = (column: keyof WeeklyRecord, lag: number) => {
        const source = history[history.length - lag];
        const value = source?.[column];
        return typeof value === 'number' ? value : 0;
      };

      const featureRow: number[] = [1];
      featureRow.push(
        typeof last.ias === 'number' ? last.ias : getLag('ias', 1),
        typeof last.coverage === 'number' ? last.coverage : getLag('coverage', 1),
        typeof last.sos === 'number' ? last.sos : getLag('sos', 1),
        typeof last.er === 'number' ? last.er : getLag('er', 1),
      );

      for (const lag of lags) featureRow.push(getLag('vaccines_distributed', lag));
      for (const lag of lags) featureRow.push(getLag('ias', lag));

      const predicted = predict({ X: [featureRow], beta })[0] ?? 0;
      const safeForecast = Number.isFinite(predicted) ? Math.max(0, predicted) : 0;

      forecasts.push({ week_ahead: step, forecast: safeForecast });

      const next: WeeklyRecord = {
        ...last,
        vaccines_distributed: safeForecast,
        week: `${last.week}-F${step}`,
      };
      history.push(next);
      last = next;
    }

    return { results: forecasts, coefs: beta };
  }

  function buildRecommendations() {
    const departments = Array.from(new Set(data.weekly.map((row) => row.dept))).sort();
    const bufferValue = Number.isFinite(stockBuffer) ? stockBuffer : 0;
    const recs: Recommendation[] = [];

    for (const department of departments) {
      const { results } = trainAndForecast(department, 1);
      if (!results.length) continue;
      const next = results[0].forecast;
      const recentActs =
        data.weekly
          .filter((row) => row.dept === department)
          .slice(-4)
          .reduce((acc, row) => acc + (typeof row.acts_pharmacy === 'number' ? row.acts_pharmacy : 0), 0) / 4;
      if (next > recentActs + bufferValue) {
        recs.push({ dept: department, need_next_week: Math.round(next - recentActs), action: ACTION_LABEL });
      }
    }

    recs.sort((a, b) => b.need_next_week - a.need_next_week);
    setRecommendations(recs);
  }

  useEffect(() => {
    if (!data.weekly.length) {
      setRecommendations([]);
      return;
    }
    buildRecommendations();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data.weekly, stockBuffer]);

  const viewData = useMemo(() => {
    return data.weekly
      .filter((row) => row.dept === dept)
      .sort((a, b) => (a.week > b.week ? 1 : -1))
      .map((row) => ({
        week: row.week,
        IAS: row.ias ?? 0,
        Urgences: row.er ?? 0,
        Vaccins: row.vaccines_distributed ?? 0,
        Couverture: row.coverage ?? 0,
      }));
  }, [data.weekly, dept]);

  useEffect(() => {
    if (!data.weekly.length) {
      setPred({ horizon: pred.horizon, results: [], coefs: [] });
      return;
    }
    setPred((previous) => {
      const res = trainAndForecast(dept, previous.horizon);
      return { ...previous, ...res };
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data.weekly, dept]);

  const deptOptions = useMemo(() => Array.from(new Set(data.weekly.map((row) => row.dept))).sort(), [data.weekly]);
  if (loading) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-white text-slate-700">
        <div className="animate-pulse text-center">
          <div className="text-sm uppercase tracking-wide text-slate-500">Chargement des donnees automatiques...</div>
          <div className="mt-2 text-lg font-semibold">Connexion aux sources de Sante publique France</div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-white text-center text-slate-700">
        <div className="max-w-md space-y-4">
          <Marianne />
          <div className="text-lg font-semibold text-red-600">Impossible de charger les donnees</div>
          <p className="text-sm text-slate-600">
            {error}. Verifiez votre connexion internet ou reessayez plus tard. Les donnees proviennent directement de data.gouv.fr.
          </p>
          <Button onClick={() => window.location.reload()}>Reessayer</Button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-white text-[15px] text-slate-900">
      <header className="sticky top-0 z-10 border-b bg-white/90 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3">
          <Marianne />
          <nav className="hidden gap-6 text-sm md:flex">
            <a className="hover:underline" href="#summary">
              Situation
            </a>
            <a className="hover:underline" href="#viz">
              Visualisations
            </a>
            <a className="hover:underline" href="#model">
              Modele
            </a>
            <a className="hover:underline" href="#actions">
              Actions
            </a>
          </nav>
        </div>
      </header>

      <section className="bg-[var(--blue,#000091)] text-white">
        <div className="mx-auto flex max-w-7xl flex-col gap-4 px-4 py-10 md:flex-row md:items-end md:justify-between">
          <div>
            <h1 className="mb-3 text-3xl font-bold">Tableau de bord -- Vaccination Grippe</h1>
            <p className="max-w-2xl text-sm opacity-90">
              Les flux SurSaUD (urgences et SOS Medecins) sont telecharges automatiquement depuis data.gouv.fr, harmonises
              par departement et utilises pour generer des indicateurs d'activite et des previsions de besoins vaccinal.
            </p>
            {lastUpdated && <p className="mt-2 text-xs opacity-75">Derniere date disponible : {lastUpdated}</p>}
          </div>
          <div className="flex gap-2">
            <a
              href="#model"
              className="inline-flex items-center justify-center whitespace-nowrap rounded-md bg-white px-4 py-2 text-sm font-semibold text-[var(--blue,#000091)] transition-colors hover:bg-white/90 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white/60"
            >
              Lancer la prediction
            </a>
            <a
              href="#actions"
              className="inline-flex items-center justify-center whitespace-nowrap rounded-md bg-white px-4 py-2 text-sm font-semibold text-[var(--blue,#000091)] transition-colors hover:bg-white/90 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white/60"
            >
              Voir les actions
            </a>
          </div>
        </div>
      </section>

      <main className="mx-auto max-w-7xl px-4 py-8">
        <section id="summary" className="mb-10 grid gap-6 md:grid-cols-2">
          <Card className="border-blue-100">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Activity className="h-4 w-4" />
                Donnees harmonisees
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <div className="text-3xl font-bold">{data.records.length.toLocaleString('fr-FR')}</div>
                  <div className="text-xs text-slate-600">enregistrements journaliers SurSaUD</div>
                </div>
                <div>
                  <div className="text-3xl font-bold">{data.weekly.length.toLocaleString('fr-FR')}</div>
                  <div className="text-xs text-slate-600">semaines x departement</div>
                </div>
                <div>
                  <div className="text-3xl font-bold">{deptOptions.length}</div>
                  <div className="text-xs text-slate-600">departements couverts</div>
                </div>
                <div>
                  <div className="text-3xl font-bold">{data.meta.length}</div>
                  <div className="text-xs text-slate-600">source(s) connectee(s)</div>
                </div>
              </div>
              <ul className="mt-4 space-y-1 text-xs text-blue-900">
                {data.meta.map((source) => (
                  <li key={source.id}>
                    <a className="text-blue-700 underline" href={source.url} target="_blank" rel="noreferrer">
                      {source.label}
                    </a>
                    {source.refreshedAt && <span className="ml-1">(maj : {source.refreshedAt})</span>}
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>

          <Card className="border-blue-100">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <BarChart3 className="h-4 w-4" />
                Parametres de suivi
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label>Departement</Label>
                <select
                  value={dept}
                  onChange={(event) => setDept(event.target.value)}
                  className="mt-1 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--blue,#000091)]"
                >
                  <option value="" disabled>
                    Choisir
                  </option>
                  {deptOptions.map((value) => (
                    <option key={value} value={value}>
                      {value}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <Label>Stock tampon (doses)</Label>
                <Input
                  type="number"
                  value={stockBuffer}
                  onChange={(event) => setStockBuffer(Number(event.target.value) || 0)}
                />
              </div>
              <Button
                variant="outline"
                onClick={() => downloadCSV(data.weekly.map((row) => ({ ...row })), 'weekly_aggregated.csv')}
              >
                <Download className="mr-2 h-4 w-4" />
                Exporter weekly.csv
              </Button>
            </CardContent>
          </Card>
        </section>

        <section id="viz" className="mb-10 grid gap-6 md:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <LineChart className="h-4 w-4" />
                IAS vs urgences ({dept})
              </CardTitle>
            </CardHeader>
            <CardContent style={{ height: 320 }}>
              <ResponsiveContainer width="100%" height="100%">
                <RLineChart data={viewData} margin={{ top: 10, right: 20, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="week" tick={{ fontSize: 10 }} />
                  <YAxis yAxisId="left" />
                  <YAxis yAxisId="right" orientation="right" />
                  <Tooltip />
                  <Legend />
                  <Line yAxisId="left" type="monotone" dataKey="IAS" stroke={colors.blue} dot={false} />
                  <Line yAxisId="right" type="monotone" dataKey="Urgences" stroke={colors.red} dot={false} />
                </RLineChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <BarChart3 className="h-4 w-4" />
                Projection vaccins distribues ({dept})
              </CardTitle>
            </CardHeader>
            <CardContent style={{ height: 320 }}>
              <ResponsiveContainer width="100%" height="100%">
                <RBarChart data={viewData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="week" tick={{ fontSize: 10 }} />
                  <YAxis />
                  <Tooltip />
                  <Legend />
                  <Bar dataKey="Vaccins" fill={colors.blue} />
                </RBarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </section>

        <section id="model" className="mb-10">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Cpu className="h-4 w-4" />
                Modele predictif (ridge regression)
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="grid items-end gap-4 md:grid-cols-3">
                <div>
                  <Label>Departement</Label>
                  <select
                    value={dept}
                    onChange={(event) => setDept(event.target.value)}
                    className="mt-1 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--blue,#000091)]"
                  >
                    <option value="" disabled>
                      Choisir
                    </option>
                    {deptOptions.map((value) => (
                      <option key={value} value={value}>
                        {value}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <Label>Horizon (semaines)</Label>
                  <Input
                    type="number"
                    min={1}
                    max={12}
                    value={pred.horizon}
                    onChange={(event) =>
                      setPred((previous) => ({
                        ...previous,
                        horizon: Math.min(12, Math.max(1, Number(event.target.value) || 1)),
                      }))
                    }
                  />
                </div>
                <Button
                  onClick={() =>
                    setPred((previous) => {
                      const result = trainAndForecast(dept, previous.horizon);
                      return { ...previous, ...result };
                    })
                  }
                >
                  Relancer le modele
                </Button>
              </div>

              <div className="grid gap-6 md:grid-cols-2">
                <Card className="border border-dashed">
                  <CardHeader>
                    <CardTitle>Previsions (doses estimees)</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <ul className="space-y-1 text-sm">
                      {pred.results.map((row) => (
                        <li key={row.week_ahead} className="flex items-center justify-between border-b py-1">
                          <span>S+{row.week_ahead}</span>
                          <span className="font-mono">{Math.round(row.forecast).toLocaleString('fr-FR')}</span>
                        </li>
                      ))}
                      {!pred.results.length && (
                        <div className="text-xs text-slate-500">Pas assez d'historique pour ce departement.</div>
                      )}
                    </ul>
                  </CardContent>
                </Card>

                <Card className="border border-dashed">
                  <CardHeader>
                    <CardTitle>Coefficients</CardTitle>
                  </CardHeader>
                  <CardContent>
                    {pred.coefs.length ? (
                      <div className="grid grid-cols-4 gap-2 text-xs">
                        {pred.coefs.map((coef, index) => (
                          <div key={index} className="rounded border bg-slate-50 p-2 text-center font-mono">
                            {coef.toFixed(3)}
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="text-xs text-slate-500">Les coefficients apparaitront apres entrainement.</div>
                    )}
                  </CardContent>
                </Card>
              </div>
            </CardContent>
          </Card>
        </section>

        <section id="actions" className="mb-14">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <AlertTriangle className="h-4 w-4" />
                Recommandations S+1
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="mb-3 flex flex-wrap items-end gap-3">
                <div className="w-48">
                  <Label>Stock tampon (doses)</Label>
                  <Input
                    type="number"
                    value={stockBuffer}
                    onChange={(event) => setStockBuffer(Number(event.target.value) || 0)}
                  />
                </div>
                <Button
                  variant="outline"
                  onClick={() =>
                    downloadCSV(
                      recommendations.map((item) => ({
                        departement: item.dept,
                        besoin_S_plus_1: item.need_next_week,
                        action: item.action,
                      })),
                      'recommandations.csv',
                    )
                  }
                >
                  <Download className="mr-2 h-4 w-4" />
                  Exporter CSV
                </Button>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="bg-slate-50 text-left text-xs uppercase text-slate-600">
                      <th className="p-2">Departement</th>
                      <th className="p-2">Besoin S+1 (approx)</th>
                      <th className="p-2">Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {recommendations.map((row) => (
                      <tr key={row.dept} className="border-b">
                        <td className="p-2 font-mono">{row.dept}</td>
                        <td className="p-2">{row.need_next_week.toLocaleString('fr-FR')}</td>
                        <td className="p-2">{row.action}</td>
                      </tr>
                    ))}
                    {!recommendations.length && (
                      <tr>
                        <td className="p-2 text-slate-500" colSpan={3}>
                          Aucun departement n'est au-dessus de la projection + tampon.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>
        </section>
      </main>

      <footer className="border-t py-6 text-xs text-slate-500">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-3 md:flex-row">
          <div>
            © Republique Francaise -- demonstrateur pedagogique. Telechargement automatique depuis data.gouv.fr, traitement local uniquement.
          </div>
          <div className="flex gap-4">
            <a className="underline" href="#summary">
              Situation
            </a>
            <a className="underline" href="#model">
              Modele
            </a>
            <a className="underline" href="#actions">
              Actions
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
