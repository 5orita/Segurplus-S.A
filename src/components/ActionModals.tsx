import React, { useState } from 'react';
import { formatCLP } from '../data/mockData';
import {
  AgendaEvent,
  AutomationRule,
  CampaignItem,
  ClientRecord,
  RamoType,
  RenewalCase,
} from '../types/segurplus';

export type ActiveModal =
  | null
  | { type: 'quote' }
  | { type: 'new-client'; defaultStatus: 'cliente' | 'prospecto' }
  | { type: 'new-policy' }
  | { type: 'schedule' }
  | {
      type: 'channel';
      channel: 'WhatsApp' | 'Llamada VoIP' | 'Email' | 'SMS / Push';
      contactName: string;
      clientId?: string;
    }
  | {
      type: 'operative';
      section: 'endosos' | 'siniestro' | 'cobranza' | 'aseguradoras';
    }
  | { type: 'campaign-kit' }
  | { type: 'new-campaign' }
  | { type: 'new-automation' }
  | { type: 'thresholds' }
  | { type: 'budget-sim' }
  | { type: 'traceability' }
  | { type: 'broker-bot' }
  | { type: 'support' }
  | { type: 'campaign-detail'; campaign: CampaignItem };

interface ActionModalsProps {
  modal: ActiveModal;
  clients: ClientRecord[];
  onClose: () => void;
  onAddClient: (client: ClientRecord) => void;
  onAddRenewal: (renewal: RenewalCase) => void;
  onAddAgendaEvent: (event: AgendaEvent) => void;
  onAddCampaign: (campaign: CampaignItem) => void;
  onAddAutomation: (rule: AutomationRule) => void;
  onLogChannelInteraction: (
    clientId: string | undefined,
    channel: 'WhatsApp' | 'Llamada VoIP' | 'Email' | 'SMS / Push',
    contactName: string,
    message: string
  ) => void;
  onNotify: (msg: string) => void;
}

