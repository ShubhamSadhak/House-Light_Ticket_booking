import { RotateCcw, SlidersHorizontal, X } from 'lucide-react';
import React from 'react';
import { CATEGORY_CONFIG } from '../../lib/formatters.ts';
import type { EventCategory } from '../../types/index.ts';
import { Button } from '../ui/Button.tsx';
import { Input } from '../ui/Input.tsx';

export interface FilterState {
  name: string;
  venue: string;
  category: EventCategory | '';
  dateFrom: string;
  dateTo: string;
  minPriceRupees: string;
  maxPriceRupees: string;
}

interface SearchFilterPanelProps {
  filters: FilterState;
  onChange: (next: FilterState) => void;
  onReset: () => void;
  validationError: string | null;
  mobileOpen: boolean;
  onMobileClose: () => void;
}

const CATEGORIES: EventCategory[] = ['CONCERT', 'CONFERENCE', 'SPORTS', 'THEATRE'];

export function SearchFilterPanel({
  filters,
  onChange,
  onReset,
  validationError,
  mobileOpen,
  onMobileClose,
}: SearchFilterPanelProps) {
  const hasAnyFilter = Boolean(
    filters.name ||
      filters.venue ||
      filters.category ||
      filters.dateFrom ||
      filters.dateTo ||
      filters.minPriceRupees ||
      filters.maxPriceRupees,
  );

  const filterForm = (
    <div className="space-y-5">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-sm font-semibold text-[var(--text)] flex items-center gap-2">
          <SlidersHorizontal className="h-4 w-4 text-[var(--primary)]" aria-hidden="true" />
          <span>Filters</span>
        </h2>
        {hasAnyFilter && (
          <button
            type="button"
            onClick={onReset}
            className="text-xs font-medium text-[var(--primary)] hover:underline inline-flex items-center gap-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)] rounded"
          >
            <RotateCcw className="h-3 w-3" aria-hidden="true" />
            <span>Reset</span>
          </button>
        )}
      </div>

      <div>
        <p className="text-sm font-medium text-[var(--text)] mb-2">Category</p>
        <div className="grid grid-cols-2 gap-2">
          {CATEGORIES.map((cat) => {
            const active = filters.category === cat;
            const cfg = CATEGORY_CONFIG[cat];
            return (
              <button
                key={cat}
                type="button"
                aria-pressed={active}
                onClick={() =>
                  onChange({
                    ...filters,
                    category: active ? '' : cat,
                  })
                }
                className={`min-h-[40px] px-3 py-1.5 rounded-lg border text-xs font-medium text-left flex items-center gap-2 transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)] ${
                  active
                    ? 'border-[var(--primary)] bg-[var(--primary)]/12 text-[var(--text)]'
                    : 'border-[var(--border)] bg-[var(--surface-2)] text-[var(--text-muted)] hover:text-[var(--text)]'
                }`}
              >
                <span
                  className="h-2 w-2 rounded-xs shrink-0"
                  style={{ backgroundColor: cfg.accentVar }}
                  aria-hidden="true"
                />
                <span className="truncate">{cfg.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      <Input
        label="Venue"
        placeholder="e.g. Kolkata, Eden Gardens"
        value={filters.venue}
        onChange={(e) => onChange({ ...filters, venue: e.target.value })}
      />

      <div className="space-y-3">
        <p className="text-sm font-medium text-[var(--text)]">Date range</p>
        <Input
          label="From date"
          type="date"
          value={filters.dateFrom}
          onChange={(e) => onChange({ ...filters, dateFrom: e.target.value })}
        />
        <Input
          label="To date"
          type="date"
          value={filters.dateTo}
          onChange={(e) => onChange({ ...filters, dateTo: e.target.value })}
        />
      </div>

      <div className="space-y-3">
        <p className="text-sm font-medium text-[var(--text)]">Price range (₹)</p>
        <div className="grid grid-cols-2 gap-2.5">
          <Input
            label="Min"
            type="number"
            min={0}
            placeholder="0"
            value={filters.minPriceRupees}
            onChange={(e) => onChange({ ...filters, minPriceRupees: e.target.value })}
          />
          <Input
            label="Max"
            type="number"
            min={0}
            placeholder="5000"
            value={filters.maxPriceRupees}
            onChange={(e) => onChange({ ...filters, maxPriceRupees: e.target.value })}
          />
        </div>
      </div>

      {validationError && (
        <p role="alert" className="text-xs font-medium text-[var(--danger)]">
          {validationError}
        </p>
      )}
    </div>
  );

  return (
    <>
      {/* Desktop sidebar */}
      <aside className="hidden lg:block w-72 shrink-0">
        <div className="sticky top-24 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-5">
          {filterForm}
        </div>
      </aside>

      {/* Tablet / Mobile slide-over */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-50 lg:hidden flex justify-end bg-black/60 backdrop-blur-[2px]"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) onMobileClose();
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Filter events"
            className="w-full max-w-sm h-full overflow-y-auto bg-[var(--surface)] border-l border-[var(--border)] p-5 flex flex-col justify-between"
          >
            <div>
              <div className="flex items-center justify-between mb-4 pb-3 border-b border-[var(--border)]">
                <span className="font-display text-lg font-semibold text-[var(--text)]">
                  Filter events
                </span>
                <button
                  type="button"
                  onClick={onMobileClose}
                  aria-label="Close filters"
                  className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-lg text-[var(--text-muted)] hover:text-[var(--text)]"
                >
                  <X className="h-5 w-5" aria-hidden="true" />
                </button>
              </div>
              {filterForm}
            </div>
            <div className="pt-5 mt-5 border-t border-[var(--border)]">
              <Button fullWidth onClick={onMobileClose}>
                Show results
              </Button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
