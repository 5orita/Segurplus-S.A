import React, { useMemo, useState } from 'react';
import {
  AutomationRule,
  CampaignItem,
  HypothesisItem,
  UserProfile,
} from '../types/segurplus';

interface CampanasScreenProps {
  campaigns: CampaignItem[];
  automations: AutomationRule[];
  hypotheses: HypothesisItem[];
  currentUser: UserProfile;
  onToggleAutomation: (id: string) => void;
  onAddHypothesis: (item: HypothesisItem) => void;
  onOpenNewCampaign: () => void;
  onOpenNewAutomation: () => void;
  onOpenCampaignTemplates: () => void;
  onOpenBudgetSimulator: () => void;
  onOpenCampaignDetails: (campaign: CampaignItem) => void;
  onLogSensitiveAction: (
    action: string,
    detail: string,
    sensitiveEntity: string
  ) => void;
  onNotify: (msg: string) => void;
}

const TIMEFRAME_KPIS = {
  month: {
    investment: '$3.120.000',
    budgetPct: '81.2% asignado',
    leads: '184',
    leadsDelta: '+24%',
    cpl: '$16.900',
    cplDelta: '-$2.000 CLP',
    issued: '42',
    roi: 'ROI 4.8x',
    closeRate: '22.8% general',
  },
  quarter: {
    investment: '$8.940.000',
    budgetPct: '88.4% asignado',
    leads: '542',
    leadsDelta: '+31%',
    cpl: '$16.490',
    cplDelta: '-$2.450 CLP',
    issued: '128',
    roi: 'ROI 5.3x',
    closeRate: '23.6% general',
  },
  year: {
    investment: '$31.800.000',
    budgetPct: '91.0% asignado',
    leads: '1.980',
    leadsDelta: '+42%',
    cpl: '$16.060',
    cplDelta: '-$3.100 CLP',
    issued: '476',
    roi: 'ROI 5.8x',
    closeRate: '24.0% general',
  },
};

