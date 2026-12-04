import React, { useMemo, useRef, useState, useEffect } from 'react';
import {
  ClientRecord,
  NavScreen,
  NotificationItem,
  PeriodFilter,
  UrgencyBucket,
  UserProfile,
} from '../types/segurplus';
import {
  SearchCriterion,
  searchClientsByQuery,
} from '../utils/clientSearch';
import { ClientAvatar } from './ClientAvatar';
import { NewBadge } from './NewBadge';

interface LayoutShellProps {
  activeScreen: NavScreen;
  onNavigate: (screen: NavScreen, clientId?: string) => void;
  period: PeriodFilter;
  onPeriodChange: (period: PeriodFilter) => void;
  clients: ClientRecord[];
  notifications: NotificationItem[];
  currentUser: UserProfile;
  allUsers: UserProfile[];
  onSwitchUser: (userId: string) => void;
  onMarkAllRead: () => void;
  onAttendNotification: (notificationId: string) => void;
  onOpenAuditModal: () => void;
  onOpenSupport: () => void;
  onOpenQuickSearch: () => void;
  children: React.ReactNode;
}

const NAV_ITEMS: { id: NavScreen; label: string; icon: string }[] = [
  { id: 'dashboard', label: 'Dashboard Principal', icon: 'grid_view' },
  { id: 'clientes', label: 'Clientes y Prospectos', icon: 'contacts' },
  { id: 'ficha', label: 'Ficha de Cliente', icon: 'badge' },
  { id: 'renovaciones', label: 'Renovaciones', icon: 'autorenew' },
  { id: 'campanas', label: 'Campañas y Analítica', icon: 'insights' },
];

const INLINE_CRITERIA: { id: SearchCriterion; label: string }[] = [
  { id: 'all', label: 'Todos' },
  { id: 'rut', label: 'RUT' },
  { id: 'nombre', label: 'Nombre' },
  { id: 'poliza', label: 'N° Póliza' },
];

