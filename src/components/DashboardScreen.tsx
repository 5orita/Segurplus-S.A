import React, { useMemo, useState } from 'react';
import { formatCLP } from '../data/mockData';
import {
  AgendaEvent,
  ClientRecord,
  ExpiryRuleConfig,
  NavScreen,
  PeriodFilter,
  RenewalCase,
  UrgencyBucket,
  UserProfile,
} from '../types/segurplus';
import { evaluateActiveRenewalsByRules } from '../utils/pb03Normalizer';
import { ClientAvatar } from './ClientAvatar';
import { NewBadge } from './NewBadge';

interface DashboardScreenProps {
  period: PeriodFilter;
  clients: ClientRecord[];
  renewals: RenewalCase[];
  expiryRules: ExpiryRuleConfig[];
  auditLogsCount: number;
  currentUser: UserProfile;
  agendaEvents: AgendaEvent[];
  onNavigate: (screen: NavScreen, clientId?: string) => void;
  onAttendRenewalAlert: (renewalId: string) => void;
  onOpenRulesModal: () => void;
  onOpenAuditModal: () => void;
  onOpenQuote: () => void;
  onOpenNewProspect: () => void;
  onOpenNewPolicy: () => void;
  onOpenQuickSearch: () => void;
  onOpenSchedule: () => void;
  onOpenOperativeAccess: (
    type: 'endosos' | 'siniestro' | 'cobranza' | 'aseguradoras'
  ) => void;
  onOpenCampaignKit: () => void;
  onOpenChannelAction: (
    channel: 'WhatsApp' | 'Llamada VoIP' | 'Email',
    contactName: string,
    clientId?: string
  ) => void;
  onNotify: (msg: string) => void;
}

const PERIOD_KPI_MAP: Record<
  PeriodFilter,
  {
    label: string;
    prima: string;
    meta: string;
    pct: string;
    polizas: number;
    renovaciones: number;
    prospectos: number;
    csat: string;
  }
> = {
  month: {
    label: 'Q3',
    prima: '$142.500.000',
    meta: '$155.000.000',
    pct: '92.0%',
    polizas: 342,
    renovaciones: 18,
    prospectos: 27,
    csat: '94.8%',
  },
  'last-month': {
    label: 'Ago',
    prima: '$131.400.000',
    meta: '$145.000.000',
    pct: '90.6%',
    polizas: 328,
    renovaciones: 14,
    prospectos: 21,
    csat: '93.9%',
  },
  quarter: {
    label: 'Trimestre 3',
    prima: '$418.900.000',
    meta: '$440.000.000',
    pct: '95.2%',
    polizas: 342,
    renovaciones: 46,
    prospectos: 84,
    csat: '94.8%',
  },
  year: {
    label: '2024',
    prima: '$1.482.000.000',
    meta: '$1.650.000.000',
    pct: '89.8%',
    polizas: 342,
    renovaciones: 162,
    prospectos: 312,
    csat: '95.1%',
  },
};

const DAYS_META: {
  key: AgendaEvent['dayKey'];
  label: string;
  isToday?: boolean;
}[] = [
  { key: 'lun', label: 'Lunes 21' },
  { key: 'mar', label: 'Martes 22' },
  { key: 'mie', label: 'Miércoles 23' },
  { key: 'jue', label: 'Jueves 24', isToday: true },
  { key: 'vie', label: 'Viernes 25' },
];

