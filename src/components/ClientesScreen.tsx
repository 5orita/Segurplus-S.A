import React, { useMemo, useState } from 'react';
import { formatCLP } from '../data/mockData';
import {
  ClientRecord,
  ClientStatus,
  NavScreen,
  RamoType,
  UserProfile,
} from '../types/segurplus';
import {
  normalizeText,
  SearchCriterion,
  searchClientsByQuery,
} from '../utils/clientSearch';
import { ClientAvatar } from './ClientAvatar';
import { NewBadge } from './NewBadge';

interface ClientesScreenProps {
  clients: ClientRecord[];
  currentUser: UserProfile;
  onNavigate: (screen: NavScreen, clientId?: string) => void;
  onOpenNewClient: () => void;
  onOpenTraceability: () => void;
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
  onOpenBrokerBotConfig: () => void;
  onNotify: (msg: string) => void;
}

export const ClientesScreen: React.FC<ClientesScreenProps> = ({
  clients,
  currentUser,
  onNavigate,
  onOpenNewClient,
  onOpenTraceability,
  onLogSensitiveAction,
  onOpenChannelAction,
  onOpenBrokerBotConfig,
  onNotify,
}) => {
  const [statusFilter, setStatusFilter] = useState<'all' | ClientStatus>('all');
  const [ramoFilter, setRamoFilter] = useState<'all' | RamoType>('all');
  const [searchCriterion, setSearchCriterion] =
    useState<SearchCriterion>('all');
  const [query, setQuery] = useState('');
  const [sortBy, setSortBy] = useState<
    'priority' | 'score' | 'premium' | 'alpha'
  >('priority');
  const [pageSize, setPageSize] = useState(5);
  const [currentPage, setCurrentPage] = useState(1);

  const counts = useMemo(() => {
    const baseExtra = Math.max(0, clients.length - 5);
    return {
      all: 184 + baseExtra,
      cliente: 132 + clients.filter((c) => c.status === 'cliente').length - 3,
      prospecto:
        52 + clients.filter((c) => c.status === 'prospecto').length - 1,
      por_renovar:
        7 + clients.filter((c) => c.status === 'por_renovar').length - 1,
    };
  }, [clients]);

  const filteredClients = useMemo(() => {
    const trimmed = query.trim();
    const matchedIds = trimmed
      ? new Set(
          searchClientsByQuery(clients, trimmed, searchCriterion).map(
            (m) => m.client.id
          )
        )
      : null;

    const qNorm = normalizeText(trimmed);

    const list = clients.filter((c) => {
      const matchesStatus =
        statusFilter === 'all' || c.status === statusFilter;
      const matchesRamo = ramoFilter === 'all' || c.ramo === ramoFilter;
      const matchesQuery =
        !trimmed ||
        Boolean(matchedIds?.has(c.id)) ||
        (searchCriterion === 'all' &&
          (normalizeText(c.email).includes(qNorm) ||
            normalizeText(c.ramo).includes(qNorm) ||
            c.policies.some((p) =>
              normalizeText(p.insurer).includes(qNorm)
            )));
      return matchesStatus && matchesRamo && matchesQuery;
    });

    return [...list].sort((a, b) => {
      if (sortBy === 'score') return b.score - a.score;
      if (sortBy === 'premium') return b.annualPremium - a.annualPremium;
      if (sortBy === 'alpha') return a.name.localeCompare(b.name, 'es');
      const order: Record<ClientStatus, number> = {
        por_renovar: 0,
        prospecto: 1,
        cliente: 2,
      };
      return order[a.status] - order[b.status];
    });
  }, [clients, statusFilter, ramoFilter, searchCriterion, query, sortBy]);

  const totalPages = Math.max(1, Math.ceil(filteredClients.length / pageSize));
  const safePage = Math.min(currentPage, totalPages);
  const paginated = filteredClients.slice(
    (safePage - 1) * pageSize,
    safePage * pageSize
  );

  const handleExportCSV = (format: 'CSV' | 'Excel') => {
    if (!currentUser.permissions.canExportSensitiveData) {
      onNotify('Tu perfil no tiene permisos para exportar cartera sensible.');
      return;
    }
    const header = [
      'Codigo',
      'Nombre',
      'Identificacion',
      'Estado',
      'Ramo',
      'Prima_Anual_CLP',
      'Email',
      'Telefono',
    ];
    const rows = filteredClients.map((c) => [
      c.code,
      `"${c.name}"`,
      c.taxId,
      c.statusLabel,
      c.ramo,
      c.annualPremium.toString(),
      c.email,
      c.phone,
    ]);
    const csv = [header.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute(
      'download',
      `segurplus_clientes_${format.toLowerCase()}.csv`
    );
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    onLogSensitiveAction(
      `Exportación masiva de directorio (${format})`,
      `Se exportaron ${filteredClients.length} registros de clientes con RUT y contacto.`,
      `Directorio completo (${filteredClients.length} registros)`
    );
    onNotify(
      `Exportación ${format} completada (${filteredClients.length} registros) y auditada.`
    );
  };

  const resetFilters = () => {
    setStatusFilter('all');
    setRamoFilter('all');
    setSearchCriterion('all');
    setQuery('');
    setCurrentPage(1);
  };

  return (
    <div className="flex flex-col w-full">
      {/* Top Context Header Area */}
      <div className="px-4 lg:px-8 pt-6 pb-4 flex flex-col md:flex-row md:items-end justify-between gap-4 bg-surface-container-lowest shadow-sm">
        <div className="flex flex-col gap-1">
          <div className="flex flex-wrap items-center gap-2 text-secondary text-[12px] font-semibold">
            <span className="material-symbols-outlined text-[16px]">
              folder_shared
            </span>
            <span>Repositorio Centralizado &amp; Trazabilidad 360°</span>
            <span aria-hidden="true">·</span>
            <span className="text-on-surface-variant">
              Core Asegurador &amp; API Siniestros Activa
            </span>
          </div>
          <div className="flex flex-wrap items-baseline gap-3 mt-1">
            <h1 className="font-display-heading text-[28px] lg:text-[32px] font-bold text-primary tracking-tight">
              Directorio de Clientes y Prospectos
            </h1>
            <span className="text-[12px] font-semibold text-on-tertiary-container tabular-nums">
              {counts.all} registros sincronizados
            </span>
          </div>
          <p className="text-[14px] text-on-surface-variant max-w-2xl">
            Registro integral de pólizas asociadas, interacciones omnicanal (WhatsApp, VoIP, Email) y sincronización bidireccional con el Core de Pólizas y Siniestros.
          </p>
        </div>

        {/* Quick Primary Actions */}
        <div className="flex flex-wrap items-center gap-2 self-start md:self-end">
          {currentUser.permissions.canViewAuditLogs && (
            <button
              type="button"
              onClick={onOpenTraceability}
              className="h-10 px-4 rounded-lg bg-secondary-fixed/40 text-secondary hover:bg-secondary-fixed transition-all flex items-center gap-1.5 shadow-sm text-[12px] font-semibold whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span className="material-symbols-outlined text-[18px]">
                timeline
              </span>
              <span>Historial &amp; Trazabilidad</span>
              <NewBadge />
            </button>
          )}
          {currentUser.permissions.canExportSensitiveData && (
            <>
              <button
                type="button"
                onClick={() => handleExportCSV('CSV')}
                className="h-10 px-4 rounded-lg bg-surface-container-low text-primary hover:bg-surface-container transition-all flex items-center gap-2 shadow-sm text-[12px] font-semibold whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span className="material-symbols-outlined text-[18px] text-secondary">
                  file_download
                </span>
                <span>Exportar CSV</span>
              </button>
              <button
                type="button"
                onClick={() => handleExportCSV('Excel')}
                className="h-10 px-4 rounded-lg bg-surface-container-low text-primary hover:bg-surface-container transition-all flex items-center gap-2 shadow-sm text-[12px] font-semibold whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span className="material-symbols-outlined text-[18px] text-secondary">
                  table_view
                </span>
                <span>Excel</span>
              </button>
            </>
          )}
          <button
            type="button"
            onClick={onOpenNewClient}
            className="h-10 px-5 rounded-lg bg-primary text-on-primary hover:bg-primary-container transition-all flex items-center gap-2 shadow-md text-[13px] font-semibold whitespace-nowrap shrink-0 cursor-pointer"
          >
            <span className="material-symbols-outlined text-[20px] text-tertiary-fixed">
              person_add
            </span>
            <span>+ Nuevo Registro</span>
          </button>
        </div>
      </div>

      {/* Key Metrics Strip */}
      <div className="px-4 lg:px-8 py-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 bg-surface">
        <div className="p-4 rounded-xl bg-surface-container-lowest shadow-sm flex items-center justify-between">
          <div className="flex flex-col">
            <span className="text-[11px] font-semibold text-on-surface-variant uppercase tracking-wide">
              Primas Vigentes
            </span>
            <span className="font-display-heading text-primary font-bold mt-1 text-[20px] tabular-nums whitespace-nowrap">
              $465.000.000{' '}
              <span className="text-[12px] text-on-surface-variant font-normal">
                CLP
              </span>
            </span>
            <span className="text-[11px] text-on-tertiary-container flex items-center gap-1 mt-0.5 font-semibold">
              <span className="material-symbols-outlined text-[14px]">
                trending_up
              </span>
              +8.4% vs mes anterior
            </span>
          </div>
          <div className="w-12 h-12 rounded-xl bg-surface-container-low flex items-center justify-center text-secondary shrink-0">
            <span className="material-symbols-outlined text-[26px]">
              payments
            </span>
          </div>
        </div>

        <div className="p-4 rounded-xl bg-surface-container-lowest shadow-sm flex items-center justify-between">
          <div className="flex flex-col">
            <span className="text-[11px] font-semibold text-on-surface-variant uppercase tracking-wide">
              Clientes Activos
            </span>
            <span className="font-display-heading text-[28px] leading-tight text-primary font-bold mt-1 tabular-nums">
              {counts.cliente}
            </span>
            <span className="text-[11px] text-on-surface-variant flex items-center gap-1 mt-0.5">
              <span className="material-symbols-outlined text-[14px] text-on-tertiary-container">
                verified
              </span>
              98.2% retención interanual
            </span>
          </div>
          <div className="w-12 h-12 rounded-xl bg-surface-container-low flex items-center justify-center text-primary-container shrink-0">
            <span className="material-symbols-outlined text-[26px]">
              groups
            </span>
          </div>
        </div>

        <div className="p-4 rounded-xl bg-surface-container-lowest shadow-sm flex items-center justify-between">
          <div className="flex flex-col">
            <span className="text-[11px] font-semibold text-on-surface-variant uppercase tracking-wide">
              Prospectos SQL
            </span>
            <span className="font-display-heading text-[28px] leading-tight text-secondary font-bold mt-1 tabular-nums">
              {counts.prospecto}
            </span>
            <span className="text-[11px] text-secondary flex items-center gap-1 mt-0.5 font-semibold">
              <span className="material-symbols-outlined text-[14px]">
                local_fire_department
              </span>
              14 con score &gt;85%
            </span>
          </div>
          <div className="w-12 h-12 rounded-xl bg-secondary-fixed/30 flex items-center justify-center text-secondary shrink-0">
            <span className="material-symbols-outlined text-[26px]">hub</span>
          </div>
        </div>

        <div className="p-4 rounded-xl bg-surface-container-lowest shadow-sm flex items-center justify-between">
          <div className="flex flex-col">
            <span className="text-[11px] font-semibold text-on-surface-variant uppercase tracking-wide">
              Atención Crítica
            </span>
            <span className="font-display-heading text-[28px] leading-tight text-error font-bold mt-1 tabular-nums">
              {counts.por_renovar}
            </span>
            <span className="text-[11px] text-error flex items-center gap-1 mt-0.5 font-semibold">
              <span className="material-symbols-outlined text-[14px]">
                warning
              </span>
              Vencimientos &lt; 15 días
            </span>
          </div>
          <div className="w-12 h-12 rounded-xl bg-error-container/40 flex items-center justify-center text-error shrink-0">
            <span className="material-symbols-outlined text-[26px]">
              event_repeat
            </span>
          </div>
        </div>
      </div>

      {/* Filtering, Tabs & Search Matrix */}
      <div className="px-4 lg:px-8 pb-4">
        <div className="p-4 rounded-2xl bg-surface-container-lowest shadow-sm flex flex-col gap-4">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-1.5 p-1 bg-surface-container-low rounded-xl">
              {(
                [
                  { id: 'all', label: 'Todos', count: counts.all },
                  {
                    id: 'cliente',
                    label: 'Clientes Activos',
                    count: counts.cliente,
                  },
                  {
                    id: 'prospecto',
                    label: 'Prospectos Calificados',
                    count: counts.prospecto,
                  },
                  {
                    id: 'por_renovar',
                    label: 'Por Renovar',
                    count: counts.por_renovar,
                  },
                ] as const
              ).map((tab) => {
                const active = statusFilter === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => {
                      setStatusFilter(tab.id);
                      setCurrentPage(1);
                    }}
                    className={`px-3.5 py-2 rounded-lg text-[12px] transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                      active
                        ? 'bg-surface-container-lowest text-primary shadow-sm font-bold'
                        : 'text-on-surface-variant hover:text-on-surface font-medium'
                    }`}
                  >
                    {tab.label}{' '}
                    <span className="ml-1 font-code-num text-[11px] opacity-80">
                      ({tab.count})
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 flex-1 max-w-2xl">
              <div className="flex items-center gap-1 p-1 bg-surface-container-low rounded-xl shrink-0">
                <NewBadge className="ml-1 mr-0.5" />
                {(
                  [
                    { id: 'all', label: 'Todos' },
                    { id: 'rut', label: 'RUT' },
                    { id: 'nombre', label: 'Nombre' },
                    { id: 'poliza', label: 'N° Póliza' },
                  ] as const
                ).map((crit) => {
                  const active = searchCriterion === crit.id;
                  return (
                    <button
                      key={crit.id}
                      type="button"
                      onClick={() => {
                        setSearchCriterion(crit.id);
                        setCurrentPage(1);
                      }}
                      className={`px-2.5 py-1.5 rounded-lg text-[11px] font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                        active
                          ? 'bg-primary-container text-on-primary shadow-2xs'
                          : 'text-on-surface-variant hover:text-on-surface'
                      }`}
                    >
                      {crit.label}
                    </button>
                  );
                })}
              </div>

              <div className="relative flex-1">
                <span className="material-symbols-outlined absolute left-3.5 top-2.5 text-on-surface-variant text-[20px]">
                  search
                </span>
                <input
                  type="text"
                  value={query}
                  onChange={(e) => {
                    setQuery(e.target.value);
                    setCurrentPage(1);
                  }}
                  placeholder="Buscar por RUT (con o sin puntos), nombre o N° de póliza..."
                  className="w-full h-10 pl-11 pr-10 bg-surface-container-low rounded-xl text-[13px] text-on-surface placeholder:text-on-surface-variant focus:outline-none focus:ring-2 focus:ring-secondary/40 transition-all"
                />
                {query && (
                  <button
                    type="button"
                    onClick={() => setQuery('')}
                    aria-label="Limpiar búsqueda"
                    className="absolute right-3 top-2.5 text-on-surface-variant hover:text-on-surface cursor-pointer"
                  >
                    <span className="material-symbols-outlined text-[18px]">
                      close
                    </span>
                  </button>
                )}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[11px] font-semibold text-on-surface-variant uppercase mr-1">
                Ramo de Cobertura:
              </span>
              {(
                [
                  { id: 'all', label: 'Todos', icon: null },
                  { id: 'Autos', label: 'Autos', icon: 'directions_car' },
                  {
                    id: 'Salud / GMM',
                    label: 'Salud / GMM',
                    icon: 'medical_services',
                  },
                  { id: 'Hogar', label: 'Hogar', icon: 'cottage' },
                  { id: 'Vida', label: 'Vida', icon: 'volunteer_activism' },
                  {
                    id: 'Flotillas',
                    label: 'Flotillas',
                    icon: 'local_shipping',
                  },
                ] as const
              ).map((r) => {
                const active = ramoFilter === r.id;
                return (
                  <button
                    key={r.id}
                    type="button"
                    onClick={() => {
                      setRamoFilter(r.id);
                      setCurrentPage(1);
                    }}
                    className={`px-3 py-1.5 rounded-lg text-[12px] transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer ${
                      active
                        ? 'bg-surface-container text-primary font-semibold'
                        : 'bg-surface-container-low text-on-surface-variant hover:bg-surface-container hover:text-on-surface'
                    }`}
                  >
                    {r.icon && (
                      <span className="material-symbols-outlined text-[16px]">
                        {r.icon}
                      </span>
                    )}
                    <span>{r.label}</span>
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-3 text-on-surface-variant text-[12px]">
              <div className="flex items-center gap-2">
                <span>Ordenar:</span>
                <select
                  value={sortBy}
                  onChange={(e) =>
                    setSortBy(
                      e.target.value as
                        | 'priority'
                        | 'score'
                        | 'premium'
                        | 'alpha'
                    )
                  }
                  className="bg-surface-container-low px-3 py-1.5 rounded-lg text-[12px] font-semibold text-on-surface focus:outline-none cursor-pointer"
                >
                  <option value="priority">Prioridad / Vencimiento Próximo</option>
                  <option value="score">Score de Conversión (Mayor)</option>
                  <option value="premium">Mayor Prima Facturada</option>
                  <option value="alpha">Alfabético (A-Z)</option>
                </select>
              </div>
              <span aria-hidden="true">|</span>
              <span className="font-code-num text-primary font-semibold">
                {filteredClients.length} de {counts.all} mostrados
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Primary Interactive Directory Grid */}
      <div className="px-4 lg:px-8 pb-8 flex flex-col gap-5">
        <div className="overflow-hidden rounded-2xl bg-surface-container-lowest shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-surface-container-low/80 text-on-surface-variant text-[11px] font-semibold uppercase tracking-wider h-11">
                  <th className="py-2 px-4">
                    Cliente / Prospecto &amp; Identificación
                  </th>
                  <th className="py-2 px-4">Estado &amp; Calificación</th>
                  <th className="py-2 px-4">Pólizas Asociadas &amp; Ramo</th>
                  <th className="py-2 px-4">Trazabilidad de Interacciones</th>
                  <th className="py-2 px-4">Sincronización Core</th>
                  <th className="py-2 px-4 text-right">Acciones Rápidas</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-surface-container-low text-on-surface">
                {paginated.map((c) => (
                  <tr
                    key={c.id}
                    className="hover:bg-surface-container-low/40 transition-colors"
                  >
                    <td className="py-4 px-4">
                      <div className="flex items-center gap-3">
                        <ClientAvatar client={c} showOnlineDot />
                        <div className="flex flex-col min-w-0">
                          <button
                            type="button"
                            onClick={() => onNavigate('ficha', c.id)}
                            className="text-[14px] text-primary font-bold hover:text-secondary cursor-pointer flex items-center gap-1 text-left"
                          >
                            <span>{c.name}</span>
                            <span className="material-symbols-outlined text-[15px] text-secondary">
                              open_in_new
                            </span>
                          </button>
                          <span className="font-code-num text-[12px] text-on-surface-variant">
                            RUT / ID: {c.taxId} · {c.entityType}
                          </span>
                          <span className="text-[11px] text-on-surface-variant mt-0.5">
                            {c.phone} · {c.email}
                          </span>
                        </div>
                      </div>
                    </td>

                    <td className="py-4 px-4">
                      <div
                        className={`text-[12px] font-bold flex items-center gap-1.5 ${
                          c.status === 'por_renovar'
                            ? 'text-error'
                            : c.status === 'prospecto'
                            ? 'text-secondary'
                            : 'text-primary'
                        }`}
                      >
                        <span>{c.statusLabel}</span>
                      </div>
                      <div
                        className={`text-[11px] mt-1 font-medium ${
                          c.status === 'por_renovar'
                            ? 'text-error'
                            : 'text-on-surface-variant'
                        }`}
                      >
                        {c.statusSublabel}
                      </div>
                    </td>

                    <td className="py-4 px-4">
                      <div className="flex flex-col gap-1">
                        <span className="font-code-num text-[11px] font-bold text-primary">
                          {c.policiesCountLabel}
                        </span>
                        <div className="flex flex-wrap gap-1.5 text-[11px] text-on-surface-variant">
                          {c.policyBadges.map((b, i) => (
                            <span
                              key={i}
                              className={`inline-flex items-center gap-1 ${
                                b.urgent ? 'text-error font-semibold' : ''
                              }`}
                            >
                              <span className="material-symbols-outlined text-[13px] text-secondary">
                                {b.icon}
                              </span>
                              {b.label}
                            </span>
                          ))}
                        </div>
                        <span className="font-code-num text-[12px] text-on-surface font-medium mt-0.5 tabular-nums">
                          {formatCLP(c.annualPremium)} CLP / Anual
                        </span>
                      </div>
                    </td>

                    <td className="py-4 px-4">
                      <div className="flex flex-col">
                        <div
                          className={`flex items-center gap-1.5 text-[12px] font-semibold ${
                            c.status === 'por_renovar'
                              ? 'text-error'
                              : 'text-on-surface'
                          }`}
                        >
                          <span className="material-symbols-outlined text-[16px] text-secondary">
                            {c.lastInteractionIcon}
                          </span>
                          <span>{c.lastInteractionTitle}</span>
                        </div>
                        <span className="text-[11px] text-on-surface-variant mt-0.5">
                          {c.lastInteractionDetail}
                        </span>
                        <span className="text-[10px] text-secondary flex items-center gap-0.5 mt-0.5 font-medium">
                          {c.lastInteractionMeta}
                        </span>
                      </div>
                    </td>

                    <td className="py-4 px-4">
                      <div className="flex flex-col gap-1">
                        <div className="inline-flex items-center gap-1 text-on-tertiary-fixed-variant text-[11px] font-semibold">
                          <span className="material-symbols-outlined text-[14px] text-on-tertiary-container">
                            check_circle
                          </span>
                          <span>Sincronizado Core Pólizas &amp; Siniestros</span>
                        </div>
                        <span className="text-[10px] font-code-num text-on-surface-variant">
                          {c.syncDetail}
                        </span>
                      </div>
                    </td>

                    <td className="py-4 px-4 text-right">
                      <div className="flex items-center justify-end gap-2">
                        {c.status === 'por_renovar' ? (
                          <button
                            type="button"
                            onClick={() => onNavigate('renovaciones')}
                            className="px-3.5 py-1.5 rounded-lg bg-primary text-on-primary hover:bg-primary-container text-[12px] font-semibold transition-all shadow-sm flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
                          >
                            <span className="material-symbols-outlined text-[16px] text-secondary-container">
                              autorenew
                            </span>
                            Renovar Ahora
                          </button>
                        ) : c.status === 'prospecto' ? (
                          <button
                            type="button"
                            onClick={() =>
                              onOpenChannelAction(
                                'Llamada VoIP',
                                c.name,
                                c.id
                              )
                            }
                            className="px-3.5 py-1.5 rounded-lg bg-secondary text-on-secondary hover:bg-on-secondary-container text-[12px] font-semibold transition-all shadow-sm flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
                          >
                            <span className="material-symbols-outlined text-[16px]">
                              call
                            </span>
                            Contactar
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() =>
                              onOpenChannelAction('WhatsApp', c.name, c.id)
                            }
                            title="WhatsApp Directo"
                            className="w-9 h-9 rounded-lg bg-surface-container-high hover:bg-tertiary-fixed text-primary flex items-center justify-center transition-all shadow-sm cursor-pointer"
                          >
                            <span className="material-symbols-outlined text-[18px]">
                              chat
                            </span>
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => onNavigate('ficha', c.id)}
                          className="px-3 py-1.5 rounded-lg bg-surface-container hover:bg-surface-container-high text-primary text-[12px] font-semibold transition-all shadow-sm flex items-center gap-1 whitespace-nowrap cursor-pointer"
                        >
                          <span className="material-symbols-outlined text-[16px]">
                            visibility
                          </span>
                          Ficha
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Empty State */}
          {filteredClients.length === 0 && (
            <div className="p-10 flex flex-col items-center justify-center text-center">
              <div className="w-14 h-14 rounded-full bg-surface-container flex items-center justify-center text-on-surface-variant mb-3">
                <span className="material-symbols-outlined text-[28px]">
                  search_off
                </span>
              </div>
              <h3 className="font-display-heading text-[18px] font-semibold text-primary">
                No se encontraron registros coincidentes
              </h3>
              <p className="text-[13px] text-on-surface-variant max-w-sm mt-1">
                Intente ajustando los términos de búsqueda o removiendo los filtros de estado y ramo seleccionados.
              </p>
              <button
                type="button"
                onClick={resetFilters}
                className="mt-4 px-4 py-2 rounded-lg bg-surface-container text-primary hover:bg-surface-container-high text-[12px] font-semibold cursor-pointer"
              >
                Restablecer Filtros
              </button>
            </div>
          )}

          {/* Pagination Bar */}
          <div className="px-4 py-3 bg-surface-container-low/60 flex flex-col sm:flex-row items-center justify-between gap-3 border-t border-surface-container-low">
            <div className="flex items-center gap-3 text-on-surface-variant text-[12px]">
              <span>
                Mostrando página{' '}
                <strong className="text-primary">{safePage}</strong> de{' '}
                <strong>{totalPages}</strong>
              </span>
              <span aria-hidden="true">·</span>
              <div className="flex items-center gap-1.5">
                <span>Registros por página:</span>
                <select
                  value={pageSize}
                  onChange={(e) => {
                    setPageSize(Number(e.target.value));
                    setCurrentPage(1);
                  }}
                  className="bg-surface-container-lowest px-2 py-1 rounded text-on-surface font-code-num text-xs focus:outline-none cursor-pointer"
                >
                  <option value={5}>5</option>
                  <option value={10}>10</option>
                  <option value={25}>25</option>
                </select>
              </div>
            </div>
            <div className="flex items-center gap-1">
              <button
                type="button"
                disabled={safePage <= 1}
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                className="w-8 h-8 rounded-lg bg-surface-container-lowest text-on-surface-variant flex items-center justify-center hover:bg-surface-container transition-all disabled:opacity-40 cursor-pointer"
              >
                <span className="material-symbols-outlined text-[18px]">
                  chevron_left
                </span>
              </button>
              {Array.from({ length: totalPages }, (_, i) => i + 1).map((pg) => (
                <button
                  key={pg}
                  type="button"
                  onClick={() => setCurrentPage(pg)}
                  className={`w-8 h-8 rounded-lg font-code-num text-xs font-semibold transition-all cursor-pointer ${
                    pg === safePage
                      ? 'bg-primary text-on-primary'
                      : 'bg-surface-container-lowest text-on-surface hover:bg-surface-container'
                  }`}
                >
                  {pg}
                </button>
              ))}
              <button
                type="button"
                disabled={safePage >= totalPages}
                onClick={() =>
                  setCurrentPage((p) => Math.min(totalPages, p + 1))
                }
                className="w-8 h-8 rounded-lg bg-surface-container-lowest text-on-surface-variant flex items-center justify-center hover:bg-surface-container transition-all disabled:opacity-40 cursor-pointer"
              >
                <span className="material-symbols-outlined text-[18px]">
                  chevron_right
                </span>
              </button>
            </div>
          </div>
        </div>

        {/* Contextual Summary Panels */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 pt-1">
          <div className="p-5 rounded-2xl bg-surface-container-lowest shadow-sm flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between">
                <span className="text-[11px] uppercase tracking-wider text-secondary font-semibold">
                  Embudo de Suscripción
                </span>
                <span className="font-code-num text-[11px] text-on-tertiary-fixed-variant font-semibold">
                  En Vivo
                </span>
              </div>
              <h4 className="font-display-heading text-[18px] font-semibold text-primary mt-1">
                Prospectos en Maduración
              </h4>
              <p className="text-[13px] text-on-surface-variant mt-1">
                {counts.prospecto} oportunidades distribuidas en fases de cotización previa, evaluación médica y análisis patrimonial.
              </p>
              <div className="flex flex-col gap-2 mt-4">
                <div className="flex justify-between text-[12px] text-on-surface">
                  <span>Primer Contacto (Leads Fríos)</span>
                  <span className="font-code-num font-semibold">19 (36%)</span>
                </div>
                <div className="w-full h-2 rounded-full bg-surface-container overflow-hidden">
                  <div
                    className="h-full bg-secondary-fixed-dim rounded-full"
                    style={{ width: '36%' }}
                  />
                </div>
                <div className="flex justify-between text-[12px] text-on-surface mt-1">
                  <span>Propuesta &amp; Cotización Enviada</span>
                  <span className="font-code-num font-semibold">22 (42%)</span>
                </div>
                <div className="w-full h-2 rounded-full bg-surface-container overflow-hidden">
                  <div
                    className="h-full bg-secondary rounded-full"
                    style={{ width: '42%' }}
                  />
                </div>
                <div className="flex justify-between text-[12px] text-on-surface mt-1">
                  <span>Emisión / Cierre Inminente</span>
                  <span className="font-code-num font-semibold">11 (22%)</span>
                </div>
                <div className="w-full h-2 rounded-full bg-surface-container overflow-hidden">
                  <div
                    className="h-full bg-on-tertiary-container rounded-full"
                    style={{ width: '22%' }}
                  />
                </div>
              </div>
            </div>
            <div className="pt-4 border-t border-surface-container-low flex items-center justify-between mt-4">
              <span className="text-on-surface-variant text-xs">
                Tasa conversión mensual: <strong>24.8%</strong>
              </span>
              <button
                type="button"
                onClick={() => onNavigate('campanas')}
                className="text-[12px] text-secondary hover:text-primary font-semibold flex items-center gap-0.5 cursor-pointer"
              >
                Ver Analítica
                <span className="material-symbols-outlined text-[16px]">
                  chevron_right
                </span>
              </button>
            </div>
          </div>

          <div className="p-5 rounded-2xl bg-surface-container-lowest shadow-sm flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between">
                <span className="text-[11px] uppercase tracking-wider text-error font-semibold">
                  Acción Prioritaria
                </span>
                <span className="material-symbols-outlined text-error text-[18px]">
                  warning
                </span>
              </div>
              <h4 className="font-display-heading text-[18px] font-semibold text-primary mt-1">
                Protocolos de Renovación
              </h4>
              <p className="text-[13px] text-on-surface-variant mt-1">
                Pólizas sin renovar pueden generar huecos de responsabilidad civil y pérdida de antigüedad.
              </p>
              <div className="flex flex-col gap-2.5 mt-3">
                <div className="p-2.5 rounded-xl bg-surface-container-low flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="material-symbols-outlined text-error text-[20px]">
                      warning
                    </span>
                    <div className="flex flex-col">
                      <span className="text-[12px] text-primary font-semibold">
                        PYME Soluciones S.A.
                      </span>
                      <span className="text-[11px] text-on-surface-variant">
                        Vencimiento en 6 días · $4.050.000 CLP
                      </span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      onOpenChannelAction(
                        'Llamada VoIP',
                        'Marcos Aurelio Peña',
                        'cli-marcos'
                      )
                    }
                    className="px-2.5 py-1 rounded bg-error text-on-error font-semibold text-xs cursor-pointer"
                  >
                    Llamar
                  </button>
                </div>
                <div className="p-2.5 rounded-xl bg-surface-container-low flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="material-symbols-outlined text-secondary text-[20px]">
                      schedule
                    </span>
                    <div className="flex flex-col">
                      <span className="text-[12px] text-primary font-semibold">
                        Grupo Industrial Bajío
                      </span>
                      <span className="text-[11px] text-on-surface-variant">
                        Vence 28 Sep · Flotilla 6 camiones
                      </span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onNavigate('renovaciones')}
                    className="px-2.5 py-1 rounded bg-surface-container text-primary font-semibold text-xs hover:bg-surface-container-high cursor-pointer"
                  >
                    Agendar
                  </button>
                </div>
              </div>
            </div>
            <div className="pt-3 border-t border-surface-container-low flex items-center justify-between mt-3">
              <span className="text-on-surface-variant text-xs">
                Total prima en riesgo: <strong>$14.300.000 CLP</strong>
              </span>
              <button
                type="button"
                onClick={() => onNavigate('renovaciones')}
                className="text-[12px] text-secondary hover:text-primary font-semibold flex items-center gap-0.5 cursor-pointer"
              >
                Bandeja Renovaciones
                <span className="material-symbols-outlined text-[16px]">
                  chevron_right
                </span>
              </button>
            </div>
          </div>

          <div className="p-5 rounded-2xl bg-primary text-on-primary shadow-sm flex flex-col justify-between relative overflow-hidden">
            <div>
              <div className="flex items-center justify-between">
                <span className="text-[11px] uppercase tracking-wider text-secondary-container font-semibold">
                  Integración de Mensajería
                </span>
                <span className="material-symbols-outlined text-secondary-container text-[20px]">
                  bolt
                </span>
              </div>
              <h4 className="font-display-heading text-[18px] font-semibold text-on-primary mt-1">
                Conexión con Broker Bot
              </h4>
              <p className="text-[13px] text-inverse-primary/80 mt-1">
                Los recordatorios de pago y confirmaciones de emisión se envían vía WhatsApp Business API con confirmación de lectura encriptada.
              </p>
              <div className="mt-4 p-3 rounded-xl bg-primary-container/80 flex items-center gap-3">
                <div className="w-8 h-8 rounded-lg bg-tertiary-fixed text-tertiary-container flex items-center justify-center font-bold shrink-0">
                  <span className="material-symbols-outlined text-[18px]">
                    mark_chat_read
                  </span>
                </div>
                <div className="flex flex-col text-xs text-inverse-primary">
                  <span className="font-semibold text-on-primary">
                    WhatsApp Gateway Operativo
                  </span>
                  <span>
                    184 plantillas sincronizadas con Zurich, Chubb y Mapfre.
                  </span>
                </div>
              </div>
            </div>
            <div className="pt-4 mt-4 border-t border-on-primary-fixed-variant/40 flex items-center justify-between">
              <span className="text-xs text-inverse-primary">
                Webhook: Activo
              </span>
              {currentUser.permissions.canManageAutomations && (
                <button
                  type="button"
                  onClick={onOpenBrokerBotConfig}
                  className="px-3 py-1.5 rounded-lg bg-secondary-container text-on-secondary-container hover:bg-secondary-fixed transition-colors text-[12px] font-semibold flex items-center gap-1 whitespace-nowrap cursor-pointer"
                >
                  <span>Configurar Disparadores</span>
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
