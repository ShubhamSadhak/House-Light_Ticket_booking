import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ArrowUpDown,
  Edit3,
  MoreVertical,
  Plus,
  PlusCircle,
  RefreshCw,
  Search,
  Trash2,
} from 'lucide-react';
import React, { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { extractApiError } from '../api/client.ts';
import { eventsApi } from '../api/endpoints.ts';
import { CategoryTag } from '../components/ui/Badge.tsx';
import { Button } from '../components/ui/Button.tsx';
import { Input } from '../components/ui/Input.tsx';
import { Modal } from '../components/ui/Modal.tsx';
import { EmptyState, TableRowSkeleton } from '../components/ui/Skeleton.tsx';
import { useToast } from '../context/ToastContext.tsx';
import { formatEventDateTime, formatINR } from '../lib/formatters.ts';
import type { AdminEventItem } from '../types/index.ts';

export function AdminEventsPage() {
  const [searchParams] = useSearchParams();
  const highlightId = searchParams.get('highlight');

  const [quickSearch, setQuickSearch] = useState('');
  const [sortAsc, setSortAsc] = useState(true);
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);

  const [addSeatsTarget, setAddSeatsTarget] = useState<AdminEventItem | null>(null);
  const [seatsInput, setSeatsInput] = useState('25');
  const [addSeatsError, setAddSeatsError] = useState<string | null>(null);

  const [deleteTarget, setDeleteTarget] = useState<AdminEventItem | null>(null);
  const [deleteConfirmCode, setDeleteConfirmCode] = useState('');

  const queryClient = useQueryClient();
  const { showToast } = useToast();

  const {
    data: events = [],
    isLoading,
    isError,
    error,
    refetch,
  } = useQuery({
    queryKey: ['events', 'admin'],
    queryFn: () => eventsApi.listAdmin(),
  });

  const addSeatsMutation = useMutation({
    mutationFn: ({ id, seats }: { id: string; seats: number }) => eventsApi.addSeats(id, seats),
    onSuccess: (updated) => {
      showToast(`Added seats to ${updated.name}. ${updated.seatsAvailable} now available.`, 'success');
      setAddSeatsTarget(null);
      setAddSeatsError(null);
      void queryClient.invalidateQueries({ queryKey: ['events'] });
      void queryClient.invalidateQueries({ queryKey: ['events', 'admin'] });
      void queryClient.invalidateQueries({ queryKey: ['event', updated.id] });
    },
    onError: (err) => {
      setAddSeatsError(extractApiError(err).message);
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => eventsApi.remove(id),
    onSuccess: () => {
      showToast(`Deleted ${deleteTarget?.name ?? 'event'}.`, 'success');
      setDeleteTarget(null);
      setDeleteConfirmCode('');
      void queryClient.invalidateQueries({ queryKey: ['events'] });
      void queryClient.invalidateQueries({ queryKey: ['events', 'admin'] });
      void queryClient.invalidateQueries({ queryKey: ['bookings', 'me'] });
    },
    onError: (err) => {
      const apiErr = extractApiError(err);
      showToast(apiErr.message, 'error');
      setDeleteTarget(null);
      setDeleteConfirmCode('');
      void refetch();
    },
  });

  const filteredEvents = useMemo(() => {
    const q = quickSearch.trim().toLowerCase();
    const list = q
      ? events.filter(
          (ev) =>
            ev.code.toLowerCase().includes(q) ||
            ev.name.toLowerCase().includes(q) ||
            ev.venue.toLowerCase().includes(q),
        )
      : [...events];

    list.sort((a, b) => {
      const diff = Date.parse(a.startsAt) - Date.parse(b.startsAt);
      return sortAsc ? diff : -diff;
    });
    return list;
  }, [events, quickSearch, sortAsc]);

  return (
    <div
      className="mx-auto max-w-[1280px] px-4 sm:px-6 py-8"
      onClick={() => {
        if (openMenuId) setOpenMenuId(null);
      }}
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-[var(--text)]">
            Manage Events
          </h1>
          <p className="mt-1 text-sm text-[var(--text-muted)] tabular-nums">
            {events.length} active {events.length === 1 ? 'event' : 'events'} in catalogue
          </p>
        </div>

        <Link to="/admin/events/new">
          <Button>
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>New event</span>
          </Button>
        </Link>
      </div>

      {/* Quick search + Sort toggle */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 mb-5">
        <div className="relative flex-1">
          <Search
            className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[var(--text-muted)]"
            aria-hidden="true"
          />
          <input
            type="search"
            aria-label="Filter admin events by code, name, or venue"
            placeholder="Quick search by code, event name, or venue…"
            value={quickSearch}
            onChange={(e) => setQuickSearch(e.target.value)}
            className="w-full min-h-[44px] rounded-lg border border-[var(--border)] bg-[var(--surface)] pl-10 pr-4 py-2 text-sm text-[var(--text)] placeholder:text-[var(--text-muted)]/70 focus:outline-none focus:ring-2 focus:ring-[var(--primary)]"
          />
        </div>
        <Button
          variant="secondary"
          onClick={() => setSortAsc((prev) => !prev)}
        >
          <ArrowUpDown className="h-4 w-4" aria-hidden="true" />
          <span>Date: {sortAsc ? 'Earliest first' : 'Latest first'}</span>
        </Button>
      </div>

      {isError ? (
        <div
          role="alert"
          className="rounded-xl border border-[var(--danger)]/40 bg-[var(--surface)] p-5 flex items-center justify-between gap-4"
        >
          <p className="text-sm text-[var(--danger)]">{extractApiError(error).message}</p>
          <Button variant="secondary" size="sm" onClick={() => void refetch()}>
            <RefreshCw className="h-4 w-4" aria-hidden="true" />
            <span>Retry</span>
          </Button>
        </div>
      ) : isLoading ? (
        <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] overflow-hidden">
          <table className="w-full text-left">
            <tbody>
              {Array.from({ length: 5 }).map((_, i) => (
                <TableRowSkeleton key={i} />
              ))}
            </tbody>
          </table>
        </div>
      ) : filteredEvents.length === 0 ? (
        <EmptyState
          icon={<Search className="h-6 w-6" aria-hidden="true" />}
          title={quickSearch ? 'No events match your search' : 'No events created yet'}
          description={
            quickSearch
              ? 'Try clearing your search query.'
              : 'Create your first event to start selling tickets.'
          }
          action={
            quickSearch ? (
              <Button variant="secondary" onClick={() => setQuickSearch('')}>
                Clear search
              </Button>
            ) : (
              <Link to="/admin/events/new">
                <Button>New event</Button>
              </Link>
            )
          }
        />
      ) : (
        <>
          {/* Desktop Dense Table */}
          <div className="hidden md:block rounded-xl border border-[var(--border)] bg-[var(--surface)] overflow-visible">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead className="sticky top-0 bg-[var(--surface-2)] border-b border-[var(--border)] text-xs font-semibold text-[var(--text-muted)]">
                  <tr>
                    <th className="px-4 py-3">Code</th>
                    <th className="px-4 py-3">Event</th>
                    <th className="px-4 py-3">Category</th>
                    <th className="px-4 py-3">Date & time</th>
                    <th className="px-4 py-3 text-right">Price</th>
                    <th className="px-4 py-3 text-right">Seats</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border)] text-sm">
                  {filteredEvents.map((ev) => {
                    const isHighlighted = highlightId === ev.id;
                    const isPast = Date.parse(ev.startsAt) <= Date.now();
                    return (
                      <tr
                        key={ev.id}
                        className={`transition-colors hover:bg-[var(--surface-2)]/60 ${
                          isHighlighted ? 'bg-[var(--primary)]/10' : ''
                        }`}
                      >
                        <td className="px-4 py-3 font-mono-num text-xs font-semibold text-[var(--text)] whitespace-nowrap">
                          {ev.code}
                        </td>
                        <td className="px-4 py-3 min-w-[200px]">
                          <Link
                            to={`/events/${ev.id}`}
                            className="font-medium text-[var(--text)] hover:text-[var(--primary)] block"
                          >
                            {ev.name}
                          </Link>
                          <span className="text-xs text-[var(--text-muted)] block truncate max-w-[260px]">
                            {ev.venue}
                          </span>
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap">
                          <CategoryTag category={ev.category} />
                        </td>
                        <td className="px-4 py-3 text-xs text-[var(--text-muted)] whitespace-nowrap">
                          <span>{formatEventDateTime(ev.startsAt)}</span>
                          {isPast && (
                            <span className="ml-2 text-[var(--warning)] font-medium">(Past)</span>
                          )}
                        </td>
                        <td className="px-4 py-3 text-right font-mono-num font-semibold whitespace-nowrap">
                          {formatINR(ev.priceCents)}
                        </td>
                        <td className="px-4 py-3 text-right font-mono-num font-semibold whitespace-nowrap">
                          <span
                            className={
                              ev.seatsAvailable === 0
                                ? 'text-[var(--danger)]'
                                : ev.seatsAvailable <= 5
                                  ? 'text-[var(--warning)]'
                                  : 'text-[var(--text)]'
                            }
                          >
                            {ev.seatsAvailable}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-right whitespace-nowrap">
                          <div className="inline-flex items-center justify-end gap-1.5 relative">
                            <Link to={`/admin/events/${ev.id}/edit`}>
                              <Button variant="ghost" size="sm">
                                <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                                <span>Edit</span>
                              </Button>
                            </Link>
                            <Button
                              variant="secondary"
                              size="sm"
                              onClick={() => {
                                setAddSeatsTarget(ev);
                                setSeatsInput('25');
                                setAddSeatsError(null);
                              }}
                            >
                              <PlusCircle className="h-3.5 w-3.5" aria-hidden="true" />
                              <span>Add seats</span>
                            </Button>

                            <div className="relative">
                              <button
                                type="button"
                                aria-label={`More actions for ${ev.name}`}
                                aria-expanded={openMenuId === ev.id}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setOpenMenuId((cur) => (cur === ev.id ? null : ev.id));
                                }}
                                className="min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-lg text-[var(--text-muted)] hover:text-[var(--text)] hover:bg-[var(--surface-2)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)]"
                              >
                                <MoreVertical className="h-4 w-4" aria-hidden="true" />
                              </button>
                              {openMenuId === ev.id && (
                                <div
                                  role="menu"
                                  style={{ boxShadow: 'var(--shadow-modal)' }}
                                  className="absolute right-0 mt-1 w-40 rounded-lg border border-[var(--border)] bg-[var(--surface)] py-1 z-20"
                                >
                                  <button
                                    type="button"
                                    role="menuitem"
                                    onClick={() => {
                                      setOpenMenuId(null);
                                      setDeleteTarget(ev);
                                      setDeleteConfirmCode('');
                                    }}
                                    className="w-full px-3.5 py-2 text-left text-sm font-medium text-[var(--danger)] hover:bg-[var(--danger)]/10 flex items-center gap-2"
                                  >
                                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                                    <span>Delete event</span>
                                  </button>
                                </div>
                              )}
                            </div>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Mobile Stacked Cards */}
          <div className="md:hidden space-y-3">
            {filteredEvents.map((ev) => (
              <div
                key={ev.id}
                className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4 space-y-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <CategoryTag category={ev.category} />
                  <span className="font-mono-num text-xs text-[var(--text-muted)]">{ev.code}</span>
                </div>
                <div>
                  <Link to={`/events/${ev.id}`} className="font-semibold text-[var(--text)]">
                    {ev.name}
                  </Link>
                  <p className="text-xs text-[var(--text-muted)] mt-0.5">{ev.venue}</p>
                  <p className="text-xs text-[var(--text-muted)] mt-0.5">
                    {formatEventDateTime(ev.startsAt)}
                  </p>
                </div>
                <div className="flex items-center justify-between text-sm pt-2 border-t border-[var(--border)]">
                  <span className="font-mono-num font-semibold">{formatINR(ev.priceCents)}</span>
                  <span className="font-mono-num text-xs text-[var(--text-muted)]">
                    {ev.seatsAvailable} seats left
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <Link to={`/admin/events/${ev.id}/edit`} className="flex-1">
                    <Button variant="secondary" size="sm" fullWidth>
                      Edit
                    </Button>
                  </Link>
                  <Button
                    variant="secondary"
                    size="sm"
                    className="flex-1"
                    onClick={() => {
                      setAddSeatsTarget(ev);
                      setSeatsInput('25');
                      setAddSeatsError(null);
                    }}
                  >
                    Add seats
                  </Button>
                  <Button
                    variant="danger"
                    size="sm"
                    onClick={() => {
                      setDeleteTarget(ev);
                      setDeleteConfirmCode('');
                    }}
                  >
                    Delete
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </>
      )}

      {/* Add Seats Modal */}
      <Modal
        open={Boolean(addSeatsTarget)}
        onClose={() => {
          if (!addSeatsMutation.isPending) setAddSeatsTarget(null);
        }}
        title="Add seats"
        description={
          addSeatsTarget
            ? `Currently ${addSeatsTarget.seatsAvailable} seats available for ${addSeatsTarget.name}.`
            : undefined
        }
      >
        {addSeatsTarget && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const parsed = Number(seatsInput);
              if (!Number.isInteger(parsed) || parsed < 1) {
                setAddSeatsError('Enter a whole number of at least 1 seat.');
                return;
              }
              addSeatsMutation.mutate({ id: addSeatsTarget.id, seats: parsed });
            }}
            className="space-y-4"
          >
            <Input
              label="Number of seats to add"
              type="number"
              min={1}
              step={1}
              value={seatsInput}
              error={addSeatsError ?? undefined}
              onChange={(e) => {
                setSeatsInput(e.target.value);
                setAddSeatsError(null);
              }}
            />
            <div className="flex justify-end gap-2.5">
              <Button
                variant="secondary"
                onClick={() => setAddSeatsTarget(null)}
                disabled={addSeatsMutation.isPending}
              >
                Cancel
              </Button>
              <Button type="submit" loading={addSeatsMutation.isPending}>
                Add seats
              </Button>
            </div>
          </form>
        )}
      </Modal>

      {/* Delete Event Confirmation Modal (requires typing event code) */}
      <Modal
        open={Boolean(deleteTarget)}
        onClose={() => {
          if (!deleteMutation.isPending) setDeleteTarget(null);
        }}
        title="Delete event?"
      >
        {deleteTarget && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (deleteConfirmCode.trim().toUpperCase() !== deleteTarget.code) return;
              deleteMutation.mutate(deleteTarget.id);
            }}
            className="space-y-4"
          >
            <p className="text-sm text-[var(--text-muted)] leading-relaxed">
              Deleting <span className="font-semibold text-[var(--text)]">{deleteTarget.name}</span>{' '}
              removes it from public listings.{' '}
              {deleteTarget.confirmedBookingsCount > 0 ? (
                <span className="font-semibold text-[var(--danger)]">
                  {deleteTarget.confirmedBookingsCount} confirmed{' '}
                  {deleteTarget.confirmedBookingsCount === 1 ? 'booking' : 'bookings'} will be
                  cancelled.
                </span>
              ) : (
                'There are currently 0 confirmed bookings.'
              )}
            </p>

            <Input
              label={`Type ${deleteTarget.code} to confirm`}
              placeholder={deleteTarget.code}
              value={deleteConfirmCode}
              onChange={(e) => setDeleteConfirmCode(e.target.value.toUpperCase())}
            />

            <div className="flex justify-end gap-2.5 pt-1">
              <Button
                variant="secondary"
                onClick={() => setDeleteTarget(null)}
                disabled={deleteMutation.isPending}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                variant="danger"
                loading={deleteMutation.isPending}
                disabled={deleteConfirmCode.trim().toUpperCase() !== deleteTarget.code}
              >
                Delete event
              </Button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
}
