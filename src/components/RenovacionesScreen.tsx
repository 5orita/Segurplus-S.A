import React, { useMemo, useState } from 'react';
import { formatCLP } from '../data/mockData';
import {
  ExpiryRuleConfig,
  NavScreen,
  RenewalCase,
  UrgencyBucket,
  UserProfile,
} from '../types/segurplus';
import { classifyUrgencyBucket } from '../utils/pb03Normalizer';
import { NewBadge } from './NewBadge';

interface RenovacionesScreenProps {
  renewals: RenewalCase[];
  expiryRules: ExpiryRuleConfig[];
  currentUser: UserProfile;
  onToggleExpiryRule: (bucket: UrgencyBucket) => void;
  onAttendRenewalAlert: (renewalId: string) => void;
  onNavigate: (screen: NavScreen, clientId?: string) => void;
  onMarkRenewed: (renewalId: string) => void;
  onOpenNewRenewal: () => void;
  onOpenThresholdsModal: () => void;
  onOpenAuditModal: () => void;
  onLogSensitiveAction: (
    action: string,
    detail: string,
    sensitiveEntity: string
  ) => void;
  onOpenChannelAction: (
    channel: 'WhatsApp' | 'Llamada VoIP' | 'Email',
    contactName: string,
    clientId?: string
  ) => void;
  onNotify: (msg: string) => void;
}