export const ActionModals: React.FC<ActionModalsProps> = ({
  modal,
  clients,
  onClose,
  onAddClient,
  onAddRenewal,
  onAddAgendaEvent,
  onAddCampaign,
  onAddAutomation,
  onLogChannelInteraction,
  onNotify,
}) => {
  // Quote calculator state
  const [quoteRamo, setQuoteRamo] = useState<RamoType>('Autos');
  const [quoteInsuredValue, setQuoteInsuredValue] = useState(18500000);
  const [quoteDeductible, setQuoteDeductible] = useState<'3%' | '5%' | '10%'>(
    '5%'
  );

  // New client/prospect state
  const [clientName, setClientName] = useState('');
  const [clientTaxId, setClientTaxId] = useState('');
  const [clientEmail, setClientEmail] = useState('');
  const [clientPhone, setClientPhone] = useState('');
  const [clientRamo, setClientRamo] = useState<RamoType>('Autos');

  // New policy / renewal state
  const [polClientId, setPolClientId] = useState(clients[0]?.id || 'cli-carlos');
  const [polInsurer, setPolInsurer] = useState('GNP Seguros');
  const [polNumber, setPolNumber] = useState('POL-2024-9981');
  const [polPremium, setPolPremium] = useState('1450000');

  // Schedule state
  const [evDay, setEvDay] = useState<AgendaEvent['dayKey']>('jue');
  const [evTime, setEvTime] = useState('17:30 PM');
  const [evTitle, setEvTitle] = useState('');
  const [evSubtitle, setEvSubtitle] = useState('');
  const [evCategory, setEvCategory] =
    useState<AgendaEvent['category']>('prospectos');

  // Channel message state
  const [channelMsg, setChannelMsg] = useState(
    'Hola, te compartimos tu propuesta de renovación preferencial con tarifa congelada en Segurplus.'
  );

  // Campaign state
  const [campName, setCampName] = useState('');
  const [campChannel, setCampChannel] = useState('Meta Ads');

  // Automation state
  const [autoTitle, setAutoTitle] = useState('');
  const [autoSegment, setAutoSegment] = useState(
    'Clientes de Auto y Salud con prima > $1.000.000 CLP'
  );

  // Budget simulator state
  const [simBudget, setSimBudget] = useState(3500000);
  const [simChannel, setSimChannel] = useState<'meta' | 'google' | 'whatsapp'>(
    'meta'
  );

  if (!modal) return null;

  const baseRate =
    quoteRamo === 'Autos'
      ? 0.068
      : quoteRamo === 'Salud / GMM'
      ? 0.085
      : quoteRamo === 'Hogar'
      ? 0.032
      : 0.055;
  const dedFactor =
    quoteDeductible === '3%' ? 1.14 : quoteDeductible === '5%' ? 1.0 : 0.86;
  const gnpEst = Math.round(quoteInsuredValue * baseRate * dedFactor);
  const qualitasEst = Math.round(gnpEst * 1.04);
  const axaEst = Math.round(gnpEst * 1.09);

  const simCpl =
    simChannel === 'meta' ? 14500 : simChannel === 'google' ? 20500 : 820;
  const simLeads = Math.round(simBudget / simCpl);
  const simCloseRate =
    simChannel === 'meta' ? 0.19 : simChannel === 'google' ? 0.24 : 0.42;
  const simPolicies = Math.max(1, Math.round(simLeads * simCloseRate));

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-primary/45 backdrop-blur-xs p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl bg-surface-container-lowest rounded-2xl shadow-xl border border-surface-container overflow-hidden max-h-[90vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="px-6 py-4 bg-surface-container-low flex items-center justify-between border-b border-surface-container">
          <h3 className="font-display-heading text-[18px] font-bold text-primary">
            {modal.type === 'quote' && 'Cotizador Rápido Multicompañía'}
            {modal.type === 'new-client' &&
              (modal.defaultStatus === 'prospecto'
                ? 'Registrar Nuevo Prospecto'
                : 'Nuevo Registro en Cartera')}
            {modal.type === 'new-policy' && 'Emitir Póliza / Renovación Manual'}
            {modal.type === 'schedule' && 'Agendar Cita de Seguimiento'}
            {modal.type === 'channel' &&
              `${modal.channel} · ${modal.contactName}`}
            {modal.type === 'operative' &&
              (modal.section === 'endosos'
                ? 'Endosos & Cambios de Póliza'
                : modal.section === 'siniestro'
                ? 'Reportar Siniestro 24/7'
                : modal.section === 'cobranza'
                ? 'Cobranza & Recibos Pendientes'
                : 'Portal de Aseguradoras & Core ERP')}
            {modal.type === 'campaign-kit' &&
              'Kit Comercial: Campaña Hogar Seguro 2024'}
            {modal.type === 'new-campaign' && 'Crear Nueva Campaña Comercial'}
            {modal.type === 'new-automation' &&
              'Nueva Secuencia de Automatización'}
            {modal.type === 'thresholds' &&
              'Umbrales de Anticipación de Renovación'}
            {modal.type === 'budget-sim' && 'Simulador de Presupuesto & ROI'}
            {modal.type === 'traceability' &&
              'Historial & Trazabilidad Omnicanal 360°'}
            {modal.type === 'broker-bot' &&
              'Disparadores WhatsApp Business Gateway'}
            {modal.type === 'support' && 'Soporte Técnico Broker Segurplus'}
            {modal.type === 'campaign-detail' && modal.campaign.name}
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-lg hover:bg-surface-container flex items-center justify-center text-on-surface-variant cursor-pointer"
          >
            <span className="material-symbols-outlined text-[20px]">close</span>
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-6 overflow-y-auto flex flex-col gap-4 text-[13px]">
          {modal.type === 'quote' && (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-[11px] font-semibold text-on-surface-variant mb-1">
                    Ramo
                  </label>
                  <select
                    value={quoteRamo}
                    onChange={(e) => setQuoteRamo(e.target.value as RamoType)}
                    className="w-full h-10 px-3 rounded-lg bg-surface-container-low text-on-surface font-medium"
                  >
                    <option value="Autos">Autos</option>
                    <option value="Salud / GMM">Salud / GMM</option>
                    <option value="Hogar">Hogar</option>
                    <option value="Vida">Vida</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-on-surface-variant mb-1">
                    Valor Asegurado (CLP)
                  </label>
                  <input
                    type="number"
                    value={quoteInsuredValue}
                    onChange={(e) =>
                      setQuoteInsuredValue(Number(e.target.value) || 0)
                    }
                    className="w-full h-10 px-3 rounded-lg bg-surface-container-low font-code-num text-on-surface"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-on-surface-variant mb-1">
                    Deducible
                  </label>
                  <select
                    value={quoteDeductible}
                    onChange={(e) =>
                      setQuoteDeductible(e.target.value as '3%' | '5%' | '10%')
                    }
                    className="w-full h-10 px-3 rounded-lg bg-surface-container-low text-on-surface font-medium"
                  >
                    <option value="3%">3% (Elite)</option>
                    <option value="5%">5% (Estándar)</option>
                    <option value="10%">10% (Económico)</option>
                  </select>
                </div>
              </div>

              <div className="bg-surface-container-low rounded-xl p-4 flex flex-col gap-2.5">
                <span className="text-[11px] font-bold uppercase tracking-wider text-secondary">
                  Comparativa Estimada en Tiempo Real
                </span>
                {[
                  { insurer: 'GNP Seguros', price: gnpEst, tag: 'Recomendada' },
                  { insurer: 'Quálitas', price: qualitasEst, tag: 'Deducible flexible' },
                  { insurer: 'AXA Seguros', price: axaEst, tag: 'Cobertura base' },
                ].map((q) => (
                  <div
                    key={q.insurer}
                    className="flex items-center justify-between p-3 rounded-lg bg-surface-container-lowest shadow-xs"
                  >
                    <div>
                      <p className="font-bold text-primary">{q.insurer}</p>
                      <p className="text-[11px] text-on-surface-variant">
                        {quoteRamo} · Deducible {quoteDeductible} · {q.tag}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="font-code-num font-bold text-[15px] text-primary">
                        {formatCLP(q.price)} CLP
                      </p>
                      <button
                        type="button"
                        onClick={() => {
                          onNotify(
                            `Cotización ${q.insurer} (${formatCLP(
                              q.price
                            )} CLP) generada y lista para envío.`
                          );
                          onClose();
                        }}
                        className="text-[11px] font-semibold text-secondary hover:underline cursor-pointer"
                      >
                        Seleccionar oferta
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}

          {modal.type === 'new-client' && (
            <form
              className="flex flex-col gap-3"
              onSubmit={(e) => {
                e.preventDefault();
                if (!clientName.trim()) return;
                const initials = clientName
                  .trim()
                  .split(/\s+/)
                  .slice(0, 2)
                  .map((w) => w[0]?.toUpperCase() || '')
                  .join('');
                const isProspect = modal.defaultStatus === 'prospecto';
                const newRec: ClientRecord = {
                  id: `cli-${Date.now()}`,
                  code: `#${Math.floor(10000 + Math.random() * 89999)}`,
                  name: clientName.trim(),
                  initials: initials || 'NC',
                  entityType: 'Persona Física',
                  taxId: clientTaxId || '19283744-5',
                  phone: clientPhone || '+52 55 3011 4400',
                  email: clientEmail || 'contacto@cliente.cl',
                  address: 'Santiago / CDMX',
                  tenureLabel: isProspect ? 'Prospecto Nuevo' : 'Cliente Nuevo',
                  status: modal.defaultStatus,
                  statusLabel: isProspect
                    ? 'Prospecto Calificado'
                    : 'Cliente Activo',
                  statusSublabel: isProspect
                    ? 'Score SQL: 84%'
                    : 'Score fidelidad: 92%',
                  score: isProspect ? 84 : 92,
                  ramo: clientRamo,
                  policiesCountLabel: isProspect
                    ? '1 cotización activa'
                    : '1 póliza asociada',
                  policyBadges: [{ icon: 'policy', label: clientRamo }],
                  annualPremium: 1650000,
                  ltvTotal: 1650000,
                  insurerSummary: '$1.650.000 CLP / Anual',
                  lastInteractionIcon: 'person_add',
                  lastInteractionTitle: 'Registro creado hoy',
                  lastInteractionDetail: 'Alta directa en plataforma Segurplus',
                  lastInteractionMeta: 'Sincronizado',
                  syncDetail: 'Último sync: recién · OK',
                  claimsRate: '0.0%',
                  policies: [
                    {
                      id: `pol-${Date.now()}`,
                      name: `Póliza ${clientRamo}`,
                      insurer: 'GNP Seguros',
                      ramo: clientRamo,
                      policyNumber: `POL-2024-${Math.floor(
                        1000 + Math.random() * 8999
                      )}`,
                      annualPremium: 1650000,
                      endDate: '27 Noviembre 2025',
                      daysLeft: 365,
                      deductible: '5%',
                      coverageDetail: 'Cobertura Integral',
                      progressPct: 1,
                    },
                  ],
                  documents: [],
                  timeline: [
                    {
                      id: `tl-${Date.now()}`,
                      type: 'nota',
                      title: 'Alta de Registro en Segurplus',
                      statusTag: 'Completado',
                      meta: 'Operador: Valeria Solís',
                      timestamp: 'Ahora mismo',
                      body: `Registro incorporado al directorio en el ramo ${clientRamo}.`,
                    },
                  ],
                };
                onAddClient(newRec);
                onNotify(`Registro "${newRec.name}" agregado al directorio.`);
                onClose();
              }}
            >
              <div>
                <label className="block text-[11px] font-semibold text-on-surface-variant mb-1">
                  Nombre Completo o Razón Social
                </label>
                <input
                  required
                  type="text"
                  value={clientName}
                  onChange={(e) => setClientName(e.target.value)}
                  placeholder="Ej. Alejandra Domínguez Vega"
                  className="w-full h-10 px-3 rounded-lg bg-surface-container-low text-on-surface"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-semibold text-on-surface-variant mb-1">
                    RUT / RFC / DNI
                  </label>
                  <input
                    type="text"
                    value={clientTaxId}
                    onChange={(e) => setClientTaxId(e.target.value)}
                    placeholder="18.492.103-K"
                    className="w-full h-10 px-3 rounded-lg bg-surface-container-low font-code-num"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-on-surface-variant mb-1">
                    Ramo Principal
                  </label>
                  <select
                    value={clientRamo}
                    onChange={(e) => setClientRamo(e.target.value as RamoType)}
                    className="w-full h-10 px-3 rounded-lg bg-surface-container-low"
                  >
                    <option value="Autos">Autos</option>
                    <option value="Salud / GMM">Salud / GMM</option>
                    <option value="Hogar">Hogar</option>
                    <option value="Vida">Vida</option>
                    <option value="Flotillas">Flotillas</option>
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-semibold text-on-surface-variant mb-1">
                    Correo Electrónico
                  </label>
                  <input
                    type="email"
                    value={clientEmail}
                    onChange={(e) => setClientEmail(e.target.value)}
                    placeholder="nombre@empresa.cl"
                    className="w-full h-10 px-3 rounded-lg bg-surface-container-low"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-on-surface-variant mb-1">
                    Teléfono / WhatsApp
                  </label>
                  <input
                    type="text"
                    value={clientPhone}
                    onChange={(e) => setClientPhone(e.target.value)}
                    placeholder="+56 9 8821 3310"
                    className="w-full h-10 px-3 rounded-lg bg-surface-container-low"
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 rounded-lg bg-surface-container text-on-surface font-semibold cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-lg bg-primary-container text-on-primary font-semibold hover:bg-primary cursor-pointer"
                >
                  Guardar Registro
                </button>
              </div>
            </form>
          )}

          {modal.type === 'new-policy' && (
            <form
              className="flex flex-col gap-3"
              onSubmit={(e) => {
                e.preventDefault();
                const target =
                  clients.find((c) => c.id === polClientId) || clients[0];
                if (!target) return;
                const newRen: RenewalCase = {
                  id: `ren-${Date.now()}`,
                  clientId: target.id,
                  clientName: target.name,
                  initials: target.initials,
                  policySummary: `${polInsurer} · Nueva Emisión`,
                  policyNumber: polNumber,
                  ramo: target.ramo,
                  daysRemaining: 28,
                  dueDateLabel: '28 días (Dic)',
                  premium: Number(polPremium) || 1450000,
                  premiumPeriod: 'Prima Anual',
                  stage: 'gestion',
                  statusBadge: 'Emitida / En Seguimiento',
                  contactName: target.name,
                  preferredChannel: 'Email',
                  proposalStatus: `Emitida con ${polInsurer}`,
                  lastActivity: 'Registrada hoy',
                  advisor: 'Valeria Solís',
                };
                onAddRenewal(newRen);
                onNotify(
                  `Póliza ${polNumber} emitida para ${target.name} (${formatCLP(
                    newRen.premium
                  )} CLP).`
                );
                onClose();
              }}
            >
              <div>
                <label className="block text-[11px] font-semibold text-on-surface-variant mb-1">
                  Asegurado
                </label>
                <select
                  value={polClientId}
                  onChange={(e) => setPolClientId(e.target.value)}
                  className="w-full h-10 px-3 rounded-lg bg-surface-container-low"
                >
                  {clients.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} ({c.taxId})
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-semibold text-on-surface-variant mb-1">
                    Aseguradora
                  </label>
                  <select
                    value={polInsurer}
                    onChange={(e) => setPolInsurer(e.target.value)}
                    className="w-full h-10 px-3 rounded-lg bg-surface-container-low"
                  >
                    <option>GNP Seguros</option>
                    <option>Quálitas</option>
                    <option>Mapfre</option>
                    <option>AXA Seguros</option>
                    <option>Chubb Seguros</option>
                    <option>MetLife</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-on-surface-variant mb-1">
                    No. Póliza
                  </label>
                  <input
                    type="text"
                    value={polNumber}
                    onChange={(e) => setPolNumber(e.target.value)}
                    className="w-full h-10 px-3 rounded-lg bg-surface-container-low font-code-num"
                  />
                </div>
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-on-surface-variant mb-1">
                  Prima Neta Anual (CLP)
                </label>
                <input
                  type="number"
                  value={polPremium}
                  onChange={(e) => setPolPremium(e.target.value)}
                  className="w-full h-10 px-3 rounded-lg bg-surface-container-low font-code-num"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 rounded-lg bg-surface-container text-on-surface font-semibold cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-lg bg-primary-container text-on-primary font-semibold hover:bg-primary cursor-pointer"
                >
                  Registrar Póliza
                </button>
              </div>
            </form>
          )}

          {modal.type === 'schedule' && (
            <form
              className="flex flex-col gap-3"
              onSubmit={(e) => {
                e.preventDefault();
                if (!evTitle.trim()) return;
                const dayLabels: Record<AgendaEvent['dayKey'], string> = {
                  lun: 'Lunes 21',
                  mar: 'Martes 22',
                  mie: 'Miércoles 23',
                  jue: 'Jueves 24',
                  vie: 'Viernes 25',
                };
                onAddAgendaEvent({
                  id: `ag-${Date.now()}`,
                  dayKey: evDay,
                  dayLabel: dayLabels[evDay],
                  time: evTime,
                  category: evCategory,
                  tag:
                    evCategory === 'renovaciones'
                      ? 'Renovación'
                      : evCategory === 'siniestros'
                      ? 'Urgente'
                      : 'Seguimiento',
                  title: evTitle.trim(),
                  subtitle: evSubtitle.trim() || 'Reunión agendada por Valeria Solís',
                  actionLabel: 'Contactar',
                  actionIcon: 'call',
                });
                onNotify(`Cita "${evTitle.trim()}" agregada a la agenda.`);
                onClose();
              }}
            >
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-semibold text-on-surface-variant mb-1">
                    Día
                  </label>
                  <select
                    value={evDay}
                    onChange={(e) =>
                      setEvDay(e.target.value as AgendaEvent['dayKey'])
                    }
                    className="w-full h-10 px-3 rounded-lg bg-surface-container-low"
                  >
                    <option value="lun">Lunes 21 Oct</option>
                    <option value="mar">Martes 22 Oct</option>
                    <option value="mie">Miércoles 23 Oct</option>
                    <option value="jue">Jueves 24 Oct (Hoy)</option>
                    <option value="vie">Viernes 25 Oct</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-on-surface-variant mb-1">
                    Hora
                  </label>
                  <input
                    type="text"
                    value={evTime}
                    onChange={(e) => setEvTime(e.target.value)}
                    className="w-full h-10 px-3 rounded-lg bg-surface-container-low font-code-num"
                  />
                </div>
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-on-surface-variant mb-1">
                  Tipo de Gestión
                </label>
                <select
                  value={evCategory}
                  onChange={(e) =>
                    setEvCategory(e.target.value as AgendaEvent['category'])
                  }
                  className="w-full h-10 px-3 rounded-lg bg-surface-container-low"
                >
                  <option value="prospectos">Prospectos &amp; Ventas</option>
                  <option value="renovaciones">Renovaciones Clave</option>
                  <option value="siniestros">Siniestros &amp; Urgencias</option>
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-on-surface-variant mb-1">
                  Cliente / Título de Reunión
                </label>
                <input
                  required
                  type="text"
                  value={evTitle}
                  onChange={(e) => setEvTitle(e.target.value)}
                  placeholder="Ej. Revisión Flotilla Industrial Sur"
                  className="w-full h-10 px-3 rounded-lg bg-surface-container-low"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-on-surface-variant mb-1">
                  Detalle
                </label>
                <input
                  type="text"
                  value={evSubtitle}
                  onChange={(e) => setEvSubtitle(e.target.value)}
                  placeholder="Ej. Presentación de comparativa AXA vs GNP"
                  className="w-full h-10 px-3 rounded-lg bg-surface-container-low"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 rounded-lg bg-surface-container text-on-surface font-semibold cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-lg bg-primary-container text-on-primary font-semibold hover:bg-primary cursor-pointer"
                >
                  Agendar Cita
                </button>
              </div>
            </form>
          )}

          {modal.type === 'channel' && (
            <div className="flex flex-col gap-3">
              <p className="text-on-surface-variant">
                El despacho se ejecutará mediante la pasarela oficial de Segurplus y quedará registrado automáticamente en la bitácora del cliente.
              </p>
              <div>
                <label className="block text-[11px] font-semibold text-on-surface-variant mb-1">
                  Mensaje / Minuta de {modal.channel}
                </label>
                <textarea
                  rows={4}
                  value={channelMsg}
                  onChange={(e) => setChannelMsg(e.target.value)}
                  className="w-full p-3 rounded-lg bg-surface-container-low text-on-surface resize-none"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 rounded-lg bg-surface-container text-on-surface font-semibold cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onLogChannelInteraction(
                      modal.clientId,
                      modal.channel,
                      modal.contactName,
                      channelMsg
                    );
                    onClose();
                  }}
                  className="px-5 py-2 rounded-lg bg-primary-container text-on-primary font-semibold hover:bg-primary cursor-pointer"
                >
                  Ejecutar &amp; Registrar
                </button>
              </div>
            </div>
          )}

          {modal.type === 'operative' && (
            <div className="flex flex-col gap-3">
              {modal.section === 'endosos' &&
                [
                  'Cambio de beneficiario · Sofía Hernández (#POL-VID-4421)',
                  'Alta de 2 unidades · Transportes del Norte (#POL-FLT-8812)',
                  'Actualización de domicilio fiscal · PYME Soluciones (#POL-EMP-9811)',
                ].map((item) => (
                  <div
                    key={item}
                    className="p-3 rounded-lg bg-surface-container-low flex items-center justify-between"
                  >
                    <span className="font-medium text-primary">{item}</span>
                    <button
                      type="button"
                      onClick={() => {
                        onNotify(`Endoso aprobado y enviado a aseguradora.`);
                        onClose();
                      }}
                      className="text-[12px] font-bold text-secondary hover:underline cursor-pointer"
                    >
                      Aprobar
                    </button>
                  </div>
                ))}
              {modal.section === 'siniestro' && (
                <div className="p-4 rounded-xl bg-error-container/30 text-on-surface flex flex-col gap-2">
                  <p className="font-bold text-error">
                    Mesa Central de Siniestros 24/7
                  </p>
                  <p>
                    Cabina directa GNP: 800-400-9000 · Quálitas: 800-800-2880 · Mapfre: 800-062-7373
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      onNotify('Folio de asistencia #SIN-2024-881 creado.');
                      onClose();
                    }}
                    className="mt-2 self-start px-4 py-2 rounded-lg bg-error text-on-error font-semibold cursor-pointer"
                  >
                    Generar Folio de Siniestro
                  </button>
                </div>
              )}
              {modal.section === 'cobranza' && (
                <div className="flex flex-col gap-2">
                  <p className="text-on-surface-variant">
                    9 recibos por vencer esta semana ($14.850.000 CLP total).
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      onNotify(
                        'Recordatorios de pago cifrados enviados a los 9 asegurados.'
                      );
                      onClose();
                    }}
                    className="self-start px-4 py-2 rounded-lg bg-primary-container text-on-primary font-semibold cursor-pointer"
                  >
                    Enviar Lote de Ligas de Pago
                  </button>
                </div>
              )}
              {modal.section === 'aseguradoras' && (
                <div className="grid grid-cols-2 gap-2.5">
                  {[
                    'GNP Seguros · API Conectada',
                    'Quálitas · API Conectada',
                    'Mapfre · API Conectada',
                    'AXA Seguros · API Conectada',
                    'Chubb · Webservice OK',
                    'MetLife · Webservice OK',
                    'Bupa · Portal Directo OK',
                  ].map((ins) => (
                    <div
                      key={ins}
                      className="p-3 rounded-lg bg-surface-container-low font-medium text-primary flex items-center gap-2"
                    >
                      <span className="material-symbols-outlined text-on-tertiary-container text-[16px]">
                        check_circle
                      </span>
                      <span className="text-[12px]">{ins}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {modal.type === 'campaign-kit' && (
            <div className="flex flex-col gap-3">
              <p className="text-on-surface-variant">
                Copia o despacha el mensaje oficial de la campaña{' '}
                <strong className="text-primary">Hogar Seguro 2024</strong> con 15% de descuento directo en Mapfre y AXA:
              </p>
              <div className="p-3.5 rounded-xl bg-surface-container-low text-on-surface italic">
                "Hola, en Segurplus protegemos tu patrimonio con un 15% de descuento directo en seguro de hogar contra desastres naturales y robo con Mapfre y AXA. ¿Te envío tu cotización en 2 minutos?"
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={async () => {
                    try {
                      await navigator.clipboard.writeText(
                        'Hola, en Segurplus protegemos tu patrimonio con un 15% de descuento directo en seguro de hogar contra desastres naturales y robo con Mapfre y AXA.'
                      );
                    } catch {
                      // ignore clipboard error in sandbox
                    }
                    onNotify('Kit promocional copiado y listo para compartir.');
                    onClose();
                  }}
                  className="px-4 py-2 rounded-lg bg-primary-container text-on-primary font-semibold cursor-pointer"
                >
                  Copiar Mensaje &amp; Material
                </button>
              </div>
            </div>
          )}

          {modal.type === 'new-campaign' && (
            <form
              className="flex flex-col gap-3"
              onSubmit={(e) => {
                e.preventDefault();
                if (!campName.trim()) return;
                onAddCampaign({
                  id: `camp-custom-${Date.now()}`,
                  name: campName.trim(),
                  segment: 'Segmento personalizado creado desde Analítica',
                  icon: 'campaign',
                  channels: [campChannel],
                  status: 'Activa',
                  volumeLabel: '0 leads',
                  efficiencyMain: 'En arranque',
                  efficiencySub: 'Presupuesto asignado',
                  returnMain: '0 emitidas',
                  returnBadge: 'Nueva',
                  period: 'month',
                });
                onNotify(`Campaña "${campName.trim()}" lanzada.`);
                onClose();
              }}
            >
              <div>
                <label className="block text-[11px] font-semibold text-on-surface-variant mb-1">
                  Nombre de la Campaña
                </label>
                <input
                  required
                  type="text"
                  value={campName}
                  onChange={(e) => setCampName(e.target.value)}
                  placeholder="Ej. Campaña PyME Ciberseguridad Q4"
                  className="w-full h-10 px-3 rounded-lg bg-surface-container-low"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-on-surface-variant mb-1">
                  Canal Principal
                </label>
                <select
                  value={campChannel}
                  onChange={(e) => setCampChannel(e.target.value)}
                  className="w-full h-10 px-3 rounded-lg bg-surface-container-low"
                >
                  <option>Meta Ads</option>
                  <option>Google Search</option>
                  <option>WhatsApp Masivo</option>
                  <option>Email Segmentado</option>
                </select>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 rounded-lg bg-surface-container font-semibold cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-lg bg-primary-container text-on-primary font-semibold cursor-pointer"
                >
                  Crear Campaña
                </button>
              </div>
            </form>
          )}

          {modal.type === 'new-automation' && (
            <form
              className="flex flex-col gap-3"
              onSubmit={(e) => {
                e.preventDefault();
                if (!autoTitle.trim()) return;
                onAddAutomation({
                  id: `auto-${Date.now()}`,
                  title: autoTitle.trim(),
                  channelBadge: 'Canal: Email + WhatsApp',
                  icon: 'bolt',
                  iconColorClass: 'text-secondary',
                  active: true,
                  segment: autoSegment,
                  trigger: 'Disparo automático al cumplir hito de cartera.',
                  sentMetricLabel: 'Enviados este mes:',
                  sentMetricValue: '0 envíos',
                  openRate: '—',
                  outcomeLabel: 'Conversiones:',
                  outcomeValue: 'Recién creada',
                });
                onNotify(`Automatización "${autoTitle.trim()}" activada.`);
                onClose();
              }}
            >
              <div>
                <label className="block text-[11px] font-semibold text-on-surface-variant mb-1">
                  Nombre de la Regla
                </label>
                <input
                  required
                  type="text"
                  value={autoTitle}
                  onChange={(e) => setAutoTitle(e.target.value)}
                  placeholder="Ej. Seguimiento Post-Cotización 72h"
                  className="w-full h-10 px-3 rounded-lg bg-surface-container-low"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-on-surface-variant mb-1">
                  Segmento Objetivo
                </label>
                <input
                  type="text"
                  value={autoSegment}
                  onChange={(e) => setAutoSegment(e.target.value)}
                  className="w-full h-10 px-3 rounded-lg bg-surface-container-low"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 rounded-lg bg-surface-container font-semibold cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-lg bg-primary-container text-on-primary font-semibold cursor-pointer"
                >
                  Activar Flujo
                </button>
              </div>
            </form>
          )}

          {modal.type === 'budget-sim' && (
            <div className="flex flex-col gap-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-semibold text-on-surface-variant mb-1">
                    Inversión Mensual (CLP)
                  </label>
                  <input
                    type="number"
                    value={simBudget}
                    onChange={(e) => setSimBudget(Number(e.target.value) || 0)}
                    className="w-full h-10 px-3 rounded-lg bg-surface-container-low font-code-num"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-on-surface-variant mb-1">
                    Canal Principal
                  </label>
                  <select
                    value={simChannel}
                    onChange={(e) =>
                      setSimChannel(
                        e.target.value as 'meta' | 'google' | 'whatsapp'
                      )
                    }
                    className="w-full h-10 px-3 rounded-lg bg-surface-container-low"
                  >
                    <option value="meta">Meta Ads ($14.500 CPL)</option>
                    <option value="google">Google Search ($20.500 CPL)</option>
                    <option value="whatsapp">
                      WhatsApp Base Propia ($820 CPL)
                    </option>
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3 bg-surface-container-low p-4 rounded-xl">
                <div>
                  <span className="text-[11px] text-on-surface-variant">
                    Prospectos Estimados
                  </span>
                  <p className="font-display-heading text-[24px] font-bold text-primary tabular-nums">
                    {simLeads} leads
                  </p>
                </div>
                <div>
                  <span className="text-[11px] text-on-surface-variant">
                    Pólizas Esperadas
                  </span>
                  <p className="font-display-heading text-[24px] font-bold text-on-tertiary-container tabular-nums">
                    {simPolicies} pólizas
                  </p>
                </div>
              </div>
            </div>
          )}

          {(modal.type === 'thresholds' ||
            modal.type === 'traceability' ||
            modal.type === 'broker-bot' ||
            modal.type === 'support' ||
            modal.type === 'campaign-detail') && (
            <div className="flex flex-col gap-3">
              {modal.type === 'campaign-detail' ? (
                <>
                  <p className="text-on-surface-variant">
                    {modal.campaign.segment}
                  </p>
                  <div className="grid grid-cols-3 gap-3 bg-surface-container-low p-4 rounded-xl">
                    <div>
                      <span className="text-[11px] text-on-surface-variant">
                        Volumen
                      </span>
                      <p className="font-bold text-primary">
                        {modal.campaign.volumeLabel}
                      </p>
                    </div>
                    <div>
                      <span className="text-[11px] text-on-surface-variant">
                        Eficiencia
                      </span>
                      <p className="font-bold text-primary">
                        {modal.campaign.efficiencyMain}
                      </p>
                    </div>
                    <div>
                      <span className="text-[11px] text-on-surface-variant">
                        Retorno
                      </span>
                      <p className="font-bold text-on-tertiary-container">
                        {modal.campaign.returnMain} ({modal.campaign.returnBadge})
                      </p>
                    </div>
                  </div>
                </>
              ) : (
                <p className="text-on-surface-variant leading-relaxed">
                  {modal.type === 'thresholds' &&
                    'Umbrales preventivos configurados en T-45 (Correo informativo), T-30 (WhatsApp + Liga de pago), T-15 (Comparativa 3 aseguradoras) y T-3 (Escalamiento directo a Valeria Solís).'}
                  {modal.type === 'traceability' &&
                    'Registro de auditoría sincronizado: 184 contactos, 342 pólizas vigentes y 100% de interacciones VoIP/WhatsApp respaldadas con sello de tiempo.'}
                  {modal.type === 'broker-bot' &&
                    'WhatsApp Business Gateway operativo con 184 plantillas aprobadas por Meta para Zurich, Chubb, GNP y Mapfre.'}
                  {modal.type === 'support' &&
                    'Equipo de soporte técnico Segurplus disponible en soporte@segurplus.io · Tiempo de respuesta promedio: 8 minutos.'}
                </p>
              )}
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => {
                    onNotify('Configuración verificada y guardada.');
                    onClose();
                  }}
                  className="px-4 py-2 rounded-lg bg-primary-container text-on-primary font-semibold cursor-pointer"
                >
                  Entendido
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
