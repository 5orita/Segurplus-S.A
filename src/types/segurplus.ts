export type NavScreen =
  | 'dashboard'
  | 'clientes'
  | 'ficha'
  | 'renovaciones'
  | 'campanas';

export type PeriodFilter = 'month' | 'last-month' | 'quarter' | 'year';

export type ClientStatus = 'cliente' | 'prospecto' | 'por_renovar';

export type RamoType =
  | 'Autos'
  | 'Salud / GMM'
  | 'Hogar'
  | 'Vida'
  | 'Flotillas'
  | 'PyME';

export interface PolicySummary {
  id: string;
  name: string;
  insurer: string;
  ramo: RamoType;
  policyNumber: string;
  annualPremium: number;
  endDate: string;
  daysLeft: number;
  deductible: string;
  coverageDetail: string;
  sumInsured?: string;
  progressPct?: number;
  isUrgent?: boolean;
}

export interface TimelineEntry {
  id: string;
  type: 'llamada' | 'whatsapp' | 'email' | 'nota' | 'emision';
  title: string;
  statusTag: string;
  meta: string;
  timestamp: string;
  body: string;
  audioFile?: {
    filename: string;
    duration: string;
    transcript: string;
  };
  whatsappReply?: string;
  comparisonRows?: {
    insurer: string;
    dotColor: string;
    coverage: string;
    deductible: string;
    premium: string;
    status: string;
    statusTone: 'success' | 'info' | 'muted';
  }[];
  attachmentName?: string;
}

export interface ClientDocument {
  id: string;
  name: string;
  meta: string;
  icon: 'picture_as_pdf' | 'badge' | 'receipt_long';
  iconColorClass: string;
}

export interface ClientRecord {
  id: string;
  code: string;
  name: string;
  initials: string;
  avatarUrl?: string;
  iconName?: string;
  entityType: string;
  taxId: string;
  phone: string;
  email: string;
  address: string;
  scheduleHint?: string;
  tenureLabel: string;
  status: ClientStatus;
  statusLabel: string;
  statusSublabel: string;
  score: number;
  ramo: RamoType;
  policiesCountLabel: string;
  policyBadges: { icon: string; label: string; urgent?: boolean }[];
  annualPremium: number;
  ltvTotal: number;
  insurerSummary: string;
  lastInteractionIcon: string;
  lastInteractionTitle: string;
  lastInteractionDetail: string;
  lastInteractionMeta: string;
  syncDetail: string;
  isVip?: boolean;
  claimsRate: string;
  policies: PolicySummary[];
  documents: ClientDocument[];
  timeline: TimelineEntry[];
}

export interface AgendaEvent {
  id: string;
  dayKey: 'lun' | 'mar' | 'mie' | 'jue' | 'vie';
  dayLabel: string;
  time: string;
  category: 'renovaciones' | 'prospectos' | 'siniestros';
  tag: string;
  title: string;
  subtitle: string;
  amount?: string;
  actionLabel?: string;
  actionIcon?: string;
  clientId?: string;
}

export interface RenewalCase {
  id: string;
  clientId: string;
  clientName: string;
  initials: string;
  policySummary: string;
  policyNumber: string;
  ramo: string;
  daysRemaining: number;
  dueDateLabel: string;
  premium: number;
  premiumPeriod: string;
  stage: 'urgente' | 'gestion' | 'renovada';
  statusBadge: string;
  alertNote?: string;
  contactName: string;
  preferredChannel: string;
  proposalStatus?: string;
  lastActivity?: string;
  advisor: string;
}

export interface CampaignItem {
  id: string;
  name: string;
  segment: string;
  icon: string;
  channels: string[];
  status: 'Activa' | 'Completada' | 'Pausada';
  volumeLabel: string;
  efficiencyMain: string;
  efficiencySub: string;
  returnMain: string;
  returnBadge: string;
  period: 'month' | 'quarter' | 'year';
}

export interface AutomationRule {
  id: string;
  title: string;
  channelBadge: string;
  icon: string;
  iconColorClass: string;
  active: boolean;
  segment: string;
  trigger: string;
  sentMetricLabel: string;
  sentMetricValue: string;
  openRate: string;
  outcomeLabel: string;
  outcomeValue: string;
}

export interface HypothesisItem {
  id: string;
  title: string;
  description: string;
  channel: string;
  priority: 'Alta' | 'Media';
  impact: string;
  status: 'Aprobada para Q4' | 'En Análisis' | 'Idea Abierta';
  author: string;
  icon: string;
}

export interface NotificationItem {
  id: string;
  title: string;
  detail: string;
  time: string;
  unread: boolean;
  targetScreen: NavScreen;
  clientId?: string;
}