export const DashboardScreen: React.FC<DashboardScreenProps> = ({
  period,
  clients,
  renewals,
  expiryRules,
  auditLogsCount,
  currentUser,
  agendaEvents,
  onNavigate,
  onAttendRenewalAlert,
  onOpenRulesModal,
  onOpenAuditModal,
  onOpenQuote,
  onOpenNewProspect,
  onOpenNewPolicy,
  onOpenQuickSearch,
  onOpenSchedule,
  onOpenOperativeAccess,
  onOpenCampaignKit,
  onOpenChannelAction,
  onNotify,
}) => {
  const [calendarView, setCalendarView] = useState<'day' | 'week' | 'month'>(
    'week'
  );
  const [weekOffset, setWeekOffset] = useState(0);
  const [agendaFilter, setAgendaFilter] = useState<
    'all' | 'renovaciones' | 'prospectos' | 'siniestros'
  >('all');
  const [alertBucketFilter, setAlertBucketFilter] = useState<
    'all' | UrgencyBucket
  >('all');
  const [expandedBuckets, setExpandedBuckets] = useState<
    Record<UrgencyBucket, boolean>
  >({
    '7d': true,
    '15d': true,
    '30d': false,
  });

  const kpi = PERIOD_KPI_MAP[period];

  const groupedAlerts = useMemo(
    () => evaluateActiveRenewalsByRules(renewals, expiryRules),
    [renewals, expiryRules]
  );

  const pendingAlertsTotal =
    groupedAlerts['7d'].length +
    groupedAlerts['15d'].length +
    groupedAlerts['30d'].length;

  const weekTitle = useMemo(() => {
    if (weekOffset === 0) return 'Semana del 21 al 25 de Octubre, 2024';
    if (weekOffset < 0)
      return `Semana del ${21 + weekOffset * 7} al ${25 + weekOffset * 7} de Octubre, 2024`;
    return `Semana del ${21 + weekOffset * 7} al ${25 + weekOffset * 7} de Oct/Nov, 2024`;
  }, [weekOffset]);

  const filteredEvents = useMemo(() => {
    const byCategory =
      agendaFilter === 'all'
        ? agendaEvents
        : agendaEvents.filter((e) => e.category === agendaFilter);

    if (calendarView === 'day') {
      return byCategory.filter((e) => e.dayKey === 'jue');
    }
    return byCategory;
  }, [agendaEvents, agendaFilter, calendarView]);

  const recentLeads = useMemo(
    () => [
      {
        id: 'lead-1',
        initials: 'MM',
        badgeBg: 'bg-secondary-fixed text-on-secondary-fixed',
        name: 'Mariana Morales',
        ramo: 'Gastos Médicos Mayores',
        status: 'Propuesta enviada · Hoy',
        statusColor: 'text-on-tertiary-container',
        actions: [
          { icon: 'chat', label: 'WhatsApp', channel: 'WhatsApp' as const },
          { icon: 'mail', label: 'Correo', channel: 'Email' as const },
        ],
      },
      {
        id: 'lead-2',
        initials: 'RG',
        badgeBg: 'bg-surface-container-high text-on-surface',
        name: 'Ing. Roberto Galván',
        ramo: 'Seguro de Flotilla Comercial',
        status: 'Llamada agendada · 16:30',
        statusColor: 'text-secondary',
        actions: [
          { icon: 'call', label: 'Llamar', channel: 'Llamada VoIP' as const },
          { icon: 'event', label: 'Calendario', channel: null },
        ],
      },
      {
        id: 'lead-3',
        initials: 'CO',
        badgeBg: 'bg-primary-fixed text-on-primary-fixed',
        name: 'Dra. Claudia Ortiz',
        ramo: 'Responsabilidad Civil Médica',
        status: 'Firma de póliza pendiente',
        statusColor: 'text-on-surface-variant',
        actions: [
          { icon: 'chat', label: 'WhatsApp', channel: 'WhatsApp' as const },
          { icon: 'open_in_new', label: 'Detalle', channel: null },
        ],
      },
    ],
    []
  );

  const visibleDays =
    calendarView === 'day' ? DAYS_META.filter((d) => d.isToday) : DAYS_META;

  return (
    <div className="p-4 lg:p-6 flex flex-col gap-6 max-w-[1600px] mx-auto w-full">
      {/* Top Greeting & Quick Actions Bar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 bg-surface-container-lowest p-6 rounded-xl shadow-sm">
        <div className="flex items-center gap-4">
          <div className="relative shrink-0">
            <div className="w-14 h-14 rounded-full bg-primary-container flex items-center justify-center text-on-tertiary-container shadow-inner">
              <span className="material-symbols-outlined material-symbols-filled text-[30px]">
                shield_person
              </span>
            </div>
            <span
              className="absolute bottom-0 right-0 w-3.5 h-3.5 rounded-full bg-tertiary-fixed border-2 border-surface-container-lowest"
              title="Estado: En Línea"
            />
          </div>
          <div className="flex flex-col">
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="font-display-heading text-[24px] font-bold text-on-surface tracking-tight leading-8">
                Buen día, {currentUser.name}
              </h1>
              <span className="text-[12px] font-semibold text-secondary">
                · {currentUser.roleLabel}
              </span>
            </div>
            <p className="text-[14px] text-on-surface-variant mt-0.5">
              Tienes{' '}
              <button
                type="button"
                onClick={() => onNavigate('renovaciones')}
                className="font-code-num font-semibold text-secondary hover:underline cursor-pointer"
              >
                {pendingAlertsTotal} alertas de vencimiento agrupadas (7, 15 y 30 días)
              </button>
              {currentUser.permissions.canViewAuditLogs ? (
                <>
                  {' '}
                  y{' '}
                  <button
                    type="button"
                    onClick={onOpenAuditModal}
                    className="font-code-num font-semibold text-primary hover:underline cursor-pointer"
                  >
                    {auditLogsCount} logs auditados
                  </button>{' '}
                  en sesión.
                </>
              ) : (
                ' asignadas para seguimiento comercial.'
              )}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onOpenQuickSearch}
            className="inline-flex items-center gap-2 h-10 px-4 rounded-lg bg-secondary-fixed/45 text-primary hover:bg-secondary-fixed/75 transition-colors text-[13px] font-semibold shadow-sm whitespace-nowrap shrink-0 cursor-pointer"
          >
            <span className="material-symbols-outlined text-[18px] text-secondary">
              person_search
            </span>
            <span>Buscar Cliente</span>
            <NewBadge />
          </button>
          <button
            type="button"
            onClick={onOpenQuote}
            className="inline-flex items-center gap-2 h-10 px-4 rounded-lg bg-surface-container text-on-surface hover:bg-surface-container-high transition-colors text-[13px] font-semibold shadow-sm whitespace-nowrap shrink-0 cursor-pointer"
          >
            <span className="material-symbols-outlined text-[18px] text-secondary">
              calculate
            </span>
            <span>Cotizador Rápido</span>
          </button>
          <button
            type="button"
            onClick={onOpenNewProspect}
            className="inline-flex items-center gap-2 h-10 px-4 rounded-lg bg-surface-container-low text-secondary hover:bg-surface-container transition-colors text-[13px] font-semibold shadow-sm whitespace-nowrap shrink-0 cursor-pointer"
          >
            <span className="material-symbols-outlined text-[18px]">
              person_add
            </span>
            <span>+ Nuevo Prospecto</span>
          </button>
          <button
            type="button"
            onClick={onOpenNewPolicy}
            className="inline-flex items-center gap-2 h-10 px-4 rounded-lg bg-primary-container text-on-primary hover:bg-primary transition-all text-[13px] font-semibold shadow-md whitespace-nowrap shrink-0 cursor-pointer"
          >
            <span className="material-symbols-outlined text-[18px]">
              add_moderator
            </span>
            <span>+ Nueva Póliza</span>
          </button>
        </div>
      </div>

      {/* Core ERP Integration Bar */}
      <div className="bg-surface-container-lowest px-6 py-3 rounded-xl shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-3 border border-surface-container">
        <div className="flex flex-wrap items-center gap-3 text-[13px]">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-on-tertiary-container" />
            <span className="font-semibold text-on-surface">
              Core ERP Aseguradoras
            </span>
            <span className="text-[12px] text-on-secondary-container font-medium">
              · Webservice API Activo
            </span>
          </div>
          <span className="text-outline-variant hidden sm:inline">|</span>
          <div className="flex items-center gap-2">
            <span className="material-symbols-outlined text-[18px] text-on-tertiary-container">
              sync
            </span>
            <span className="font-semibold text-on-surface">
              Gestor de Siniestros &amp; Denuncias
            </span>
            <span className="text-on-surface-variant text-[12px]">
              · Sync activa (hace 3 min)
            </span>
          </div>
        </div>
        <button
          type="button"
          onClick={() => onOpenOperativeAccess('aseguradoras')}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-surface-container-low hover:bg-surface-container text-secondary text-[12px] font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <span className="material-symbols-outlined text-[16px]">hub</span>
          <span>Consultar Pólizas/Siniestros en Core</span>
          <span className="material-symbols-outlined text-[14px]">
            arrow_forward
          </span>
        </button>
      </div>

      {/* KPIs Metric Ribbon (5 Columns) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4">
        <div className="bg-surface-container-lowest p-5 rounded-xl shadow-sm flex flex-col justify-between hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[12px] font-semibold text-on-surface-variant tracking-wide">
              Prima Emitida ({kpi.label})
            </span>
            <div className="w-8 h-8 rounded-lg bg-surface-container-low flex items-center justify-center text-secondary">
              <span className="material-symbols-outlined text-[20px]">
                payments
              </span>
            </div>
          </div>
          <div className="flex items-baseline gap-1.5 mb-1">
            <span className="font-display-heading font-bold text-on-surface tracking-tight text-[24px] tabular-nums whitespace-nowrap">
              {kpi.prima}
            </span>
            <span className="text-[12px] text-on-surface-variant">CLP</span>
          </div>
          <div className="flex flex-col gap-1.5 mt-2">
            <div className="flex items-center justify-between text-[11px]">
              <span className="text-on-surface-variant">
                Meta: {kpi.meta} CLP
              </span>
              <span className="font-code-num font-semibold text-on-tertiary-container">
                {kpi.pct}
              </span>
            </div>
            <div className="w-full h-1.5 bg-surface-container rounded-full overflow-hidden">
              <div
                className="h-full bg-on-tertiary-container rounded-full"
                style={{ width: kpi.pct }}
              />
            </div>
          </div>
        </div>

        <div className="bg-surface-container-lowest p-5 rounded-xl shadow-sm flex flex-col justify-between hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[12px] font-semibold text-on-surface-variant tracking-wide">
              Pólizas Activas
            </span>
            <div className="w-8 h-8 rounded-lg bg-surface-container-low flex items-center justify-center text-secondary">
              <span className="material-symbols-outlined text-[20px]">
                policy
              </span>
            </div>
          </div>
          <div className="flex items-baseline gap-2 mb-1">
            <span className="font-display-heading font-bold text-[34px] leading-none text-on-surface tracking-tight tabular-nums">
              {kpi.polizas}
            </span>
            <span className="inline-flex items-center text-on-tertiary-container text-[12px] font-semibold gap-0.5">
              <span className="material-symbols-outlined text-[16px]">
                trending_up
              </span>
              +12%
            </span>
          </div>
          <div className="flex items-center gap-3 text-on-surface-variant text-[12px] mt-2">
            <span>289 Personas</span>
            <span aria-hidden="true">·</span>
            <span>53 Corp</span>
          </div>
        </div>

        <div className="bg-surface-container-lowest p-5 rounded-xl shadow-sm flex flex-col justify-between hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[12px] font-semibold text-on-surface-variant tracking-wide">
              Renovaciones Próximas
            </span>
            <div className="w-8 h-8 rounded-lg bg-error-container/40 flex items-center justify-center text-error">
              <span className="material-symbols-outlined text-[20px]">
                event_repeat
              </span>
            </div>
          </div>
          <div className="flex items-baseline gap-1.5 mb-1">
            <span className="font-display-heading font-bold text-[34px] leading-none text-on-surface tracking-tight tabular-nums">
              {kpi.renovaciones}
            </span>
            <span className="text-[12px] text-on-surface-variant">este mes</span>
          </div>
          <div className="flex items-center justify-between text-[11px] mt-2">
            <span className="text-on-error-container font-semibold">
              4 Críticas (&lt; 7 días)
            </span>
            <span className="text-on-surface-variant font-code-num">
              14 En plazo
            </span>
          </div>
        </div>

        <div className="bg-surface-container-lowest p-5 rounded-xl shadow-sm flex flex-col justify-between hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[12px] font-semibold text-on-surface-variant tracking-wide">
              Prospectos Semanales
            </span>
            <div className="w-8 h-8 rounded-lg bg-surface-container-low flex items-center justify-center text-secondary">
              <span className="material-symbols-outlined text-[20px]">
                group_add
              </span>
            </div>
          </div>
          <div className="flex items-baseline gap-1.5 mb-1">
            <span className="font-display-heading font-bold text-[34px] leading-none text-on-surface tracking-tight tabular-nums">
              {kpi.prospectos}
            </span>
            <span className="text-[12px] text-on-surface-variant">
              leads nuevos
            </span>
          </div>
          <div className="flex items-center justify-between text-[11px] mt-2">
            <span className="text-on-tertiary-container font-semibold">
              Tasa conv. 38%
            </span>
            <span className="text-on-surface-variant">+6 vs sem. pasada</span>
          </div>
        </div>

        <div className="bg-surface-container-lowest p-5 rounded-xl shadow-sm flex flex-col justify-between hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[12px] font-semibold text-on-surface-variant tracking-wide">
              Satisfacción Clientes
            </span>
            <div className="w-8 h-8 rounded-lg bg-secondary-fixed/50 flex items-center justify-center text-secondary">
              <span className="material-symbols-outlined text-[20px]">
                sentiment_satisfied
              </span>
            </div>
          </div>
          <div className="flex items-baseline gap-1.5 mb-1">
            <span className="font-display-heading font-bold text-[26px] leading-none text-on-surface tracking-tight tabular-nums whitespace-nowrap">
              {kpi.csat}
            </span>
            <span className="text-[12px] font-semibold text-secondary">
              CSAT · NPS +72
            </span>
          </div>
          <div className="flex items-center justify-between text-[11px] mt-2">
            <span className="inline-flex items-center gap-1 text-on-tertiary-container font-semibold">
              <span className="material-symbols-outlined text-[15px]">
                thumb_up
              </span>
              NPS Excelente
            </span>
            <span className="text-on-surface-variant font-code-num">
              +4 pts vs Q2
            </span>
          </div>
        </div>
      </div>

      {/* Core Interactive Work Area (60% / 40% Split) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column */}
        <div className="lg:col-span-7 xl:col-span-8 flex flex-col gap-6">
          {/* Panel de Alertas al Iniciar Sesión (PB-02 · Agrupado por Urgencia) */}
          <div className="bg-surface-container-lowest p-6 rounded-xl shadow-sm flex flex-col gap-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <h2 className="font-display-heading text-[18px] font-semibold text-on-surface">
                    Alertas de Sesión por Urgencia
                  </h2>
                  <NewBadge />
                  <span className="text-[12px] text-secondary font-semibold">
                    · Motor PB-02 (7, 15 y 30 días)
                  </span>
                </div>
                <p className="text-[12px] text-on-surface-variant mt-0.5">
                  Agrupación anti-saturación para acceso directo a la ficha del asegurado y registro automático de atención.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {currentUser.permissions.canManageRules && (
                  <button
                    type="button"
                    onClick={onOpenRulesModal}
                    className="px-3 py-1.5 rounded-lg bg-surface-container-low hover:bg-surface-container text-primary text-[12px] font-semibold transition-colors whitespace-nowrap cursor-pointer flex items-center gap-1.5"
                  >
                    <span className="material-symbols-outlined text-[16px] text-secondary">
                      tune
                    </span>
                    <span>Reglas 30/15/7d</span>
                    <NewBadge />
                  </button>
                )}
                {currentUser.permissions.canViewAuditLogs && (
                  <button
                    type="button"
                    onClick={onOpenAuditModal}
                    className="px-3 py-1.5 rounded-lg bg-secondary-fixed/40 hover:bg-secondary-fixed/70 text-primary text-[12px] font-semibold transition-colors whitespace-nowrap cursor-pointer flex items-center gap-1.5"
                  >
                    <span className="material-symbols-outlined text-[16px] text-secondary">
                      fact_check
                    </span>
                    <span>Logs &amp; Demo Sprint 2</span>
                    <NewBadge />
                  </button>
                )}
              </div>
            </div>

            {/* Urgency Group Tabs */}
            <div className="flex flex-wrap items-center justify-between gap-2 p-1.5 bg-surface-container-low rounded-xl">
              <div className="flex flex-wrap items-center gap-1">
                {(
                  [
                    {
                      id: 'all',
                      label: `Todas Agrupadas (${pendingAlertsTotal})`,
                    },
                    {
                      id: '7d',
                      label: `≤ 7 días (${groupedAlerts['7d'].length})`,
                    },
                    {
                      id: '15d',
                      label: `15 días (${groupedAlerts['15d'].length})`,
                    },
                    {
                      id: '30d',
                      label: `30 días (${groupedAlerts['30d'].length})`,
                    },
                  ] as const
                ).map((tab) => {
                  const active = alertBucketFilter === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setAlertBucketFilter(tab.id)}
                      className={`px-3 py-1.5 rounded-lg text-[12px] font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                        active
                          ? 'bg-primary-container text-on-primary shadow-2xs'
                          : 'text-on-surface-variant hover:text-on-surface'
                      }`}
                    >
                      {tab.label}
                    </button>
                  );
                })}
              </div>
              <button
                type="button"
                onClick={() => onNavigate('renovaciones')}
                className="text-[12px] font-semibold text-secondary hover:underline px-2 whitespace-nowrap cursor-pointer"
              >
                Ir a tablero completo
              </button>
            </div>

            {/* Grouped Buckets (Anti-saturation collapsible layout) */}
            <div className="flex flex-col gap-3">
              {(
                [
                  {
                    bucket: '7d' as UrgencyBucket,
                    title: 'Urgencia Crítica (≤ 7 días)',
                    hint: 'Prioridad inmediata al iniciar sesión',
                    toneText: 'text-error',
                    toneBg: 'bg-error-container/35',
                  },
                  {
                    bucket: '15d' as UrgencyBucket,
                    title: 'Seguimiento Activo (8 a 15 días)',
                    hint: 'Comparativa multicompañía y re-contacto',
                    toneText: 'text-secondary',
                    toneBg: 'bg-secondary-fixed/25',
                  },
                  {
                    bucket: '30d' as UrgencyBucket,
                    title: 'Preventivas (16 a 30 días)',
                    hint: 'Aviso anticipado y enlace de pago',
                    toneText: 'text-on-tertiary-container',
                    toneBg: 'bg-surface-container-low',
                  },
                ] as const
              )
                .filter(
                  (grp) =>
                    alertBucketFilter === 'all' || alertBucketFilter === grp.bucket
                )
                .map((grp) => {
                  const items = groupedAlerts[grp.bucket];
                  const rule = expiryRules.find((r) => r.bucket === grp.bucket);
                  const isExpanded =
                    alertBucketFilter !== 'all' || expandedBuckets[grp.bucket];
                  const visibleItems = isExpanded
                    ? items.slice(0, rule?.antiSaturationLimit || 4)
                    : [];
                  const unattendedCount = items.filter(
                    (i) => !i.alertAttended
                  ).length;

                  return (
                    <div
                      key={grp.bucket}
                      className="rounded-xl border border-surface-container overflow-hidden"
                    >
                      <button
                        type="button"
                        onClick={() =>
                          setExpandedBuckets((prev) => ({
                            ...prev,
                            [grp.bucket]: !prev[grp.bucket],
                          }))
                        }
                        className={`w-full px-4 py-2.5 flex items-center justify-between gap-2 text-left cursor-pointer ${grp.toneBg}`}
                      >
                        <div className="flex flex-wrap items-center gap-2">
                          <span
                            className={`text-[13px] font-bold ${grp.toneText}`}
                          >
                            {grp.title}
                          </span>
                          <span className="text-[11px] text-on-surface-variant">
                            · {grp.hint}
                          </span>
                        </div>
                        <div className="flex items-center gap-3 shrink-0">
                          <span className="font-code-num text-[11px] font-bold text-primary tabular-nums">
                            {unattendedCount} pend. / {items.length} total
                          </span>
                          <span className="material-symbols-outlined text-[18px] text-on-surface-variant">
                            {isExpanded ? 'expand_less' : 'expand_more'}
                          </span>
                        </div>
                      </button>

                      {isExpanded && (
                        <div className="divide-y divide-surface-container-low bg-surface-container-lowest">
                          {items.length === 0 ? (
                            <div className="px-4 py-3 text-[12px] text-on-surface-variant">
                              Sin alertas activas en este umbral o regla desactivada.
                            </div>
                          ) : (
                            visibleItems.map((item) => (
                              <div
                                key={item.id}
                                className="px-4 py-3 flex flex-col md:flex-row md:items-center justify-between gap-3 hover:bg-surface-container-low/40 transition-colors"
                              >
                                <div className="flex items-start gap-3 min-w-0">
                                  <div className="w-9 h-9 rounded-lg bg-surface-container-low flex items-center justify-center text-primary font-bold font-display-heading shrink-0 text-[13px]">
                                    {item.initials}
                                  </div>
                                  <div className="min-w-0">
                                    <div className="flex items-center gap-2 flex-wrap">
                                      <button
                                        type="button"
                                        onClick={() =>
                                          onNavigate('ficha', item.clientId)
                                        }
                                        className="text-[13px] font-bold text-primary hover:text-secondary cursor-pointer text-left"
                                      >
                                        {item.clientName}
                                      </button>
                                      <span
                                        className={`text-[11px] font-semibold font-code-num ${grp.toneText}`}
                                      >
                                        · Vence en {item.daysRemaining}d
                                      </span>
                                      <span className="font-code-num text-[11px] text-on-surface-variant">
                                        · {item.policyNumber}
                                      </span>
                                    </div>
                                    <p className="text-[12px] text-on-surface-variant mt-0.5 truncate">
                                      {item.policySummary} · Prima{' '}
                                      <strong className="font-code-num text-on-surface tabular-nums">
                                        {formatCLP(item.premium)} CLP
                                      </strong>
                                      {item.alertAttended && (
                                        <span className="text-on-tertiary-container font-semibold ml-2">
                                          · Atendida ({item.attendedAt || 'Hoy'})
                                        </span>
                                      )}
                                    </p>
                                  </div>
                                </div>

                                <div className="flex items-center gap-2 shrink-0 self-end md:self-center">
                                  <button
                                    type="button"
                                    onClick={() =>
                                      onNavigate('ficha', item.clientId)
                                    }
                                    className="px-3 py-1.5 rounded-lg bg-surface-container-low hover:bg-surface-container text-primary text-[12px] font-semibold transition-colors whitespace-nowrap cursor-pointer"
                                  >
                                    Ficha
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      onOpenChannelAction(
                                        item.preferredChannel.includes('WhatsApp')
                                          ? 'WhatsApp'
                                          : 'Llamada VoIP',
                                        item.contactName,
                                        item.clientId
                                      )
                                    }
                                    title="Contactar asegurado"
                                    className="w-8 h-8 rounded-lg bg-surface-container-low hover:bg-surface-container text-secondary flex items-center justify-center transition-colors cursor-pointer"
                                  >
                                    <span className="material-symbols-outlined text-[17px]">
                                      call
                                    </span>
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      onAttendRenewalAlert(item.id)
                                    }
                                    className={`px-3 py-1.5 rounded-lg text-[12px] font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                                      item.alertAttended
                                        ? 'bg-surface-container text-on-tertiary-container'
                                        : 'bg-primary-container text-on-primary hover:bg-primary'
                                    }`}
                                  >
                                    {item.alertAttended
                                      ? 'Log Registrado'
                                      : 'Atender & Log'}
                                  </button>
                                </div>
                              </div>
                            ))
                          )}
                          {items.length > visibleItems.length && (
                            <div className="px-4 py-2 bg-surface-container-low/40 flex items-center justify-between text-[11px]">
                              <span className="text-on-surface-variant">
                                Mostrando {visibleItems.length} de {items.length}{' '}
                                alertas para evitar saturación visual.
                              </span>
                              <button
                                type="button"
                                onClick={() => onNavigate('renovaciones')}
                                className="font-semibold text-secondary hover:underline cursor-pointer"
                              >
                                Ver todas en Renovaciones
                              </button>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
            </div>
          </div>

          {/* Calendario & Agenda Integrada de Seguimiento */}
          <div className="bg-surface-container-lowest p-6 rounded-xl shadow-sm flex flex-col gap-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-lg bg-surface-container flex items-center justify-center text-secondary shrink-0">
                  <span className="material-symbols-outlined text-[20px]">
                    calendar_month
                  </span>
                </div>
                <div>
                  <h3 className="font-display-heading text-[18px] font-semibold text-on-surface">
                    Calendario &amp; Agenda Integrada de Seguimiento
                  </h3>
                  <p className="text-[13px] text-on-surface-variant">
                    Citas agendadas para seguimiento de prospectos y reuniones de renovación
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2 flex-wrap">
                <span className="inline-flex items-center gap-1.5 text-[11px] text-on-surface-variant font-medium">
                  <span className="material-symbols-outlined text-[16px] text-on-tertiary-container">
                    sync
                  </span>
                  Google &amp; Outlook sincronizados
                </span>
                <button
                  type="button"
                  onClick={onOpenSchedule}
                  className="inline-flex items-center gap-1 h-9 px-3.5 rounded-lg bg-primary-container text-on-primary hover:bg-primary text-[12px] font-semibold shadow-sm transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <span className="material-symbols-outlined text-[18px]">
                    add
                  </span>
                  <span>+ Agendar Cita</span>
                </button>
              </div>
            </div>

            {/* Calendar Toolbar */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 bg-surface-container-low/70 p-2.5 rounded-xl border border-surface-container">
              <div className="inline-flex rounded-lg bg-surface-container p-1 gap-1">
                <button
                  type="button"
                  onClick={() => setCalendarView('day')}
                  className={`px-3 py-1 rounded-lg text-[12px] font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                    calendarView === 'day'
                      ? 'bg-primary-container text-on-primary shadow-sm'
                      : 'text-on-surface-variant hover:text-on-surface'
                  }`}
                >
                  Hoy (24 Oct)
                </button>
                <button
                  type="button"
                  onClick={() => setCalendarView('week')}
                  className={`px-3 py-1 rounded-lg text-[12px] font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                    calendarView === 'week'
                      ? 'bg-primary-container text-on-primary shadow-sm'
                      : 'text-on-surface-variant hover:text-on-surface'
                  }`}
                >
                  Esta Semana (21 - 25 Oct)
                </button>
                <button
                  type="button"
                  onClick={() => setCalendarView('month')}
                  className={`px-3 py-1 rounded-lg text-[12px] font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                    calendarView === 'month'
                      ? 'bg-primary-container text-on-primary shadow-sm'
                      : 'text-on-surface-variant hover:text-on-surface'
                  }`}
                >
                  Mes (Octubre)
                </button>
              </div>

              <div className="flex items-center gap-3 justify-between sm:justify-end">
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setWeekOffset((w) => w - 1)}
                    title="Semana anterior"
                    className="w-8 h-8 rounded-lg bg-surface-container-lowest text-on-surface hover:bg-surface-container transition-colors flex items-center justify-center shadow-sm cursor-pointer"
                  >
                    <span className="material-symbols-outlined text-[18px]">
                      chevron_left
                    </span>
                  </button>
                  <span className="text-[12px] text-on-surface font-bold px-1">
                    {weekTitle}
                  </span>
                  <button
                    type="button"
                    onClick={() => setWeekOffset((w) => w + 1)}
                    title="Semana siguiente"
                    className="w-8 h-8 rounded-lg bg-surface-container-lowest text-on-surface hover:bg-surface-container transition-colors flex items-center justify-center shadow-sm cursor-pointer"
                  >
                    <span className="material-symbols-outlined text-[18px]">
                      chevron_right
                    </span>
                  </button>
                </div>
                <span className="text-[11px] font-code-num font-semibold text-on-secondary-container whitespace-nowrap">
                  {filteredEvents.length} Gestiones
                </span>
              </div>
            </div>

            {/* Category Filters */}
            <div className="flex flex-wrap items-center gap-2 px-1 text-[11px]">
              <span className="font-semibold text-on-surface">
                Filtros de Agenda:
              </span>
              {[
                { id: 'all' as const, label: 'Todas (12)' },
                { id: 'renovaciones' as const, label: 'Renovaciones Clave (5)' },
                { id: 'prospectos' as const, label: 'Prospectos & Ventas (5)' },
                { id: 'siniestros' as const, label: 'Siniestros & Urgencias (2)' },
              ].map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setAgendaFilter(f.id)}
                  className={`px-2.5 py-1 rounded-md font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                    agendaFilter === f.id
                      ? 'bg-primary-container text-on-primary'
                      : 'bg-surface-container-low text-on-surface-variant hover:bg-surface-container'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>

            {/* Week Grid */}
            <div
              className={`grid gap-2.5 ${
                calendarView === 'day'
                  ? 'grid-cols-1'
                  : 'grid-cols-1 md:grid-cols-2 xl:grid-cols-5'
              }`}
            >
              {visibleDays.map((day) => {
                const dayEvents = filteredEvents.filter(
                  (e) => e.dayKey === day.key
                );
                return (
                  <div
                    key={day.key}
                    className={`rounded-xl p-2.5 flex flex-col gap-2 border ${
                      day.isToday
                        ? 'bg-secondary-fixed/20 border-secondary shadow-sm'
                        : 'bg-surface-container-low/70 border-surface-container'
                    }`}
                  >
                    <div
                      className={`flex items-center justify-between pb-1.5 border-b ${
                        day.isToday
                          ? 'border-secondary/20'
                          : 'border-surface-container'
                      }`}
                    >
                      <div className="flex flex-col">
                        <span
                          className={`text-[12px] font-bold ${
                            day.isToday ? 'text-primary' : 'text-on-surface'
                          }`}
                        >
                          {day.label}
                          {day.isToday ? ' · Hoy' : ''}
                        </span>
                        <span
                          className={`text-[11px] ${
                            day.isToday
                              ? 'text-secondary font-semibold'
                              : 'text-on-surface-variant'
                          }`}
                        >
                          {dayEvents.length} actividades
                        </span>
                      </div>
                      <span
                        className={`w-5 h-5 rounded-full flex items-center justify-center font-code-num text-[11px] font-bold ${
                          day.isToday
                            ? 'bg-secondary text-on-secondary'
                            : 'bg-surface-container text-on-surface-variant'
                        }`}
                      >
                        {dayEvents.length}
                      </span>
                    </div>

                    <div className="flex flex-col gap-2">
                      {dayEvents.length === 0 ? (
                        <p className="text-[11px] text-on-surface-variant py-3 text-center">
                          Sin gestiones para este filtro
                        </p>
                      ) : (
                        dayEvents.map((ev) => (
                          <div
                            key={ev.id}
                            className="bg-surface-container-lowest p-2.5 rounded-lg border border-surface-container shadow-xs flex flex-col gap-1"
                          >
                            <div className="flex items-center justify-between gap-1">
                              <span
                                className={`font-code-num text-[11px] font-bold ${
                                  ev.category === 'siniestros'
                                    ? 'text-error'
                                    : ev.category === 'prospectos'
                                    ? 'text-on-tertiary-container'
                                    : 'text-secondary'
                                }`}
                              >
                                {ev.time}
                              </span>
                              <span className="text-[10px] font-semibold text-on-surface-variant">
                                {ev.tag}
                              </span>
                            </div>
                            <span className="text-[12px] font-bold text-on-surface leading-snug">
                              {ev.title}
                            </span>
                            <span className="text-[11px] text-on-surface-variant">
                              {ev.subtitle}
                            </span>
                            {ev.amount && (
                              <span className="font-code-num text-[11px] font-semibold text-secondary">
                                {ev.amount}
                              </span>
                            )}
                            {ev.actionLabel && (
                              <button
                                type="button"
                                onClick={() => {
                                  if (ev.clientId) {
                                    onNavigate('ficha', ev.clientId);
                                  } else if (ev.actionLabel === 'Cotizador') {
                                    onOpenQuote();
                                  } else {
                                    onNotify(
                                      `Acción "${ev.actionLabel}" iniciada para ${ev.title} (${ev.time}).`
                                    );
                                  }
                                }}
                                className="mt-1 text-[11px] py-1 px-2 rounded bg-surface-container-low hover:bg-surface-container text-secondary font-semibold flex items-center justify-center gap-1 transition-colors cursor-pointer"
                              >
                                {ev.actionIcon && (
                                  <span className="material-symbols-outlined text-[13px]">
                                    {ev.actionIcon}
                                  </span>
                                )}
                                <span>{ev.actionLabel}</span>
                              </button>
                            )}
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="p-3 rounded-xl bg-surface-container-low/70 flex flex-col sm:flex-row sm:items-center justify-between gap-2 border border-surface-container">
              <div className="flex items-center gap-2 text-on-surface-variant text-[12px]">
                <span className="material-symbols-outlined text-[16px] text-on-tertiary-container">
                  check_circle
                </span>
                <span>
                  Sincronizado con Google Calendar &amp; Outlook · Última sync: hace 2 min
                </span>
              </div>
              <button
                type="button"
                onClick={onOpenSchedule}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-primary-container text-on-primary hover:bg-primary text-[12px] font-semibold shadow-sm transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span className="material-symbols-outlined text-[16px]">
                  add_circle
                </span>
                <span>+ Agendar Nueva Cita</span>
              </button>
            </div>
          </div>

          {/* Accesos Operativos Directos */}
          <div className="bg-surface-container-lowest p-6 rounded-xl shadow-sm flex flex-col gap-4">
            <h3 className="font-display-heading text-[18px] font-semibold text-on-surface">
              Accesos Operativos Directos
            </h3>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              {[
                {
                  type: 'endosos' as const,
                  icon: 'description',
                  iconClass: 'text-secondary',
                  title: 'Endosos & Cambios',
                  sub: '3 solicitudes',
                },
                {
                  type: 'siniestro' as const,
                  icon: 'car_crash',
                  iconClass: 'text-error',
                  title: 'Reportar Siniestro',
                  sub: 'Asistencia 24/7',
                },
                {
                  type: 'cobranza' as const,
                  icon: 'receipt_long',
                  iconClass: 'text-on-tertiary-container',
                  title: 'Cobranza & Recibos',
                  sub: '9 pendientes',
                },
                {
                  type: 'aseguradoras' as const,
                  icon: 'domain',
                  iconClass: 'text-secondary',
                  title: 'Portal Aseguradoras',
                  sub: '7 convenios',
                },
              ].map((item) => (
                <button
                  key={item.type}
                  type="button"
                  onClick={() => onOpenOperativeAccess(item.type)}
                  className="p-4 rounded-xl bg-surface-container-low hover:bg-surface-container transition-all flex flex-col items-center text-center gap-2 group cursor-pointer"
                >
                  <div
                    className={`w-11 h-11 rounded-xl bg-surface-container-lowest ${item.iconClass} flex items-center justify-center group-hover:scale-105 transition-transform shadow-sm`}
                  >
                    <span className="material-symbols-outlined text-[24px]">
                      {item.icon}
                    </span>
                  </div>
                  <span className="text-[12px] text-on-surface font-semibold">
                    {item.title}
                  </span>
                  <span className="text-[11px] text-on-surface-variant">
                    {item.sub}
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Right Column: Seguimiento Reciente & Campaña */}
        <div className="lg:col-span-5 xl:col-span-4 flex flex-col gap-6">
          {/* Seguimiento Reciente */}
          <div className="bg-surface-container-lowest p-6 rounded-xl shadow-sm flex flex-col gap-4">
            <div className="flex items-center justify-between">
              <h3 className="font-display-heading text-[18px] font-semibold text-on-surface">
                Seguimiento Reciente
              </h3>
              <span className="text-[11px] font-semibold text-on-surface-variant">
                Tiempo Real
              </span>
            </div>

            <div className="flex flex-col gap-2.5">
              {recentLeads.map((lead) => (
                <div
                  key={lead.id}
                  className="p-3 rounded-lg bg-surface-container-low/70 hover:bg-surface-container-low transition-colors flex items-center justify-between gap-2"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className={`w-10 h-10 rounded-full ${lead.badgeBg} flex items-center justify-center font-bold text-sm shrink-0`}
                    >
                      {lead.initials}
                    </div>
                    <div className="flex flex-col min-w-0">
                      <span className="text-[13px] text-on-surface font-semibold truncate">
                        {lead.name}
                      </span>
                      <span className="text-[12px] text-on-surface-variant truncate">
                        {lead.ramo}
                      </span>
                      <span
                        className={`text-[11px] ${lead.statusColor} font-medium mt-0.5`}
                      >
                        {lead.status}
                      </span>
                    </div>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    {lead.actions.map((act) => (
                      <button
                        key={act.label}
                        type="button"
                        title={act.label}
                        onClick={() => {
                          if (act.channel) {
                            onOpenChannelAction(act.channel, lead.name);
                          } else if (act.label === 'Calendario') {
                            onOpenSchedule();
                          } else {
                            onNavigate('ficha', clients[0]?.id);
                          }
                        }}
                        className="w-8 h-8 rounded-lg bg-surface-container-lowest text-secondary hover:bg-surface-container flex items-center justify-center transition-colors shadow-sm cursor-pointer"
                      >
                        <span className="material-symbols-outlined text-[17px]">
                          {act.icon}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>

            <button
              type="button"
              onClick={() => onNavigate('clientes')}
              className="w-full py-2.5 rounded-lg bg-surface-container text-on-surface text-[12px] font-semibold hover:bg-surface-container-high transition-colors text-center mt-1 cursor-pointer"
            >
              Ver los 27 prospectos activos
            </button>
          </div>

          {/* Featured Campaign Banner: Hogar Seguro 2024 */}
          <div className="relative overflow-hidden rounded-xl bg-primary-container p-6 text-on-primary shadow-md flex flex-col justify-between min-h-[220px]">
            <div className="relative z-10 flex flex-col gap-2">
              <div className="flex items-center justify-between text-[12px]">
                <span className="font-bold text-secondary-container uppercase tracking-wider">
                  Campaña Activa Q3
                </span>
                <span className="font-code-num text-secondary-fixed-dim">
                  Vence 30 Sep
                </span>
              </div>
              <h4 className="font-display-heading text-[18px] font-bold text-surface-bright mt-1">
                Campaña Hogar Seguro 2024
              </h4>
              <p className="text-[13px] text-on-primary-container leading-relaxed">
                Ofrece a tus clientes residenciales un{' '}
                <strong className="text-surface-bright">
                  15% de descuento directo
                </strong>{' '}
                con coberturas contra desastres naturales y robo con Mapfre y AXA.
              </p>
            </div>
            <div className="relative z-10 flex items-center justify-between pt-4 mt-3">
              <div className="flex flex-col">
                <span className="text-[11px] text-on-primary-container">
                  Comisión Broker
                </span>
                <span className="font-display-heading text-[20px] font-bold text-tertiary-fixed tabular-nums">
                  18.5%
                </span>
              </div>
              <button
                type="button"
                onClick={onOpenCampaignKit}
                className="h-9 px-4 rounded-lg bg-surface-container-lowest text-primary text-[12px] font-semibold hover:bg-surface-bright transition-colors shadow-sm flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span>Compartir Kit</span>
                <span className="material-symbols-outlined text-[16px]">
                  send
                </span>
              </button>
            </div>
          </div>

          {/* Quick Portfolio Preview Card */}
          <div className="bg-surface-container-lowest p-5 rounded-xl shadow-sm flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <h4 className="font-display-heading text-[15px] font-semibold text-on-surface">
                Acceso Rápido a Fichas VIP
              </h4>
              <button
                type="button"
                onClick={() => onNavigate('clientes')}
                className="text-[12px] font-semibold text-secondary hover:underline cursor-pointer"
              >
                Directorio
              </button>
            </div>
            <div className="flex flex-col gap-2">
              {clients.slice(0, 3).map((client) => (
                <button
                  key={client.id}
                  type="button"
                  onClick={() => onNavigate('ficha', client.id)}
                  className="flex items-center justify-between p-2.5 rounded-lg bg-surface-container-low/70 hover:bg-surface-container transition-colors text-left cursor-pointer"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <ClientAvatar client={client} size="sm" />
                    <div className="min-w-0">
                      <p className="text-[13px] font-semibold text-primary truncate">
                        {client.name}
                      </p>
                      <p className="text-[11px] text-on-surface-variant truncate">
                        {client.ramo} · {client.policiesCountLabel}
                      </p>
                    </div>
                  </div>
                  <span className="material-symbols-outlined text-[18px] text-secondary shrink-0">
                    chevron_right
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
