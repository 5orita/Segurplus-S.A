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
  USER_PROFILES,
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

  const [currentUserId, setCurrentUserId] = useState<string>(
    USER_PROFILES[0].id
  );
  const currentUser =
    USER_PROFILES.find((u) => u.id === currentUserId) || USER_PROFILES[0];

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
    (
      entry: Omit<
        AuditLogEntry,
        'id' | 'timestamp' | 'exactDateTime' | 'occurredAt' | 'userId' | 'userRole'
      > & { userId?: string; userRole?: string }
    ) => {
      const now = new Date();
      const nowIso = now.toISOString();
      const pad = (n: number) => n.toString().padStart(2, '0');
      const exactDateTime = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())} ${pad(now.getHours())}:${pad(now.getMinutes())}:${pad(now.getSeconds())}`;
      const newLog: AuditLogEntry = {
        ...entry,
        agent: entry.agent || currentUser.name,
        userId: entry.userId || currentUser.id,
        userRole: entry.userRole || currentUser.roleLabel,
        id: `aud-${Date.now()}-${Math.floor(Math.random() * 999)}`,
        timestamp: formatReadableTimestamp(nowIso),
        exactDateTime,
        occurredAt: nowIso,
      };
      setAuditLogs((prev) => [newLog, ...prev]);
    },
    [currentUser]
  );

  const logSensitiveQuery = useCallback(
    (targetClient: ClientRecord, sourceContext: string) => {
      const traceId = `SEC-QRY-${targetClient.code.replace('#', '')}-${Date.now()
        .toString()
        .slice(-4)}`;
      appendAuditLog({
        module: 'Seguridad',
        action: 'Consulta de ficha con datos sensibles (RUT / Pólizas)',
        detail: `${sourceContext}: consulta de ${targetClient.name} (RUT ${targetClient.taxId}, ${targetClient.policies.length} póliza(s)).`,
        agent: currentUser.name,
        userId: currentUser.id,
        userRole: currentUser.roleLabel,
        clientId: targetClient.id,
        clientName: targetClient.name,
        policyNumber: targetClient.policies[0]?.policyNumber,
        sensitiveEntity: `RUT ${targetClient.taxId} · Ficha & Pólizas`,
        traceId,
      });
    },
    [appendAuditLog, currentUser]
  );

  const logSensitiveAction = useCallback(
    (
      action: string,
      detail: string,
      sensitiveEntity: string,
      clientId?: string,
      clientName?: string,
      policyNumber?: string
    ) => {
      appendAuditLog({
        module: 'Seguridad',
        action,
        detail,
        agent: currentUser.name,
        userId: currentUser.id,
        userRole: currentUser.roleLabel,
        clientId,
        clientName,
        policyNumber,
        sensitiveEntity,
        traceId: `SEC-ACT-${Date.now().toString().slice(-5)}`,
      });
    },
    [appendAuditLog, currentUser]
  );

  const handleSwitchUser = useCallback(
    (userId: string) => {
      const nextUser = USER_PROFILES.find((u) => u.id === userId);
      if (!nextUser) return;
      setCurrentUserId(userId);
      setModal((prev) => {
        if (!prev) return null;
        if (
          (prev.type === 'thresholds' && !nextUser.permissions.canManageRules) ||
          (prev.type === 'traceability' &&
            !nextUser.permissions.canViewAuditLogs) ||
          ((prev.type === 'broker-bot' ||
            prev.type === 'new-automation' ||
            prev.type === 'new-campaign' ||
            prev.type === 'budget-sim') &&
            !nextUser.permissions.canManageAutomations)
        ) {
          return null;
        }
        return prev;
      });
      const now = new Date();
      const nowIso = now.toISOString();
      const pad = (n: number) => n.toString().padStart(2, '0');
      const exactDateTime = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())} ${pad(now.getHours())}:${pad(now.getMinutes())}:${pad(now.getSeconds())}`;
      setAuditLogs((prev) => [
        {
          id: `aud-${Date.now()}-${Math.floor(Math.random() * 999)}`,
          timestamp: formatReadableTimestamp(nowIso),
          exactDateTime,
          occurredAt: nowIso,
          module: 'Seguridad',
          action: 'Cambio de sesión / perfil RBAC',
          detail: `Sesión iniciada como ${nextUser.name} (${nextUser.roleLabel}).`,
          agent: nextUser.name,
          userId: nextUser.id,
          userRole: nextUser.roleLabel,
          sensitiveEntity: `Perfil ${nextUser.role}`,
          traceId: `SEC-SES-${Date.now().toString().slice(-4)}`,
        },
        ...prev,
      ]);
      showToast(
        `Sesión activa: ${nextUser.name} (${
          nextUser.role === 'admin'
            ? 'con permisos administrativos'
            : 'sin permisos administrativos'
        }).`
      );
    },
    [showToast]
  );

  const handleNavigate = useCallback(
    (screen: NavScreen, clientId?: string) => {
      const targetId = clientId || selectedClientId;
      if (clientId) {
        setSelectedClientId(clientId);
      }
      if (screen === 'ficha') {
        const targetClient =
          clients.find((c) => c.id === targetId) || clients[0];
        if (targetClient) {
          logSensitiveQuery(targetClient, 'Acceso a Ficha 360°');
        }
      }
      setActiveScreen(screen);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [clients, logSensitiveQuery, selectedClientId]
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
            fromAgent: currentUser.name,
            subject: `Sincronización Correo · Seguimiento ${policyRef}`,
            snippet: `Correo histórico importado y normalizado al esquema PB-03 para ${targetClient.name} (${policyRef}).`,
            recipientEmail: targetClient.email,
            attachment: `Resumen_${policyRef}.pdf`,
          })
        : normalizeExternalEventToInteraction({
            source: 'whatsapp_connector',
            conversationId: `${Date.now().toString().slice(-4)}-WA`,
            createdAtIso: nowIso,
            operatorName: currentUser.name,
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
      agent: currentUser.name,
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
      agent: currentUser.name,
      clientId: notif.clientId,
      policyNumber: notif.policyNumber,
      urgencyBucket: notif.urgencyBucket,
      traceId,
    });
    showToast(`Notificación atendida y auditada (${traceId}).`);
  };

  const handleToggleExpiryRule = (bucket: UrgencyBucket) => {
    if (!currentUser.permissions.canManageRules) {
      showToast('Sin permisos administrativos para modificar reglas.');
      return;
    }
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
      agent: currentUser.name,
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
    if (!currentUser.permissions.canManageRules) {
      showToast('Sin permisos administrativos para guardar reglas.');
      return;
    }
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
      agent: currentUser.name,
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
      agent: `${currentUser.name} · QA`,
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
        agent: currentUser.name,
        clientId: target.clientId,
        clientName: target.clientName,
        policyNumber: target.policyNumber,
        traceId: `LOG-PB02-REN-${Date.now().toString().slice(-4)}`,
      });
    }
    showToast('Póliza renovada exitosamente por 12 meses y sincronizada en Core.');
  };

  const handleToggleAutomation = (id: string) => {
    if (!currentUser.permissions.canManageAutomations) {
      showToast('Sin permisos administrativos para gestionar automatizaciones.');
      return;
    }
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
        meta: `Operador: ${currentUser.name}`,
        timestamp: formatReadableTimestamp(nowIso),
        occurredAt: nowIso,
        summary:
          message.length > 72 ? `${message.slice(0, 72)}...` : message,
        agent: currentUser.name,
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
        currentUser={currentUser}
        allUsers={USER_PROFILES}
        onSwitchUser={handleSwitchUser}
        onMarkAllRead={() =>
          setNotifications((prev) => prev.map((n) => ({ ...n, unread: false })))
        }
        onAttendNotification={handleAttendNotification}
        onOpenAuditModal={() => {
          if (currentUser.permissions.canViewAuditLogs) {
            setModal({ type: 'traceability' });
          }
        }}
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
            currentUser={currentUser}
            agendaEvents={agendaEvents}
            onNavigate={handleNavigate}
            onAttendRenewalAlert={handleAttendRenewalAlert}
            onOpenRulesModal={() => {
              if (currentUser.permissions.canManageRules) {
                setModal({ type: 'thresholds' });
              }
            }}
            onOpenAuditModal={() => {
              if (currentUser.permissions.canViewAuditLogs) {
                setModal({ type: 'traceability' });
              }
            }}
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
            currentUser={currentUser}
            onNavigate={handleNavigate}
            onOpenNewClient={() =>
              setModal({ type: 'new-client', defaultStatus: 'cliente' })
            }
            onOpenTraceability={() => {
              if (currentUser.permissions.canViewAuditLogs) {
                setModal({ type: 'traceability' });
              }
            }}
            onLogSensitiveAction={logSensitiveAction}
            onOpenChannelAction={(channel, contactName, clientId) =>
              setModal({ type: 'channel', channel, contactName, clientId })
            }
            onOpenBrokerBotConfig={() => {
              if (currentUser.permissions.canManageAutomations) {
                setModal({ type: 'broker-bot' });
              }
            }}
            onNotify={showToast}
          />
        )}

        {activeScreen === 'ficha' && selectedClient && (
          <FichaClienteScreen
            client={selectedClient}
            allClients={clients}
            clientRenewals={renewals.filter(
              (r) => r.clientId === selectedClient.id
            )}
            currentUser={currentUser}
            onSelectClient={(id) => {
              setSelectedClientId(id);
              const nextClient = clients.find((c) => c.id === id);
              if (nextClient) {
                logSensitiveQuery(
                  nextClient,
                  'Cambio de cliente en Ficha 360°'
                );
              }
            }}
            onNavigate={handleNavigate}
            onAddInteraction={handleAddInteraction}
            onSyncBaseChannel={handleSyncBaseChannel}
            onAddDocument={handleAddDocument}
            onOpenChannelAction={(channel, contactName, clientId) =>
              setModal({ type: 'channel', channel, contactName, clientId })
            }
            onOpenAuditModal={() => {
              if (currentUser.permissions.canViewAuditLogs) {
                setModal({ type: 'traceability' });
              }
            }}
            onLogSensitiveAction={logSensitiveAction}
            onNotify={showToast}
          />
        )}

        {activeScreen === 'renovaciones' && (
          <RenovacionesScreen
            renewals={renewals}
            expiryRules={expiryRules}
            currentUser={currentUser}
            onToggleExpiryRule={handleToggleExpiryRule}
            onAttendRenewalAlert={handleAttendRenewalAlert}
            onNavigate={handleNavigate}
            onMarkRenewed={handleMarkRenewed}
            onOpenNewRenewal={() => setModal({ type: 'new-policy' })}
            onOpenThresholdsModal={() => {
              if (currentUser.permissions.canManageRules) {
                setModal({ type: 'thresholds' });
              }
            }}
            onOpenAuditModal={() => {
              if (currentUser.permissions.canViewAuditLogs) {
                setModal({ type: 'traceability' });
              }
            }}
            onLogSensitiveAction={logSensitiveAction}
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
            currentUser={currentUser}
            onToggleAutomation={handleToggleAutomation}
            onAddHypothesis={(h) => setHypotheses((prev) => [h, ...prev])}
            onOpenNewCampaign={() => {
              if (currentUser.permissions.canManageAutomations) {
                setModal({ type: 'new-campaign' });
              }
            }}
            onOpenNewAutomation={() => {
              if (currentUser.permissions.canManageAutomations) {
                setModal({ type: 'new-automation' });
              }
            }}
            onOpenCampaignTemplates={() => setModal({ type: 'campaign-kit' })}
            onOpenBudgetSimulator={() => {
              if (currentUser.permissions.canManageAutomations) {
                setModal({ type: 'budget-sim' });
              }
            }}
            onOpenCampaignDetails={(campaign) =>
              setModal({ type: 'campaign-detail', campaign })
            }
            onLogSensitiveAction={logSensitiveAction}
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
        currentUser={currentUser}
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
