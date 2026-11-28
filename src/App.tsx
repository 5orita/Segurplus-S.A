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
  INITIAL_AUTOMATIONS,
  INITIAL_CAMPAIGNS,
  INITIAL_CLIENTS,
  INITIAL_HYPOTHESES,
  INITIAL_NOTIFICATIONS,
  INITIAL_RENEWALS,
} from './data/mockData';
import {
  AgendaEvent,
  AutomationRule,
  CampaignItem,
  ClientRecord,
  HypothesisItem,
  NavScreen,
  NotificationItem,
  PeriodFilter,
  RenewalCase,
  TimelineEntry,
} from './types/segurplus';

export default function App() {
  const [activeScreen, setActiveScreen] = useState<NavScreen>('dashboard');
  const [selectedClientId, setSelectedClientId] = useState<string>('cli-carlos');
  const [period, setPeriod] = useState<PeriodFilter>('month');

  const [clients, setClients] = useState<ClientRecord[]>(INITIAL_CLIENTS);
  const [agendaEvents, setAgendaEvents] = useState<AgendaEvent[]>(
    INITIAL_AGENDA_EVENTS
  );
  const [renewals, setRenewals] = useState<RenewalCase[]>(INITIAL_RENEWALS);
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
              lastInteractionDetail: entry.body.slice(0, 56),
              lastInteractionMeta: 'Registrado recién',
            }
          : c
      )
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

  const handleMarkRenewed = (renewalId: string) => {
    setRenewals((prev) =>
      prev.map((r) =>
        r.id === renewalId
          ? {
              ...r,
              stage: 'renovada',
              statusBadge: 'Renovada 12 Meses',
              dueDateLabel: 'Renovada (Hoy)',
              daysRemaining: 365,
            }
          : r
      )
    );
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

    if (clientId) {
      handleAddInteraction(clientId, {
        id: `tl-${Date.now()}`,
        type: typeMap[channel],
        title: `${channel} Directo · ${contactName}`,
        statusTag: 'Enviado / Registrado',
        meta: 'Operador: Valeria Solís',
        timestamp: 'Ahora mismo',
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
        onOpenSupport={() => setModal({ type: 'support' })}
        onOpenQuickSearch={() => setQuickSearchOpen(true)}
      >
        {activeScreen === 'dashboard' && (
          <DashboardScreen
            period={period}
            clients={clients}
            agendaEvents={agendaEvents}
            onNavigate={handleNavigate}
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
            onAddDocument={handleAddDocument}
            onOpenChannelAction={(channel, contactName, clientId) =>
              setModal({ type: 'channel', channel, contactName, clientId })
            }
            onNotify={showToast}
          />
        )}

        {activeScreen === 'renovaciones' && (
          <RenovacionesScreen
            renewals={renewals}
            onNavigate={handleNavigate}
            onMarkRenewed={handleMarkRenewed}
            onOpenNewRenewal={() => setModal({ type: 'new-policy' })}
            onOpenThresholdsModal={() => setModal({ type: 'thresholds' })}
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
