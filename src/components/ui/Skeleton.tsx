import React from 'react';

export function EventCardSkeleton() {
  return (
    <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4 sm:p-5 animate-pulse">
      <div className="flex gap-4">
        <div className="w-16 h-20 rounded-lg bg-[var(--surface-2)] shrink-0" />
        <div className="flex-1 space-y-2.5">
          <div className="h-3 w-20 rounded bg-[var(--surface-2)]" />
          <div className="h-5 w-3/4 rounded bg-[var(--surface-2)]" />
          <div className="h-4 w-1/2 rounded bg-[var(--surface-2)]" />
        </div>
      </div>
      <div className="mt-4 pt-3 border-t border-[var(--border)] flex items-center justify-between">
        <div className="h-5 w-24 rounded bg-[var(--surface-2)]" />
        <div className="h-10 w-28 rounded-lg bg-[var(--surface-2)]" />
      </div>
    </div>
  );
}

export function ListItemSkeleton() {
  return (
    <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4 sm:p-5 animate-pulse flex flex-col sm:flex-row sm:items-center justify-between gap-4">
      <div className="space-y-2.5 flex-1">
        <div className="h-4 w-28 rounded bg-[var(--surface-2)]" />
        <div className="h-5 w-64 rounded bg-[var(--surface-2)]" />
        <div className="h-4 w-48 rounded bg-[var(--surface-2)]" />
      </div>
      <div className="h-10 w-28 rounded-lg bg-[var(--surface-2)] shrink-0" />
    </div>
  );
}

export function TableRowSkeleton() {
  return (
    <tr className="border-b border-[var(--border)] animate-pulse">
      <td className="px-4 py-3.5"><div className="h-4 w-24 rounded bg-[var(--surface-2)]" /></td>
      <td className="px-4 py-3.5"><div className="h-4 w-44 rounded bg-[var(--surface-2)]" /></td>
      <td className="px-4 py-3.5"><div className="h-4 w-20 rounded bg-[var(--surface-2)]" /></td>
      <td className="px-4 py-3.5"><div className="h-4 w-28 rounded bg-[var(--surface-2)]" /></td>
      <td className="px-4 py-3.5"><div className="h-4 w-16 rounded bg-[var(--surface-2)]" /></td>
      <td className="px-4 py-3.5"><div className="h-4 w-12 rounded bg-[var(--surface-2)]" /></td>
      <td className="px-4 py-3.5"><div className="h-8 w-24 rounded bg-[var(--surface-2)] ml-auto" /></td>
    </tr>
  );
}

interface EmptyStateProps {
  icon: React.ReactNode;
  title: string;
  description: string;
  action?: React.ReactNode;
}

export function EmptyState({ icon, title, description, action }: EmptyStateProps) {
  return (
    <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] px-6 py-12 text-center flex flex-col items-center justify-center max-w-lg mx-auto my-8">
      <div className="h-12 w-12 rounded-xl bg-[var(--surface-2)] border border-[var(--border)] flex items-center justify-center text-[var(--text-muted)] mb-4">
        {icon}
      </div>
      <h3 className="text-lg font-semibold text-[var(--text)]">{title}</h3>
      <p className="mt-1.5 text-sm text-[var(--text-muted)] max-w-sm">{description}</p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}
