import React, { useEffect, useMemo, useState } from 'react';
import { CONNECTOR_STATUS_LIST, formatCLP } from '../data/mockData';
import {
  ClientRecord,
  ConnectorOrigin,
  NavScreen,
  RenewalCase,
  TimelineEntry,
  UserProfile,
} from '../types/segurplus';
import {
  formatReadableTimestamp,
  sortTimelineChronologically,
} from '../utils/pb03Normalizer';
import { ClientAvatar } from './ClientAvatar';
import { NewBadge } from './NewBadge';

interface FichaClienteScreenProps {
  client: ClientRecord;
  allClients: ClientRecord[];
  clientRenewals: RenewalCase[];
  currentUser: UserProfile;
  onSelectClient: (clientId: string) => void;
  onNavigate: (screen: NavScreen, clientId?: string) => void;
  onAddInteraction: (clientId: string, entry: TimelineEntry) => void;
  onSyncBaseChannel: (
    clientId: string,
    channel: 'email' | 'whatsapp'
  ) => void;
  onAddDocument: (clientId: string, docName: string) => void;
  onOpenChannelAction: (
    channel: 'WhatsApp' | 'Llamada VoIP' | 'Email' | 'SMS / Push',
    contactName: string,
    clientId?: string
  ) => void;
  onOpenAuditModal: () => void;
  onLogSensitiveAction: (
    action: string,
    detail: string,
    sensitiveEntity: string,
    clientId?: string,
    clientName?: string,
    policyNumber?: string
  ) => void;
  onNotify: (msg: string) => void;
}

