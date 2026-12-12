import { useQuery } from '@tanstack/react-query';
import { CalendarX, RefreshCw, Search, SlidersHorizontal, X } from 'lucide-react';
import React, { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { extractApiError } from '../api/client.ts';
import { eventsApi, type SearchEventsParams } from '../api/endpoints.ts';
import { BookingModal } from '../components/events/BookingModal.tsx';
import { EventCard } from '../components/events/EventCard.tsx';
import { SearchFilterPanel, type FilterState } from '../components/events/SearchFilterPanel.tsx';
import { Button } from '../components/ui/Button.tsx';
import { EmptyState, EventCardSkeleton } from '../components/ui/Skeleton.tsx';
import { CATEGORY_CONFIG } from '../lib/formatters.ts';
import type { EventCategory, EventItem } from '../types/index.ts';

function parseCategory(val: string | null): EventCategory | '' {
  if (val === 'CONCERT' || val === 'CONFERENCE' || val === 'SPORTS' || val === 'THEATRE') {
    return val;
  }
  return '';
}

export function EventsDashboardPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
  const [bookingEvent, setBookingEvent] = useState<EventItem | null>(null);
  const [nowMs, setNowMs] = useState(() => Date.now());

  const [filters, setFilters] = useState<FilterState>(() => ({
    name: searchParams.get('name') ?? '',
    venue: searchParams.get('venue') ?? '',
    category: parseCategory(searchParams.get('category')),
    dateFrom: searchParams.get('dateFrom') ?? '',
    dateTo: searchParams.get('dateTo') ?? '',
    minPriceRupees: searchParams.get('minPrice') ?? '',
    maxPriceRupees: searchParams.get('maxPrice') ?? '',
  }));

  const [debouncedName, setDebouncedName] = useState(filters.name);
  const [debouncedVenue, setDebouncedVenue] = useState(filters.venue);

  useEffect(() => {
    const t = window.setTimeout(() => setDebouncedName(filters.name), 300);
    return () => window.clearTimeout(t);
  }, [filters.name]);

  useEffect(() => {
    const t = window.setTimeout(() => setDebouncedVenue(filters.venue), 300);
    return () => window.clearTimeout(t);
  }, [filters.venue]);

  // Recompute event started state every minute and on window focus
  useEffect(() => {
    const interval = window.setInterval(() => setNowMs(Date.now()), 60_000);
    const onFocus = () => setNowMs(Date.now());
    window.addEventListener('focus', onFocus);
    return () => {
      window.clearInterval(interval);
      window.removeEventListener('focus', onFocus);
    };
  }, []);

  // Sync URL query params
  useEffect(() => {
    const next = new URLSearchParams();
    if (debouncedName.trim()) next.set('name', debouncedName.trim());
    if (debouncedVenue.trim()) next.set('venue', debouncedVenue.trim());
    if (filters.category) next.set('category', filters.category);
    if (filters.dateFrom) next.set('dateFrom', filters.dateFrom);
    if (filters.dateTo) next.set('dateTo', filters.dateTo);
    if (filters.minPriceRupees) next.set('minPrice', filters.minPriceRupees);
    if (filters.maxPriceRupees) next.set('maxPrice', filters.maxPriceRupees);
    setSearchParams(next, { replace: true });
  }, [
    debouncedName,
    debouncedVenue,
    filters.category,
    filters.dateFrom,
    filters.dateTo,
    filters.minPriceRupees,
    filters.maxPriceRupees,
    setSearchParams,
  ]);

  const rangeValidationError = useMemo(() => {
    if (filters.dateFrom && filters.dateTo && filters.dateFrom > filters.dateTo) {
      return 'Start date must be on or before end date.';
    }
    const minNum = filters.minPriceRupees !== '' ? Number(filters.minPriceRupees) : undefined;
    const maxNum = filters.maxPriceRupees !== '' ? Number(filters.maxPriceRupees) : undefined;
    if (minNum !== undefined && maxNum !== undefined && minNum > maxNum) {
      return 'Minimum price cannot exceed maximum price.';
    }
    return null;
  }, [filters.dateFrom, filters.dateTo, filters.minPriceRupees, filters.maxPriceRupees]);

  const searchPayload = useMemo<SearchEventsParams>(() => {
    const params: SearchEventsParams = {};
    if (debouncedName.trim()) params.name = debouncedName.trim();
    if (debouncedVenue.trim()) params.venue = debouncedVenue.trim();
    if (filters.category) params.category = filters.category;
    if (filters.dateFrom) {
      params.dateFrom = new Date(`${filters.dateFrom}T00:00:00`).toISOString();
    }
    if (filters.dateTo) {
      params.dateTo = new Date(`${filters.dateTo}T23:59:59.999`).toISOString();
    }
    if (filters.minPriceRupees !== '' && !Number.isNaN(Number(filters.minPriceRupees))) {
      params.minPrice = Math.round(Number(filters.minPriceRupees) * 100);
    }
    if (filters.maxPriceRupees !== '' && !Number.isNaN(Number(filters.maxPriceRupees))) {
      params.maxPrice = Math.round(Number(filters.maxPriceRupees) * 100);
    }
    return params;
  }, [
    debouncedName,
    debouncedVenue,
    filters.category,
    filters.dateFrom,
    filters.dateTo,
    filters.minPriceRupees,
    filters.maxPriceRupees,
  ]);

  const hasSearchFilters = Object.keys(searchPayload).length > 0;

  const {
    data: events = [],
    isLoading,
    isError,
    error,
    refetch,
  } = useQuery({
    queryKey: hasSearchFilters ? ['events', 'search', searchPayload] : ['events'],
    queryFn: () => (hasSearchFilters ? eventsApi.search(searchPayload) : eventsApi.listUpcoming()),
    enabled: !rangeValidationError,
  });

  const resetFilters = () => {
    setFilters({
      name: '',
      venue: '',
      category: '',
      dateFrom: '',
      dateTo: '',
      minPriceRupees: '',
      maxPriceRupees: '',
    });
  };

  const activeChips: Array<{ key: string; label: string; clear: () => void }> = [];
  if (filters.name.trim()) {
    activeChips.push({
      key: 'name',
      label: `Name: ${filters.name.trim()}`,
      clear: () => setFilters((f) => ({ ...f, name: '' })),
    });
  }
  if (filters.venue.trim()) {
    activeChips.push({
      key: 'venue',
      label: `Venue: ${filters.venue.trim()}`,
      clear: () => setFilters((f) => ({ ...f, venue: '' })),
    });
  }
  if (filters.category) {
    activeChips.push({
      key: 'category',
      label: `Category: ${CATEGORY_CONFIG[filters.category].label}`,
      clear: () => setFilters((f) => ({ ...f, category: '' })),
    });
  }
  if (filters.dateFrom) {
    activeChips.push({
      key: 'dateFrom',
      label: `From: ${filters.dateFrom}`,
      clear: () => setFilters((f) => ({ ...f, dateFrom: '' })),
    });
  }
  if (filters.dateTo) {
    activeChips.push({
      key: 'dateTo',
      label: `To: ${filters.dateTo}`,
      clear: () => setFilters((f) => ({ ...f, dateTo: '' })),
    });
  }
  if (filters.minPriceRupees !== '') {
    activeChips.push({
      key: 'minPrice',
      label: `Min ₹${filters.minPriceRupees}`,
      clear: () => setFilters((f) => ({ ...f, minPriceRupees: '' })),
    });
  }
  if (filters.maxPriceRupees !== '') {
    activeChips.push({
      key: 'maxPrice',
      label: `Max ₹${filters.maxPriceRupees}`,
      clear: () => setFilters((f) => ({ ...f, maxPriceRupees: '' })),
    });
  }

  return (
    <div className="mx-auto max-w-[1280px] px-4 sm:px-6 py-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
        <div>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-[var(--text)]">
            Upcoming events
          </h1>
          <p className="mt-1 text-sm text-[var(--text-muted)] tabular-nums">
            {isLoading
              ? 'Loading upcoming events…'
              : `${events.length} ${events.length === 1 ? 'event' : 'events'} available`}
          </p>
        </div>
      </div>

      {/* Top Search Bar + Mobile Filter Trigger */}
      <div className="flex items-center gap-3 mb-5">
        <div className="relative flex-1">
          <Search
            className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[var(--text-muted)]"
            aria-hidden="true"
          />
          <input
            type="search"
            aria-label="Search events by name"
            placeholder="Search events by name…"
            value={filters.name}
            onChange={(e) => setFilters((f) => ({ ...f, name: e.target.value }))}
            className="w-full min-h-[44px] rounded-lg border border-[var(--border)] bg-[var(--surface)] pl-10 pr-4 py-2 text-base text-[var(--text)] placeholder:text-[var(--text-muted)]/70 focus:outline-none focus:ring-2 focus:ring-[var(--primary)] focus:border-[var(--primary)]"
          />
        </div>

        <Button
          variant="secondary"
          className="lg:hidden"
          onClick={() => setMobileFiltersOpen(true)}
        >
          <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
          <span>Filters</span>
        </Button>
      </div>

      {/* Removable Active Filter Chips */}
      {activeChips.length > 0 && (
        <div className="flex flex-wrap items-center gap-2 mb-5">
          {activeChips.map((chip) => (
            <button
              key={chip.key}
              type="button"
              onClick={chip.clear}
              aria-label={`Remove filter ${chip.label}`}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface-2)] px-2.5 py-1.5 text-xs font-medium text-[var(--text)] hover:border-[var(--primary)] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)]"
            >
              <span>{chip.label}</span>
              <X className="h-3.5 w-3.5 text-[var(--text-muted)]" aria-hidden="true" />
            </button>
          ))}
          <button
            type="button"
            onClick={resetFilters}
            className="text-xs font-medium text-[var(--primary)] hover:underline px-2 py-1"
          >
            Reset all
          </button>
        </div>
      )}

      <div className="flex items-start gap-6">
        <SearchFilterPanel
          filters={filters}
          onChange={setFilters}
          onReset={resetFilters}
          validationError={rangeValidationError}
          mobileOpen={mobileFiltersOpen}
          onMobileClose={() => setMobileFiltersOpen(false)}
        />

        <div className="flex-1 min-w-0">
          {isError ? (
            <div
              role="alert"
              className="rounded-xl border border-[var(--danger)]/40 bg-[var(--surface)] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
            >
              <p className="text-sm text-[var(--danger)]">
                {extractApiError(error).message}
              </p>
              <Button variant="secondary" size="sm" onClick={() => void refetch()}>
                <RefreshCw className="h-4 w-4" aria-hidden="true" />
                <span>Retry</span>
              </Button>
            </div>
          ) : rangeValidationError ? (
            <EmptyState
              icon={<SlidersHorizontal className="h-6 w-6" aria-hidden="true" />}
              title="Adjust your filter range"
              description={rangeValidationError}
              action={
                <Button variant="secondary" onClick={resetFilters}>
                  Reset filters
                </Button>
              }
            />
          ) : isLoading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
              {Array.from({ length: 6 }).map((_, idx) => (
                <EventCardSkeleton key={idx} />
              ))}
            </div>
          ) : events.length === 0 ? (
            <EmptyState
              icon={<CalendarX className="h-6 w-6" aria-hidden="true" />}
              title={hasSearchFilters ? 'No events match these filters' : 'No upcoming events yet'}
              description={
                hasSearchFilters
                  ? 'Try broadening your search terms, dates, or price limits.'
                  : 'Check back soon—new concerts, summits, and shows are added regularly.'
              }
              action={
                hasSearchFilters ? (
                  <Button variant="secondary" onClick={resetFilters}>
                    Reset filters
                  </Button>
                ) : undefined
              }
            />
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
              {events.map((event) => (
                <EventCard
                  key={event.id}
                  event={event}
                  nowMs={nowMs}
                  onBookClick={(ev) => setBookingEvent(ev)}
                />
              ))}
            </div>
          )}
        </div>
      </div>

      <BookingModal
        event={bookingEvent}
        onClose={() => setBookingEvent(null)}
        onEventUpdated={() => {
          void refetch();
        }}
      />
    </div>
  );
}