export const RenovacionesScreen: React.FC<RenovacionesScreenProps> = ({
  renewals,
  expiryRules,
  currentUser,
  onToggleExpiryRule,
  onAttendRenewalAlert,
  onNavigate,
  onMarkRenewed,
  onOpenNewRenewal,
  onOpenThresholdsModal,
  onOpenAuditModal,
  onLogSensitiveAction,
  onOpenChannelAction,
  onNotify,
}) => {
  const [periodRange, setPeriodRange] = useState<
    'current-month' | 'next-30' | 'next-60'
  >('current-month');
  const [urgencyFilter, setUrgencyFilter] = useState<'all' | UrgencyBucket>(
    'all'
  );
  const [tableQuery, setTableQuery] = useState('');

  const stats = useMemo(() => {
    const urgentes = renewals.filter(
      (r) =>
        r.stage !== 'renovada' &&
        (r.stage === 'urgente' || r.daysRemaining <= 7)
    );
    const gestion = renewals.filter(
      (r) =>
        r.stage !== 'renovada' &&
        r.stage === 'gestion' &&
        r.daysRemaining > 7
    );
    const renovadas = renewals.filter((r) => r.stage === 'renovada');

    const totalPending = [...urgentes, ...gestion].reduce(
      (sum, r) => sum + r.premium,
      0
    );
    const urgentesAmount = urgentes.reduce((sum, r) => sum + r.premium, 0);
    const gestionAmount = gestion.reduce((sum, r) => sum + r.premium, 0);
    const renovadasAmount = renovadas.reduce((sum, r) => sum + r.premium, 0);

    const activeFlowsCount = expiryRules.filter((r) => r.enabled).length;
    const effectiveness =
      activeFlowsCount === 3
        ? '84.6%'
        : activeFlowsCount === 2
        ? '68.0%'
        : activeFlowsCount === 1
        ? '42.0%'
        : '14.0%';

    return {
      urgentes,
      gestion,
      renovadas,
      totalPending,
      urgentesAmount,
      gestionAmount,
      renovadasAmount,
      effectiveness,
    };
  }, [renewals, expiryRules]);

  const filteredTableRows = useMemo(() => {
    const q = tableQuery.trim().toLowerCase();
    return renewals.filter((r) => {
      const matchesRange =
        periodRange === 'current-month' ||
        (periodRange === 'next-30' ? r.daysRemaining <= 30 : true);
      const matchesUrgency =
        urgencyFilter === 'all' ||
        (r.stage !== 'renovada' &&
          classifyUrgencyBucket(r.daysRemaining) === urgencyFilter);
      const matchesQuery =
        !q ||
        r.clientName.toLowerCase().includes(q) ||
        r.policyNumber.toLowerCase().includes(q) ||
        r.ramo.toLowerCase().includes(q) ||
        r.advisor.toLowerCase().includes(q);
      return matchesRange && matchesUrgency && matchesQuery;
    });
  }, [renewals, periodRange, urgencyFilter, tableQuery]);

  const handleExportReport = () => {
    if (!currentUser.permissions.canExportSensitiveData) {
      onNotify('Tu perfil no tiene permisos para exportar reportes.');
      return;
    }
    const header = [
      'Asegurado',
      'Ramo',
      'Poliza',
      'Vencimiento',
      'Prima_CLP',
      'Estado',
      'Asesor',
    ];
    const rows = filteredTableRows.map((r) => [
      `"${r.clientName}"`,
      `"${r.ramo}"`,
      r.policyNumber,
      `"${r.dueDateLabel}"`,
      r.premium.toString(),
      `"${r.statusBadge}"`,
      `"${r.advisor}"`,
    ]);
    const csv = [header.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'segurplus_renovaciones_noviembre.csv';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    onLogSensitiveAction(
      'Exportación de reporte de renovaciones (CSV)',
      `Exportación de ${filteredTableRows.length} pólizas en seguimiento de renovación.`,
      `Renovaciones (${filteredTableRows.length} pólizas)`
    );
    onNotify('Reporte de renovaciones exportado en CSV y auditado.');
  };

  return (
    <div className="flex flex-col w-full px-4 lg:px-8 py-6 gap-6">
      {/* Barra Superior de Control */}
      <div className="w-full flex flex-col xl:flex-row xl:items-center justify-between gap-4 bg-surface-container-lowest p-4 rounded-xl shadow-sm">
        <div className="flex flex-wrap items-center gap-3">
          <span className="text-[12px] text-primary font-bold uppercase tracking-wider">
            Ciclo Activo Q4
          </span>
          <span aria-hidden="true" className="text-outline-variant">
            ·
          </span>
          <div className="flex items-center gap-1.5 bg-surface-container-low px-3 py-1.5 rounded-lg text-on-surface">
            <span className="material-symbols-outlined text-[18px] text-secondary">
              date_range
            </span>
            <select
              value={periodRange}
              onChange={(e) =>
                setPeriodRange(
                  e.target.value as 'current-month' | 'next-30' | 'next-60'
                )
              }
              aria-label="Seleccionar rango de tiempo"
              className="bg-transparent text-[12px] font-semibold text-on-surface focus:outline-none cursor-pointer pr-2"
            >
              <option value="current-month">Este mes - Noviembre</option>
              <option value="next-30">Próximos 30 días</option>
              <option value="next-60">Próximos 60 días</option>
            </select>
          </div>

          <div className="hidden sm:flex items-center gap-1.5 text-[12px]">
            <span className="material-symbols-outlined text-[16px] text-on-tertiary-container">
              shield_with_heart
            </span>
            <span className="text-on-surface-variant font-medium">
              Cartera Protegida:
            </span>
            <span className="text-primary font-bold">96.8% al día</span>
          </div>

          <div className="hidden md:flex items-center gap-1.5 text-[12px] text-on-surface-variant">
            <span>|</span>
            <span>Conexión Core Pólizas &amp; Siniestros:</span>
            <span className="text-on-tertiary-container font-bold">
              Online (12:40)
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {currentUser.permissions.canViewAuditLogs && (
            <button
              type="button"
              onClick={onOpenAuditModal}
              className="flex items-center gap-1.5 px-4 py-2 bg-secondary-fixed/40 hover:bg-secondary-fixed/70 text-primary rounded-lg text-[12px] font-semibold transition-all shadow-sm whitespace-nowrap cursor-pointer"
            >
              <span className="material-symbols-outlined text-[18px] text-secondary">
                fact_check
              </span>
              <span>Logs PB-02 &amp; Post-DoD</span>
              <NewBadge />
            </button>
          )}
          {currentUser.permissions.canExportSensitiveData && (
            <button
              type="button"
              onClick={handleExportReport}
              className="flex items-center gap-1.5 px-4 py-2 bg-surface-container-low hover:bg-surface-container text-on-surface rounded-lg text-[12px] font-semibold transition-all shadow-sm whitespace-nowrap cursor-pointer"
            >
              <span className="material-symbols-outlined text-[18px] text-secondary">
                download
              </span>
              Exportar Reporte
            </button>
          )}
          <button
            type="button"
            onClick={onOpenNewRenewal}
            className="flex items-center gap-1.5 px-4 py-2 bg-primary-container hover:bg-primary text-on-primary rounded-lg text-[12px] font-semibold transition-all shadow-sm whitespace-nowrap cursor-pointer"
          >
            <span className="material-symbols-outlined text-[18px] text-tertiary-fixed-dim">
              add
            </span>
            + Renovación Manual
          </button>
        </div>
      </div>

      {/* KPIs de Salud y Retención */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
        <div className="md:col-span-4 bg-surface-container-lowest p-6 rounded-xl shadow-sm flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="text-[12px] text-on-surface-variant font-semibold">
                Primas por Renovar
              </span>
              <span className="w-8 h-8 rounded-lg bg-surface-container-low flex items-center justify-center text-secondary">
                <span className="material-symbols-outlined text-[18px]">
                  account_balance_wallet
                </span>
              </span>
            </div>
            <div className="flex items-baseline gap-2">
              <span className="font-display-heading text-[30px] text-primary font-extrabold tracking-tight tabular-nums">
                {formatCLP(stats.totalPending + 25410000)}
              </span>
              <span className="text-[12px] text-on-surface-variant font-semibold">
                CLP
              </span>
            </div>
          </div>
          <div className="flex items-center justify-between pt-4 mt-2 text-[11px]">
            <span className="text-on-error-container font-semibold">
              {renewals.length + 19} pólizas en riesgo
            </span>
            <span className="text-on-tertiary-container font-semibold flex items-center gap-0.5">
              <span className="material-symbols-outlined text-[14px]">
                arrow_upward
              </span>
              +4.2% vs oct
            </span>
          </div>
        </div>

        <div className="md:col-span-4 bg-surface-container-lowest p-6 rounded-xl shadow-sm flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="text-[12px] text-on-surface-variant font-semibold">
                Tasa de Retención Cartera
              </span>
              <span className="w-8 h-8 rounded-lg bg-surface-container-low flex items-center justify-center text-primary-container">
                <span className="material-symbols-outlined text-[18px]">
                  donut_large
                </span>
              </span>
            </div>
            <div className="flex items-baseline justify-between">
              <div className="flex items-baseline gap-1.5">
                <span className="font-display-heading text-[30px] text-primary font-extrabold tracking-tight tabular-nums">
                  89.4%
                </span>
                <span className="text-[11px] text-on-surface-variant">
                  actual
                </span>
              </div>
              <div className="text-right">
                <span className="text-[11px] text-on-surface-variant">
                  Meta objetivo
                </span>
                <p className="font-display-heading text-[18px] text-primary font-bold tabular-nums">
                  92.0%
                </p>
              </div>
            </div>
          </div>
          <div className="flex flex-col gap-1.5 pt-4">
            <div className="w-full bg-surface-container-high h-2.5 rounded-full overflow-hidden flex">
              <div
                className="bg-secondary-container h-full rounded-full"
                style={{ width: '89.4%' }}
              />
            </div>
            <div className="flex justify-between items-center text-[11px]">
              <span className="text-error font-semibold">
                Déficit: 2.6% para bono Q4
              </span>
              <span className="text-on-surface-variant">
                Faltan 6 conversiones
              </span>
            </div>
          </div>
        </div>

        <div className="md:col-span-4 bg-surface-container-lowest p-6 rounded-xl shadow-sm flex flex-col justify-between">
          <div className="flex items-center justify-between mb-1">
            <span className="text-[12px] text-on-surface-variant font-semibold">
              Desglose Operativo del Mes
            </span>
            <span className="text-[11px] text-on-surface-variant font-semibold">
              {renewals.length + 19} Casos
            </span>
          </div>
          <div className="grid grid-cols-3 gap-2 py-2">
            <div className="bg-surface-container-low p-2.5 rounded-lg flex flex-col">
              <span className="text-[11px] text-on-tertiary-container font-semibold">
                Renovadas
              </span>
              <span className="font-display-heading text-[18px] text-primary font-bold mt-0.5 tabular-nums">
                {13 + stats.renovadas.length}
              </span>
              <span className="text-[10px] text-on-surface-variant mt-0.5 font-code-num">
                {formatCLP(9300000 + stats.renovadasAmount)}
              </span>
            </div>
            <div className="bg-surface-container-low p-2.5 rounded-lg flex flex-col">
              <span className="text-[11px] text-secondary font-semibold">
                Negociando
              </span>
              <span className="font-display-heading text-[18px] text-primary font-bold mt-0.5 tabular-nums">
                {4 + stats.gestion.length}
              </span>
              <span className="text-[10px] text-on-surface-variant mt-0.5 font-code-num">
                {formatCLP(4610000 + stats.gestionAmount)}
              </span>
            </div>
            <div className="bg-error-container/40 p-2.5 rounded-lg flex flex-col">
              <span className="text-[11px] text-error font-semibold">
                Urgentes
              </span>
              <span className="font-display-heading text-[18px] text-error font-bold mt-0.5 tabular-nums">
                {stats.urgentes.length}
              </span>
              <span className="text-[10px] text-on-surface-variant mt-0.5 font-code-num">
                {formatCLP(stats.urgentesAmount)}
              </span>
            </div>
          </div>
          <div className="w-full flex h-2 rounded-full overflow-hidden gap-1 bg-surface-container">
            <div className="bg-on-tertiary-container h-full rounded-sm w-[58%]" />
            <div className="bg-secondary-container h-full rounded-sm w-[25%]" />
            <div className="bg-error h-full rounded-sm w-[17%]" />
          </div>
        </div>
      </div>

      {/* Workspace en Columnas */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        {/* Columna Izquierda: Atención Urgente */}
        <div className="xl:col-span-4 flex flex-col gap-4">
          <div className="flex items-center justify-between px-1">
            <h2 className="font-display-heading text-[18px] font-bold text-primary tracking-tight">
              Atención Urgente (&lt; 7 días)
            </h2>
            <span className="text-[11px] font-bold text-on-error-container">
              {stats.urgentes.length} Críticas
            </span>
          </div>

          {stats.urgentes.map((item) => (
            <div
              key={item.id}
              className="bg-surface-container-lowest p-4 rounded-xl shadow-sm flex flex-col gap-3 hover:shadow-md transition-shadow"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <div className="w-10 h-10 rounded-lg bg-surface-container-high flex items-center justify-center text-primary-container font-bold font-display-heading shrink-0">
                    {item.initials}
                  </div>
                  <div>
                    <button
                      type="button"
                      onClick={() => onNavigate('ficha', item.clientId)}
                      className="text-[14px] text-primary font-bold leading-snug hover:text-secondary text-left cursor-pointer"
                    >
                      {item.clientName}
                    </button>
                    <p className="text-[11px] text-on-surface-variant">
                      {item.policySummary} · {item.policyNumber}
                    </p>
                  </div>
                </div>
                <span className="text-[11px] font-bold text-error whitespace-nowrap">
                  Vence en {item.daysRemaining}{' '}
                  {item.daysRemaining === 1 ? 'día' : 'días'}
                </span>
              </div>

              <div className="bg-surface-container-low p-3 rounded-lg flex items-center justify-between gap-2">
                <div>
                  <span className="text-[11px] text-on-surface-variant">
                    {item.premiumPeriod}
                  </span>
                  <p className="font-display-heading text-[16px] text-primary font-bold tabular-nums">
                    {formatCLP(item.premium)}{' '}
                    <span className="text-[11px] text-on-surface-variant font-normal">
                      CLP
                    </span>
                  </p>
                </div>
                <div className="text-right">
                  <span className="text-[11px] text-on-surface-variant">
                    Contacto Clave
                  </span>
                  <p className="text-[12px] text-on-surface font-semibold">
                    {item.contactName}
                  </p>
                </div>
              </div>

              {item.alertNote && (
                <div className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-error-container/40 text-on-error-container text-[11px] font-semibold">
                  <span className="material-symbols-outlined text-[16px] text-error shrink-0">
                    crisis_alert
                  </span>
                  <span>{item.alertNote}</span>
                </div>
              )}

              <div className="flex items-center gap-2 pt-1">
                {item.preferredChannel === 'WhatsApp Móvil' ? (
                  <button
                    type="button"
                    onClick={() =>
                      onOpenChannelAction(
                        'WhatsApp',
                        item.contactName,
                        item.clientId
                      )
                    }
                    className="flex-1 flex items-center justify-center gap-2 py-2.5 px-4 bg-tertiary-container hover:bg-tertiary text-on-tertiary-container rounded-lg text-[12px] font-bold transition-all shadow-sm cursor-pointer"
                  >
                    <span className="material-symbols-outlined text-[18px]">
                      chat
                    </span>
                    WhatsApp: Recordar ahora
                  </button>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={() =>
                        onOpenChannelAction(
                          'Llamada VoIP',
                          item.contactName,
                          item.clientId
                        )
                      }
                      className="flex-1 flex items-center justify-center gap-1.5 py-2 px-3 bg-primary-container hover:bg-primary text-on-primary rounded-lg text-[12px] font-semibold transition-all cursor-pointer whitespace-nowrap"
                    >
                      <span className="material-symbols-outlined text-[16px]">
                        call
                      </span>
                      Llamar
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        onOpenChannelAction(
                          'Email',
                          item.contactName,
                          item.clientId
                        )
                      }
                      className="flex-1 flex items-center justify-center gap-1.5 py-2 px-3 bg-surface-container-low hover:bg-surface-container text-on-surface rounded-lg text-[12px] font-semibold transition-all cursor-pointer whitespace-nowrap"
                    >
                      <span className="material-symbols-outlined text-[16px] text-secondary">
                        send
                      </span>
                      Enviar Propuesta
                    </button>
                  </>
                )}
                <button
                  type="button"
                  onClick={() => onAttendRenewalAlert(item.id)}
                  className={`py-2 px-3 rounded-lg text-[12px] font-semibold transition-all cursor-pointer whitespace-nowrap ${
                    item.alertAttended
                      ? 'bg-surface-container text-on-tertiary-container'
                      : 'bg-secondary-fixed/50 text-primary hover:bg-secondary-fixed'
                  }`}
                >
                  {item.alertAttended ? 'Log OK' : 'Atender'}
                </button>
              </div>
            </div>
          ))}

          <div className="bg-surface-container-low p-4 rounded-xl flex items-start gap-3">
            <span className="material-symbols-outlined text-secondary text-[22px] mt-0.5">
              notification_important
            </span>
            <div className="flex-1">
              <p className="text-[12px] text-on-surface font-semibold">
                Regla de Protección de Cartera
              </p>
              <p className="text-[12px] text-on-surface-variant mt-0.5">
                Toda póliza no renovada a 24 horas del vencimiento es escalada automáticamente al comité de re-suscripción.
              </p>
            </div>
          </div>
        </div>

        {/* Columna Central: En Gestión Activa */}
        <div className="xl:col-span-5 flex flex-col gap-4">
          <div className="flex items-center justify-between px-1">
            <h2 className="font-display-heading text-[18px] font-bold text-primary tracking-tight">
              En Gestión Activa (8 a 30 días)
            </h2>
            <span className="text-[11px] font-semibold text-on-surface-variant">
              {stats.gestion.length + 4} en pipeline
            </span>
          </div>

          {stats.gestion.map((item) => (
            <div
              key={item.id}
              className="bg-surface-container-lowest p-4 rounded-xl shadow-sm flex flex-col gap-3 hover:shadow-md transition-shadow"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <div className="w-10 h-10 rounded-lg bg-surface-container-low flex items-center justify-center text-secondary font-bold font-display-heading shrink-0">
                    {item.initials}
                  </div>
                  <div>
                    <button
                      type="button"
                      onClick={() => onNavigate('ficha', item.clientId)}
                      className="text-[14px] text-primary font-bold leading-snug hover:text-secondary text-left cursor-pointer"
                    >
                      {item.clientName}
                    </button>
                    <p className="text-[11px] text-on-surface-variant">
                      {item.policySummary} · {item.policyNumber}
                    </p>
                  </div>
                </div>
                <span className="text-[11px] text-on-surface-variant font-semibold whitespace-nowrap">
                  Vence en {item.daysRemaining} días
                </span>
              </div>

              <div className="grid grid-cols-2 gap-3 bg-surface-container-low p-3 rounded-lg">
                <div>
                  <span className="text-[11px] text-on-surface-variant">
                    {item.premiumPeriod}
                  </span>
                  <p className="font-display-heading text-[16px] text-primary font-bold tabular-nums">
                    {formatCLP(item.premium)}{' '}
                    <span className="text-[11px] text-on-surface-variant font-normal">
                      CLP
                    </span>
                  </p>
                </div>
                <div>
                  <span className="text-[11px] text-on-surface-variant">
                    Estado Propuesta
                  </span>
                  <div className="flex items-center gap-1 mt-0.5 text-on-tertiary-container text-[11px] font-semibold">
                    <span className="material-symbols-outlined text-[14px]">
                      check_circle
                    </span>
                    <span>{item.proposalStatus}</span>
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between pt-1 gap-2">
                <div className="flex items-center gap-1.5 text-on-surface-variant text-[11px]">
                  <span className="material-symbols-outlined text-[16px] text-secondary">
                    mark_email_read
                  </span>
                  <span>{item.lastActivity}</span>
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => onNavigate('ficha', item.clientId)}
                    className="px-3 py-1.5 bg-surface-container-low hover:bg-surface-container-high text-primary rounded-lg text-[12px] font-semibold transition-all cursor-pointer whitespace-nowrap"
                  >
                    Ver Póliza
                  </button>
                  <button
                    type="button"
                    onClick={() => onMarkRenewed(item.id)}
                    className="px-3 py-1.5 bg-primary-container text-on-primary hover:bg-primary rounded-lg text-[12px] font-semibold transition-all cursor-pointer whitespace-nowrap"
                  >
                    Confirmar Renovación
                  </button>
                </div>
              </div>
            </div>
          ))}

          <div className="bg-surface-container-lowest p-4 rounded-xl shadow-sm flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-full bg-surface-container flex items-center justify-center text-on-surface-variant shrink-0">
                <span className="material-symbols-outlined text-[18px]">
                  visibility
                </span>
              </div>
              <div>
                <p className="text-[12px] text-on-surface font-semibold">
                  Otras 4 pólizas en etapa preliminar
                </p>
                <p className="text-[11px] text-on-surface-variant">
                  Generación de presupuestos automáticos programada para el lunes
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('clientes')}
              className="text-secondary hover:text-primary text-[12px] font-bold flex items-center gap-0.5 shrink-0 cursor-pointer"
            >
              Ver todas
              <span className="material-symbols-outlined text-[16px]">
                chevron_right
              </span>
            </button>
          </div>
        </div>

        {/* Columna Derecha: Automatizaciones */}
        <div className="xl:col-span-3 flex flex-col gap-4">
          <div className="flex items-center justify-between px-1">
            <div className="flex items-center gap-1.5">
              <span className="material-symbols-outlined text-[20px] text-secondary">
                bolt
              </span>
              <h2 className="font-display-heading text-[18px] font-bold text-primary tracking-tight">
                Automatizaciones
              </h2>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="text-[11px] text-on-surface-variant font-semibold">
                Motor PB-02
              </span>
              <NewBadge />
            </div>
          </div>

          <div className="bg-surface-container-lowest p-4 rounded-xl shadow-sm flex flex-col gap-4">
            <p className="text-[12px] text-on-surface-variant leading-relaxed">
              Los triggers disparan recordatorios con hipervínculo de pago cifrado directo al portal asegurado.
            </p>

            <div className="flex flex-col gap-3.5">
              {expiryRules.map((rule) => (
                <div
                  key={rule.id}
                  className="flex items-start justify-between gap-2"
                >
                  <div className="flex flex-col">
                    <span className="text-[12px] text-on-surface font-semibold">
                      {rule.title}
                    </span>
                    <span className="text-[11px] text-on-surface-variant">
                      {rule.channels.join(' + ')} · {rule.escalationTarget}
                    </span>
                  </div>
                  {currentUser.permissions.canManageRules ? (
                    <button
                      type="button"
                      role="switch"
                      aria-checked={rule.enabled}
                      onClick={() => onToggleExpiryRule(rule.bucket)}
                      className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full transition-colors ${
                        rule.enabled ? 'bg-secondary' : 'bg-surface-container-high'
                      }`}
                    >
                      <span
                        className={`inline-block h-4 w-4 transform rounded-full bg-surface-container-lowest transition-transform mt-0.5 ${
                          rule.enabled ? 'translate-x-4.5' : 'translate-x-0.5'
                        }`}
                      />
                    </button>
                  ) : (
                    <span
                      className={`text-[11px] font-bold shrink-0 ${
                        rule.enabled
                          ? 'text-on-tertiary-container'
                          : 'text-on-surface-variant'
                      }`}
                    >
                      {rule.enabled ? 'Activa' : 'Pausada'}
                    </span>
                  )}
                </div>
              ))}
            </div>

            <div className="pt-3 border-t border-surface-container-high">
              <div className="flex items-center justify-between text-[11px] text-on-surface-variant mb-1.5">
                <span>Efectividad de recordatorios PB-02</span>
                <span className="text-on-surface font-bold font-code-num">
                  {stats.effectiveness}
                </span>
              </div>
              <div className="w-full bg-surface-container-high h-1.5 rounded-full overflow-hidden">
                <div
                  className="bg-secondary-container h-full rounded-full transition-all duration-300"
                  style={{ width: stats.effectiveness }}
                />
              </div>
            </div>

            {currentUser.permissions.canManageRules && (
              <button
                type="button"
                onClick={onOpenThresholdsModal}
                className="w-full flex items-center justify-center gap-1.5 py-2 px-3 bg-surface-container-low hover:bg-surface-container text-primary rounded-lg text-[11px] font-semibold border border-surface-container transition-all cursor-pointer"
              >
                <span className="material-symbols-outlined text-[16px] text-secondary">
                  tune
                </span>
                <span>Configurar Reglas (30, 15 y 7 días)</span>
                <NewBadge />
              </button>
            )}
          </div>

          <div className="bg-primary-container text-on-primary p-4 rounded-xl shadow-sm flex flex-col gap-2.5">
            <div className="flex items-center gap-1.5">
              <span className="material-symbols-outlined text-[18px] text-tertiary-fixed-dim">
                verified
              </span>
              <span className="text-[12px] font-bold uppercase tracking-wider text-tertiary-fixed-dim">
                SLA de Renovación
              </span>
            </div>
            <p className="text-[12px] text-on-primary-container leading-relaxed">
              Tiempo promedio de cierre en Q4:{' '}
              <strong className="text-on-primary">3.2 días hábiles</strong> tras
              el primer contacto preventivo.
            </p>
            <div className="bg-primary/40 p-2.5 rounded-lg flex items-center justify-between mt-1">
              <span className="text-[11px] text-on-primary-container">
                Índice de Retención Anual
              </span>
              <span className="text-[13px] font-bold font-code-num text-tertiary-fixed-dim">
                94.1%
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Tabla Consolidada */}
      <div className="w-full bg-surface-container-lowest rounded-xl shadow-sm overflow-hidden flex flex-col">
        <div className="p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3 border-b border-surface-container-low">
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="font-display-heading text-[18px] font-bold text-primary tracking-tight">
                Registro Completo de Renovaciones · Agrupación por Urgencia
              </h3>
              <NewBadge />
            </div>
            <p className="text-[12px] text-on-surface-variant">
              Auditoría en tiempo real, filtros 7 / 15 / 30 días y asignación de agentes
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1 p-1 bg-surface-container-low rounded-lg">
              {(
                [
                  { id: 'all', label: 'Todas' },
                  { id: '7d', label: '≤ 7 días' },
                  { id: '15d', label: '15 días' },
                  { id: '30d', label: '30 días' },
                ] as const
              ).map((f) => {
                const active = urgencyFilter === f.id;
                return (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setUrgencyFilter(f.id)}
                    className={`px-2.5 py-1 rounded text-[11px] font-semibold whitespace-nowrap cursor-pointer ${
                      active
                        ? 'bg-primary-container text-on-primary'
                        : 'text-on-surface-variant hover:text-on-surface'
                    }`}
                  >
                    {f.label}
                  </button>
                );
              })}
            </div>
            <div className="relative">
              <span className="material-symbols-outlined absolute left-2.5 top-2 text-[18px] text-on-surface-variant">
                search
              </span>
              <input
                type="text"
                value={tableQuery}
                onChange={(e) => setTableQuery(e.target.value)}
                placeholder="Filtrar asegurado o póliza..."
                className="h-9 pl-8 pr-3 bg-surface-container-low rounded-lg text-[12px] text-on-surface placeholder:text-on-surface-variant focus:outline-none"
              />
            </div>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-surface-container-low border-b border-surface-container text-on-surface-variant text-[11px] font-semibold uppercase">
                <th className="py-3 px-4">Asegurado / Razón Social</th>
                <th className="py-3 px-4">Ramo &amp; Póliza</th>
                <th className="py-3 px-4">Vencimiento</th>
                <th className="py-3 px-4">Prima Neta</th>
                <th className="py-3 px-4">Estado Actual</th>
                <th className="py-3 px-4">Asesor Asignado</th>
                <th className="py-3 px-4 text-right">Acción</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-surface-container-low text-[13px] text-on-surface">
              {filteredTableRows.map((row) => (
                <tr
                  key={row.id}
                  className="hover:bg-surface-container-low/60 transition-colors"
                >
                  <td className="py-3.5 px-4 font-semibold text-primary">
                    <button
                      type="button"
                      onClick={() => onNavigate('ficha', row.clientId)}
                      className="hover:text-secondary text-left cursor-pointer"
                    >
                      {row.clientName}
                    </button>
                  </td>
                  <td className="py-3.5 px-4 text-on-surface-variant">
                    {row.ramo} ·{' '}
                    <span className="font-code-num">{row.policyNumber}</span>
                  </td>
                  <td
                    className={`py-3.5 px-4 font-semibold ${
                      row.stage === 'urgente'
                        ? 'text-error'
                        : row.stage === 'renovada'
                        ? 'text-on-tertiary-container'
                        : 'text-on-surface-variant'
                    }`}
                  >
                    {row.dueDateLabel}
                  </td>
                  <td className="py-3.5 px-4 font-bold text-primary font-code-num tabular-nums">
                    {formatCLP(row.premium)} CLP
                  </td>
                  <td className="py-3.5 px-4">
                    <span
                      className={`text-[12px] font-bold ${
                        row.stage === 'urgente'
                          ? 'text-error'
                          : row.stage === 'renovada'
                          ? 'text-on-tertiary-container'
                          : 'text-secondary'
                      }`}
                    >
                      {row.statusBadge}
                    </span>
                  </td>
                  <td className="py-3.5 px-4 text-on-surface-variant">
                    {row.advisor}
                  </td>
                  <td className="py-3.5 px-4 text-right">
                    {row.stage === 'renovada' ? (
                      <button
                        type="button"
                        onClick={() =>
                          onNotify(
                            `Recibo de renovación ${row.policyNumber} (${formatCLP(
                              row.premium
                            )} CLP) verificado.`
                          )
                        }
                        className="text-on-surface-variant hover:text-primary text-[12px] font-semibold cursor-pointer"
                      >
                        Ver Recibo
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => onMarkRenewed(row.id)}
                        className="text-secondary hover:text-primary text-[12px] font-bold cursor-pointer"
                      >
                        Renovar / Gestionar
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
