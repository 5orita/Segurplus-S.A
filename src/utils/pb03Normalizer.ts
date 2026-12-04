import {
  ConnectorOrigin,
  ExpiryRuleConfig,
  RenewalCase,
  TimelineEntry,
  UrgencyBucket,
} from '../types/segurplus';

export interface ExternalEmailRawPayload {
  source: 'email_connector';
  messageId: string;
  sentAtIso: string;
  fromAgent: string;
  subject: string;
  snippet: string;
  recipientEmail: string;
  attachment?: string;
}

export interface ExternalChatRawPayload {
  source: 'whatsapp_connector';
  conversationId: string;
  createdAtIso: string;
  operatorName: string;
  templateName: string;
  messageText: string;
  clientReply?: string;
}

export type RawExternalInteraction =
  | ExternalEmailRawPayload
  | ExternalChatRawPayload;

export function classifyUrgencyBucket(daysRemaining: number): UrgencyBucket {
  if (daysRemaining <= 7) return '7d';
  if (daysRemaining <= 15) return '15d';
  return '30d';
}

export function getUrgencyBucketLabel(bucket: UrgencyBucket): string {
  if (bucket === '7d') return 'Urgencia 7 días (Crítica)';
  if (bucket === '15d') return 'Urgencia 15 días (Seguimiento)';
  return 'Urgencia 30 días (Preventiva)';
}

export function sortTimelineChronologically(
  entries: TimelineEntry[],
  order: 'desc' | 'asc' = 'desc'
): TimelineEntry[] {
  return [...entries].sort((a, b) => {
    const timeA = Date.parse(a.occurredAt) || 0;
    const timeB = Date.parse(b.occurredAt) || 0;
    return order === 'desc' ? timeB - timeA : timeA - timeB;
  });
}

export function formatReadableTimestamp(isoDate: string): string {
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return isoDate;
  return date.toLocaleString('es-CL', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

/**
 * PB-03: Normalizes heterogeneous payloads from base external channels
 * (Correo y Chat) into the Common Interaction Model before insertion.
 */
export function normalizeExternalEventToInteraction(
  raw: RawExternalInteraction
): TimelineEntry {
  if (raw.source === 'email_connector') {
    const connectorOrigin: ConnectorOrigin = 'Correo (Base)';
    return {
      id: `pb03-mail-${Date.now()}-${Math.floor(Math.random() * 999)}`,
      type: 'email',
      title: raw.subject,
      statusTag: 'Normalizado PB-03 · Correo',
      meta: `Enviado a: ${raw.recipientEmail} · Agente: ${raw.fromAgent}`,
      timestamp: formatReadableTimestamp(raw.sentAtIso),
      occurredAt: raw.sentAtIso,
      summary: raw.subject,
      agent: raw.fromAgent,
      traceId: `TRC-MAIL-${raw.messageId.toUpperCase()}`,
      connectorOrigin,
      body: raw.snippet,
      attachmentName: raw.attachment,
    };
  }

  const connectorOrigin: ConnectorOrigin = 'Chat WhatsApp (Base)';
  return {
    id: `pb03-chat-${Date.now()}-${Math.floor(Math.random() * 999)}`,
    type: 'whatsapp',
    title: `Chat WhatsApp · ${raw.templateName}`,
    statusTag: 'Normalizado PB-03 · Chat',
    meta: `Conector Chat Base · Agente: ${raw.operatorName}`,
    timestamp: formatReadableTimestamp(raw.createdAtIso),
    occurredAt: raw.createdAtIso,
    summary:
      raw.messageText.length > 72
        ? `${raw.messageText.slice(0, 72)}...`
        : raw.messageText,
    agent: raw.operatorName,
    traceId: `TRC-CHAT-${raw.conversationId.toUpperCase()}`,
    connectorOrigin,
    body: raw.messageText,
    whatsappReply: raw.clientReply,
  };
}

export function evaluateActiveRenewalsByRules(
  renewals: RenewalCase[],
  rules: ExpiryRuleConfig[]
): Record<UrgencyBucket, RenewalCase[]> {
  const enabledBuckets = new Set(
    rules.filter((r) => r.enabled).map((r) => r.bucket)
  );
  const grouped: Record<UrgencyBucket, RenewalCase[]> = {
    '7d': [],
    '15d': [],
    '30d': [],
  };

  for (const item of renewals) {
    if (item.stage === 'renovada') continue;
    const bucket = classifyUrgencyBucket(item.daysRemaining);
    if (!enabledBuckets.has(bucket) && item.daysRemaining <= 30) {
      // If rule is disabled, still keep track of <=30 only if rule enabled
      continue;
    }
    if (item.daysRemaining <= 30 || bucket === '30d') {
      grouped[bucket].push(item);
    }
  }

  grouped['7d'].sort((a, b) => a.daysRemaining - b.daysRemaining);
  grouped['15d'].sort((a, b) => a.daysRemaining - b.daysRemaining);
  grouped['30d'].sort((a, b) => a.daysRemaining - b.daysRemaining);

  return grouped;
}