export const CampanasScreen: React.FC<CampanasScreenProps> = ({
  campaigns,
  automations,
  hypotheses,
  currentUser,
  onToggleAutomation,
  onAddHypothesis,
  onOpenNewCampaign,
  onOpenNewAutomation,
  onOpenCampaignTemplates,
  onOpenBudgetSimulator,
  onOpenCampaignDetails,
  onLogSensitiveAction,
  onNotify,
}) => {
  const [timeframe, setTimeframe] = useState<'month' | 'quarter' | 'year'>(
    'month'
  );
  const [showBanner, setShowBanner] = useState(true);
  const [showAdvancedFilters, setShowAdvancedFilters] = useState(false);
  const [statusFilter, setStatusFilter] = useState<
    'all' | 'Activa' | 'Completada' | 'Pausada'
  >('all');
  const [tableQuery, setTableQuery] = useState('');
  const [page, setPage] = useState(1);

  // Hypothesis form state
  const [hypChannel, setHypChannel] = useState(
    'Salud Integral & Gastos Médicos'
  );
  const [hypTitle, setHypTitle] = useState(
    'Test A/B de copy con deducible cero en pólizas de auto joven'
  );
  const [hypImpact, setHypImpact] = useState(
    'Reducción estimada de CPL en un 15% y aumento de tasa de cotización.'
  );

  const kpi = TIMEFRAME_KPIS[timeframe];

  const filteredCampaigns = useMemo(() => {
    const q = tableQuery.trim().toLowerCase();
    return campaigns.filter((c) => {
      const matchesPeriod =
        timeframe === 'year'
          ? true
          : timeframe === 'quarter'
          ? c.period === 'month' || c.period === 'quarter'
          : c.period === 'month' || c.id.startsWith('camp-custom');
      const matchesStatus =
        statusFilter === 'all' || c.status === statusFilter;
      const matchesQuery =
        !q ||
        c.name.toLowerCase().includes(q) ||
        c.segment.toLowerCase().includes(q) ||
        c.channels.some((ch) => ch.toLowerCase().includes(q));
      return matchesPeriod && matchesStatus && matchesQuery;
    });
  }, [campaigns, timeframe, statusFilter, tableQuery]);

  const pageSize = 3;
  const totalPages = Math.max(1, Math.ceil(filteredCampaigns.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const paginatedCampaigns = filteredCampaigns.slice(
    (safePage - 1) * pageSize,
    safePage * pageSize
  );

  const handleExportCampaigns = () => {
    if (!currentUser.permissions.canExportSensitiveData) {
      onNotify('Tu perfil no tiene permisos para exportar analítica.');
      return;
    }
    const header = [
      'Campana',
      'Canales',
      'Estado',
      'Volumen',
      'Eficiencia',
      'Retorno',
    ];
    const rows = filteredCampaigns.map((c) => [
      `"${c.name}"`,
      `"${c.channels.join(' / ')}"`,
      c.status,
      `"${c.volumeLabel}"`,
      `"${c.efficiencyMain}"`,
      `"${c.returnMain} (${c.returnBadge})"`,
    ]);
    const csv = [header.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'segurplus_campanas_analitica.csv';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    onLogSensitiveAction(
      'Exportación de analítica de campañas (CSV)',
      `Exportación de ${filteredCampaigns.length} campañas.`,
      `Campañas (${filteredCampaigns.length} registros)`
    );
    onNotify('Analítica de campañas exportada en CSV y auditada.');
  };

  const handleSubmitHypothesis = () => {
    if (!hypTitle.trim() || !hypImpact.trim()) {
      onNotify('Ingresa el título y el impacto esperado de la hipótesis.');
      return;
    }
    const newHyp: HypothesisItem = {
      id: `hyp-${Date.now()}`,
      title: hypTitle.trim(),
      description: `Experimento propuesto para el canal ${hypChannel}.`,
      channel: hypChannel,
      priority: 'Alta',
      impact: hypImpact.trim(),
      status: 'En Análisis',
      author: currentUser.name,
      icon: 'lightbulb',
    };
    onAddHypothesis(newHyp);
    setHypTitle('');
    setHypImpact('');
    onNotify('Hipótesis registrada en el Laboratorio de Ideas.');
  };

  return (
    <div className="px-4 lg:px-8 py-6 flex flex-col gap-6">
      {/* Top Action & Context Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex flex-col">
          <div className="flex items-center gap-2 text-on-surface-variant text-[12px] font-semibold">
            <span className="uppercase tracking-wider">
              Analítica de Crecimiento
            </span>
            <span aria-hidden="true">·</span>
            <span>Ciclo Activo Q3 2024</span>
          </div>
          <h1 className="font-display-heading text-[28px] lg:text-[32px] font-bold text-primary tracking-tight mt-0.5">
            Campañas y Analítica Comercial
          </h1>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <div className="bg-surface-container-low p-1 rounded-xl flex items-center shadow-sm">
            {(
              [
                { id: 'month', label: 'Este Mes' },
                { id: 'quarter', label: 'Último Trimestre' },
                { id: 'year', label: 'Año Actual' },
              ] as const
            ).map((tf) => {
              const active = timeframe === tf.id;
              return (
                <button
                  key={tf.id}
                  type="button"
                  onClick={() => {
                    setTimeframe(tf.id);
                    setPage(1);
                  }}
                  className={`px-3.5 py-1.5 rounded-lg text-[12px] font-semibold transition-all whitespace-nowrap cursor-pointer ${
                    active
                      ? 'bg-surface-container-lowest text-primary shadow-sm'
                      : 'text-on-surface-variant hover:text-on-surface'
                  }`}
                >
                  {tf.label}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => setShowAdvancedFilters((v) => !v)}
            className={`h-10 px-4 rounded-lg transition-all flex items-center gap-2 text-[12px] font-semibold shadow-sm whitespace-nowrap cursor-pointer ${
              showAdvancedFilters
                ? 'bg-secondary-fixed text-primary'
                : 'bg-surface-container-low text-on-surface hover:bg-surface-container-high'
            }`}
          >
            <span className="material-symbols-outlined text-[18px]">tune</span>
            Filtros Avanzados
          </button>

          {currentUser.permissions.canManageAutomations && (
            <button
              type="button"
              onClick={onOpenNewCampaign}
              className="h-10 px-4 rounded-lg bg-primary-container text-on-primary hover:bg-primary transition-all flex items-center gap-2 text-[12px] font-semibold shadow-md whitespace-nowrap cursor-pointer"
            >
              <span className="material-symbols-outlined text-[18px]">
                add_circle
              </span>
              + Nueva Campaña
            </button>
          )}
        </div>
      </div>

      {/* Advanced Filters Drawer */}
      {showAdvancedFilters && (
        <div className="bg-surface-container-lowest p-4 rounded-xl shadow-sm flex flex-wrap items-center justify-between gap-3 border border-surface-container">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[12px] font-semibold text-on-surface-variant">
              Estado de Campaña:
            </span>
            {(['all', 'Activa', 'Completada', 'Pausada'] as const).map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => {
                  setStatusFilter(st);
                  setPage(1);
                }}
                className={`px-3 py-1.5 rounded-lg text-[12px] font-semibold cursor-pointer ${
                  statusFilter === st
                    ? 'bg-primary-container text-on-primary'
                    : 'bg-surface-container-low text-on-surface-variant hover:bg-surface-container'
                }`}
              >
                {st === 'all' ? 'Todas' : st}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={() => {
              setStatusFilter('all');
              setTableQuery('');
            }}
            className="text-[12px] font-semibold text-secondary hover:underline cursor-pointer"
          >
            Limpiar filtros
          </button>
        </div>
      )}

      {/* Strategy Banner */}
      {showBanner && (
        <div className="relative overflow-hidden rounded-xl bg-gradient-to-r from-primary-container via-primary-container to-secondary p-6 text-on-primary shadow-md">
          <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="flex items-start gap-4 max-w-3xl">
              <div className="w-12 h-12 rounded-xl bg-secondary-container/20 flex items-center justify-center text-secondary-fixed shrink-0">
                <span className="material-symbols-outlined text-[28px]">
                  rocket_launch
                </span>
              </div>
              <div className="flex flex-col">
                <div className="flex items-center gap-2 text-[11px]">
                  <span className="text-secondary-fixed uppercase tracking-wide font-bold">
                    Estrategia Omnicanal
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="text-on-primary-container">
                    Sugerencia de Optimización
                  </span>
                </div>
                <h2 className="font-display-heading text-[18px] font-semibold text-on-primary mt-1">
                  Optimiza tu prospección con campañas segmentadas por ramo
                </h2>
                <p className="text-[13px] text-on-primary-container mt-1">
                  Las pólizas de Salud Integral y Autos Flotillas tienen un 38% más de conversión al cruzarse con re-marketing conversacional vía WhatsApp Business.
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={onOpenCampaignTemplates}
                className="h-10 px-4 rounded-lg bg-surface-container-lowest text-primary-container hover:bg-surface-bright transition-all text-[12px] font-semibold shadow-sm flex items-center gap-2 whitespace-nowrap cursor-pointer"
              >
                <span>Explorar Plantillas</span>
                <span className="material-symbols-outlined text-[16px]">
                  arrow_forward
                </span>
              </button>
              <button
                type="button"
                onClick={() => setShowBanner(false)}
                aria-label="Cerrar aviso"
                className="w-10 h-10 rounded-lg bg-surface-container-lowest/10 hover:bg-surface-container-lowest/20 flex items-center justify-center text-on-primary transition-all cursor-pointer"
              >
                <span className="material-symbols-outlined text-[18px]">
                  close
                </span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 4 KPI Telemetry Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-surface-container-lowest rounded-xl p-4 flex flex-col justify-between shadow-sm hover:shadow-md transition-all">
          <div className="flex items-center justify-between">
            <span className="text-[12px] text-on-surface-variant font-semibold">
              Inversión Total
            </span>
            <div className="w-8 h-8 rounded-lg bg-surface-container-low text-secondary flex items-center justify-center">
              <span className="material-symbols-outlined text-[18px]">
                account_balance_wallet
              </span>
            </div>
          </div>
          <div className="my-2">
            <div className="font-display-heading text-[24px] font-bold text-primary tracking-tight tabular-nums whitespace-nowrap">
              {kpi.investment}{' '}
              <span className="text-[12px] text-on-surface-variant font-normal">
                CLP
              </span>
            </div>
          </div>
          <div className="flex items-center justify-between text-[12px] pt-2 bg-surface-container-low/50 rounded-lg px-2.5 py-1.5">
            <span className="text-on-surface-variant">Presupuesto usado</span>
            <span className="font-semibold text-primary font-code-num">
              {kpi.budgetPct}
            </span>
          </div>
        </div>

        <div className="bg-surface-container-lowest rounded-xl p-4 flex flex-col justify-between shadow-sm hover:shadow-md transition-all">
          <div className="flex items-center justify-between">
            <span className="text-[12px] text-on-surface-variant font-semibold">
              Prospectos Captados
            </span>
            <div className="w-8 h-8 rounded-lg bg-surface-container-low text-secondary flex items-center justify-center">
              <span className="material-symbols-outlined text-[18px]">
                group_add
              </span>
            </div>
          </div>
          <div className="my-2">
            <div className="font-display-heading text-[30px] font-bold text-primary tracking-tight tabular-nums">
              {kpi.leads}{' '}
              <span className="text-[12px] text-on-surface-variant font-normal">
                leads
              </span>
            </div>
          </div>
          <div className="flex items-center gap-1.5 text-[12px] pt-2 bg-surface-container-low/50 rounded-lg px-2.5 py-1.5">
            <span className="material-symbols-outlined text-[16px] text-on-tertiary-container">
              trending_up
            </span>
            <span className="text-on-tertiary-container font-semibold">
              {kpi.leadsDelta}
            </span>
            <span className="text-on-surface-variant">vs periodo anterior</span>
          </div>
        </div>

        <div className="bg-surface-container-lowest rounded-xl p-4 flex flex-col justify-between shadow-sm hover:shadow-md transition-all">
          <div className="flex items-center justify-between">
            <span className="text-[12px] text-on-surface-variant font-semibold">
              CPL Promedio
            </span>
            <div className="w-8 h-8 rounded-lg bg-surface-container-low text-secondary flex items-center justify-center">
              <span className="material-symbols-outlined text-[18px]">
                price_check
              </span>
            </div>
          </div>
          <div className="my-2">
            <div className="font-display-heading text-[26px] font-bold text-primary tracking-tight tabular-nums whitespace-nowrap">
              {kpi.cpl}{' '}
              <span className="text-[12px] text-on-surface-variant font-normal">
                CLP
              </span>
            </div>
          </div>
          <div className="flex items-center gap-1.5 text-[12px] pt-2 bg-surface-container-low/50 rounded-lg px-2.5 py-1.5">
            <span className="material-symbols-outlined text-[16px] text-on-tertiary-container">
              trending_down
            </span>
            <span className="text-on-tertiary-container font-semibold">
              {kpi.cplDelta}
            </span>
            <span className="text-on-surface-variant">más eficiente</span>
          </div>
        </div>

        <div className="bg-surface-container-lowest rounded-xl p-4 flex flex-col justify-between shadow-sm hover:shadow-md transition-all">
          <div className="flex items-center justify-between">
            <span className="text-[12px] text-on-surface-variant font-semibold">
              Pólizas Emitidas / Retorno
            </span>
            <div className="w-8 h-8 rounded-lg bg-surface-container-low text-on-tertiary-container flex items-center justify-center">
              <span className="material-symbols-outlined text-[18px]">
                verified
              </span>
            </div>
          </div>
          <div className="my-2 flex items-baseline justify-between">
            <div className="font-display-heading text-[30px] font-bold text-primary tracking-tight tabular-nums">
              {kpi.issued}{' '}
              <span className="text-[12px] text-on-surface-variant font-normal">
                pólizas
              </span>
            </div>
            <span className="text-[12px] font-bold text-on-tertiary-container">
              {kpi.roi}
            </span>
          </div>
          <div className="flex items-center justify-between text-[12px] pt-2 bg-surface-container-low/50 rounded-lg px-2.5 py-1.5">
            <span className="text-on-surface-variant">Tasa de Cierre</span>
            <span className="text-primary font-bold">{kpi.closeRate}</span>
          </div>
        </div>
      </div>

      {/* Analytics Mid-Section */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left 7 Cols: Distribution by Acquisition Channel */}
        <div className="lg:col-span-7 bg-surface-container-lowest rounded-xl p-6 shadow-sm flex flex-col gap-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-display-heading text-[18px] font-bold text-primary">
                Distribución por Canal de Captación
              </h3>
              <p className="text-[12px] text-on-surface-variant">
                Eficacia y volumen ponderado por medio de prospección
              </p>
            </div>
            <span className="text-[11px] text-on-surface-variant font-semibold">
              Attribution Q3
            </span>
          </div>

          <div className="w-full h-3 rounded-full bg-surface-container-low overflow-hidden flex">
            <div
              className="h-full bg-secondary"
              style={{ width: '54%' }}
              title="Meta Ads: 54%"
            />
            <div
              className="h-full bg-secondary-container"
              style={{ width: '32%' }}
              title="Google Search: 32%"
            />
            <div
              className="h-full bg-on-tertiary-container"
              style={{ width: '14%' }}
              title="WhatsApp Marketing: 14%"
            />
          </div>

          <div className="flex flex-col gap-3 mt-1">
            {[
              {
                icon: 'public',
                iconClass: 'text-secondary',
                title: 'Meta Ads (Instagram & Facebook)',
                sub: 'Segmentos B2C: Gastos Médicos y Seguro de Auto',
                pct: '54%',
                leads: '99 leads captados',
                cpl: '$14.500 CLP',
                inv: '$1.440.000 CLP',
                note: 'Canal de mayor volumen',
                noteColor: 'text-secondary',
              },
              {
                icon: 'travel_explore',
                iconClass: 'text-secondary-container',
                title: 'Google Search Intent',
                sub: 'Keywords de alta intención: Seguros de Vida y PYMES',
                pct: '32%',
                leads: '59 leads captados',
                cpl: '$20.500 CLP',
                inv: '$1.210.000 CLP',
                note: 'Mayor ticket promedio',
                noteColor: 'text-on-secondary-fixed',
              },
              {
                icon: 'forum',
                iconClass: 'text-on-tertiary-container',
                title: 'WhatsApp Marketing Directo',
                sub: 'Base propia fidelizada & Re-activación de cartera',
                pct: '14%',
                leads: '26 leads recuperados',
                cpl: '$820 CLP',
                inv: '$465.000 CLP',
                note: 'Alta Conversión (68%)',
                noteColor: 'text-on-tertiary-container',
              },
            ].map((ch) => (
              <div
                key={ch.title}
                className="p-4 rounded-xl bg-surface-container-low/60 flex flex-col gap-2"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-3">
                    <div
                      className={`w-10 h-10 rounded-lg bg-surface-container-lowest flex items-center justify-center ${ch.iconClass} shadow-sm shrink-0`}
                    >
                      <span className="material-symbols-outlined text-[22px]">
                        {ch.icon}
                      </span>
                    </div>
                    <div>
                      <h4 className="text-[14px] text-primary font-bold">
                        {ch.title}
                      </h4>
                      <p className="text-[12px] text-on-surface-variant">
                        {ch.sub}
                      </p>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="font-display-heading text-[18px] text-primary font-bold tabular-nums">
                      {ch.pct}
                    </div>
                    <div className="text-[11px] text-on-surface-variant font-medium">
                      {ch.leads}
                    </div>
                  </div>
                </div>
                <div className="flex flex-wrap items-center justify-between pt-2 text-[12px] gap-2">
                  <div className="flex items-center gap-4 font-code-num">
                    <span>
                      <span className="text-on-surface-variant">CPL:</span>{' '}
                      {ch.cpl}
                    </span>
                    <span>
                      <span className="text-on-surface-variant">
                        Inversión:
                      </span>{' '}
                      {ch.inv}
                    </span>
                  </div>
                  <span className={`text-[11px] font-bold ${ch.noteColor}`}>
                    {ch.note}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Right 5 Cols: Funnel Telemetry */}
        <div className="lg:col-span-5 bg-surface-container-lowest rounded-xl p-6 shadow-sm flex flex-col gap-4">
          <div className="flex items-center justify-between">
            <h3 className="font-display-heading text-[18px] font-bold text-primary">
              Embudo de Conversión Broker
            </h3>
            <span className="text-[11px] text-secondary font-semibold">
              Benchmark 2024
            </span>
          </div>
          <p className="text-[12px] text-on-surface-variant">
            Pérdidas de prospectos entre etapas comerciales y ratio de cotizaciones emitidas.
          </p>

          <div className="w-full bg-surface-container-low/50 rounded-xl p-4 flex flex-col gap-3.5">
            {[
              {
                label: '1. Clics e Interacciones Totales',
                val: '3.840',
                pct: '100%',
                barClass: 'bg-primary-container',
              },
              {
                label: '2. Leads Registrados (Calificados)',
                val: '184 (4.79%)',
                pct: '65%',
                barClass: 'bg-secondary',
              },
              {
                label: '3. Cotizaciones Presentadas',
                val: '96 (52.1%)',
                pct: '42%',
                barClass: 'bg-secondary-container',
              },
              {
                label: '4. Pólizas Emitidas y Cobradas',
                val: '42 (43.7%)',
                pct: '24%',
                barClass: 'bg-on-tertiary-container',
              },
            ].map((step) => (
              <div key={step.label}>
                <div className="flex justify-between text-[12px] mb-1">
                  <span className="text-on-surface font-semibold">
                    {step.label}
                  </span>
                  <span className="font-code-num text-primary font-bold">
                    {step.val}
                  </span>
                </div>
                <div className="w-full h-2 rounded-full bg-surface-container-high overflow-hidden">
                  <div
                    className={`h-full ${step.barClass} rounded-full`}
                    style={{ width: step.pct }}
                  />
                </div>
              </div>
            ))}
          </div>

          <div className="p-4 rounded-xl bg-surface-container-low flex items-start gap-3">
            <span className="material-symbols-outlined text-secondary text-[22px] shrink-0 mt-0.5">
              tips_and_updates
            </span>
            <div className="flex flex-col text-[12px]">
              <span className="text-primary font-bold">
                Oportunidad de Cierre
              </span>
              <span className="text-on-surface-variant mt-0.5 leading-relaxed">
                54 cotizaciones en seguimiento expiran en menos de 7 días. Activar secuencia automática de WhatsApp puede recuperar ~12 pólizas adicionales.
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Managed Campaigns Table */}
      <div className="bg-surface-container-lowest rounded-xl shadow-sm overflow-hidden flex flex-col">
        <div className="p-5 flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div>
            <h3 className="font-display-heading text-[18px] font-bold text-primary">
              Campañas Gestionadas
            </h3>
            <p className="text-[12px] text-on-surface-variant">
              Control operativo en tiempo real de iniciativas activas y completadas
            </p>
          </div>
          <div className="flex items-center gap-2">
            <div className="relative">
              <span className="material-symbols-outlined absolute left-3 top-2.5 text-on-surface-variant text-[18px]">
                filter_list
              </span>
              <input
                type="text"
                value={tableQuery}
                onChange={(e) => {
                  setTableQuery(e.target.value);
                  setPage(1);
                }}
                placeholder="Filtrar por ramo o plataforma..."
                className="h-9 pl-9 pr-3 text-[12px] bg-surface-container-low rounded-lg focus:outline-none focus:ring-1 focus:ring-secondary/40 text-on-surface"
              />
            </div>
            {currentUser.permissions.canExportSensitiveData && (
              <button
                type="button"
                onClick={handleExportCampaigns}
                className="h-9 px-3 bg-surface-container-low text-on-surface hover:bg-surface-container-high rounded-lg text-[12px] font-semibold flex items-center gap-1.5 transition-all cursor-pointer whitespace-nowrap"
              >
                <span className="material-symbols-outlined text-[16px]">
                  file_download
                </span>
                Exportar CSV
              </button>
            )}
          </div>
        </div>

        <div className="w-full overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-surface-container-low text-on-surface-variant text-[11px] font-semibold uppercase tracking-wider h-11">
                <th className="px-5 py-2">Iniciativa / Nombre de Campaña</th>
                <th className="px-4 py-2">Canales</th>
                <th className="px-4 py-2">Estado</th>
                <th className="px-4 py-2 text-right">Volumen</th>
                <th className="px-4 py-2 text-right">
                  Eficiencia (CPL / Conv)
                </th>
                <th className="px-4 py-2 text-right">Retorno Comercial</th>
                <th className="px-5 py-2 text-right">Acción</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-surface-container-low text-[13px]">
              {paginatedCampaigns.map((c) => (
                <tr
                  key={c.id}
                  className="hover:bg-surface-container-low/40 transition-colors"
                >
                  <td className="px-5 py-4">
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 rounded-lg bg-surface-container-high flex items-center justify-center text-secondary shrink-0">
                        <span className="material-symbols-outlined text-[20px]">
                          {c.icon}
                        </span>
                      </div>
                      <div>
                        <div className="text-[14px] text-primary font-semibold">
                          {c.name}
                        </div>
                        <div className="text-on-surface-variant text-[12px]">
                          {c.segment}
                        </div>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-4">
                    <span className="text-[12px] font-medium text-primary">
                      {c.channels.join(' · ')}
                    </span>
                  </td>
                  <td className="px-4 py-4">
                    <span
                      className={`text-[12px] font-bold ${
                        c.status === 'Activa'
                          ? 'text-on-tertiary-container'
                          : 'text-on-surface-variant'
                      }`}
                    >
                      {c.status}
                    </span>
                  </td>
                  <td className="px-4 py-4 text-right font-code-num text-primary font-semibold">
                    {c.volumeLabel}
                  </td>
                  <td className="px-4 py-4 text-right">
                    <div className="font-code-num text-primary font-semibold">
                      {c.efficiencyMain}
                    </div>
                    <div className="text-[11px] text-on-surface-variant">
                      {c.efficiencySub}
                    </div>
                  </td>
                  <td className="px-4 py-4 text-right">
                    <div className="text-[13px] text-primary font-bold">
                      {c.returnMain}
                    </div>
                    <span className="text-[11px] text-on-tertiary-container font-bold">
                      {c.returnBadge}
                    </span>
                  </td>
                  <td className="px-5 py-4 text-right">
                    <button
                      type="button"
                      onClick={() => onOpenCampaignDetails(c)}
                      className="h-8 px-3 rounded-lg bg-surface-container-low hover:bg-surface-container-high text-primary text-[12px] font-semibold transition-all inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
                    >
                      <span>
                        {c.status === 'Completada'
                          ? 'Informe Final'
                          : 'Detalles'}
                      </span>
                      <span className="material-symbols-outlined text-[16px]">
                        chevron_right
                      </span>
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="px-5 py-3 bg-surface-container-low/40 flex flex-col sm:flex-row items-center justify-between gap-3">
          <span className="text-[12px] text-on-surface-variant">
            Mostrando {paginatedCampaigns.length} de {filteredCampaigns.length}{' '}
            campañas en este periodo
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={safePage <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="px-3 py-1 rounded-md bg-surface-container-lowest text-on-surface-variant text-[12px] hover:text-on-surface shadow-sm disabled:opacity-40 cursor-pointer"
            >
              Anterior
            </button>
            <span className="text-[12px] px-2 text-primary font-bold font-code-num">
              {safePage} / {totalPages}
            </span>
            <button
              type="button"
              disabled={safePage >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="px-3 py-1 rounded-md bg-surface-container-lowest text-on-surface-variant text-[12px] hover:text-on-surface shadow-sm disabled:opacity-40 cursor-pointer"
            >
              Siguiente
            </button>
          </div>
        </div>
      </div>

      {/* Automatización de Campañas */}
      <div className="bg-surface-container-lowest rounded-xl shadow-sm p-6 flex flex-col gap-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-surface-container-low pb-4">
          <div className="flex flex-col">
            <div className="flex items-center gap-2 text-[11px]">
              <span className="text-secondary uppercase tracking-wider font-semibold">
                Motor de Automatización
              </span>
              <span aria-hidden="true">·</span>
              <span className="text-on-surface-variant font-medium">
                Despacho Dinámico por Perfil
              </span>
            </div>
            <h3 className="font-display-heading text-[18px] font-bold text-primary tracking-tight mt-1 flex items-center gap-2">
              <span className="material-symbols-outlined text-secondary text-[22px]">
                mark_email_read
              </span>
              Automatización de Campañas &amp; Despacho Segmentado de Correos
            </h3>
            <p className="text-[12px] text-on-surface-variant mt-0.5">
              Secuencias automatizadas omnicanal activadas por hitos de póliza, siniestralidad y perfil financiero del cliente.
            </p>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <div className="hidden sm:flex items-center gap-3 bg-surface-container-low px-3 py-1.5 rounded-lg border border-surface-container-high text-[11px]">
              <span>
                Apertura prom.:{' '}
                <strong className="text-on-tertiary-container font-code-num">
                  68.4%
                </strong>
              </span>
              <span aria-hidden="true">|</span>
              <span>
                CTR clics:{' '}
                <strong className="text-primary font-code-num">41.2%</strong>
              </span>
            </div>
            {currentUser.permissions.canManageAutomations && (
              <button
                type="button"
                onClick={onOpenNewAutomation}
                className="h-10 px-4 rounded-lg bg-primary-container text-on-primary hover:bg-primary transition-all flex items-center gap-2 text-[12px] font-semibold shadow-sm whitespace-nowrap cursor-pointer"
              >
                <span className="material-symbols-outlined text-[18px]">
                  add_circle
                </span>
                + Nueva Automatización
              </button>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3">
          {automations.map((rule) => (
            <div
              key={rule.id}
              className="p-4 rounded-xl bg-surface-container-low/60 hover:bg-surface-container-low transition-colors border border-surface-container-low flex flex-col lg:flex-row lg:items-center justify-between gap-4"
            >
              <div className="flex items-start gap-3 flex-1">
                <div
                  className={`w-10 h-10 rounded-lg bg-surface-container-lowest ${rule.iconColorClass} flex items-center justify-center shadow-sm shrink-0 mt-0.5`}
                >
                  <span className="material-symbols-outlined text-[22px]">
                    {rule.icon}
                  </span>
                </div>
                <div className="flex flex-col gap-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h4 className="text-[14px] text-primary font-bold">
                      {rule.title}
                    </h4>
                    <span
                      className={`text-[11px] font-bold ${
                        rule.active
                          ? 'text-on-tertiary-container'
                          : 'text-on-surface-variant'
                      }`}
                    >
                      · {rule.active ? 'Activo' : 'En Pausa'}
                    </span>
                    <span className="text-[11px] text-secondary font-semibold">
                      · {rule.channelBadge}
                    </span>
                  </div>
                  <p className="text-[12px] text-on-surface-variant">
                    <strong className="text-primary font-medium">
                      Segmento:
                    </strong>{' '}
                    {rule.segment} ·{' '}
                    <strong className="text-primary font-medium">
                      Gatillo:
                    </strong>{' '}
                    {rule.trigger}
                  </p>
                  <div className="flex flex-wrap items-center gap-4 text-[11px] text-on-surface-variant pt-1">
                    <span>
                      {rule.sentMetricLabel}{' '}
                      <strong className="text-primary">
                        {rule.sentMetricValue}
                      </strong>
                    </span>
                    <span>
                      Apertura:{' '}
                      <strong className="text-on-tertiary-container">
                        {rule.openRate}
                      </strong>
                    </span>
                    <span>
                      {rule.outcomeLabel}{' '}
                      <strong className="text-primary">
                        {rule.outcomeValue}
                      </strong>
                    </span>
                  </div>
                </div>
              </div>

              {currentUser.permissions.canManageAutomations && (
                <div className="flex items-center gap-2 shrink-0 self-end lg:self-center">
                  <button
                    type="button"
                    onClick={() =>
                      onNotify(
                        `Reglas activas de "${rule.title}": frecuencia máxima 1 envío cada 15 días.`
                      )
                    }
                    className="h-8 px-3 rounded-lg bg-surface-container-lowest text-on-surface-variant hover:text-on-surface hover:bg-surface-container-high text-[12px] font-semibold transition-all flex items-center gap-1.5 shadow-sm cursor-pointer"
                  >
                    <span className="material-symbols-outlined text-[16px]">
                      tune
                    </span>
                    Reglas
                  </button>
                  <button
                    type="button"
                    onClick={() => onToggleAutomation(rule.id)}
                    className={`h-8 px-3 rounded-lg text-[12px] font-semibold transition-all flex items-center gap-1.5 cursor-pointer ${
                      rule.active
                        ? 'bg-surface-container-high hover:bg-surface-container-highest text-primary'
                        : 'bg-secondary text-on-primary hover:bg-primary-container shadow-sm'
                    }`}
                  >
                    <span className="material-symbols-outlined text-[16px]">
                      {rule.active ? 'pause_circle' : 'play_circle'}
                    </span>
                    {rule.active ? 'Pausar' : 'Reanudar'}
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Laboratorio de Ideas & Propuestas de Mejora */}
      <section className="bg-surface-container-lowest rounded-xl shadow-sm p-6 flex flex-col gap-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 border-b border-surface-container-low pb-4">
          <div className="flex flex-col">
            <div className="flex items-center gap-2 text-[11px]">
              <span className="text-secondary uppercase tracking-wider font-semibold">
                Innovación &amp; Growth
              </span>
              <span aria-hidden="true">·</span>
              <span className="text-on-surface-variant font-medium">
                Ciclo Q4 2024 / Q1 2025
              </span>
            </div>
            <h3 className="font-display-heading text-[18px] font-bold text-primary tracking-tight mt-1 flex items-center gap-2">
              <span className="material-symbols-outlined text-secondary text-[22px]">
                lightbulb
              </span>
              Laboratorio de Ideas &amp; Propuestas de Mejora
            </h3>
            <p className="text-[12px] text-on-surface-variant mt-0.5">
              Espacio para que analistas y brokers documenten aprendizajes, hipótesis creativas y mejoras tácticas para el siguiente ciclo comercial.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Form (5 Cols) */}
          <div className="lg:col-span-5 bg-surface-container-low/50 rounded-xl p-4 flex flex-col gap-3">
            <div className="flex items-center justify-between border-b border-surface-container-low pb-2">
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 rounded-md bg-primary-container text-on-primary flex items-center justify-center">
                  <span className="material-symbols-outlined text-[16px]">
                    edit_note
                  </span>
                </div>
                <h4 className="text-[13px] text-primary font-bold">
                  Nueva Propuesta de Optimización
                </h4>
              </div>
              <span className="text-[11px] text-secondary font-semibold">
                En Evaluación
              </span>
            </div>

            <div className="flex flex-col gap-3 text-[13px]">
              <div className="flex flex-col gap-1">
                <label className="text-[11px] text-on-surface font-semibold">
                  Ramo o Canal Sugerido
                </label>
                <select
                  value={hypChannel}
                  onChange={(e) => setHypChannel(e.target.value)}
                  className="w-full h-9 px-3 bg-surface-container-lowest rounded-lg text-[12px] text-on-surface focus:outline-none focus:ring-1 focus:ring-secondary/40 cursor-pointer"
                >
                  <option>Salud Integral &amp; Gastos Médicos</option>
                  <option>Seguro de Autos &amp; Flotillas</option>
                  <option>WhatsApp Masivo / Conversacional</option>
                  <option>Meta Ads (Instagram &amp; Reels)</option>
                  <option>Google Search Intent &amp; SEM</option>
                  <option>Seguros de Vida &amp; Retiro</option>
                </select>
              </div>

              <div className="flex flex-col gap-1">
                <label className="text-[11px] text-on-surface font-semibold">
                  Título o Hipótesis Comercial
                </label>
                <input
                  type="text"
                  value={hypTitle}
                  onChange={(e) => setHypTitle(e.target.value)}
                  placeholder="Ej: Test A/B de copy con deducible cero..."
                  className="w-full h-9 px-3 bg-surface-container-lowest rounded-lg text-[12px] text-on-surface focus:outline-none focus:ring-1 focus:ring-secondary/40"
                />
              </div>

              <div className="flex flex-col gap-1">
                <label className="text-[11px] text-on-surface font-semibold">
                  Impacto Esperado &amp; Métrica Objetivo
                </label>
                <input
                  type="text"
                  value={hypImpact}
                  onChange={(e) => setHypImpact(e.target.value)}
                  placeholder="Ej: Reducción estimada de CPL en un 15%..."
                  className="w-full h-9 px-3 bg-surface-container-lowest rounded-lg text-[12px] text-on-surface focus:outline-none focus:ring-1 focus:ring-secondary/40"
                />
              </div>

              <div className="pt-2 flex items-center justify-between gap-2">
                <span className="text-[11px] text-on-surface-variant flex items-center gap-1">
                  <span className="material-symbols-outlined text-[14px] text-secondary">
                    lock_clock
                  </span>
                  Revisión en comité semanal
                </span>
                <button
                  type="button"
                  onClick={handleSubmitHypothesis}
                  className="h-9 px-4 rounded-lg bg-secondary text-on-primary hover:bg-primary-container transition-all flex items-center gap-1.5 text-[12px] font-semibold shadow-sm cursor-pointer whitespace-nowrap"
                >
                  <span className="material-symbols-outlined text-[16px]">
                    save
                  </span>
                  Guardar Propuesta
                </button>
              </div>
            </div>
          </div>

          {/* Registered Hypotheses List (7 Cols) */}
          <div className="lg:col-span-7 flex flex-col gap-3">
            <div className="flex items-center justify-between pb-1">
              <span className="text-[11px] text-on-surface-variant uppercase tracking-wider font-semibold">
                Hipótesis Registradas Recientemente ({hypotheses.length})
              </span>
            </div>

            {hypotheses.map((hyp) => (
              <div
                key={hyp.id}
                className="p-4 rounded-xl bg-surface-container-low/60 hover:bg-surface-container-low transition-colors flex flex-col gap-2"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-2.5">
                    <span className="w-8 h-8 rounded-lg bg-surface-container-lowest text-secondary flex items-center justify-center shadow-sm shrink-0">
                      <span className="material-symbols-outlined text-[18px]">
                        {hyp.icon}
                      </span>
                    </span>
                    <div>
                      <h5 className="text-[14px] text-primary font-bold leading-snug">
                        {hyp.title}
                      </h5>
                      <p className="text-[12px] text-on-surface-variant mt-0.5">
                        {hyp.description}
                      </p>
                    </div>
                  </div>
                  <span
                    className={`text-[11px] font-bold shrink-0 ${
                      hyp.status === 'Aprobada para Q4'
                        ? 'text-on-tertiary-container'
                        : hyp.status === 'En Análisis'
                        ? 'text-secondary'
                        : 'text-on-surface-variant'
                    }`}
                  >
                    {hyp.status}
                  </span>
                </div>
                <div className="flex flex-wrap items-center justify-between pt-2 border-t border-surface-container-high text-[11px] gap-2">
                  <div className="flex items-center gap-3">
                    <span className="font-semibold text-primary">
                      {hyp.channel}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span
                      className={`font-semibold ${
                        hyp.priority === 'Alta'
                          ? 'text-error'
                          : 'text-on-surface-variant'
                      }`}
                    >
                      Prioridad {hyp.priority}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="text-on-tertiary-container font-semibold">
                      {hyp.impact}
                    </span>
                  </div>
                  <span className="text-on-surface-variant">
                    Autor: <strong className="text-primary">{hyp.author}</strong>
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Quick Action Multi-Channel Strategy Dock */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
        <button
          type="button"
          onClick={onOpenCampaignTemplates}
          className="p-4 bg-surface-container-lowest rounded-xl flex items-center gap-3 shadow-sm hover:shadow-md transition-all text-left cursor-pointer"
        >
          <div className="w-10 h-10 rounded-lg bg-surface-container-low text-secondary flex items-center justify-center shrink-0">
            <span className="material-symbols-outlined text-[24px]">
              campaign
            </span>
          </div>
          <div className="flex flex-col flex-1 min-w-0">
            <h4 className="text-[13px] text-primary font-bold truncate">
              Nuevo Broadcast WhatsApp
            </h4>
            <p className="text-[12px] text-on-surface-variant truncate">
              Plantillas avaladas por aseguradoras
            </p>
          </div>
          <span className="w-8 h-8 rounded-lg bg-surface-container-low flex items-center justify-center text-primary shrink-0">
            <span className="material-symbols-outlined text-[18px]">add</span>
          </span>
        </button>

        {currentUser.permissions.canManageAutomations && (
          <button
            type="button"
            onClick={onOpenBudgetSimulator}
            className="p-4 bg-surface-container-lowest rounded-xl flex items-center gap-3 shadow-sm hover:shadow-md transition-all text-left cursor-pointer"
          >
            <div className="w-10 h-10 rounded-lg bg-surface-container-low text-secondary flex items-center justify-center shrink-0">
              <span className="material-symbols-outlined text-[24px]">
                pie_chart
              </span>
            </div>
            <div className="flex flex-col flex-1 min-w-0">
              <h4 className="text-[13px] text-primary font-bold truncate">
                Simulador de Presupuesto
              </h4>
              <p className="text-[12px] text-on-surface-variant truncate">
                Calcula prospectos esperados
              </p>
            </div>
            <span className="w-8 h-8 rounded-lg bg-surface-container-low flex items-center justify-center text-primary shrink-0">
              <span className="material-symbols-outlined text-[18px]">
                calculate
              </span>
            </span>
          </button>
        )}

        <button
          type="button"
          onClick={() =>
            onNotify(
              'Meta Pixel (#94821-SP) y Google Tag Manager (GTM-SGP24) verificados con eventos de conversión activos.'
            )
          }
          className="p-4 bg-surface-container-lowest rounded-xl flex items-center gap-3 shadow-sm hover:shadow-md transition-all text-left cursor-pointer"
        >
          <div className="w-10 h-10 rounded-lg bg-surface-container-low text-secondary flex items-center justify-center shrink-0">
            <span className="material-symbols-outlined text-[24px]">hub</span>
          </div>
          <div className="flex flex-col flex-1 min-w-0">
            <h4 className="text-[13px] text-primary font-bold truncate">
              Conexión de Píxeles y API
            </h4>
            <p className="text-[12px] text-on-surface-variant truncate">
              Meta Pixel &amp; Google Tag Manager OK
            </p>
          </div>
          <span className="text-[11px] font-bold text-on-tertiary-container shrink-0">
            Activo
          </span>
        </button>
      </div>
    </div>
  );
};
