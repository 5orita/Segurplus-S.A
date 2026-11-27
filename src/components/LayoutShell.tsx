import React, { useMemo, useRef, useState, useEffect } from 'react';
import {
  ClientRecord,
  NavScreen,
  NotificationItem,
  PeriodFilter,
} from '../types/segurplus';
import { ClientAvatar } from './ClientAvatar';

interface LayoutShellProps {
  activeScreen: NavScreen;
  onNavigate: (screen: NavScreen, clientId?: string) => void;
  period: PeriodFilter;
  onPeriodChange: (period: PeriodFilter) => void;
  clients: ClientRecord[];
  notifications: NotificationItem[];
  onMarkAllRead: () => void;
  onOpenSupport: () => void;
  children: React.ReactNode;
}

const NAV_ITEMS: { id: NavScreen; label: string; icon: string }[] = [
  { id: 'dashboard', label: 'Dashboard Principal', icon: 'grid_view' },
  { id: 'clientes', label: 'Clientes y Prospectos', icon: 'contacts' },
  { id: 'ficha', label: 'Ficha de Cliente', icon: 'badge' },
  { id: 'renovaciones', label: 'Renovaciones', icon: 'autorenew' },
  { id: 'campanas', label: 'Campañas y Analítica', icon: 'insights' },
];

export const LayoutShell: React.FC<LayoutShellProps> = ({
  activeScreen,
  onNavigate,
  period,
  onPeriodChange,
  clients,
  notifications,
  onMarkAllRead,
  onOpenSupport,
  children,
}) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [globalQuery, setGlobalQuery] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const searchRef = useRef<HTMLDivElement>(null);
  const notifRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (searchRef.current && !searchRef.current.contains(e.target as Node)) {
        setSearchOpen(false);
      }
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setNotifOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const searchResults = useMemo(() => {
    const q = globalQuery.trim().toLowerCase();
    if (!q) return [];
    return clients.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.taxId.toLowerCase().includes(q) ||
        c.code.toLowerCase().includes(q) ||
        c.email.toLowerCase().includes(q) ||
        c.policies.some(
          (p) =>
            p.policyNumber.toLowerCase().includes(q) ||
            p.insurer.toLowerCase().includes(q) ||
            p.name.toLowerCase().includes(q)
        )
    );
  }, [clients, globalQuery]);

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
          <div className="flex items-center gap-3 flex-1 max-w-lg" ref={searchRef}>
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
                type="text"
                value={globalQuery}
                onFocus={() => setSearchOpen(true)}
                onChange={(e) => {
                  setGlobalQuery(e.target.value);
                  setSearchOpen(true);
                }}
                placeholder="Buscar póliza, cliente, siniestro o cédula..."
                className="w-full h-10 pl-10 pr-8 bg-surface-container-low rounded-lg text-[13px] text-on-surface placeholder:text-on-surface-variant focus:outline-none focus:ring-2 focus:ring-secondary/30 transition-all"
              />
              {globalQuery && (
                <button
                  type="button"
                  onClick={() => setGlobalQuery('')}
                  className="absolute right-2.5 top-2.5 text-on-surface-variant hover:text-on-surface"
                  aria-label="Limpiar búsqueda"
                >
                  <span className="material-symbols-outlined text-[18px]">
                    close
                  </span>
                </button>
              )}

              {/* Search Instant Results Dropdown */}
              {searchOpen && globalQuery.trim().length > 0 && (
                <div className="absolute left-0 right-0 top-12 bg-surface-container-lowest rounded-xl shadow-lg border border-surface-container overflow-hidden z-50">
                  <div className="px-3 py-2 bg-surface-container-low text-[11px] font-semibold text-on-surface-variant uppercase tracking-wider flex items-center justify-between">
                    <span>Resultados en Cartera ({searchResults.length})</span>
                    <button
                      type="button"
                      onClick={() => {
                        onNavigate('clientes');
                        setSearchOpen(false);
                      }}
                      className="text-secondary hover:underline lowercase font-medium"
                    >
                      ver directorio
                    </button>
                  </div>
                  {searchResults.length === 0 ? (
                    <div className="p-4 text-[13px] text-on-surface-variant text-center">
                      No se encontraron pólizas o clientes para "{globalQuery}".
                    </div>
                  ) : (
                    <div className="divide-y divide-surface-container-low max-h-72 overflow-y-auto">
                      {searchResults.map((c) => (
                        <button
                          key={c.id}
                          type="button"
                          onClick={() => {
                            onNavigate('ficha', c.id);
                            setSearchOpen(false);
                            setGlobalQuery('');
                          }}
                          className="w-full px-3.5 py-2.5 flex items-center justify-between hover:bg-surface-container-low/70 transition-colors text-left cursor-pointer"
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <ClientAvatar client={c} size="sm" />
                            <div className="min-w-0">
                              <p className="text-[13px] font-semibold text-primary truncate">
                                {c.name}
                              </p>
                              <p className="text-[11px] text-on-surface-variant truncate font-code-num">
                                {c.taxId} ·{' '}
                                {c.policies[0]?.policyNumber || c.ramo}
                              </p>
                            </div>
                          </div>
                          <span className="text-[11px] font-semibold text-secondary shrink-0 ml-2">
                            Ver Ficha
                          </span>
                        </button>
                      ))}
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
                <div className="absolute right-0 top-11 w-80 bg-surface-container-lowest rounded-xl shadow-lg border border-surface-container overflow-hidden z-50">
                  <div className="px-4 py-3 bg-surface-container-low flex items-center justify-between">
                    <span className="text-[12px] font-bold text-primary">
                      Alertas &amp; Recordatorios ({unreadCount})
                    </span>
                    {unreadCount > 0 && (
                      <button
                        type="button"
                        onClick={onMarkAllRead}
                        className="text-[11px] font-semibold text-secondary hover:underline"
                      >
                        Marcar leídas
                      </button>
                    )}
                  </div>
                  <div className="divide-y divide-surface-container-low max-h-80 overflow-y-auto">
                    {notifications.map((n) => (
                      <button
                        key={n.id}
                        type="button"
                        onClick={() => {
                          onNavigate(n.targetScreen, n.clientId);
                          setNotifOpen(false);
                        }}
                        className={`w-full px-4 py-3 text-left hover:bg-surface-container-low/60 transition-colors cursor-pointer ${
                          n.unread ? 'bg-secondary-fixed/15' : ''
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <p className="text-[12px] font-semibold text-primary">
                            {n.title}
                          </p>
                          {n.unread && (
                            <span className="w-2 h-2 rounded-full bg-error shrink-0 mt-1" />
                          )}
                        </div>
                        <p className="text-[11px] text-on-surface-variant mt-0.5">
                          {n.detail}
                        </p>
                        <span className="text-[10px] text-secondary font-medium mt-1 block">
                          {n.time}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* User Profile */}
            <button
              type="button"
              onClick={() => onNavigate('dashboard')}
              className="flex items-center gap-2 pl-2 text-left cursor-pointer"
            >
              <div className="hidden sm:flex flex-col text-right">
                <span className="text-[13px] text-on-surface font-semibold leading-tight">
                  Valeria Solís
                </span>
                <span className="text-[11px] text-on-surface-variant">
                  Socia Directora &amp; Suscriptora
                </span>
              </div>
              <div className="w-8 h-8 rounded-full bg-primary flex items-center justify-center shrink-0">
                <span className="material-symbols-outlined text-on-primary text-[18px]">
                  person
                </span>
              </div>
            </button>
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