export const FichaClienteScreen: React.FC<FichaClienteScreenProps> = ({
  client,
  allClients,
  clientRenewals,
  currentUser,
  onSelectClient,
  onNavigate,
  onAddInteraction,
  onSyncBaseChannel,
  onAddDocument,
  onOpenChannelAction,
  onOpenAuditModal,
  onLogSensitiveAction,
  onNotify,
}) => {
  const [composerTab, setComposerTab] = useState<
    'llamada' | 'whatsapp' | 'email' | 'nota'
  >('llamada');
  const [subject, setSubject] = useState(
    'Seguimiento llamada: Revisión de deducibles póliza Mazda'
  );
  const [outcome, setOutcome] = useState('Interesado / En Análisis');
  const [notes, setNotes] = useState(
    'El cliente mencionó que prefiere mantener el deducible en 5% en Daños Materiales, pero aceptaría reducir la prima si mantenemos auto sustituto por 15 días.'
  );
  const [scheduleFollowUp, setScheduleFollowUp] = useState(true);
  const [channelFilter, setChannelFilter] = useState<
    'all' | TimelineEntry['type']
  >('all');
  const [timelineViewMode, setTimelineViewMode] = useState<
    'detallada' | 'agil'
  >('detallada');
  const [sortOrder, setSortOrder] = useState<'desc' | 'asc'>('desc');
  const [openSchemaId, setOpenSchemaId] = useState<string | null>(null);
  const [playingAudioId, setPlayingAudioId] = useState<string | null>(null);
  const [audioProgress, setAudioProgress] = useState(41);
  const [openTranscriptId, setOpenTranscriptId] = useState<string | null>(null);
  const [showHistorical, setShowHistorical] = useState(false);

  useEffect(() => {
    if (!playingAudioId) return;
    const timer = window.setInterval(() => {
      setAudioProgress((prev) => (prev >= 100 ? 0 : prev + 3));
    }, 600);
    return () => window.clearInterval(timer);
  }, [playingAudioId]);

  const filteredTimeline = useMemo(() => {
    const base =
      channelFilter === 'all'
        ? client.timeline
        : client.timeline.filter((item) => item.type === channelFilter);
    return sortTimelineChronologically(base, sortOrder);
  }, [client.timeline, channelFilter, sortOrder]);

  const latestInteraction = useMemo(
    () => sortTimelineChronologically(client.timeline, 'desc')[0],
    [client.timeline]
  );

  const activeAlerts = useMemo(
    () => clientRenewals.filter((r) => r.stage !== 'renovada'),
    [clientRenewals]
  );

  const primaryPolicy = client.policies[0];
  const secondaryPolicy = client.policies[1];

  const handleSaveInteraction = () => {
    if (!subject.trim() || !notes.trim()) {
      onNotify('Completa el asunto y las notas antes de guardar en la bitácora.');
      return;
    }

    const titleMap = {
      llamada: `Llamada Registrada · ${subject}`,
      whatsapp: `WhatsApp Registrado · ${subject}`,
      email: `Correo Registrado · ${subject}`,
      nota: `Nota Interna · ${subject}`,
    };

    const originMap: Record<TimelineEntry['type'], ConnectorOrigin> = {
      llamada: 'Telefonía VoIP (Validación)',
      whatsapp: 'Chat WhatsApp (Base)',
      email: 'Correo (Base)',
      nota: 'Core Segurplus',
      emision: 'Core Segurplus',
    };

    const nowIso = new Date().toISOString();
    const newEntry: TimelineEntry = {
      id: `tl-${Date.now()}`,
      type: composerTab,
      title: titleMap[composerTab],
      statusTag: outcome,
      meta: `Operador: ${currentUser.name}${
        scheduleFollowUp ? ' · Seguimiento 48h agendado' : ''
      }`,
      timestamp: formatReadableTimestamp(nowIso),
      occurredAt: nowIso,
      summary: subject.trim(),
      agent: currentUser.name,
      traceId: `TRC-${composerTab.toUpperCase()}-${Date.now()
        .toString()
        .slice(-5)}`,
      connectorOrigin: originMap[composerTab],
      body: notes,
    };

    onAddInteraction(client.id, newEntry);
    setSubject('');
    setNotes('');
    onNotify(
      'Interacción normalizada al modelo PB-03 y guardada en orden cronológico.'
    );
  };

  const handleUploadDoc = () => {
    const fileLabel = `Endoso_Actualizado_${client.taxId}_${
      client.documents.length + 1
    }.pdf`;
    onAddDocument(client.id, fileLabel);
    onNotify(`Documento "${fileLabel}" cargado y validado en bóveda.`);
  };

  const handleExportPDF = () => {
    if (!currentUser.permissions.canExportSensitiveData) {
      onNotify('Tu perfil no tiene permiso para exportar datos sensibles.');
      return;
    }
    const summaryText = [
      `SEGURPLUS - FICHA 360 CLIENTE ${client.code}`,
      `Nombre: ${client.name}`,
      `Identificación: ${client.taxId} (${client.entityType})`,
      `Correo: ${client.email} | Teléfono: ${client.phone}`,
      `Prima Anual Total: ${formatCLP(client.annualPremium)} CLP`,
      `Pólizas: ${client.policies
        .map((p) => `${p.name} (${p.policyNumber}) - ${p.insurer}`)
        .join('; ')}`,
    ].join('\n');
    const blob = new Blob([summaryText], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Ficha_${client.name.replace(/\s+/g, '_')}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    onLogSensitiveAction(
      'Exportación de ficha con datos sensibles',
      `Exportación individual de ficha ${client.code} (${client.name}, RUT ${client.taxId}).`,
      `RUT ${client.taxId} · Exportación Ficha`,
      client.id,
      client.name,
      client.policies[0]?.policyNumber
    );
    onNotify(`Ficha de ${client.name} exportada y auditada.`);
  };

  const handleShareFicha = async () => {
    try {
      await navigator.clipboard.writeText(
        `${window.location.origin}/?cliente=${client.id}`
      );
      onNotify('Enlace seguro de ficha copiado al portapapeles.');
    } catch {
      onNotify(`Enlace de ficha listo: segurplus.io/clientes/${client.code}`);
    }
  };

  return (
    <div className="flex flex-col w-full p-4 lg:p-6 gap-5">
      {/* Sub-Header / Breadcrumb Contextual Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => onNavigate('clientes')}
            className="text-[12px] font-semibold text-on-surface-variant hover:text-primary cursor-pointer"
          >
            Cartera Activa
          </button>
          <span className="material-symbols-outlined text-[16px] text-on-surface-variant">
            chevron_right
          </span>
          <span className="text-[12px] font-semibold text-on-surface-variant">
            {client.entityType}
          </span>
          <span className="material-symbols-outlined text-[16px] text-on-surface-variant">
            chevron_right
          </span>
          <span className="text-[12px] text-secondary font-bold">
            Ficha de Cliente {client.code}
          </span>
          <select
            value={client.id}
            onChange={(e) => onSelectClient(e.target.value)}
            aria-label="Cambiar cliente en ficha"
            className="ml-2 bg-surface-container-lowest border border-surface-container px-2.5 py-1 rounded-lg text-[12px] font-semibold text-primary focus:outline-none cursor-pointer"
          >
            {allClients.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name} ({c.code})
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="text-[11px] text-on-surface font-semibold mr-2">
            Sincronizado con Core GNP hace 8 min
          </span>
          <button
            type="button"
            onClick={handleShareFicha}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-surface-container-low text-on-surface text-[12px] font-semibold hover:bg-surface-container-high transition-colors shadow-sm cursor-pointer whitespace-nowrap"
          >
            <span className="material-symbols-outlined text-[18px]">share</span>
            Compartir Ficha
          </button>
          {currentUser.permissions.canExportSensitiveData && (
            <button
              type="button"
              onClick={handleExportPDF}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-surface-container-low text-on-surface text-[12px] font-semibold hover:bg-surface-container-high transition-colors shadow-sm cursor-pointer whitespace-nowrap"
            >
              <span className="material-symbols-outlined text-[18px]">print</span>
              Exportar Ficha
            </button>
          )}
        </div>
      </div>

      {/* PB-01: Top Executive Summary for Calls & Field Sales */}
      <section
        aria-label="Estado de vigencia y alertas recientes del asegurado"
        className="bg-surface-container-lowest rounded-xl p-4 lg:p-5 shadow-sm border border-surface-container flex flex-col gap-4"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="material-symbols-outlined text-[20px] text-secondary">
              verified_user
            </span>
            <h2 className="font-display-heading text-[15px] font-bold text-primary">
              Estado de Vigencia &amp; Alertas para Oferta en Llamada / Terreno
            </h2>
            <NewBadge />
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() =>
                onOpenChannelAction('Llamada VoIP', client.name, client.id)
              }
              className="px-3 py-1.5 rounded-lg bg-primary-container text-on-primary hover:bg-primary text-[11px] font-semibold inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
            >
              <span className="material-symbols-outlined text-[15px]">call</span>
              <span>Llamar ({client.phone})</span>
            </button>
            <button
              type="button"
              onClick={() =>
                onOpenChannelAction('WhatsApp', client.name, client.id)
              }
              className="px-3 py-1.5 rounded-lg bg-surface-container-low hover:bg-surface-container text-primary text-[11px] font-semibold inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
            >
              <span className="material-symbols-outlined text-[15px] text-on-tertiary-container">
                chat
              </span>
              <span>Enviar Oferta WhatsApp</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
          {/* Policy Validity Status Strip */}
          <div className="lg:col-span-7 bg-surface-container-low/75 rounded-xl p-3.5 flex flex-col gap-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-bold uppercase tracking-wider text-on-surface-variant">
                Vigencia de Pólizas ({client.policies.length})
              </span>
              <span className="text-[11px] font-semibold text-primary font-code-num tabular-nums">
                Prima total: {formatCLP(client.annualPremium)} CLP / año
              </span>
            </div>
            <div className="flex flex-col gap-2">
              {client.policies.map((pol) => {
                const isCritical = pol.daysLeft <= 7;
                const isSoon = pol.daysLeft > 7 && pol.daysLeft <= 30;
                const statusLabel = isCritical
                  ? `Crítica · Vence en ${pol.daysLeft}d`
                  : isSoon
                  ? `Por renovar · Vence en ${pol.daysLeft}d`
                  : `Vigente · ${pol.daysLeft}d restantes`;
                const statusClass = isCritical
                  ? 'text-error bg-error-container/45'
                  : isSoon
                  ? 'text-secondary bg-secondary-fixed/55'
                  : 'text-on-tertiary-container bg-tertiary-fixed/40';
                const statusIcon = isCritical
                  ? 'warning'
                  : isSoon
                  ? 'schedule'
                  : 'check_circle';

                return (
                  <div
                    key={pol.id}
                    className="p-2.5 rounded-lg bg-surface-container-lowest border border-surface-container flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-[13px] font-bold text-primary truncate">
                          {pol.name}
                        </span>
                        <span className="font-code-num text-[11px] text-on-surface-variant">
                          {pol.policyNumber}
                        </span>
                      </div>
                      <p className="text-[11px] text-on-surface-variant truncate mt-0.5">
                        {pol.insurer} · {pol.coverageDetail} · Deducible{' '}
                        {pol.deductible}
                      </p>
                    </div>
                    <div className="flex items-center gap-2.5 shrink-0">
                      <span className="font-code-num text-[12px] font-bold text-primary tabular-nums whitespace-nowrap">
                        {formatCLP(pol.annualPremium)}
                      </span>
                      <span
                        className={`inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-bold whitespace-nowrap ${statusClass}`}
                      >
                        <span className="material-symbols-outlined text-[14px]">
                          {statusIcon}
                        </span>
                        <span>{statusLabel}</span>
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Alerts & Latest Interaction Indicator */}
          <div className="lg:col-span-5 bg-surface-container-low/75 rounded-xl p-3.5 flex flex-col justify-between gap-3">
            <div className="flex flex-col gap-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-bold uppercase tracking-wider text-on-surface-variant">
                  Alertas &amp; Última Interacción
                </span>
                <span
                  className={`inline-flex items-center gap-1 text-[11px] font-bold whitespace-nowrap ${
                    activeAlerts.length > 0
                      ? 'text-error'
                      : 'text-on-tertiary-container'
                  }`}
                >
                  <span className="material-symbols-outlined text-[15px]">
                    {activeAlerts.length > 0
                      ? 'notifications_active'
                      : 'verified'}
                  </span>
                  <span>
                    {activeAlerts.length > 0
                      ? `${activeAlerts.length} alerta(s) de renovación`
                      : 'Sin alertas críticas'}
                  </span>
                </span>
              </div>

              {activeAlerts.length > 0 && (
                <div className="p-2.5 rounded-lg bg-error-container/30 border border-error/20 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-[12px] font-bold text-error truncate">
                      {activeAlerts[0].policySummary} ·{' '}
                      {activeAlerts[0].statusBadge}
                    </p>
                    <p className="text-[11px] text-on-surface-variant truncate">
                      Vence en {activeAlerts[0].daysRemaining}d · Canal:{' '}
                      {activeAlerts[0].preferredChannel}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onNavigate('renovaciones')}
                    className="text-[11px] font-bold text-primary hover:underline whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Gestionar
                  </button>
                </div>
              )}

              {latestInteraction && (
                <div className="p-2.5 rounded-lg bg-surface-container-lowest border border-surface-container flex flex-col gap-1">
                  <div className="flex items-center justify-between gap-2 text-[11px]">
                    <span className="font-bold text-secondary">
                      Última interacción · {latestInteraction.connectorOrigin}
                    </span>
                    <span className="font-code-num text-on-surface-variant tabular-nums whitespace-nowrap">
                      {latestInteraction.timestamp}
                    </span>
                  </div>
                  <p className="text-[12px] font-semibold text-primary line-clamp-1">
                    {latestInteraction.summary || latestInteraction.title}
                  </p>
                  <p className="text-[11px] text-on-surface-variant">
                    Agente: {latestInteraction.agent} · {latestInteraction.statusTag}
                  </p>
                </div>
              )}
            </div>

            <div className="flex items-center justify-between text-[11px] pt-1 border-t border-surface-container">
              <span className="text-on-surface-variant">
                Consulta registrada para {currentUser.name}
              </span>
              <a
                href="#historial-unificado"
                className="font-bold text-secondary hover:underline whitespace-nowrap"
              >
                Ver historial completo ({client.timeline.length})
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* 2-Column Master Layout */}
      <div className="grid grid-cols-12 gap-6 items-start">
        {/* LEFT COLUMN */}
        <div className="col-span-12 xl:col-span-5 flex flex-col gap-5">
          {/* Card: Client Profile & Core Telemetry */}
          <div className="bg-surface-container-lowest rounded-xl p-6 shadow-sm flex flex-col gap-4">
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-4">
                <div className="relative">
                  <ClientAvatar client={client} size="lg" rounded="xl" />
                  <span className="absolute -bottom-1 -right-1 w-5 h-5 rounded-full bg-primary-container text-tertiary-fixed flex items-center justify-center shadow-sm">
                    <span className="material-symbols-outlined material-symbols-filled text-[12px]">
                      verified
                    </span>
                  </span>
                </div>
                <div>
                  <h1 className="font-display-heading text-[20px] text-on-surface font-bold leading-tight">
                    {client.name}
                  </h1>
                  <p className="text-[13px] text-on-surface-variant flex items-center gap-1 mt-1">
                    <span className="material-symbols-outlined text-[14px]">
                      badge
                    </span>
                    ID:{' '}
                    <span className="font-code-num text-on-surface font-semibold">
                      {client.taxId}
                    </span>{' '}
                    · {client.code}
                  </p>
                </div>
              </div>
              <span className="text-[11px] font-semibold text-on-surface-variant whitespace-nowrap">
                {client.tenureLabel}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-3 text-[12px] font-semibold pt-1">
              <span className="text-secondary">{client.statusLabel}</span>
              <span aria-hidden="true" className="text-outline-variant">
                ·
              </span>
              <span className="text-on-tertiary-container">
                Riesgo Bajo (Score {client.score})
              </span>
              <span aria-hidden="true" className="text-outline-variant">
                ·
              </span>
              <span className="text-on-surface-variant">
                {client.policies.length} Pólizas Activas
              </span>
            </div>

            {/* Key Financial Telemetry Strip */}
            <div className="grid grid-cols-3 gap-2 p-2 bg-surface-container-low rounded-lg">
              <div className="flex flex-col p-2.5 bg-surface-container-lowest rounded-md">
                <span className="text-[11px] text-on-surface-variant">
                  LTV Acumulado
                </span>
                <span className="font-display-heading text-on-surface font-bold mt-0.5 text-[15px] tabular-nums whitespace-nowrap">
                  {formatCLP(client.ltvTotal)}{' '}
                  <span className="text-[10px] text-on-surface-variant font-normal">
                    CLP
                  </span>
                </span>
              </div>
              <div className="flex flex-col p-2.5 bg-surface-container-lowest rounded-md">
                <span className="text-[11px] text-on-surface-variant">
                  Prima Anual Total
                </span>
                <span className="font-display-heading text-on-surface font-bold mt-0.5 text-[15px] tabular-nums whitespace-nowrap">
                  {formatCLP(client.annualPremium)}{' '}
                  <span className="text-[10px] text-on-surface-variant font-normal">
                    CLP
                  </span>
                </span>
              </div>
              <div className="flex flex-col p-2.5 bg-surface-container-lowest rounded-md">
                <span className="text-[11px] text-on-surface-variant">
                  Siniestralidad Hist.
                </span>
                <span className="font-display-heading text-[18px] text-on-tertiary-container font-bold mt-0.5 tabular-nums">
                  {client.claimsRate}
                </span>
              </div>
            </div>

            {/* Contact Details */}
            <div className="space-y-2 pt-1 text-on-surface-variant text-[13px]">
              <div className="flex items-center justify-between gap-2">
                <span className="flex items-center gap-2 truncate">
                  <span className="material-symbols-outlined text-[16px] text-secondary">
                    mail
                  </span>
                  {client.email}
                </span>
                <span className="text-[11px] text-on-tertiary-container font-semibold shrink-0">
                  Verificado
                </span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="flex items-center gap-2">
                  <span className="material-symbols-outlined text-[16px] text-secondary">
                    phone_iphone
                  </span>
                  {client.phone}
                </span>
                <span className="text-[11px] text-secondary font-semibold shrink-0">
                  {client.scheduleHint || 'Horario: 9-18 hrs'}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-[16px] text-secondary">
                  home_pin
                </span>
                <span>{client.address}</span>
              </div>
            </div>
          </div>

          {/* Hub Multicanal Directo */}
          <div className="bg-surface-container-lowest rounded-xl p-6 shadow-sm flex flex-col gap-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 rounded-md bg-secondary/15 flex items-center justify-center text-secondary">
                  <span className="material-symbols-outlined text-[18px]">
                    hub
                  </span>
                </div>
                <h2 className="text-[13px] text-on-surface font-bold uppercase tracking-wider">
                  Hub Multicanal Directo
                </h2>
              </div>
              <span className="text-[11px] font-semibold text-on-tertiary-container">
                Respuesta: 94% Óptima
              </span>
            </div>
            <p className="text-[13px] text-on-surface-variant">
              Inicia acciones directas sin salir de la plataforma con trazabilidad automática a la bitácora:
            </p>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() =>
                  onOpenChannelAction('WhatsApp', client.name, client.id)
                }
                className="group flex flex-col p-3 rounded-xl bg-surface-container-low hover:bg-surface-container-high transition-all text-left shadow-xs cursor-pointer"
              >
                <div className="flex items-center justify-between w-full mb-1">
                  <div className="w-8 h-8 rounded-lg bg-surface-container-lowest flex items-center justify-center text-on-tertiary-container shadow-xs group-hover:scale-105 transition-transform">
                    <span className="material-symbols-outlined text-[20px]">
                      chat
                    </span>
                  </div>
                  <span className="text-[11px] text-on-tertiary-container font-semibold">
                    Plantillas (4)
                  </span>
                </div>
                <span className="text-[14px] text-on-surface font-bold">
                  WhatsApp Directo
                </span>
                <span className="text-[11px] text-on-surface-variant mt-0.5">
                  Disparar plantilla de renovación
                </span>
              </button>

              <button
                type="button"
                onClick={() =>
                  onOpenChannelAction('Llamada VoIP', client.name, client.id)
                }
                className="group flex flex-col p-3 rounded-xl bg-surface-container-low hover:bg-surface-container-high transition-all text-left shadow-xs cursor-pointer"
              >
                <div className="flex items-center justify-between w-full mb-1">
                  <div className="w-8 h-8 rounded-lg bg-surface-container-lowest flex items-center justify-center text-secondary shadow-xs group-hover:scale-105 transition-transform">
                    <span className="material-symbols-outlined text-[20px]">
                      call
                    </span>
                  </div>
                  <span className="text-[11px] text-secondary font-semibold">
                    VoIP Cloud
                  </span>
                </div>
                <span className="text-[14px] text-on-surface font-bold">
                  Llamada Segura
                </span>
                <span className="text-[11px] text-on-surface-variant mt-0.5">
                  Con grabación y transcripción
                </span>
              </button>

              <button
                type="button"
                onClick={() =>
                  onOpenChannelAction('Email', client.name, client.id)
                }
                className="group flex flex-col p-3 rounded-xl bg-surface-container-low hover:bg-surface-container-high transition-all text-left shadow-xs cursor-pointer"
              >
                <div className="flex items-center justify-between w-full mb-1">
                  <div className="w-8 h-8 rounded-lg bg-surface-container-lowest flex items-center justify-center text-on-surface shadow-xs group-hover:scale-105 transition-transform">
                    <span className="material-symbols-outlined text-[20px]">
                      forward_to_inbox
                    </span>
                  </div>
                  <span className="text-[11px] text-on-surface-variant font-semibold">
                    Cotizador
                  </span>
                </div>
                <span className="text-[14px] text-on-surface font-bold">
                  Email Formal
                </span>
                <span className="text-[11px] text-on-surface-variant mt-0.5">
                  Comparativa 3 aseguradoras
                </span>
              </button>

              <button
                type="button"
                onClick={() =>
                  onOpenChannelAction('SMS / Push', client.name, client.id)
                }
                className="group flex flex-col p-3 rounded-xl bg-surface-container-low hover:bg-surface-container-high transition-all text-left shadow-xs cursor-pointer"
              >
                <div className="flex items-center justify-between w-full mb-1">
                  <div className="w-8 h-8 rounded-lg bg-surface-container-lowest flex items-center justify-center text-on-surface shadow-xs group-hover:scale-105 transition-transform">
                    <span className="material-symbols-outlined text-[20px]">
                      notifications_active
                    </span>
                  </div>
                  <span className="text-[11px] text-on-surface-variant font-semibold">
                    In-App + SMS
                  </span>
                </div>
                <span className="text-[14px] text-on-surface font-bold">
                  Aviso Push / SMS
                </span>
                <span className="text-[11px] text-on-surface-variant mt-0.5">
                  Recordatorio de vencimiento
                </span>
              </button>
            </div>
          </div>

          {/* Primary Policy Card */}
          {primaryPolicy && (
            <div className="bg-surface-container-lowest rounded-xl p-6 shadow-sm flex flex-col gap-4">
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-3">
                  <div
                    className={`w-10 h-10 rounded-lg flex items-center justify-center ${
                      primaryPolicy.isUrgent
                        ? 'bg-error-container text-on-error-container'
                        : 'bg-surface-container text-secondary'
                    }`}
                  >
                    <span className="material-symbols-outlined text-[22px]">
                      directions_car
                    </span>
                  </div>
                  <div>
                    <h3 className="font-display-heading text-[16px] text-on-surface font-bold leading-tight">
                      {primaryPolicy.name}
                    </h3>
                    <span className="text-[12px] text-on-surface-variant">
                      {primaryPolicy.insurer} · {primaryPolicy.coverageDetail}
                    </span>
                  </div>
                </div>
                <span
                  className={`text-[11px] font-bold whitespace-nowrap ${
                    primaryPolicy.isUrgent ? 'text-error' : 'text-secondary'
                  }`}
                >
                  Vence en {primaryPolicy.daysLeft} días
                </span>
              </div>

              <div className="grid grid-cols-2 gap-3 p-3 bg-surface-container-low rounded-lg text-[13px]">
                <div>
                  <span className="text-[11px] text-on-surface-variant block">
                    No. de Póliza
                  </span>
                  <span className="font-code-num text-on-surface font-bold">
                    {primaryPolicy.policyNumber}
                  </span>
                </div>
                <div>
                  <span className="text-[11px] text-on-surface-variant block">
                    Prima Neta Anual
                  </span>
                  <span className="font-code-num text-on-surface font-bold tabular-nums">
                    {formatCLP(primaryPolicy.annualPremium)} CLP
                  </span>
                </div>
                <div>
                  <span className="text-[11px] text-on-surface-variant block">
                    Fin de Vigencia
                  </span>
                  <span className="font-code-num text-error font-semibold">
                    {primaryPolicy.endDate}
                  </span>
                </div>
                <div>
                  <span className="text-[11px] text-on-surface-variant block">
                    Deducibles
                  </span>
                  <span className="font-code-num text-on-surface font-semibold">
                    {primaryPolicy.deductible}
                  </span>
                </div>
              </div>

              <div className="flex flex-col gap-1.5">
                <div className="flex justify-between text-[11px]">
                  <span className="text-on-surface-variant">
                    Consumo del Periodo Anual
                  </span>
                  <span className="text-error font-bold tabular-nums">
                    {primaryPolicy.progressPct || 94.2}% transcurrido
                  </span>
                </div>
                <div className="w-full h-2.5 bg-surface-container rounded-full overflow-hidden flex">
                  <div
                    className="h-full bg-error rounded-full"
                    style={{ width: `${primaryPolicy.progressPct || 94}%` }}
                  />
                </div>
              </div>

              <div className="flex items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => onNavigate('renovaciones')}
                  className="flex-1 flex items-center justify-center gap-2 h-10 px-4 rounded-lg bg-primary-container text-on-primary text-[12px] font-semibold hover:bg-primary transition-all shadow-sm cursor-pointer"
                >
                  <span className="material-symbols-outlined text-[18px]">
                    autorenew
                  </span>
                  Gestionar Renovación
                </button>
                <button
                  type="button"
                  onClick={() =>
                    onNotify(
                      `Carátula ${primaryPolicy.policyNumber} descargada en PDF.`
                    )
                  }
                  title="Descargar carátula de póliza"
                  className="flex items-center justify-center h-10 px-3 rounded-lg bg-surface-container-low text-on-surface hover:bg-surface-container-high transition-colors shadow-sm cursor-pointer"
                >
                  <span className="material-symbols-outlined text-[20px]">
                    download
                  </span>
                </button>
              </div>
            </div>
          )}

          {/* Secondary Policy Card */}
          {secondaryPolicy && (
            <div className="bg-surface-container-lowest rounded-xl p-5 shadow-sm flex flex-col gap-2">
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-lg bg-surface-container text-secondary flex items-center justify-center">
                    <span className="material-symbols-outlined text-[20px]">
                      health_and_safety
                    </span>
                  </div>
                  <div>
                    <h4 className="text-[14px] text-on-surface font-bold">
                      {secondaryPolicy.name}
                    </h4>
                    <span className="text-[12px] text-on-surface-variant">
                      {secondaryPolicy.insurer} · {secondaryPolicy.policyNumber}
                    </span>
                  </div>
                </div>
                <span className="text-[11px] text-on-tertiary-container font-semibold whitespace-nowrap">
                  Vigente ({secondaryPolicy.daysLeft} días)
                </span>
              </div>
              <div className="flex items-center justify-between pt-1 text-[12px] text-on-surface-variant">
                <span>
                  Prima:{' '}
                  <strong className="text-on-surface font-code-num">
                    {formatCLP(secondaryPolicy.annualPremium)} CLP
                  </strong>
                </span>
                {secondaryPolicy.sumInsured && (
                  <span>
                    Suma:{' '}
                    <strong className="text-on-surface">
                      {secondaryPolicy.sumInsured}
                    </strong>
                  </span>
                )}
                <button
                  type="button"
                  onClick={() =>
                    onNotify(
                      `${secondaryPolicy.name} (${secondaryPolicy.policyNumber}): Vigente hasta ${secondaryPolicy.endDate}.`
                    )
                  }
                  className="text-secondary text-[12px] font-bold hover:underline flex items-center gap-0.5 cursor-pointer"
                >
                  Ver detalle
                  <span className="material-symbols-outlined text-[14px]">
                    chevron_right
                  </span>
                </button>
              </div>
            </div>
          )}

          {/* Documentos & Cumplimiento */}
          <div className="bg-surface-container-lowest rounded-xl p-6 shadow-sm flex flex-col gap-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-secondary text-[20px]">
                  folder_open
                </span>
                <h3 className="text-[14px] text-on-surface font-bold">
                  Documentos &amp; Cumplimiento
                </h3>
              </div>
              <button
                type="button"
                onClick={handleUploadDoc}
                className="text-[12px] text-secondary font-bold hover:underline flex items-center gap-1 cursor-pointer"
              >
                <span className="material-symbols-outlined text-[15px]">
                  upload_file
                </span>
                Subir
              </button>
            </div>

            <div className="space-y-2">
              {client.documents.map((doc) => (
                <div
                  key={doc.id}
                  className="flex items-center justify-between p-2.5 rounded-lg bg-surface-container-low hover:bg-surface-container transition-colors"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span
                      className={`material-symbols-outlined text-[20px] ${doc.iconColorClass}`}
                    >
                      {doc.icon}
                    </span>
                    <div className="truncate">
                      <span className="text-[12px] font-semibold text-on-surface block truncate">
                        {doc.name}
                      </span>
                      <span className="text-[11px] text-on-surface-variant">
                        {doc.meta}
                      </span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      onNotify(`Descargando "${doc.name}" desde bóveda cifrada.`)
                    }
                    className="p-1 text-on-surface-variant hover:text-on-surface cursor-pointer"
                    title="Descargar documento"
                  >
                    <span className="material-symbols-outlined text-[18px]">
                      download
                    </span>
                  </button>
                </div>
              ))}
            </div>

            <div className="pt-2">
              <div className="flex items-center justify-between mb-2">
                <span className="text-[11px] uppercase tracking-wider text-on-surface-variant font-bold">
                  Historial de Siniestros
                </span>
                <span className="text-[11px] text-on-tertiary-container font-semibold">
                  Sin siniestros activos
                </span>
              </div>
              <div className="p-3 bg-surface-container-low rounded-lg flex items-center gap-3">
                <span className="material-symbols-outlined text-on-tertiary-container text-[24px]">
                  verified
                </span>
                <div>
                  <p className="text-[12px] text-on-surface font-semibold">
                    Historial Impecable en 36 Meses
                  </p>
                  <p className="text-[12px] text-on-surface-variant">
                    Aplica para bono de no siniestralidad del 15% en GNP y Quálitas.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN */}
        <div className="col-span-12 xl:col-span-7 flex flex-col gap-5">
          {/* Interactive Composer Card: Registrar Nueva Interacción */}
          <div className="bg-surface-container-lowest rounded-xl p-6 shadow-sm flex flex-col gap-4">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-primary-container text-on-primary flex items-center justify-center">
                  <span className="material-symbols-outlined text-[18px]">
                    edit_note
                  </span>
                </div>
                <div>
                  <h2 className="font-display-heading text-[18px] text-on-surface font-bold leading-tight">
                    Registrar Nueva Interacción
                  </h2>
                  <p className="text-[12px] text-on-surface-variant">
                    Agrega minutas de llamadas, notas confidenciales o despachos
                  </p>
                </div>
              </div>
              <span className="text-[11px] text-on-surface-variant font-medium">
                Operador: {currentUser.name}
              </span>
            </div>

            {/* Channel Selector Tabs */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 p-1 bg-surface-container-low rounded-xl">
              {(
                [
                  { id: 'llamada', label: 'Llamada', icon: 'phone' },
                  { id: 'whatsapp', label: 'WhatsApp', icon: 'chat' },
                  { id: 'email', label: 'Email', icon: 'mail' },
                  { id: 'nota', label: 'Nota Interna', icon: 'lock' },
                ] as const
              ).map((t) => {
                const active = composerTab === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setComposerTab(t.id)}
                    className={`flex items-center justify-center gap-2 py-2 px-3 rounded-lg text-[12px] transition-all whitespace-nowrap cursor-pointer ${
                      active
                        ? 'bg-surface-container-lowest text-primary font-bold shadow-xs'
                        : 'text-on-surface-variant hover:text-on-surface font-medium'
                    }`}
                  >
                    <span className="material-symbols-outlined text-[18px] text-secondary">
                      {t.icon}
                    </span>
                    <span>{t.label}</span>
                  </button>
                );
              })}
            </div>

            <div className="flex flex-col gap-3">
              <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
                <div className="md:col-span-8">
                  <label className="block text-[11px] text-on-surface-variant font-semibold mb-1">
                    Asunto / Objetivo de la Gestión
                  </label>
                  <input
                    type="text"
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                    placeholder="Ej. Solicitud de descuento adicional o comparativo con Quálitas..."
                    className="w-full h-10 px-3 rounded-lg bg-surface-container-low text-[13px] text-on-surface focus:outline-none focus:ring-2 focus:ring-secondary/40"
                  />
                </div>
                <div className="md:col-span-4">
                  <label className="block text-[11px] text-on-surface-variant font-semibold mb-1">
                    Resultado de Contacto
                  </label>
                  <select
                    value={outcome}
                    onChange={(e) => setOutcome(e.target.value)}
                    className="w-full h-10 px-3 rounded-lg bg-surface-container-low text-[13px] text-on-surface focus:outline-none focus:ring-2 focus:ring-secondary/40 cursor-pointer"
                  >
                    <option>Interesado / En Análisis</option>
                    <option>Renovación Confirmada</option>
                    <option>Solicita Cambio de Cobertura</option>
                    <option>No Responde / Reintentar</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-[11px] text-on-surface-variant font-semibold mb-1">
                  Notas Detalladas &amp; Acuerdos
                </label>
                <textarea
                  rows={3}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Escribe los detalles específicos de la conversación, objeciones del cliente, compromisos acordados..."
                  className="w-full p-3 rounded-lg bg-surface-container-low text-[13px] text-on-surface placeholder:text-on-surface-variant focus:outline-none focus:ring-2 focus:ring-secondary/40 resize-none"
                />
              </div>

              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
                <div className="flex flex-wrap items-center gap-4">
                  <div className="flex items-center gap-1.5 text-on-surface-variant text-[11px]">
                    <span className="material-symbols-outlined text-[16px]">
                      event
                    </span>
                    <span>Hoy, 27 Septiembre 2024 · 14:32</span>
                  </div>
                  <label className="flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={scheduleFollowUp}
                      onChange={(e) => setScheduleFollowUp(e.target.checked)}
                      className="rounded text-secondary focus:ring-0"
                    />
                    <span className="text-[11px] text-on-surface font-medium">
                      Agendar tarea de seguimiento (48 hrs)
                    </span>
                  </label>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setSubject('');
                      setNotes('');
                    }}
                    className="px-3 py-2 rounded-lg bg-surface-container text-on-surface-variant hover:text-on-surface text-[12px] font-semibold cursor-pointer"
                  >
                    Descartar
                  </button>
                  <button
                    type="button"
                    onClick={handleSaveInteraction}
                    className="flex items-center gap-1.5 px-4 py-2 rounded-lg bg-primary-container text-on-primary text-[12px] font-bold hover:bg-primary transition-all shadow-sm cursor-pointer whitespace-nowrap"
                  >
                    <span className="material-symbols-outlined text-[18px]">
                      save
                    </span>
                    Guardar en Bitácora
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Bitácora Cronológica Unificada (PB-03) */}
          <div
            id="historial-unificado"
            className="bg-surface-container-lowest rounded-xl p-6 shadow-sm flex flex-col gap-5"
          >
            <div className="flex flex-col gap-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <h2 className="font-display-heading text-[18px] text-on-surface font-bold">
                      Historial Cronológico Unificado
                    </h2>
                    <NewBadge />
                    <span className="text-[11px] font-semibold text-secondary">
                      · Modelo Común PB-03
                    </span>
                  </div>
                  <p className="text-[12px] text-on-surface-variant">
                    Canales base activos (Correo y Chat WhatsApp) normalizados por canal, fecha/hora, resumen, agente y trazabilidad
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {/* Agile vs Detailed View Toggle */}
                  <div className="flex items-center gap-1 p-1 bg-surface-container-low rounded-lg">
                    <button
                      type="button"
                      onClick={() => setTimelineViewMode('agil')}
                      className={`px-2.5 py-1 rounded text-[11px] font-semibold whitespace-nowrap cursor-pointer inline-flex items-center gap-1 ${
                        timelineViewMode === 'agil'
                          ? 'bg-primary-container text-on-primary'
                          : 'text-on-surface-variant hover:text-on-surface'
                      }`}
                    >
                      <span>Vista Ágil</span>
                      <NewBadge />
                    </button>
                    <button
                      type="button"
                      onClick={() => setTimelineViewMode('detallada')}
                      className={`px-2.5 py-1 rounded text-[11px] font-semibold whitespace-nowrap cursor-pointer ${
                        timelineViewMode === 'detallada'
                          ? 'bg-primary-container text-on-primary'
                          : 'text-on-surface-variant hover:text-on-surface'
                      }`}
                    >
                      Vista Detallada
                    </button>
                  </div>

                  {/* Strict Chronological Order Toggle */}
                  <button
                    type="button"
                    onClick={() =>
                      setSortOrder((prev) => (prev === 'desc' ? 'asc' : 'desc'))
                    }
                    className="px-2.5 py-1.5 rounded-lg bg-surface-container-low hover:bg-surface-container text-[11px] font-semibold text-primary flex items-center gap-1 whitespace-nowrap cursor-pointer"
                  >
                    <span className="material-symbols-outlined text-[15px] text-secondary">
                      swap_vert
                    </span>
                    {sortOrder === 'desc' ? 'Más recientes' : 'Cronológico ↑'}
                  </button>

                  <select
                    value={channelFilter}
                    onChange={(e) =>
                      setChannelFilter(
                        e.target.value as 'all' | TimelineEntry['type']
                      )
                    }
                    aria-label="Filtrar canal en bitácora"
                    className="px-2.5 py-1.5 rounded-lg bg-surface-container-low text-on-surface text-[11px] font-semibold focus:outline-none cursor-pointer"
                  >
                    <option value="all">Todos los Canales</option>
                    <option value="email">Correo (Base PB-03)</option>
                    <option value="whatsapp">Chat / WhatsApp (Base)</option>
                    <option value="llamada">Telefonía VoIP</option>
                    <option value="nota">Notas Internas</option>
                  </select>
                </div>
              </div>

              {/* PB-03 Connectors Readiness & Base Channel Sync Bar */}
              <div className="p-3 rounded-xl bg-surface-container-low/75 border border-surface-container flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px]">
                  {CONNECTOR_STATUS_LIST.map((conn) => (
                    <span
                      key={conn.id}
                      title={conn.detail}
                      className="flex items-center gap-1.5"
                    >
                      <span
                        className={`font-semibold ${
                          conn.operational
                            ? 'text-on-tertiary-container'
                            : 'text-on-surface-variant'
                        }`}
                      >
                        {conn.operational ? '●' : '○'} {conn.name.replace('Conector ', '')}
                      </span>
                      <span className="text-on-surface-variant">
                        ({conn.operational ? 'Operativo' : 'Validación Ciclo 3'})
                      </span>
                    </span>
                  ))}
                </div>
                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => onSyncBaseChannel(client.id, 'email')}
                    className="px-2.5 py-1.5 rounded-lg bg-surface-container-lowest hover:bg-surface-container text-[11px] font-semibold text-primary border border-surface-container flex items-center gap-1 whitespace-nowrap cursor-pointer"
                  >
                    <span className="material-symbols-outlined text-[14px] text-secondary">
                      sync
                    </span>
                    Ingestar Correo
                  </button>
                  <button
                    type="button"
                    onClick={() => onSyncBaseChannel(client.id, 'whatsapp')}
                    className="px-2.5 py-1.5 rounded-lg bg-surface-container-lowest hover:bg-surface-container text-[11px] font-semibold text-primary border border-surface-container flex items-center gap-1 whitespace-nowrap cursor-pointer"
                  >
                    <span className="material-symbols-outlined text-[14px] text-on-tertiary-container">
                      sync
                    </span>
                    Ingestar Chat
                  </button>
                    {currentUser.permissions.canViewAuditLogs && (
                      <button
                        type="button"
                        onClick={onOpenAuditModal}
                        className="inline-flex items-center gap-1 text-[11px] font-semibold text-secondary hover:underline whitespace-nowrap cursor-pointer"
                      >
                        <span>Esquema PB-03</span>
                        <NewBadge />
                      </button>
                    )}
                </div>
              </div>
            </div>

            {timelineViewMode === 'agil' ? (
              <div className="overflow-x-auto rounded-xl border border-surface-container">
                <table className="w-full text-left border-collapse text-[12px]">
                  <thead>
                    <tr className="bg-surface-container-low text-on-surface-variant text-[10px] font-semibold uppercase tracking-wider">
                      <th className="py-2.5 px-3">Fecha / Hora</th>
                      <th className="py-2.5 px-3">Canal</th>
                      <th className="py-2.5 px-3">Resumen Unificado</th>
                      <th className="py-2.5 px-3">Agente</th>
                      <th className="py-2.5 px-3 text-right">Trazabilidad</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-surface-container-low">
                    {filteredTimeline.map((item) => (
                      <tr
                        key={item.id}
                        className="hover:bg-surface-container-low/50 transition-colors"
                      >
                        <td className="py-2.5 px-3 font-code-num text-[11px] text-on-surface-variant whitespace-nowrap tabular-nums">
                          {item.timestamp}
                        </td>
                        <td className="py-2.5 px-3 font-semibold text-secondary whitespace-nowrap">
                          {item.connectorOrigin}
                        </td>
                        <td className="py-2.5 px-3 text-on-surface">
                          <span className="font-semibold block">
                            {item.summary || item.title}
                          </span>
                          <span className="text-[11px] text-on-surface-variant">
                            {item.statusTag}
                          </span>
                        </td>
                        <td className="py-2.5 px-3 text-on-surface-variant whitespace-nowrap">
                          {item.agent}
                        </td>
                        <td className="py-2.5 px-3 text-right font-code-num text-[11px] text-primary whitespace-nowrap">
                          {item.traceId}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
            <div className="relative pl-6 space-y-6 before:absolute before:left-[11px] before:top-2 before:bottom-2 before:w-[2px] before:bg-surface-container-high">
              {filteredTimeline.map((item) => {
                const iconMap: Record<TimelineEntry['type'], string> = {
                  llamada: 'call',
                  whatsapp: 'chat',
                  email: 'email',
                  nota: 'lock',
                  emision: 'verified_user',
                };
                const isPlaying = playingAudioId === item.id;
                const showTranscript = openTranscriptId === item.id;
                const showSchema = openSchemaId === item.id;

                return (
                  <div
                    key={item.id}
                    className="relative flex flex-col gap-2.5"
                  >
                    <div className="absolute -left-[35px] top-0 w-8 h-8 rounded-full bg-secondary-fixed text-on-secondary-fixed flex items-center justify-center shadow-xs">
                      <span className="material-symbols-outlined text-[18px]">
                        {iconMap[item.type]}
                      </span>
                    </div>

                    <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-1">
                      <div>
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-[14px] text-on-surface font-bold">
                            {item.title}
                          </span>
                          <span className="text-[11px] text-secondary font-semibold">
                            · {item.statusTag}
                          </span>
                        </div>
                        <p className="text-[11px] text-on-surface-variant mt-0.5">
                          {item.connectorOrigin} · Agente: {item.agent} ·{' '}
                          <span className="font-code-num text-primary">
                            {item.traceId}
                          </span>
                        </p>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <span className="text-[11px] text-on-surface-variant font-code-num font-medium tabular-nums">
                          {item.timestamp}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            setOpenSchemaId(showSchema ? null : item.id)
                          }
                          className="text-[10px] font-code-num text-secondary hover:underline cursor-pointer"
                        >
                          {showSchema ? 'Ocultar esquema' : 'PB-03 JSON'}
                        </button>
                      </div>
                    </div>

                    {showSchema && (
                      <pre className="p-3 rounded-lg bg-primary text-on-primary font-code-num text-[11px] overflow-x-auto">
                        {JSON.stringify(
                          {
                            canal: item.connectorOrigin,
                            fechaHoraIso: item.occurredAt,
                            resumen: item.summary,
                            agente: item.agent,
                            trazabilidadId: item.traceId,
                          },
                          null,
                          2
                        )}
                      </pre>
                    )}

                    <div className="p-4 rounded-xl bg-surface-container-low flex flex-col gap-3">
                      <p className="text-[13px] text-on-surface leading-relaxed">
                        {item.body}
                      </p>

                      {item.audioFile && (
                        <div className="flex flex-col gap-2">
                          <div className="p-3 rounded-lg bg-surface-container-lowest flex items-center gap-3 shadow-xs">
                            <button
                              type="button"
                              onClick={() =>
                                setPlayingAudioId(isPlaying ? null : item.id)
                              }
                              className="w-10 h-10 rounded-full bg-primary-container text-on-primary flex items-center justify-center hover:bg-primary transition-all shrink-0 cursor-pointer"
                            >
                              <span className="material-symbols-outlined material-symbols-filled text-[20px]">
                                {isPlaying ? 'pause' : 'play_arrow'}
                              </span>
                            </button>
                            <div className="flex-1 flex flex-col gap-1 min-w-0">
                              <div className="flex items-center justify-between text-[11px]">
                                <span className="font-code-num text-on-surface font-semibold truncate">
                                  {item.audioFile.filename}
                                </span>
                                <span className="font-code-num text-on-surface-variant shrink-0 ml-2">
                                  {isPlaying
                                    ? `Reproduciendo (${audioProgress}%)`
                                    : `01:42 / ${item.audioFile.duration}`}
                                </span>
                              </div>
                              <div className="w-full h-2 bg-surface-container rounded-full overflow-hidden">
                                <div
                                  className="h-full bg-secondary rounded-full transition-all duration-300"
                                  style={{ width: `${audioProgress}%` }}
                                />
                              </div>
                            </div>
                            <div className="flex items-center gap-1 shrink-0">
                              <button
                                type="button"
                                onClick={() =>
                                  onNotify(
                                    `Descargando audio ${item.audioFile?.filename}`
                                  )
                                }
                                title="Descargar audio"
                                className="p-2 rounded-lg text-on-surface-variant hover:text-on-surface hover:bg-surface-container cursor-pointer"
                              >
                                <span className="material-symbols-outlined text-[18px]">
                                  download
                                </span>
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  setOpenTranscriptId(
                                    showTranscript ? null : item.id
                                  )
                                }
                                title="Ver transcripción"
                                className={`p-2 rounded-lg transition-colors cursor-pointer ${
                                  showTranscript
                                    ? 'bg-secondary-fixed text-primary'
                                    : 'text-on-surface-variant hover:text-on-surface hover:bg-surface-container'
                                }`}
                              >
                                <span className="material-symbols-outlined text-[18px]">
                                  subtitles
                                </span>
                              </button>
                            </div>
                          </div>

                          {showTranscript && (
                            <div className="p-3 rounded-lg bg-surface-container-lowest border border-surface-container text-[12px] text-on-surface-variant whitespace-pre-line font-sans leading-relaxed">
                              {item.audioFile.transcript}
                            </div>
                          )}
                        </div>
                      )}

                      {item.whatsappReply && (
                        <div className="flex items-center gap-2 text-on-surface-variant text-[12px]">
                          <span className="material-symbols-outlined text-[16px] text-on-tertiary-container">
                            check_circle
                          </span>
                          <span>
                            Respuesta del cliente:{' '}
                            <em className="text-on-surface">
                              {item.whatsappReply}
                            </em>
                          </span>
                        </div>
                      )}

                      {item.comparisonRows && (
                        <div className="bg-surface-container-lowest rounded-lg p-3 shadow-xs overflow-x-auto">
                          <table className="w-full text-left text-[12px]">
                            <thead>
                              <tr className="text-[11px] text-on-surface-variant uppercase">
                                <th className="pb-2">Aseguradora</th>
                                <th className="pb-2">Cobertura</th>
                                <th className="pb-2">Deducible DM</th>
                                <th className="pb-2">Prima Anual</th>
                                <th className="pb-2 text-right">Estatus</th>
                              </tr>
                            </thead>
                            <tbody className="font-code-num divide-y divide-surface-container-low">
                              {item.comparisonRows.map((row) => (
                                <tr key={row.insurer}>
                                  <td className="py-2 font-sans font-bold text-on-surface">
                                    {row.insurer}
                                  </td>
                                  <td className="py-2 text-on-surface-variant">
                                    {row.coverage}
                                  </td>
                                  <td className="py-2">{row.deductible}</td>
                                  <td className="py-2 font-bold text-on-surface">
                                    {row.premium}
                                  </td>
                                  <td
                                    className={`py-2 text-right font-sans font-semibold ${
                                      row.statusTone === 'success'
                                        ? 'text-on-tertiary-container'
                                        : row.statusTone === 'info'
                                        ? 'text-secondary'
                                        : 'text-on-surface-variant'
                                    }`}
                                  >
                                    {row.status}
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      )}

                      {item.attachmentName && (
                        <div className="flex items-center justify-between text-on-surface-variant text-[11px] pt-1">
                          <span className="flex items-center gap-1.5">
                            <span className="material-symbols-outlined text-[16px] text-error">
                              picture_as_pdf
                            </span>
                            Adjunto: {item.attachmentName}
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              onNotify(
                                `Abriendo comparativa "${item.attachmentName}".`
                              )
                            }
                            className="text-secondary font-semibold hover:underline cursor-pointer"
                          >
                            Ver PDF
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}

              {showHistorical && (
                <div className="relative flex flex-col gap-2">
                  <div className="absolute -left-[35px] top-0 w-8 h-8 rounded-full bg-surface-container-high text-on-surface-variant flex items-center justify-center shadow-xs">
                    <span className="material-symbols-outlined text-[18px]">
                      history
                    </span>
                  </div>
                  <div className="p-3.5 rounded-xl bg-surface-container-low text-[12px] text-on-surface-variant">
                    <strong className="text-on-surface block mb-1">
                      Ciclo 2022 - 2023 (12 eventos archivados)
                    </strong>
                    Alta inicial de cartera, validación KYC biométrica, emisión de póliza anual inicial y 2 endosos de beneficiarios completados sin observaciones.
                  </div>
                </div>
              )}

              <button
                type="button"
                onClick={() => setShowHistorical((prev) => !prev)}
                className="w-full py-2.5 rounded-lg bg-surface-container-low hover:bg-surface-container text-on-surface text-[12px] font-semibold transition-colors flex items-center justify-center gap-1.5 mt-2 cursor-pointer"
              >
                <span className="material-symbols-outlined text-[18px]">
                  history
                </span>
                {showHistorical
                  ? 'Ocultar historial de años anteriores'
                  : 'Cargar 12 interacciones de años anteriores (2024 - 2025)'}
              </button>
            </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