export const LayoutShell: React.FC<LayoutShellProps> = ({
  activeScreen,
  onNavigate,
  period,
  onPeriodChange,
  clients,
  notifications,
  currentUser,
  allUsers,
  onSwitchUser,
  onMarkAllRead,
  onAttendNotification,
  onOpenAuditModal,
  onOpenSupport,
  onOpenQuickSearch,
  children,
}) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [globalQuery, setGlobalQuery] = useState('');
  const [inlineCriterion, setInlineCriterion] =
    useState<SearchCriterion>('all');
  const [highlightedIndex, setHighlightedIndex] = useState(0);
  const [searchOpen, setSearchOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const searchRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const notifRef = useRef<HTMLDivElement>(null);
  const profileRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (searchRef.current && !searchRef.current.contains(e.target as Node)) {
        setSearchOpen(false);
      }
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setNotifOpen(false);
      }
      if (
        profileRef.current &&
        !profileRef.current.contains(e.target as Node)
      ) {
        setProfileMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const searchResults = useMemo(() => {
    if (!globalQuery.trim()) {
      return clients.slice(0, 4).map((client) => ({
        client,
        matchType: 'Nombre' as const,
        matchDetail: client.taxId,
      }));
    }
    return searchClientsByQuery(clients, globalQuery, inlineCriterion);
  }, [clients, globalQuery, inlineCriterion]);

  useEffect(() => {
    setHighlightedIndex(0);
  }, [globalQuery, inlineCriterion]);

  const handleSelectSearchResult = (clientId: string) => {
    onNavigate('ficha', clientId);
    setSearchOpen(false);
    setGlobalQuery('');
  };

  const handleHeaderSearchKeyDown = (
    e: React.KeyboardEvent<HTMLInputElement>
  ) => {
    if (e.key === 'Escape') {
      setSearchOpen(false);
      searchInputRef.current?.blur();
      return;
    }
    if (!searchOpen) return;
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setHighlightedIndex((prev) =>
        searchResults.length === 0 ? 0 : (prev + 1) % searchResults.length
      );
      return;
    }
    if (e.key === 'ArrowUp') {
      e.preventDefault();
      setHighlightedIndex((prev) =>
        searchResults.length === 0
          ? 0
          : (prev - 1 + searchResults.length) % searchResults.length
      );
      return;
    }
    if (e.key === 'Enter' && searchResults[highlightedIndex]) {
      e.preventDefault();
      handleSelectSearchResult(searchResults[highlightedIndex].client.id);
    }
  };

  const unreadCount = notifications.filter((n) => n.unread).length;

  return (
    <div className="min-h-screen bg-surface text-on-surface">
      {/* Mobile Overlay */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 bg-primary/40 backdrop-blur-xs z-40 lg:hidden"
          onClick={() => setMobileMenuOpen(false)}
        />
      )}

      {/* Fixed Sidebar */}
      <aside
        className={`fixed left-0 top-0 h-full w-64 bg-surface-container-lowest shadow-[0_1px_8px_rgba(0,0,0,0.04)] z-50 flex flex-col justify-between transition-transform duration-200 lg:translate-x-0 ${
          mobileMenuOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex flex-col">
          {/* Brand Logo */}
          <button
            type="button"
            onClick={() => {
              onNavigate('dashboard');
              setMobileMenuOpen(false);
            }}
            className="h-16 px-6 flex items-center gap-2.5 text-left hover:opacity-90 transition-opacity cursor-pointer"
          >
            <div className="w-9 h-9 rounded-lg bg-primary-container flex items-center justify-center text-on-tertiary-container shadow-sm shrink-0">
              <span className="material-symbols-outlined text-[20px]">
                verified_user
              </span>
            </div>
            <div className="flex flex-col">
              <span className="font-display-heading text-[18px] font-bold text-primary-container tracking-tight leading-none">
                Segurplus
              </span>
              <span className="text-[11px] text-on-surface-variant font-medium mt-0.5">
                Plataforma de Seguros
              </span>
            </div>
          </button>

          {/* 1-Click Fast Client Lookup Trigger */}
          <div className="px-4 pt-1 pb-3">
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                onOpenQuickSearch();
              }}
              className="w-full px-3 py-2.5 rounded-xl bg-secondary-fixed/40 hover:bg-secondary-fixed/70 text-primary transition-colors flex items-center justify-between gap-2 cursor-pointer"
            >
              <span className="flex items-center gap-2 text-[13px] font-bold whitespace-nowrap">
                <span className="material-symbols-outlined text-[18px] text-secondary">
                  person_search
                </span>
                <span>Búsqueda Rápida</span>
                <NewBadge />
              </span>
              <kbd className="font-code-num text-[10px] font-semibold text-secondary bg-surface-container-lowest px-1.5 py-0.5 rounded shadow-2xs">
                ⌘K
              </kbd>
            </button>
          </div>

          <div className="px-4 py-2">
            <span className="text-[11px] font-semibold tracking-wider text-on-surface-variant uppercase px-2">
              Navegación Principal
            </span>
          </div>

          <nav className="flex flex-col gap-1 px-4" aria-label="Principal">
            {NAV_ITEMS.map((item) => {
              const isActive = activeScreen === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  aria-current={isActive ? 'page' : undefined}
                  onClick={() => {
                    onNavigate(item.id);
                    setMobileMenuOpen(false);
                  }}
                  className={`flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-left transition-all whitespace-nowrap cursor-pointer ${
                    isActive
                      ? 'bg-primary-container text-on-primary font-bold shadow-sm'
                      : 'text-on-surface-variant hover:bg-surface-container-low hover:text-on-surface font-semibold'
                  }`}
                >
                  <span className="material-symbols-outlined text-[20px]">
                    {item.icon}
                  </span>
                  <span className="text-[14px] leading-5">{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        {/* Bottom Support Card */}
        <button
          type="button"
          onClick={onOpenSupport}
          className="p-4 m-4 bg-surface-container-low hover:bg-surface-container rounded-xl flex items-center justify-between text-left transition-colors cursor-pointer"
        >
          <div className="flex items-center gap-2.5">
            <span className="material-symbols-outlined text-secondary text-[22px]">
              headset_mic
            </span>
            <div>
              <p className="text-[12px] text-on-surface font-semibold leading-4">
                Soporte Broker
              </p>
              <p className="text-[11px] text-on-surface-variant leading-3.5 mt-0.5">
                soporte@segurplus.io
              </p>
            </div>
          </div>
          <span className="material-symbols-outlined text-[16px] text-on-surface-variant">
            chevron_right
          </span>
        </button>
      </aside>

      {/* Main Content Shell */}
      <div className="lg:pl-64 flex flex-col min-h-screen">
        {/* Top Fixed Header */}
        <header className="fixed top-0 left-0 lg:left-64 right-0 h-16 bg-surface-container-lowest/90 backdrop-blur-xl shadow-[0_1px_8px_rgba(0,0,0,0.04)] z-40 px-4 lg:px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 flex-1 max-w-xl" ref={searchRef}>
            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              className="lg:hidden w-9 h-9 rounded-lg bg-surface-container-low flex items-center justify-center text-on-surface hover:bg-surface-container"
              aria-label="Abrir menú"
            >
              <span className="material-symbols-outlined text-[20px]">menu</span>
            </button>

            <div className="relative flex-1">
              <span className="material-symbols-outlined absolute left-3 top-2.5 text-on-surface-variant text-[20px] pointer-events-none">
                search
              </span>
              <input
                ref={searchInputRef}
                type="text"
                value={globalQuery}
                onFocus={() => setSearchOpen(true)}
                onKeyDown={handleHeaderSearchKeyDown}
                onChange={(e) => {
                  setGlobalQuery(e.target.value);
                  setSearchOpen(true);
                }}
                placeholder="Buscar cliente por RUT, nombre o N° de póliza..."
                className="w-full h-10 pl-10 pr-24 bg-surface-container-low rounded-lg text-[13px] text-on-surface placeholder:text-on-surface-variant focus:outline-none focus:ring-2 focus:ring-secondary/30 transition-all"
              />
              <div className="absolute right-2 top-1.5 flex items-center gap-1">
                {globalQuery && (
                  <button
                    type="button"
                    onClick={() => {
                      setGlobalQuery('');
                      searchInputRef.current?.focus();
                    }}
                    className="w-7 h-7 flex items-center justify-center text-on-surface-variant hover:text-on-surface cursor-pointer"
                    aria-label="Limpiar búsqueda"
                  >
                    <span className="material-symbols-outlined text-[18px]">
                      close
                    </span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setSearchOpen(false);
                    onOpenQuickSearch();
                  }}
                  title="Abrir búsqueda rápida (Ctrl+K / ⌘K)"
                  className="h-7 px-2 rounded-md bg-surface-container-lowest hover:bg-surface-container text-[11px] font-code-num font-semibold text-secondary shadow-2xs cursor-pointer whitespace-nowrap"
                >
                  ⌘K
                </button>
              </div>

              {/* Search Instant Results Dropdown (<= 2 steps) */}
              {searchOpen && (
                <div className="absolute left-0 right-0 top-12 bg-surface-container-lowest rounded-xl shadow-xl border border-surface-container overflow-hidden z-50">
                  <div className="px-3 py-2 bg-surface-container-low flex flex-wrap items-center justify-between gap-2 border-b border-surface-container">
                    <div className="flex items-center gap-1 flex-wrap">
                      {INLINE_CRITERIA.map((crit) => {
                        const active = inlineCriterion === crit.id;
                        return (
                          <button
                            key={crit.id}
                            type="button"
                            onClick={() => {
                              setInlineCriterion(crit.id);
                              searchInputRef.current?.focus();
                            }}
                            className={`px-2 py-1 rounded-md text-[11px] font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                              active
                                ? 'bg-primary-container text-on-primary'
                                : 'bg-surface-container-lowest text-on-surface-variant hover:text-on-surface'
                            }`}
                          >
                            {crit.label}
                          </button>
                        );
                      })}
                    </div>
                    <div className="flex items-center gap-2">
                      <NewBadge />
                      <button
                        type="button"
                        onClick={() => {
                          onNavigate('clientes');
                          setSearchOpen(false);
                        }}
                        className="text-[11px] text-secondary hover:underline font-semibold whitespace-nowrap cursor-pointer"
                      >
                        Ver directorio
                      </button>
                    </div>
                  </div>

                  <div className="px-3 py-1.5 bg-surface-container-low/40 text-[11px] font-semibold text-on-surface-variant flex items-center justify-between">
                    <span>
                      {globalQuery.trim()
                        ? `Coincidencias (${searchResults.length})`
                        : 'Acceso inmediato · Clientes recientes'}
                    </span>
                    <span className="hidden sm:inline text-[10px]">
                      Enter para abrir ficha
                    </span>
                  </div>

                  {searchResults.length === 0 ? (
                    <div className="p-4 text-[13px] text-on-surface-variant text-center">
                      No se encontraron clientes para "{globalQuery}".
                    </div>
                  ) : (
                    <div className="divide-y divide-surface-container-low max-h-72 overflow-y-auto">
                      {searchResults.map(({ client: c, matchType, matchDetail }, idx) => {
                        const isHighlighted = idx === highlightedIndex;
                        return (
                          <button
                            key={c.id}
                            type="button"
                            onMouseEnter={() => setHighlightedIndex(idx)}
                            onClick={() => handleSelectSearchResult(c.id)}
                            className={`w-full px-3.5 py-2.5 flex items-center justify-between transition-colors text-left cursor-pointer ${
                              isHighlighted
                                ? 'bg-surface-container-low'
                                : 'hover:bg-surface-container-low/70'
                            }`}
                          >
                            <div className="flex items-center gap-2.5 min-w-0">
                              <ClientAvatar client={c} size="sm" />
                              <div className="min-w-0">
                                <div className="flex items-center gap-1.5 flex-wrap">
                                  <p className="text-[13px] font-semibold text-primary truncate">
                                    {c.name}
                                  </p>
                                  {globalQuery.trim() && (
                                    <span className="text-[10px] font-semibold text-secondary">
                                      · {matchType}: {matchDetail}
                                    </span>
                                  )}
                                </div>
                                <p className="text-[11px] text-on-surface-variant truncate font-code-num">
                                  RUT {c.taxId} ·{' '}
                                  {c.policies
                                    .map((p) => p.policyNumber)
                                    .join(', ') || c.ramo}
                                </p>
                              </div>
                            </div>
                            <span className="text-[11px] font-semibold text-secondary shrink-0 ml-2">
                              Abrir Ficha
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            {/* Period Selector */}
            <div className="hidden sm:flex items-center gap-2 bg-surface-container-low px-3 py-1.5 rounded-lg text-on-surface">
              <span className="material-symbols-outlined text-[18px] text-secondary">
                calendar_today
              </span>
              <select
                value={period}
                onChange={(e) => onPeriodChange(e.target.value as PeriodFilter)}
                aria-label="Periodo del reporte"
                className="bg-transparent text-[12px] font-semibold text-on-surface focus:outline-none cursor-pointer"
              >
                <option value="month">Este Mes (Q3 2024)</option>
                <option value="last-month">Mes Anterior</option>
                <option value="quarter">Tercer Trimestre</option>
                <option value="year">Año Fiscal 2024</option>
              </select>
            </div>

            {/* Notifications Bell */}
            <div className="relative" ref={notifRef}>
              <button
                type="button"
                onClick={() => setNotifOpen((prev) => !prev)}
                aria-label="Notificaciones"
                className="relative w-9 h-9 rounded-lg bg-surface-container-low flex items-center justify-center text-on-surface hover:bg-surface-container-high transition-all cursor-pointer"
              >
                <span className="material-symbols-outlined text-[20px]">
                  notifications
                </span>
                {unreadCount > 0 && (
                  <span className="absolute top-2 right-2 w-2 h-2 rounded-full bg-error" />
                )}
              </button>

              {notifOpen && (
                <div className="absolute right-0 top-11 w-96 max-w-[92vw] bg-surface-container-lowest rounded-xl shadow-xl border border-surface-container overflow-hidden z-50">
                  <div className="px-4 py-3 bg-surface-container-low flex items-center justify-between border-b border-surface-container">
                    <div>
                      <div className="flex items-center gap-1.5">
                        <span className="text-[12px] font-bold text-primary">
                          Alertas al Iniciar Sesión · PB-02 ({unreadCount})
                        </span>
                        <NewBadge />
                      </div>
                      <span className="text-[10px] text-on-surface-variant block mt-0.5">
                        Agrupadas por urgencia (7, 15 y 30 días)
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      {unreadCount > 0 && (
                        <button
                          type="button"
                          onClick={onMarkAllRead}
                          className="text-[11px] font-semibold text-secondary hover:underline cursor-pointer"
                        >
                          Marcar leídas
                        </button>
                      )}
                    </div>
                  </div>
                  <div className="max-h-96 overflow-y-auto divide-y divide-surface-container">
                    {(
                      [
                        {
                          bucket: '7d' as UrgencyBucket,
                          label: 'Críticas · ≤ 7 días',
                          tone: 'text-error',
                        },
                        {
                          bucket: '15d' as UrgencyBucket,
                          label: 'Seguimiento · 15 días',
                          tone: 'text-secondary',
                        },
                        {
                          bucket: '30d' as UrgencyBucket,
                          label: 'Preventivas · 30 días',
                          tone: 'text-on-tertiary-container',
                        },
                      ] as const
                    ).map((grp) => {
                      const items = notifications.filter(
                        (n) => n.urgencyBucket === grp.bucket
                      );
                      if (items.length === 0) return null;
                      return (
                        <div key={grp.bucket} className="flex flex-col">
                          <div className="px-4 py-1.5 bg-surface-container-low/60 flex items-center justify-between text-[10px] font-bold uppercase tracking-wider">
                            <span className={grp.tone}>{grp.label}</span>
                            <span className="font-code-num text-on-surface-variant">
                              {items.length}
                            </span>
                          </div>
                          <div className="divide-y divide-surface-container-low">
                            {items.map((n) => (
                              <div
                                key={n.id}
                                className={`px-4 py-2.5 flex flex-col gap-1.5 ${
                                  n.unread ? 'bg-secondary-fixed/10' : ''
                                }`}
                              >
                                <div className="flex items-start justify-between gap-2">
                                  <button
                                    type="button"
                                    onClick={() => {
                                      onNavigate(n.targetScreen, n.clientId);
                                      setNotifOpen(false);
                                    }}
                                    className="text-[12px] font-semibold text-primary hover:text-secondary text-left cursor-pointer"
                                  >
                                    {n.title}
                                  </button>
                                  <span className="text-[10px] font-code-num text-on-surface-variant shrink-0">
                                    {n.attended ? 'Atendida' : n.time}
                                  </span>
                                </div>
                                <p className="text-[11px] text-on-surface-variant">
                                  {n.detail}
                                </p>
                                <div className="flex items-center justify-between gap-2 pt-0.5">
                                  <button
                                    type="button"
                                    onClick={() => {
                                      onNavigate('ficha', n.clientId);
                                      setNotifOpen(false);
                                    }}
                                    className="text-[11px] font-semibold text-secondary hover:underline cursor-pointer"
                                  >
                                    Abrir Ficha
                                  </button>
                                  {!n.attended ? (
                                    <button
                                      type="button"
                                      onClick={() => onAttendNotification(n.id)}
                                      className="px-2.5 py-1 rounded bg-primary-container text-on-primary text-[10px] font-semibold hover:bg-primary cursor-pointer"
                                    >
                                      Atender &amp; Log
                                    </button>
                                  ) : (
                                    <span className="text-[10px] font-semibold text-on-tertiary-container">
                                      Log registrado
                                    </span>
                                  )}
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      );
                    })}
                    {notifications.filter((n) => !n.urgencyBucket).length > 0 && (
                      <div className="divide-y divide-surface-container-low">
                        {notifications
                          .filter((n) => !n.urgencyBucket)
                          .map((n) => (
                            <button
                              key={n.id}
                              type="button"
                              onClick={() => {
                                onNavigate(n.targetScreen, n.clientId);
                                setNotifOpen(false);
                              }}
                              className="w-full px-4 py-2.5 text-left hover:bg-surface-container-low/60 transition-colors cursor-pointer"
                            >
                              <p className="text-[12px] font-semibold text-primary">
                                {n.title}
                              </p>
                              <p className="text-[11px] text-on-surface-variant mt-0.5">
                                {n.detail}
                              </p>
                            </button>
                          ))}
                      </div>
                    )}
                  </div>
                  <div className="px-4 py-2 bg-surface-container-low border-t border-surface-container flex items-center justify-between">
                    {currentUser.permissions.canViewAuditLogs ? (
                      <button
                        type="button"
                        onClick={() => {
                          setNotifOpen(false);
                          onOpenAuditModal();
                        }}
                        className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-secondary hover:underline cursor-pointer"
                      >
                        <span>Ver Logs de Auditoría (PB-02 / PB-03)</span>
                        <NewBadge />
                      </button>
                    ) : (
                      <span className="text-[10px] text-on-surface-variant">
                        Gestión operativa de alertas
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        setNotifOpen(false);
                        onNavigate('renovaciones');
                      }}
                      className="text-[11px] font-semibold text-primary hover:underline cursor-pointer"
                    >
                      Ir a Renovaciones
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* User Profile & Role Switcher (RBAC) */}
            <div className="relative" ref={profileRef}>
              <button
                type="button"
                onClick={() => setProfileMenuOpen((prev) => !prev)}
                aria-expanded={profileMenuOpen}
                aria-label="Cambiar perfil y permisos de usuario"
                className="flex items-center gap-2 pl-2 text-left cursor-pointer hover:opacity-90 transition-opacity"
              >
                <div className="hidden sm:flex flex-col text-right">
                  <span className="text-[13px] text-on-surface font-semibold leading-tight">
                    {currentUser.name}
                  </span>
                  <span className="text-[11px] text-on-surface-variant">
                    {currentUser.roleLabel}
                  </span>
                </div>
                <div className="w-8 h-8 rounded-full bg-primary flex items-center justify-center shrink-0">
                  <span className="material-symbols-outlined text-on-primary text-[18px]">
                    {currentUser.role === 'admin'
                      ? 'verified_user'
                      : 'person'}
                  </span>
                </div>
                <span className="material-symbols-outlined text-[16px] text-on-surface-variant">
                  expand_more
                </span>
              </button>

              {profileMenuOpen && (
                <div className="absolute right-0 top-11 w-80 bg-surface-container-lowest rounded-xl shadow-xl border border-surface-container overflow-hidden z-50">
                  <div className="px-4 py-3 bg-surface-container-low border-b border-surface-container">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[12px] font-bold text-primary">
                        Perfil &amp; Permisos RBAC
                      </span>
                      <NewBadge />
                    </div>
                    <p className="text-[11px] text-on-surface-variant mt-0.5">
                      {currentUser.role === 'admin'
                        ? 'Acceso completo a reglas, auditoría y exportaciones.'
                        : 'Perfil sin permisos: opciones administrativas ocultas.'}
                    </p>
                  </div>
                  <div className="divide-y divide-surface-container-low">
                    {allUsers.map((usr) => {
                      const active = usr.id === currentUser.id;
                      return (
                        <button
                          key={usr.id}
                          type="button"
                          onClick={() => {
                            onSwitchUser(usr.id);
                            setProfileMenuOpen(false);
                          }}
                          className={`w-full px-4 py-3 text-left flex items-start justify-between gap-2 transition-colors cursor-pointer ${
                            active
                              ? 'bg-secondary-fixed/25'
                              : 'hover:bg-surface-container-low/60'
                          }`}
                        >
                          <div className="min-w-0">
                            <p className="text-[12px] font-bold text-primary truncate">
                              {usr.name}
                            </p>
                            <p className="text-[11px] text-on-surface-variant truncate">
                              {usr.roleLabel}
                            </p>
                            <p className="text-[10px] text-secondary mt-0.5">
                              {usr.role === 'admin'
                                ? 'Ve reglas, auditoría, seguridad y exportaciones'
                                : 'Solo consulta comercial, ficha y atención'}
                            </p>
                          </div>
                          {active && (
                            <span className="text-[10px] font-bold text-on-tertiary-container shrink-0">
                              Activo
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Main Viewport */}
        <main className="w-full pt-16 bg-surface min-h-screen flex-1">
          {children}
        </main>
      </div>
    </div>
  );
};
