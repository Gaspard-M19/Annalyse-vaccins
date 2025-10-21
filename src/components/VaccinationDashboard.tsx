import type { ReactElement } from 'react';
import { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  BarChart3,
  Download,
  LineChart as LineChartIcon,
  ShieldCheck,
  Sparkles,
  TrendingUp,
} from 'lucide-react';
import {
  Bar,
  BarChart as ReBarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart as ReLineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';

import { Card, CardContent, CardHeader, CardTitle } from './ui/card';

interface SnapshotEntry {
  location: string;
  date: string;
  people_vaccinated_pct: number;
  fully_vaccinated_pct: number;
  boosters_pct: number;
  total_doses_pct: number;
  daily_people_vaccinated: number;
  pct_point_gain_28d: number;
  booster_gain_28d: number;
  daily_avg_per_million_28d: number;
  full_gap_to_90pct: number;
  booster_gap_to_80pct: number;
}

interface WeeklyEntry {
  date: string;
  location: string;
  weekly_administered_doses: number;
  people_fully_vaccinated_per_hundred: number;
  total_boosters_per_hundred: number;
  daily_vaccinations_per_million: number;
}

interface AgeProfileEntry {
  age_group: string;
  date: string;
  people_vaccinated_pct: number;
  fully_vaccinated_pct: number;
  boosted_pct: number;
}

interface ManufacturerEntry {
  vaccine: string;
  date: string;
  total_vaccinations: number;
  share_pct: number;
}

interface ForecastPayload {
  issue_date: string;
  horizon_weeks: number;
  predictions: Array<{
    week_ahead: number;
    week_start: string;
    forecast_weekly_vaccinations: number;
  }>;
  model_metadata: {
    r2_score: number;
    coef: number;
    intercept: number;
    training_weeks: number;
  };
}

interface DashboardData {
  generated_at: string;
  snapshot: SnapshotEntry[];
  france: {
    weekly: WeeklyEntry[];
    age_profile: AgeProfileEntry[];
    manufacturer_mix: ManufacturerEntry[];
    forecast: ForecastPayload;
  };
  eu_peers_weekly: WeeklyEntry[];
}

type LoadState = 'idle' | 'loading' | 'ready' | 'error';

const palette = ['#0F172A', '#2563EB', '#DC2626', '#16A34A', '#C026D3', '#EA580C', '#0EA5E9'];
const piePalette = ['#0EA5E9', '#EC4899', '#22C55E', '#F59E0B', '#6366F1', '#F97316'];
const downloadLinkClass =
  'inline-flex items-center justify-center gap-2 rounded-md border border-slate-700 bg-slate-900 px-4 py-2 text-sm font-semibold text-slate-100 transition hover:bg-slate-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-500';

function formatPercent(value: number, digits = 1): string {
  return `${value.toFixed(digits).replace('.', ',')} %`;
}

function formatInteger(value: number): string {
  return Math.round(value).toLocaleString('fr-FR');
}

function formatDate(value: string): string {
  return new Date(value).toLocaleDateString('fr-FR', { dateStyle: 'medium' });
}

function groupWeeklySeries(data: WeeklyEntry[]): string[] {
  const locations = new Set<string>();
  data.forEach((entry) => locations.add(entry.location));
  return Array.from(locations);
}

function pivotWeeklySeries(series: WeeklyEntry[]): Array<Record<string, number | string>> {
  const byDate = new Map<string, Record<string, number | string>>();
  series.forEach((entry) => {
    if (!byDate.has(entry.date)) {
      byDate.set(entry.date, { date: entry.date });
    }
    byDate.get(entry.date)![entry.location] = Math.round(entry.weekly_administered_doses);
  });
  return Array.from(byDate.values()).sort((a, b) => {
    return new Date(a.date as string).getTime() - new Date(b.date as string).getTime();
  });
}

function useDashboardData(): { state: LoadState; data: DashboardData | null; error?: string } {
  const [state, setState] = useState<LoadState>('idle');
  const [data, setData] = useState<DashboardData | null>(null);
  const [error, setError] = useState<string>();

  useEffect(() => {
    const controller = new AbortController();
    setState('loading');
    fetch('/data/dashboard.json', { signal: controller.signal })
      .then((response) => {
        if (!response.ok) {
          throw new Error(`Impossible de charger les donnees (${response.status})`);
        }
        return response.json() as Promise<DashboardData>;
      })
      .then((payload) => {
        setData(payload);
        setState('ready');
      })
      .catch((err: Error) => {
        if (controller.signal.aborted) return;
        setError(err.message);
        setState('error');
      });
    return () => controller.abort();
  }, []);

  return { state, data, error };
}

export default function VaccinationDashboard(): ReactElement {
  const { state, data, error } = useDashboardData();

  const franceSnapshot = useMemo(
    () => data?.snapshot.find((entry) => entry.location === 'France') ?? null,
    [data],
  );

  const coverageLeaderboard = useMemo(() => {
    if (!data) return [];
    return [...data.snapshot].sort((a, b) => b.fully_vaccinated_pct - a.fully_vaccinated_pct);
  }, [data]);

  const boosterLag = useMemo(() => {
    if (!data) return [];
    return [...data.snapshot]
      .sort((a, b) => b.booster_gap_to_80pct - a.booster_gap_to_80pct)
      .slice(0, 3);
  }, [data]);

  const weeklyLines = useMemo(() => {
    if (!data) return [];
    const combined = [...data.france.weekly, ...data.eu_peers_weekly];
    return pivotWeeklySeries(combined);
  }, [data]);

  const weeklyLocations = useMemo(() => {
    if (!data) return [];
    const combined = [...data.france.weekly, ...data.eu_peers_weekly];
    return groupWeeklySeries(combined);
  }, [data]);

  const franceFourWeekTotal = useMemo(() => {
    if (!data) return 0;
    return data.france.forecast.predictions.reduce(
      (sum, item) => sum + item.forecast_weekly_vaccinations,
      0,
    );
  }, [data]);

  const lowestAgeGroup = useMemo(() => {
    if (!data) return null;
    return data.france.age_profile.reduce((acc, current) => {
      if (!acc) return current;
      return current.fully_vaccinated_pct < acc.fully_vaccinated_pct ? current : acc;
    }, data.france.age_profile[0]);
  }, [data]);

  const insights = useMemo(() => {
    if (!data || !franceSnapshot || coverageLeaderboard.length === 0) return [];
    const leader = coverageLeaderboard[0];
    const slowest = coverageLeaderboard[coverageLeaderboard.length - 1];

    return [
      `France a gagne ${franceSnapshot.pct_point_gain_28d.toFixed(1).replace('.', ',')} pts de couverture complete en 28 jours, soit ${
        franceSnapshot.pct_point_gain_28d >= leader.pct_point_gain_28d ? 'une dynamique superieure'
        : 'une dynamique inferieure'
      } a celle de ${leader.location}.`,
      `${slowest.location} reste a ${formatPercent(slowest.fully_vaccinated_pct)} de couverture complete, soit ${slowest.full_gap_to_90pct.toFixed(1).replace('.', ',')} pts sous l'objectif de 90 %.`,
      `Les rappels progressent de ${franceSnapshot.booster_gain_28d.toFixed(1).replace('.', ',')} pts en France mais l'ecart a la cible 80 % reste de ${franceSnapshot.booster_gap_to_80pct.toFixed(1).replace('.', ',')} pts.`,
    ];
  }, [coverageLeaderboard, data, franceSnapshot]);

  const actions = useMemo(() => {
    if (!data || !franceSnapshot || !lowestAgeGroup) return [];
    const highestGap = boosterLag[0];
    return [
      {
        title: 'Cibler les 25-49 ans',
        description: `Deployer des operations terrain la ou la couverture complete est la plus basse (${formatPercent(
          lowestAgeGroup.fully_vaccinated_pct,
        )}).`,
      },
      {
        title: 'Accelerer les rappels seniors',
        description: `Prioriser les departements avec un forfait booster < 80 %, en commencant par ${highestGap.location}.`,
      },
      {
        title: 'Diversifier les approvisionnements',
        description:
          'Securiser des volumes additionnels pour limiter la dependance au fabricant dominant (>50 % des doses).',
      },
    ];
  }, [boosterLag, franceSnapshot, lowestAgeGroup, data]);

  const franceManufacturerMix = useMemo(() => data?.france.manufacturer_mix ?? [], [data]);

  const manufacturerPieData = useMemo(
    () =>
      franceManufacturerMix.map((entry) => ({
        name: entry.vaccine,
        value: entry.share_pct,
        raw: entry,
      })),
    [franceManufacturerMix],
  );

  if (state === 'loading' || state === 'idle') {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-900 text-slate-100">
        <div className="flex flex-col items-center gap-3">
          <Activity className="h-8 w-8 animate-spin text-sky-400" />
          <p>Chargement des donnees vaccins...</p>
        </div>
      </div>
    );
  }

  if (state === 'error') {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-900 text-slate-100">
        <div className="w-full max-w-md rounded-lg border border-slate-700 bg-slate-800 p-6">
          <div className="mb-4 flex items-center gap-3">
            <AlertTriangle className="h-6 w-6 text-amber-400" />
            <h1 className="text-lg font-semibold">Erreur de chargement</h1>
          </div>
          <p className="text-sm text-slate-300">
            {error ?? 'Impossible de recuperer les donnees de vaccination. Verifiez la generation des jeux de donnees.'}
          </p>
        </div>
      </div>
    );
  }

  if (!data || !franceSnapshot) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-900 text-slate-100">
        <p>Aucune donnee disponible.</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <header className="border-b border-slate-800 bg-slate-950/80 backdrop-blur">
        <div className="mx-auto flex max-w-7xl flex-col gap-4 px-6 py-10 md:flex-row md:items-center md:justify-between">
          <div>
            <h1 className="text-3xl font-semibold tracking-tight text-sky-100">
              Vaccination Tracker - France &amp; pairs europeens
            </h1>
            <p className="mt-2 max-w-2xl text-sm text-slate-300">
              Synthese operationnelle des campagnes vaccinales a partir des jeux de donnees Open Data (Our World in Data).
              Donnees rafraichies le {formatDate(data.generated_at)}.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <a className={downloadLinkClass} href="/data/dashboard.json" download>
              <Download className="h-4 w-4" />
              Export JSON
            </a>
            <a className={downloadLinkClass} href="/data/country_snapshot.csv" download>
              <BarChart3 className="h-4 w-4" />
              Export CSV
            </a>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl space-y-10 px-6 py-10">
        <section>
          <div className="grid gap-4 md:grid-cols-4">
            <Card className="bg-slate-900/60">
              <CardHeader>
                <CardTitle className="flex items-center justify-between text-sm text-slate-400">
                  Couverture complete (FR)
                  <Sparkles className="h-4 w-4 text-sky-400" />
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-3xl font-semibold text-sky-200">
                  {formatPercent(franceSnapshot.fully_vaccinated_pct)}
                </p>
                <p className="mt-2 text-xs text-slate-400">
                  +{franceSnapshot.pct_point_gain_28d.toFixed(1).replace('.', ',')} pts sur 28 jours
                </p>
              </CardContent>
            </Card>

            <Card className="bg-slate-900/60">
              <CardHeader>
                <CardTitle className="flex items-center justify-between text-sm text-slate-400">
                  Rappels (FR)
                  <TrendingUp className="h-4 w-4 text-emerald-400" />
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-3xl font-semibold text-emerald-300">
                  {formatPercent(franceSnapshot.boosters_pct)}
                </p>
                <p className="mt-2 text-xs text-slate-400">
                  Ecart a 80&nbsp;% : {franceSnapshot.booster_gap_to_80pct.toFixed(1).replace('.', ',')} pts
                </p>
              </CardContent>
            </Card>

            <Card className="bg-slate-900/60">
              <CardHeader>
                <CardTitle className="flex items-center justify-between text-sm text-slate-400">
                  Projection 4 semaines
                  <LineChartIcon className="h-4 w-4 text-amber-400" />
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-3xl font-semibold text-amber-300">
                  {formatInteger(franceFourWeekTotal)}
                </p>
                <p className="mt-2 text-xs text-slate-400">Doses hebdo projetees ( S+1 a S+4)</p>
              </CardContent>
            </Card>

            <Card className="bg-slate-900/60">
              <CardHeader>
                <CardTitle className="flex items-center justify-between text-sm text-slate-400">
                  Leader couverture
                  <ShieldCheck className="h-4 w-4 text-violet-400" />
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-lg font-medium text-violet-200">
                  {coverageLeaderboard[0]?.location ?? 'n/a'}
                </p>
                <p className="text-3xl font-semibold text-violet-200">
                  {formatPercent(coverageLeaderboard[0]?.fully_vaccinated_pct ?? 0)}
                </p>
              </CardContent>
            </Card>
          </div>
        </section>

        <section className="grid gap-6 lg:grid-cols-3">
          <Card className="lg:col-span-2 bg-slate-900/60">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-slate-200">
                <LineChartIcon className="h-5 w-5 text-sky-400" />
                Doses hebdomadaires administrees
              </CardTitle>
            </CardHeader>
            <CardContent className="h-[360px]">
              <ResponsiveContainer width="100%" height="100%">
                <ReLineChart data={weeklyLines}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1f2937" />
                  <XAxis
                    dataKey="date"
                    tickFormatter={(value) => new Date(value).toLocaleDateString('fr-FR', { month: 'short' })}
                    stroke="#94a3b8"
                  />
                  <YAxis tickFormatter={(value) => formatInteger(value)} stroke="#94a3b8" />
                  <Tooltip
                    contentStyle={{ backgroundColor: '#0f172a', borderColor: '#1e293b', color: '#e2e8f0' }}
                    labelFormatter={(value) => formatDate(value)}
                    formatter={(value: number, name: string) => [formatInteger(value), name]}
                  />
                  <Legend />
                  {weeklyLocations.map((location, index) => (
                    <Line
                      key={location}
                      type="monotone"
                      dataKey={location}
                      stroke={palette[index % palette.length]}
                      strokeWidth={location === 'France' ? 3 : 2}
                      dot={false}
                    />
                  ))}
                </ReLineChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          <Card className="bg-slate-900/60">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-slate-200">
                <BarChart3 className="h-5 w-5 text-sky-400" />
                Couverture par age (France)
              </CardTitle>
            </CardHeader>
            <CardContent className="h-[360px]">
              <ResponsiveContainer width="100%" height="100%">
                <ReBarChart data={data.france.age_profile}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1f2937" />
                  <XAxis dataKey="age_group" stroke="#94a3b8" />
                  <YAxis stroke="#94a3b8" />
                  <Tooltip
                    contentStyle={{ backgroundColor: '#0f172a', borderColor: '#1e293b', color: '#e2e8f0' }}
                    formatter={(value: number) => formatPercent(value)}
                  />
                  <Bar dataKey="fully_vaccinated_pct" fill="#38bdf8" radius={[4, 4, 0, 0]} />
                </ReBarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </section>

        <section className="grid gap-6 lg:grid-cols-3">
          <Card className="bg-slate-900/60">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-slate-200">
                <Activity className="h-5 w-5 text-emerald-400" />
                Mix fabricants (France)
              </CardTitle>
            </CardHeader>
            <CardContent className="h-[320px]">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={manufacturerPieData} dataKey="value" nameKey="name" innerRadius={70} outerRadius={110} paddingAngle={3}>
                    {manufacturerPieData.map((entry, index) => (
                      <Cell key={entry.name} fill={piePalette[index % piePalette.length]} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{ backgroundColor: '#0f172a', borderColor: '#1e293b', color: '#e2e8f0' }}
                    formatter={(value: number, name: string) => [`${value.toFixed(1)} %`, name]}
                  />
                </PieChart>
              </ResponsiveContainer>
              <p className="mt-4 text-xs text-slate-400">
                Derniere mise a jour : {formatDate(manufacturerPieData[0]?.raw.date ?? data.generated_at)}
              </p>
            </CardContent>
          </Card>

          <Card className="lg:col-span-2 bg-slate-900/60">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-slate-200">
                <TrendingUp className="h-5 w-5 text-amber-400" />
                Previsions hebdomadaires (France)
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid gap-4 md:grid-cols-2">
                <div>
                  <h3 className="text-sm font-semibold text-slate-300">Projection S+1 a S+4</h3>
                  <ul className="mt-3 space-y-2 text-sm text-slate-200">
                    {data.france.forecast.predictions.map((prediction) => (
                      <li
                        key={prediction.week_ahead}
                        className="flex items-center justify-between rounded border border-slate-800 bg-slate-900/40 px-3 py-2"
                      >
                        <span className="font-semibold text-slate-300">
                          S+{prediction.week_ahead} ({formatDate(prediction.week_start)})
                        </span>
                        <span className="font-mono text-emerald-300">
                          {formatInteger(prediction.forecast_weekly_vaccinations)}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-slate-300">Modele</h3>
                  <div className="mt-3 space-y-2 text-xs text-slate-400">
                    <p>
                      R2 : {data.france.forecast.model_metadata.r2_score.toFixed(3)} (regression lineaire sur{' '}
                      {data.france.forecast.model_metadata.training_weeks} semaines)
                    </p>
                    <p>Coef directeur : {data.france.forecast.model_metadata.coef.toFixed(2)}</p>
                    <p>
                      Hypothese : tendance lineaire sur les campagnes recentes, sans rupture de politique vaccinale.
                    </p>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </section>

        <section className="grid gap-6 lg:grid-cols-2">
          <Card className="bg-slate-900/60">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-slate-200">
                <Sparkles className="h-5 w-5 text-sky-400" />
                Insights cles
              </CardTitle>
            </CardHeader>
            <CardContent>
              <ul className="space-y-3 text-sm text-slate-200">
                {insights.map((item, index) => (
                  <li key={index} className="rounded border border-slate-800 bg-slate-900/40 p-3">
                    {item}
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>

          <Card className="bg-slate-900/60">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-slate-200">
                <AlertTriangle className="h-5 w-5 text-amber-400" />
                Recommandations actionnables
              </CardTitle>
            </CardHeader>
            <CardContent>
              <ul className="space-y-3 text-sm text-slate-200">
                {actions.map((action) => (
                  <li key={action.title} className="rounded border border-slate-800 bg-slate-900/40 p-3">
                    <p className="font-semibold text-slate-100">{action.title}</p>
                    <p className="mt-1 text-slate-300">{action.description}</p>
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>
        </section>

        <section>
          <Card className="bg-slate-900/60">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-slate-200">
                <ShieldCheck className="h-5 w-5 text-emerald-400" />
                Gouvernance, ethique et conformite
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 text-sm text-slate-300">
              <p>
                Les donnees proviennent de sources publiques agregees (Our World in Data). Aucune donnee personnelle ou
                nominative n&apos;est traitee. Les exports CSV/JSON sont mis a disposition sous licence ouverte pour faciliter
                les revues et controles metiers.
              </p>
              <p>
                Les projections reposent sur un modele simple de tendance lineaire. L&apos;incertitude augmente en cas de
                changement de politique vaccinale ou d&apos;arrivee d&apos;un nouveau variant. Les decideurs doivent confronter ces
                estimations aux signaux de terrain (ruptures logistiques, communication locale).
              </p>
              <p>
                Conformite RGPD : les donnees agregees ne permettent pas d&apos;identifier un individu. Les recommandations
                operationnelles doivent neanmoins etre combinees a des dispositifs d&apos;information transparents pour les
                citoyens. Toute utilisation doit respecter les principes d&apos;equite d&apos;acces aux vaccins.
              </p>
            </CardContent>
          </Card>
        </section>
      </main>

      <footer className="border-t border-slate-800 bg-slate-950/80">
        <div className="mx-auto flex max-w-7xl flex-col gap-3 px-6 py-6 text-xs text-slate-400 md:flex-row md:items-center md:justify-between">
          <span>Dashboard genere a partir des scripts `scripts/prepare_datasets.py` &amp; notebook `notebooks/vaccination_analysis.ipynb`.</span>
          <div className="flex flex-wrap gap-3">
            <a className="underline decoration-slate-600 hover:text-slate-200" href="/data/dashboard.json">
              Donnees sources
            </a>
            <a className="underline decoration-slate-600 hover:text-slate-200" href="/data/country_snapshot.csv">
              Snapshot pays
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
