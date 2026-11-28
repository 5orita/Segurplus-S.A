import { ClientRecord } from '../types/segurplus';

export type SearchCriterion = 'all' | 'rut' | 'nombre' | 'poliza';

export interface ClientSearchMatch {
  client: ClientRecord;
  matchType: 'RUT' | 'Nombre' | 'N° Póliza';
  matchDetail: string;
}

export function normalizeText(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

export function normalizeRutOrId(value: string): string {
  return value.replace(/[.\-\s]/g, '').toLowerCase();
}

export function searchClientsByQuery(
  clients: ClientRecord[],
  rawQuery: string,
  criterion: SearchCriterion = 'all'
): ClientSearchMatch[] {
  const qText = normalizeText(rawQuery);
  const qRut = normalizeRutOrId(rawQuery);

  if (!qText) return [];

  const matches: ClientSearchMatch[] = [];

  for (const client of clients) {
    const rutNorm = normalizeRutOrId(client.taxId);
    const nameNorm = normalizeText(client.name);
    const entityNorm = normalizeText(client.entityType);

    const rutMatched =
      qRut.length > 0 &&
      (rutNorm.includes(qRut) || normalizeText(client.taxId).includes(qText));

    const nameMatched =
      nameNorm.includes(qText) || entityNorm.includes(qText);

    const matchedPolicy = client.policies.find(
      (p) =>
        normalizeText(p.policyNumber).includes(qText) ||
        normalizeRutOrId(p.policyNumber).includes(qRut)
    );
    const matchedBadge = client.policyBadges.find((b) =>
      normalizeText(b.label).includes(qText)
    );
    const policyMatched = Boolean(matchedPolicy || matchedBadge);

    if (criterion === 'rut') {
      if (rutMatched) {
        matches.push({
          client,
          matchType: 'RUT',
          matchDetail: client.taxId,
        });
      }
    } else if (criterion === 'nombre') {
      if (nameMatched) {
        matches.push({
          client,
          matchType: 'Nombre',
          matchDetail: client.name,
        });
      }
    } else if (criterion === 'poliza') {
      if (policyMatched) {
        matches.push({
          client,
          matchType: 'N° Póliza',
          matchDetail:
            matchedPolicy?.policyNumber || matchedBadge?.label || client.ramo,
        });
      }
    } else {
      if (rutMatched) {
        matches.push({
          client,
          matchType: 'RUT',
          matchDetail: client.taxId,
        });
      } else if (policyMatched) {
        matches.push({
          client,
          matchType: 'N° Póliza',
          matchDetail:
            matchedPolicy?.policyNumber || matchedBadge?.label || client.ramo,
        });
      } else if (nameMatched) {
        matches.push({
          client,
          matchType: 'Nombre',
          matchDetail: client.name,
        });
      }
    }
  }

  return matches;
}
