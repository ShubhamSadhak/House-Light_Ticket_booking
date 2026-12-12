import { Minus, Plus } from 'lucide-react';
import React from 'react';

interface QuantityStepperProps {
  value: number;
  min?: number;
  max: number;
  onChange: (next: number) => void;
  disabled?: boolean;
  label?: string;
}

export function QuantityStepper({
  value,
  min = 1,
  max,
  onChange,
  disabled = false,
  label = 'Ticket quantity',
}: QuantityStepperProps) {
  const safeMax = Math.max(min, max);

  const clamp = (n: number) => Math.max(min, Math.min(safeMax, Math.floor(n)));

  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-center justify-between gap-3">
        <span className="text-sm font-medium text-[var(--text)]">{label}</span>
        <span className="text-xs font-medium text-[var(--text-muted)] tabular-nums">
          Max {max}
        </span>
      </div>
      <div className="inline-flex items-center rounded-lg border border-[var(--border)] bg-[var(--surface-2)] w-fit">
        <button
          type="button"
          onClick={() => onChange(clamp(value - 1))}
          disabled={disabled || value <= min}
          aria-label="Decrease tickets"
          className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-l-lg text-[var(--text)] hover:bg-[var(--surface)] disabled:opacity-40 disabled:cursor-not-allowed transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)]"
        >
          <Minus className="h-4 w-4" aria-hidden="true" />
        </button>
        <input
          type="number"
          inputMode="numeric"
          aria-label={label}
          min={min}
          max={safeMax}
          value={value}
          disabled={disabled}
          onChange={(e) => {
            const raw = e.target.value;
            if (raw === '') return;
            const parsed = Number(raw);
            if (!Number.isNaN(parsed)) {
              onChange(clamp(parsed));
            }
          }}
          className="w-16 min-h-[44px] bg-transparent text-center font-mono-num text-base font-semibold text-[var(--text)] focus:outline-none [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
        />
        <button
          type="button"
          onClick={() => onChange(clamp(value + 1))}
          disabled={disabled || value >= safeMax}
          aria-label="Increase tickets"
          className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-r-lg text-[var(--text)] hover:bg-[var(--surface)] disabled:opacity-40 disabled:cursor-not-allowed transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)]"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
