/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useState } from 'react';
import { ActionModals, ActiveModal } from './components/ActionModals';
import { CampanasScreen } from './components/CampanasScreen';
import { ClientesScreen } from './components/ClientesScreen';
import { DashboardScreen } from './components/DashboardScreen';
import { FichaClienteScreen } from './components/FichaClienteScreen';
import { LayoutShell } from './components/LayoutShell';
import { QuickClientSearchModal } from './components/QuickClientSearchModal';
import { RenovacionesScreen } from './components/RenovacionesScreen';
import {
  INITIAL_AGENDA_EVENTS,
  INITIAL_AUDIT_LOGS,
  INITIAL_AUTOMATIONS,
  INITIAL_CAMPAIGNS,
  INITIAL_CLIENTS,
  INITIAL_EXPIRY_RULES,
  INITIAL_HYPOTHESES,
  INITIAL_NOTIFICATIONS,
  INITIAL_RENEWALS,
} from './data/mockData';
import {
  AgendaEvent,
  AuditLogEntry,
  AutomationRule,
  CampaignItem,
  ClientRecord,
  ConnectorOrigin,
  ExpiryRuleConfig,
  HypothesisItem,
  NavScreen,
  NotificationItem,
  PeriodFilter,
  RenewalCase,
  TimelineEntry,
  UrgencyBucket,
} from './types/segurplus';
import {
  classifyUrgencyBucket,
  formatReadableTimestamp,
  normalizeExternalEventToInteraction,
} from './utils/pb03Normalizer';

