import React, { useEffect, useMemo, useRef, useState } from 'react';
import { formatCLP } from '../data/mockData';
import { ClientRecord, NavScreen } from '../types/segurplus';
import {
  SearchCriterion,
  searchClientsByQuery,
} from '../utils/clientSearch';
import { ClientAvatar } from './ClientAvatar';
import { NewBadge } from './NewBadge';

interface QuickClientSearchModalProps {
  open: boolean;
  clients: ClientRecord[];
  onClose: () => void;
  onSelectClient: (clientId: string, targetScreen?: NavScreen) => void;
  onQuickCall: (client: ClientRecord) => void;
}

const CRITERIA: { id: SearchCriterion; label: string; hint: string }[] = [
  { id: 'all', label: 'Todos', hint: 'RUT, nombre o N° de póliza' },
  { id: 'rut', label: 'Por RUT', hint: 'Ej: 09.283.411-K o 09283411k' },
  { id: 'nombre', label: 'Por Nombre', hint: 'Ej: Carlos Mendoza o Elena' },
  { id: 'poliza', label: 'Por N° Póliza', hint: 'Ej: POL-2024-8849 o POL-FLT' },
];

export const QuickClientSearchModal: React.FC<QuickClientSearchModalProps> = ({
  open,
  clients,
  onClose,
  onSelectClient,
  onQuickCall,
}) => {
  const [query, setQuery] = useState('');
  const [criterion, setCriterion] = useState<SearchCriterion>('all');
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) {
      setActiveIndex(0);
      window.setTimeout(() => inputRef.current?.focus(), 20);
    } else {
      setQuery('');
      setCriterion('all');
    }
  }, [open]);

  const matches = useMemo(() => {
    if (!query.trim()) {
      return clients.slice(0, 5).map((client) => ({
        client,
        matchType: 'Nombre' as const,
        matchDetail: client.taxId,
      }));
    }
    return searchClientsByQuery(clients, query, criterion);
  }, [clients, query, criterion]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query, criterion]);

  if (!open) return null;

  const currentHint =
    CRITERIA.find((c) => c.id === criterion)?.hint ||
    'RUT, nombre o N° de póliza';

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      onClose();
      return;
    }
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex((prev) =>
        matches.length === 0 ? 0 : (prev + 1) % matches.length
      );
      return;
    }
    if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex((prev) =>
        matches.length === 0
          ? 0
          : (prev - 1 + matches.length) % matches.length
      );
      return;
    }
    if (e.key === 'Enter' && matches[activeIndex]) {
      e.preventDefault();
      onSelectClient(matches[activeIndex].client.id, 'ficha');
      onClose();
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-primary/45 backdrop-blur-xs pt-14 sm:pt-20 px-4"
      onClick={onClose}
      onKeyDown={handleKeyDown}
    >
      <div
        className="w-full max-w-2xl bg-surface-container-lowest rounded-2xl shadow-2xl border border-surface-container overflow-hidden flex flex-col"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label="Búsqueda rápida de clientes"
      >
        {/* Step 1: Criterion Tabs + Instant Input */}
        <div className="p-4 bg-surface-container-low/70 border-b border-surface-container flex flex-col gap-3">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <div className="flex items-center gap-1.5 flex-wrap">
              {CRITERIA.map((item) => {
                const active = criterion === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setCriterion(item.id);
                      inputRef.current?.focus();
                    }}
                    className={`px-3 py-1.5 rounded-lg text-[12px] font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                      active
                        ? 'bg-primary-container text-on-primary shadow-xs'
                        : 'bg-surface-container-lowest text-on-surface-variant hover:text-on-surface'
                    }`}
                  >
                    {item.label}
                  </button>
                );
              })}
            </div>
            <div className="flex items-center gap-2">
              <NewBadge />
              <button
                type="button"
                onClick={onClose}
                className="text-[11px] font-code-num text-on-surface-variant hover:text-on-surface px-2 py-1 rounded bg-surface-container-lowest cursor-pointer"
              >
                ESC
              </button>
            </div>
          </div>

          <div className="relative flex items-center">
            <span className="material-symbols-outlined absolute left-3.5 text-secondary text-[22px] pointer-events-none">
              search
            </span>
            <input
              ref={inputRef}
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={`Buscar cliente (${currentHint})...`}
              className="w-full h-12 pl-11 pr-10 bg-surface-container-lowest rounded-xl text-[14px] text-on-surface placeholder:text-on-surface-variant border border-surface-container focus:outline-none focus:ring-2 focus:ring-secondary/40"
            />
            {query && (
              <button
                type="button"
                onClick={() => {
                  setQuery('');
                  inputRef.current?.focus();
                }}
                aria-label="Limpiar búsqueda"
                className="absolute right-3 text-on-surface-variant hover:text-on-surface cursor-pointer"
              >
                <span className="material-symbols-outlined text-[18px]">
                  close
                </span>
              </button>
            )}
          </div>
        </div>

        {/* Step 2: Instant Resolved Results */}
        <div className="px-4 py-2 bg-surface-container-low/40 flex items-center justify-between text-[11px] font-semibold text-on-surface-variant border-b border-surface-container-low">
          <span>
            {query.trim()
              ? `${matches.length} coincidencia${matches.length === 1 ? '' : 's'} encontradas`
              : 'Accesos recientes de cartera'}
          </span>
          <span className="hidden sm:inline">
            Usa ↑ ↓ y Enter para abrir la Ficha al instante
          </span>
        </div>

        <div className="max-h-[400px] overflow-y-auto divide-y divide-surface-container-low">
          {matches.length === 0 ? (
            <div className="p-8 text-center flex flex-col items-center gap-2">
              <span className="material-symbols-outlined text-[32px] text-on-surface-variant">
                person_search
              </span>
              <p className="text-[14px] font-semibold text-primary">
                Sin resultados para "{query}"
              </p>
              <p className="text-[12px] text-on-surface-variant max-w-sm">
                Prueba buscando por RUT sin puntos ni guion, nombre del titular o número de póliza (ej. POL-2024-8849).
              </p>
            </div>
          ) : (
            matches.map(({ client, matchType, matchDetail }, idx) => {
              const isSelected = idx === activeIndex;
              return (
                <div
                  key={client.id}
                  onMouseEnter={() => setActiveIndex(idx)}
                  className={`px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition-colors ${
                    isSelected
                      ? 'bg-surface-container-low'
                      : 'hover:bg-surface-container-low/50'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => {
                      onSelectClient(client.id, 'ficha');
                      onClose();
                    }}
                    className="flex items-start gap-3 text-left flex-1 min-w-0 cursor-pointer"
                  >
                    <ClientAvatar client={client} showOnlineDot />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-[14px] font-bold text-primary truncate">
                          {client.name}
                        </span>
                        {query.trim() && (
                          <span className="text-[11px] font-semibold text-secondary">
                            · Coincide por {matchType}: {matchDetail}
                          </span>
                        )}
                      </div>
                      <div className="flex flex-wrap items-center gap-2 text-[12px] text-on-surface-variant mt-0.5 font-code-num">
                        <span>RUT: {client.taxId}</span>
                        <span aria-hidden="true">·</span>
                        <span>
                          {client.policies
                            .map((p) => p.policyNumber)
                            .join(', ') || client.ramo}
                        </span>
                      </div>
                      <div className="flex items-center gap-2 text-[11px] text-on-surface-variant mt-0.5">
                        <span
                          className={`font-semibold ${
                            client.status === 'por_renovar'
                              ? 'text-error'
                              : client.status === 'prospecto'
                              ? 'text-secondary'
                              : 'text-on-tertiary-container'
                          }`}
                        >
                          {client.statusLabel}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="font-code-num tabular-nums">
                          Prima {formatCLP(client.annualPremium)} CLP
                        </span>
                      </div>
                    </div>
                  </button>

                  {/* Step 3: Direct Resolution Actions */}
                  <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
                    <button
                      type="button"
                      onClick={() => {
                        onQuickCall(client);
                        onClose();
                      }}
                      title="Llamar o contactar"
                      className="w-9 h-9 rounded-lg bg-surface-container-lowest border border-surface-container text-secondary hover:bg-surface-container flex items-center justify-center transition-colors cursor-pointer"
                    >
                      <span className="material-symbols-outlined text-[18px]">
                        call
                      </span>
                    </button>
                    {client.status === 'por_renovar' && (
                      <button
                        type="button"
                        onClick={() => {
                          onSelectClient(client.id, 'renovaciones');
                          onClose();
                        }}
                        className="px-3 py-1.5 rounded-lg bg-error-container text-on-error-container hover:bg-error hover:text-on-error text-[12px] font-semibold transition-colors whitespace-nowrap cursor-pointer"
                      >
                        Renovar
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        onSelectClient(client.id, 'ficha');
                        onClose();
                      }}
                      className="px-3.5 py-1.5 rounded-lg bg-primary-container text-on-primary hover:bg-primary text-[12px] font-semibold transition-colors whitespace-nowrap cursor-pointer flex items-center gap-1"
                    >
                      <span>Abrir Ficha</span>
                      <span className="material-symbols-outlined text-[15px]">
                        arrow_forward
                      </span>
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};
