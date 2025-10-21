import { useMemo } from 'react';
import { FiActivity, FiShield, FiTrendingUp, FiBox } from 'react-icons/fi';

interface InsightCardProps {
  fluData: any;
  pressureData: any;
  stockData: any;
  vaccinationData: any;
  selectedDep: { code: string; name: string };
}

const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(value, max));

const InsightCard = ({ fluData, pressureData, stockData, vaccinationData, selectedDep }: InsightCardProps) => {
  const insight = useMemo(() => {
    if (!fluData || !pressureData || !stockData || !vaccinationData || !selectedDep) {
      return { label: 'Données manquantes', color: 'bg-brand-600', score: 0, cta: '', bullets: [], actionHint: '' };
    }

    const depCode = selectedDep.code;
    const activity_index = fluData[depCode]?.activity_index || 0;
    const ias_index = pressureData[depCode]?.ias || 0;
    const cov_adult = vaccinationData[depCode]?.adults || 0;
    const stock_cumule = stockData[depCode]?.stock || 0;
    const acts_week = stockData[depCode]?.acts || 0;
    const acts_mean_daily = acts_week / 7;
    const days_cover = acts_mean_daily > 0 ? stock_cumule / acts_mean_daily : 99;

    const D = clamp(activity_index / 60, 0, 1);
    const H = clamp(ias_index / 100, 0, 1);
    const P = clamp((70 - cov_adult) / 40, 0, 1);
    const S = days_cover <= 2 ? 1 : days_cover < 7 ? 1 - (days_cover - 2) / 5 : 0;

    const riskScore = Math.round(100 * (0.4 * D + 0.25 * H + 0.25 * P + 0.1 * S));
    const surplusScore = clamp((days_cover - 10) / 10, 0, 1);

    let label = 'À l’équilibre';
    let color = 'bg-status-success';
    let cta = 'Surveiller tendances';
    let actionHint = 'Pas de réallocation nécessaire.';

    if ((days_cover < 2 && (H >= 0.7 || D >= 0.7)) || riskScore >= 80) {
      label = 'Urgence Rupture';
      color = 'bg-status-danger';
      cta = 'Réappro <72h recommandé';
      const suggested_realloc = Math.max(0, 5 * acts_mean_daily - stock_cumule);
      actionHint = `Réaffecter ~${suggested_realloc.toLocaleString('fr-FR', { maximumFractionDigits: 0 })} doses`;
    } else if (days_cover < 4 || (riskScore >= 60 && riskScore < 80)) {
      label = 'Sous-approvisionné';
      color = 'bg-status-warning';
      cta = 'Planifier réallocation S+1';
      const suggested_realloc = Math.max(0, 5 * acts_mean_daily - stock_cumule);
      actionHint = `Planifier ~${suggested_realloc.toLocaleString('fr-FR', { maximumFractionDigits: 0 })} doses`;
    } else if ((days_cover > 10 && riskScore < 40) || surplusScore >= 0.3) {
      label = 'Surstock';
      color = 'bg-status-info';
      cta = 'Réallouer excédent';
      const surplus = Math.max(0, stock_cumule - 7 * acts_mean_daily);
      actionHint = `Réallouer ~${surplus.toLocaleString('fr-FR', { maximumFractionDigits: 0 })} doses`;
    }

    const bullets = [
      { icon: <FiActivity />, text: `Activité grippale`, value: `${activity_index.toFixed(1)}/100` },
      { icon: <FiTrendingUp />, text: `Pression IAS`, value: `${ias_index.toFixed(1)}%` },
      { icon: <FiShield />, text: `Couverture adultes`, value: `${cov_adult.toFixed(1)}%` },
      { icon: <FiBox />, text: `Jours de couverture`, value: `${days_cover.toFixed(1)}j` },
    ];

    return { label, color, score: riskScore, cta, bullets, actionHint };
  }, [fluData, pressureData, stockData, vaccinationData, selectedDep]);

  if (!selectedDep) return null;

  return (
    <div className={`p-3 rounded-lg ${insight.color} text-white flex flex-col space-y-3`}>
      <div className="flex items-center space-x-3">
        <div className="text-center bg-black bg-opacity-20 p-2 rounded-lg">
          <div className="text-3xl font-bold">{insight.score}<span className="text-base opacity-70">/100</span></div>
          <div className="text-xs opacity-80 font-semibold">Score de Risque</div>
        </div>
        <div className="flex-grow">
          <h3 className="font-bold text-lg">{insight.label}</h3>
          <p className="text-xs opacity-80">Statut Logistique</p>
        </div>
      </div>
      
      <div className="pt-2 border-t border-white border-opacity-20">
        <h4 className="text-xs font-bold opacity-80">Action Recommandée</h4>
        <p className="text-sm font-semibold">{insight.actionHint}</p>
      </div>
    </div>
  );
};

export default InsightCard;