export default function App() {
  const [activeScreen, setActiveScreen] = useState<NavScreen>('dashboard');
  const [selectedClientId, setSelectedClientId] = useState<string>('cli-carlos');
  const [period, setPeriod] = useState<PeriodFilter>('month');

  const [clients, setClients] = useState<ClientRecord[]>(INITIAL_CLIENTS);
  const [agendaEvents, setAgendaEvents] = useState<AgendaEvent[]>(
    INITIAL_AGENDA_EVENTS
  );
  const [renewals, setRenewals] = useState<RenewalCase[]>(INITIAL_RENEWALS);
  const [expiryRules, setExpiryRules] = useState<ExpiryRuleConfig[]>(
    INITIAL_EXPIRY_RULES
  );
  const [auditLogs, setAuditLogs] = useState<AuditLogEntry[]>(
    INITIAL_AUDIT_LOGS
  );
  const [campaigns, setCampaigns] =
    useState<CampaignItem[]>(INITIAL_CAMPAIGNS);
  const [automations, setAutomations] =
    useState<AutomationRule[]>(INITIAL_AUTOMATIONS);
  const [hypotheses, setHypotheses] =
    useState<HypothesisItem[]>(INITIAL_HYPOTHESES);
  const [notifications, setNotifications] = useState<NotificationItem[]>(
    INITIAL_NOTIFICATIONS
  );

  const [modal, setModal] = useState<ActiveModal>(null);
  const [quickSearchOpen, setQuickSearchOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  useEffect(() => {
    const handleGlobalShortcut = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setQuickSearchOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', handleGlobalShortcut);
    return () => window.removeEventListener('keydown', handleGlobalShortcut);
  }, []);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    window.setTimeout(() => {
      setToastMessage((prev) => (prev === msg ? null : prev));
    }, 4000);
  }, []);

  const appendAuditLog = useCallback(
    (entry: Omit<AuditLogEntry, 'id' | 'timestamp' | 'occurredAt'>) => {
      const nowIso = new Date().toISOString();
      const newLog: AuditLogEntry = {
        ...entry,
        id: `aud-${Date.now()}-${Math.floor(Math.random() * 999)}`,
        timestamp: formatReadableTimestamp(nowIso),
        occurredAt: nowIso,
      };
      setAuditLogs((prev) => [newLog, ...prev]);
    },
    []
  );

  const handleNavigate = useCallback(
    (screen: NavScreen, clientId?: string) => {
      if (clientId) {
        setSelectedClientId(clientId);
      }
      setActiveScreen(screen);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    []
  );

  const selectedClient =
    clients.find((c) => c.id === selectedClientId) || clients[0];

  const handleAddInteraction = (clientId: string, entry: TimelineEntry) => {
    setClients((prev) =>
      prev.map((c) =>
        c.id === clientId
          ? {
              ...c,
              timeline: [entry, ...c.timeline],
              lastInteractionTitle: entry.title,
              lastInteractionDetail: entry.summary.slice(0, 56),
              lastInteractionMeta: `Trazabilidad ${entry.traceId}`,
            }
          : c
      )
    );
    appendAuditLog({
      module: 'PB-03',
      action: `Interacción registrada (${entry.connectorOrigin})`,
      detail: entry.summary,
      agent: entry.agent,
      clientId,
      clientName: clients.find((c) => c.id === clientId)?.name,
      traceId: entry.traceId,
    });
  };

  const handleSyncBaseChannel = (
    clientId: string,
    channel: 'email' | 'whatsapp'
  ) => {
    const targetClient = clients.find((c) => c.id === clientId);
    if (!targetClient) return;

    const nowIso = new Date().toISOString();
    const policyRef =
      targetClient.policies[0]?.policyNumber || targetClient.ramo;

    const normalized =
      channel === 'email'
        ? normalizeExternalEventToInteraction({
            source: 'email_connector',
            messageId: `${Date.now().toString().slice(-4)}-${targetClient.code.replace('#', '')}`,
            sentAtIso: nowIso,
            fromAgent: 'Valeria Solís',
            subject: `Sincronización Correo · Seguimiento ${policyRef}`,
            snippet: `Correo histórico importado y normalizado al esquema PB-03 para ${targetClient.name} (${policyRef}).`,
            recipientEmail: targetClient.email,
            attachment: `Resumen_${policyRef}.pdf`,
          })
        : normalizeExternalEventToInteraction({
            source: 'whatsapp_connector',
            conversationId: `${Date.now().toString().slice(-4)}-WA`,
            createdAtIso: nowIso,
            operatorName: 'Valeria Solís',
            templateName: 'seguimiento_atencion_agil',
            messageText: `Confirmación de seguimiento vía Chat WhatsApp para póliza ${policyRef}.`,
            clientReply: '"Recibido, muchas gracias por la gestión rápida."',
          });

    handleAddInteraction(clientId, normalized);
    showToast(
      `Canal base ${
        channel === 'email' ? 'Correo' : 'Chat WhatsApp'
      } sincronizado al historial cronológico (${normalized.traceId}).`
    );
  };

  const handleAddDocument = (clientId: string, docName: string) => {
    setClients((prev) =>
      prev.map((c) =>
        c.id === clientId
          ? {
              ...c,
              documents: [
                {
                  id: `doc-${Date.now()}`,
                  name: docName,
                  meta: '780 KB · Subido hoy',
                  icon: 'picture_as_pdf',
                  iconColorClass: 'text-error',
                },
                ...c.documents,
              ],
            }
          : c
      )
    );
  };

  const handleAttendRenewalAlert = (renewalId: string) => {
    const target = renewals.find((r) => r.id === renewalId);
    if (!target) return;

    const bucket = classifyUrgencyBucket(target.daysRemaining);
    const timeLabel = new Date().toLocaleTimeString('es-CL', {
      hour: '2-digit',
      minute: '2-digit',
    });

    setRenewals((prev) =>
      prev.map((r) =>
        r.id === renewalId
          ? {
              ...r,
              alertAttended: true,
              attendedAt: timeLabel,
            }
          : r
      )
    );

    setNotifications((prev) =>
      prev.map((n) =>
        n.renewalId === renewalId
          ? { ...n, unread: false, attended: true }
          : n
      )
    );

    const traceId = `LOG-PB02-${bucket.toUpperCase()}-${Date.now()
      .toString()
      .slice(-4)}`;

    appendAuditLog({
      module: 'PB-02',
      action: `Alerta ${bucket} atendida por agente`,
      detail: `Atención registrada para ${target.clientName} (${target.policyNumber}, vence en ${target.daysRemaining} días).`,
      agent: 'Valeria Solís',
      clientId: target.clientId,
      clientName: target.clientName,
      policyNumber: target.policyNumber,
      urgencyBucket: bucket,
      traceId,
    });

    showToast(
      `Alerta de ${target.clientName} atendida y registrada en log (${traceId}).`
    );
  };

  const handleAttendNotification = (notificationId: string) => {
    const notif = notifications.find((n) => n.id === notificationId);
    if (!notif) return;

    if (notif.renewalId) {
      handleAttendRenewalAlert(notif.renewalId);
      return;
    }

    setNotifications((prev) =>
      prev.map((n) =>
        n.id === notificationId ? { ...n, unread: false, attended: true } : n
      )
    );

    const traceId = `LOG-PB02-${Date.now().toString().slice(-4)}`;
    appendAuditLog({
      module: 'PB-02',
      action: 'Notificación de sesión atendida',
      detail: notif.title,
      agent: 'Valeria Solís',
      clientId: notif.clientId,
      policyNumber: notif.policyNumber,
      urgencyBucket: notif.urgencyBucket,
      traceId,
    });
    showToast(`Notificación atendida y auditada (${traceId}).`);
  };

  const handleToggleExpiryRule = (bucket: UrgencyBucket) => {
    const targetRule = expiryRules.find((r) => r.bucket === bucket);
    if (!targetRule) return;
    const nextEnabled = !targetRule.enabled;
    setExpiryRules((prev) =>
      prev.map((r) => (r.bucket === bucket ? { ...r, enabled: nextEnabled } : r))
    );
    appendAuditLog({
      module: 'PB-02',
      action: `Regla ${targetRule.daysThreshold} días ${
        nextEnabled ? 'activada' : 'pausada'
      }`,
      detail: `Cambio en motor de reglas de vencimiento: ${targetRule.title}.`,
      agent: 'Valeria Solís',
      urgencyBucket: bucket,
      traceId: `LOG-PB02-RULE-${bucket.toUpperCase()}`,
    });
    showToast(
      `Regla ${targetRule.daysThreshold} días ${
        nextEnabled ? 'activada' : 'pausada'
      }.`
    );
  };

  const handleSaveExpiryRules = (updatedRules: ExpiryRuleConfig[]) => {
    setExpiryRules(updatedRules);
    appendAuditLog({
      module: 'PB-02',
      action: 'Configuración de reglas 30/15/7 días actualizada',
      detail: updatedRules
        .map(
          (r) =>
            `T-${r.daysThreshold}: ${r.enabled ? 'Activo' : 'Inactivo'} (tope ${
              r.antiSaturationLimit
            })`
        )
        .join(' · '),
      agent: 'Valeria Solís',
      traceId: `LOG-PB02-CFG-${Date.now().toString().slice(-4)}`,
    });
    showToast(
      'Motor de reglas PB-02 (30, 15 y 7 días) guardado y auditado.'
    );
  };

  const handleRunSprint2Validation = (
    passedCount: number,
    totalCount: number
  ) => {
    const traceId = `DOD-SPRINT2-${Date.now().toString().slice(-4)}`;
    appendAuditLog({
      module: 'PB-02',
      action: 'Validación Post-DoD & Demo Sprint 2 ejecutada',
      detail: `Resultado de pruebas integradas PB-02/PB-03: ${passedCount}/${totalCount} criterios aprobados. Canales base operativos; telefonía y redes en Ciclo 3.`,
      agent: 'Valeria Solís · QA',
      traceId,
    });
    showToast(
      `Validación Sprint 2 completada (${passedCount}/${totalCount} checks) · ${traceId}`
    );
  };

  const handleMarkRenewed = (renewalId: string) => {
    const target = renewals.find((r) => r.id === renewalId);
    setRenewals((prev) =>
      prev.map((r) =>
        r.id === renewalId
          ? {
              ...r,
              stage: 'renovada',
              statusBadge: 'Renovada 12 Meses',
              dueDateLabel: 'Renovada (Hoy)',
              daysRemaining: 365,
              alertAttended: true,
            }
          : r
      )
    );
    if (target) {
      appendAuditLog({
        module: 'PB-02',
        action: 'Póliza renovada y alerta cerrada',
        detail: `Renovación confirmada para ${target.clientName} (${target.policyNumber}).`,
        agent: 'Valeria Solís',
        clientId: target.clientId,
        clientName: target.clientName,
        policyNumber: target.policyNumber,
        traceId: `LOG-PB02-REN-${Date.now().toString().slice(-4)}`,
      });
    }
    showToast('Póliza renovada exitosamente por 12 meses y sincronizada en Core.');
  };

  const handleToggleAutomation = (id: string) => {
    setAutomations((prev) =>
      prev.map((rule) =>
        rule.id === id ? { ...rule, active: !rule.active } : rule
      )
    );
    showToast('Estado de automatización actualizado.');
  };

  const handleLogChannelInteraction = (
    clientId: string | undefined,
    channel: 'WhatsApp' | 'Llamada VoIP' | 'Email' | 'SMS / Push',
    contactName: string,
    message: string
  ) => {
    const typeMap: Record<
      'WhatsApp' | 'Llamada VoIP' | 'Email' | 'SMS / Push',
      TimelineEntry['type']
    > = {
      WhatsApp: 'whatsapp',
      'Llamada VoIP': 'llamada',
      Email: 'email',
      'SMS / Push': 'nota',
    };

    const originMap: Record<
      'WhatsApp' | 'Llamada VoIP' | 'Email' | 'SMS / Push',
      ConnectorOrigin
    > = {
      WhatsApp: 'Chat WhatsApp (Base)',
      'Llamada VoIP': 'Telefonía VoIP (Validación)',
      Email: 'Correo (Base)',
      'SMS / Push': 'Core Segurplus',
    };

    const nowIso = new Date().toISOString();
    if (clientId) {
      handleAddInteraction(clientId, {
        id: `tl-${Date.now()}`,
        type: typeMap[channel],
        title: `${channel} Directo · ${contactName}`,
        statusTag: 'Enviado / Registrado PB-03',
        meta: 'Operador: Valeria Solís',
        timestamp: formatReadableTimestamp(nowIso),
        occurredAt: nowIso,
        summary:
          message.length > 72 ? `${message.slice(0, 72)}...` : message,
        agent: 'Valeria Solís',
        traceId: `TRC-${typeMap[channel].toUpperCase()}-${Date.now()
          .toString()
          .slice(-5)}`,
        connectorOrigin: originMap[channel],
        body: message,
      });
    }
    showToast(`${channel} despachado a ${contactName} y guardado en bitácora.`);
  };

  return (
    <>
      <LayoutShell
        activeScreen={activeScreen}
        onNavigate={handleNavigate}
        period={period}
        onPeriodChange={setPeriod}
        clients={clients}
        notifications={notifications}
        onMarkAllRead={() =>
          setNotifications((prev) => prev.map((n) => ({ ...n, unread: false })))
        }
        onAttendNotification={handleAttendNotification}
        onOpenAuditModal={() => setModal({ type: 'traceability' })}
        onOpenSupport={() => setModal({ type: 'support' })}
        onOpenQuickSearch={() => setQuickSearchOpen(true)}
      >
        {activeScreen === 'dashboard' && (
          <DashboardScreen
            period={period}
            clients={clients}
            renewals={renewals}
            expiryRules={expiryRules}
            auditLogsCount={auditLogs.length}
            agendaEvents={agendaEvents}
            onNavigate={handleNavigate}
            onAttendRenewalAlert={handleAttendRenewalAlert}
            onOpenRulesModal={() => setModal({ type: 'thresholds' })}
            onOpenAuditModal={() => setModal({ type: 'traceability' })}
            onOpenQuote={() => setModal({ type: 'quote' })}
            onOpenNewProspect={() =>
              setModal({ type: 'new-client', defaultStatus: 'prospecto' })
            }
            onOpenNewPolicy={() => setModal({ type: 'new-policy' })}
            onOpenQuickSearch={() => setQuickSearchOpen(true)}
            onOpenSchedule={() => setModal({ type: 'schedule' })}
            onOpenOperativeAccess={(section) =>
              setModal({ type: 'operative', section })
            }
            onOpenCampaignKit={() => setModal({ type: 'campaign-kit' })}
            onOpenChannelAction={(channel, contactName, clientId) =>
              setModal({ type: 'channel', channel, contactName, clientId })
            }
            onNotify={showToast}
          />
        )}

        {activeScreen === 'clientes' && (
          <ClientesScreen
            clients={clients}
            onNavigate={handleNavigate}
            onOpenNewClient={() =>
              setModal({ type: 'new-client', defaultStatus: 'cliente' })
            }
            onOpenTraceability={() => setModal({ type: 'traceability' })}
            onOpenChannelAction={(channel, contactName, clientId) =>
              setModal({ type: 'channel', channel, contactName, clientId })
            }
            onOpenBrokerBotConfig={() => setModal({ type: 'broker-bot' })}
            onNotify={showToast}
          />
        )}

        {activeScreen === 'ficha' && selectedClient && (
          <FichaClienteScreen
            client={selectedClient}
            allClients={clients}
            onSelectClient={(id) => setSelectedClientId(id)}
            onNavigate={handleNavigate}
            onAddInteraction={handleAddInteraction}
            onSyncBaseChannel={handleSyncBaseChannel}
            onAddDocument={handleAddDocument}
            onOpenChannelAction={(channel, contactName, clientId) =>
              setModal({ type: 'channel', channel, contactName, clientId })
            }
            onOpenAuditModal={() => setModal({ type: 'traceability' })}
            onNotify={showToast}
          />
        )}

        {activeScreen === 'renovaciones' && (
          <RenovacionesScreen
            renewals={renewals}
            expiryRules={expiryRules}
            onToggleExpiryRule={handleToggleExpiryRule}
            onAttendRenewalAlert={handleAttendRenewalAlert}
            onNavigate={handleNavigate}
            onMarkRenewed={handleMarkRenewed}
            onOpenNewRenewal={() => setModal({ type: 'new-policy' })}
            onOpenThresholdsModal={() => setModal({ type: 'thresholds' })}
            onOpenAuditModal={() => setModal({ type: 'traceability' })}
            onOpenChannelAction={(channel, contactName, clientId) =>
              setModal({ type: 'channel', channel, contactName, clientId })
            }
            onNotify={showToast}
          />
        )}

        {activeScreen === 'campanas' && (
          <CampanasScreen
            campaigns={campaigns}
            automations={automations}
            hypotheses={hypotheses}
            onToggleAutomation={handleToggleAutomation}
            onAddHypothesis={(h) => setHypotheses((prev) => [h, ...prev])}
            onOpenNewCampaign={() => setModal({ type: 'new-campaign' })}
            onOpenNewAutomation={() => setModal({ type: 'new-automation' })}
            onOpenCampaignTemplates={() => setModal({ type: 'campaign-kit' })}
            onOpenBudgetSimulator={() => setModal({ type: 'budget-sim' })}
            onOpenCampaignDetails={(campaign) =>
              setModal({ type: 'campaign-detail', campaign })
            }
            onNotify={showToast}
          />
        )}
      </LayoutShell>

      <ActionModals
        modal={modal}
        clients={clients}
        renewals={renewals}
        expiryRules={expiryRules}
        auditLogs={auditLogs}
        onSaveExpiryRules={handleSaveExpiryRules}
        onRunSprint2Validation={handleRunSprint2Validation}
        onClose={() => setModal(null)}
        onAddClient={(c) => setClients((prev) => [c, ...prev])}
        onAddRenewal={(r) => setRenewals((prev) => [r, ...prev])}
        onAddAgendaEvent={(ev) => setAgendaEvents((prev) => [...prev, ev])}
        onAddCampaign={(camp) => setCampaigns((prev) => [camp, ...prev])}
        onAddAutomation={(rule) => setAutomations((prev) => [rule, ...prev])}
        onLogChannelInteraction={handleLogChannelInteraction}
        onNotify={showToast}
      />

      <QuickClientSearchModal
        open={quickSearchOpen}
        clients={clients}
        onClose={() => setQuickSearchOpen(false)}
        onSelectClient={(id, screen = 'ficha') => handleNavigate(screen, id)}
        onQuickCall={(client) =>
          setModal({
            type: 'channel',
            channel: 'Llamada VoIP',
            contactName: client.name,
            clientId: client.id,
          })
        }
      />

      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 right-5 z-50 bg-primary-container text-on-primary px-4 py-3 rounded-xl shadow-lg flex items-center gap-2.5 max-w-md border border-secondary/30"
        >
          <span className="material-symbols-outlined text-[18px] text-tertiary-fixed shrink-0">
            check_circle
          </span>
          <span className="text-[13px] font-medium">{toastMessage}</span>
          <button
            type="button"
            onClick={() => setToastMessage(null)}
            className="ml-2 text-on-primary-container hover:text-on-primary cursor-pointer"
          >
            <span className="material-symbols-outlined text-[16px]">close</span>
          </button>
        </div>
      )}
    </>
  );
}
