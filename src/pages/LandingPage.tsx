import { ArrowRight, Calendar, ShieldCheck, Ticket } from 'lucide-react';
import React from 'react';
import { Link, Navigate } from 'react-router-dom';
import { Button } from '../components/ui/Button.tsx';
import { useAuth } from '../context/AuthContext.tsx';
import { CATEGORY_CONFIG } from '../lib/formatters.ts';
import type { EventCategory } from '../types/index.ts';

const CATEGORIES: EventCategory[] = ['CONCERT', 'CONFERENCE', 'SPORTS', 'THEATRE'];

export function LandingPage() {
  const { user, isLoading } = useAuth();

  if (isLoading) {
    return (
      <div className="min-h-[calc(100vh-4rem)] flex items-center justify-center">
        <div className="h-7 w-7 rounded-full border-2 border-[var(--border)] border-t-[var(--primary)] animate-spin" />
      </div>
    );
  }

  if (user) {
    return <Navigate to="/events" replace />;
  }

  return (
    <div className="relative overflow-hidden">
      {/* Subtle warm marquee glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-40 left-1/2 -translate-x-1/2 h-[420px] w-[720px] rounded-full opacity-20 blur-[110px]"
        style={{ background: 'radial-gradient(circle, var(--primary) 0%, transparent 70%)' }}
      />

      <section className="relative mx-auto max-w-[1280px] px-4 sm:px-6 pt-16 pb-16 sm:pt-24 sm:pb-20">
        <div className="max-w-2xl">
          <p className="text-sm font-medium text-[var(--primary)] mb-3">
            Live concerts, summits, matches, and theatre
          </p>
          <h1 className="font-display text-4xl sm:text-5xl lg:text-6xl font-bold tracking-tight text-[var(--text)] leading-[1.08] [text-wrap:balance]">
            Your next night out starts here.
          </h1>
          <p className="mt-5 text-base sm:text-lg text-[var(--text-muted)] max-w-xl leading-relaxed">
            Browse upcoming shows with real-time seat availability, lock in your tickets
            without overselling, and manage every booking in one quiet, honest place.
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-3.5">
            <Link to="/register">
              <Button size="lg">
                <span>Get started</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Button>
            </Link>
            <Link to="/login">
              <Button variant="secondary" size="lg">
                Log in
              </Button>
            </Link>
          </div>
        </div>

        {/* 4 Category Strip */}
        <div className="mt-16 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {CATEGORIES.map((cat) => {
            const cfg = CATEGORY_CONFIG[cat];
            return (
              <div
                key={cat}
                style={{
                  borderTopColor: cfg.accentVar,
                  boxShadow: 'var(--shadow-card)',
                }}
                className="rounded-xl border border-[var(--border)] border-t-2 bg-[var(--surface)] p-5"
              >
                <div className="flex items-center gap-2 mb-2">
                  <span
                    className="h-2.5 w-2.5 rounded-xs shrink-0"
                    style={{ backgroundColor: cfg.accentVar }}
                    aria-hidden="true"
                  />
                  <h2 className="font-display text-lg font-semibold text-[var(--text)]">
                    {cfg.label}
                  </h2>
                </div>
                <p className="text-sm text-[var(--text-muted)] leading-relaxed">
                  {cfg.description}
                </p>
              </div>
            );
          })}
        </div>

        {/* Concise Trust Strip */}
        <div className="mt-12 pt-10 border-t border-[var(--border)] grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="flex items-start gap-3">
            <Ticket className="h-5 w-5 text-[var(--primary)] shrink-0 mt-0.5" aria-hidden="true" />
            <div>
              <h3 className="text-sm font-semibold text-[var(--text)]">Exact seat counts</h3>
              <p className="mt-1 text-sm text-[var(--text-muted)]">
                Inventory is updated atomically at booking time—no phantom holds or double-sold seats.
              </p>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <ShieldCheck className="h-5 w-5 text-[var(--primary)] shrink-0 mt-0.5" aria-hidden="true" />
            <div>
              <h3 className="text-sm font-semibold text-[var(--text)]">Price locked at booking</h3>
              <p className="mt-1 text-sm text-[var(--text-muted)]">
                Every booking stores the unit price paid at checkout, even if event pricing changes later.
              </p>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <Calendar className="h-5 w-5 text-[var(--primary)] shrink-0 mt-0.5" aria-hidden="true" />
            <div>
              <h3 className="text-sm font-semibold text-[var(--text)]">Cancel before curtain</h3>
              <p className="mt-1 text-sm text-[var(--text-muted)]">
                Plans changed? Cancel any confirmed booking before the event starts and seats return immediately.
              </p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
