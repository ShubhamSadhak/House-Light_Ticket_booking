import { LogOut, Menu, Moon, Sun, X } from 'lucide-react';
import React, { useState } from 'react';
import { Link, NavLink, Outlet } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext.tsx';
import { useTheme } from '../../context/ThemeContext.tsx';
import { Button } from '../ui/Button.tsx';

export function AppShell() {
  const { user, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const [drawerOpen, setDrawerOpen] = useState(false);

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    `whitespace-nowrap shrink-0 text-sm font-medium transition-colors duration-150 py-1 border-b-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)] rounded-xs ${
      isActive
        ? 'text-[var(--text)] border-[var(--primary)]'
        : 'text-[var(--text-muted)] border-transparent hover:text-[var(--text)]'
    }`;

  return (
    <div className="min-h-screen flex flex-col bg-[var(--bg)] text-[var(--text)]">
      <header className="sticky top-0 z-30 border-b border-[var(--border)] bg-[var(--surface)]/95 backdrop-blur-sm">
        <div className="mx-auto max-w-[1280px] px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
          <Link
            to={user ? '/events' : '/'}
            className="font-display text-lg font-bold tracking-tight text-[var(--text)] whitespace-nowrap shrink-0 flex items-center gap-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)] rounded-md px-1"
          >
            <span
              className="inline-block h-2.5 w-2.5 rounded-xs bg-[var(--primary)] shrink-0"
              aria-hidden="true"
            />
            <span>House Lights</span>
          </Link>

          {user && (
            <nav aria-label="Primary" className="hidden md:flex items-center gap-6">
              <NavLink to="/events" className={navLinkClass}>
                Events
              </NavLink>
              <NavLink to="/bookings" className={navLinkClass}>
                My Bookings
              </NavLink>
              {user.role === 'ADMIN' && (
                <NavLink to="/admin/events" className={navLinkClass}>
                  Admin
                </NavLink>
              )}
            </nav>
          )}

          <div className="hidden md:flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
              className="min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-lg text-[var(--text-muted)] hover:text-[var(--text)] hover:bg-[var(--surface-2)] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)]"
            >
              {theme === 'dark' ? (
                <Sun className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Moon className="h-4 w-4" aria-hidden="true" />
              )}
            </button>

            {user ? (
              <>
                <span className="text-sm text-[var(--text-muted)] max-w-[160px] truncate">
                  {user.name}
                </span>
                <Button variant="secondary" size="sm" onClick={() => void logout()}>
                  <LogOut className="h-4 w-4" aria-hidden="true" />
                  <span>Log out</span>
                </Button>
              </>
            ) : (
              <Link to="/login">
                <Button size="sm">Log in</Button>
              </Link>
            )}
          </div>

          <div className="flex md:hidden items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
              className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-lg text-[var(--text-muted)] hover:text-[var(--text)] hover:bg-[var(--surface-2)]"
            >
              {theme === 'dark' ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
            </button>
            <button
              type="button"
              onClick={() => setDrawerOpen((o) => !o)}
              aria-label={drawerOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={drawerOpen}
              className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-lg text-[var(--text)] hover:bg-[var(--surface-2)]"
            >
              {drawerOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {drawerOpen && (
          <div className="md:hidden border-t border-[var(--border)] bg-[var(--surface)] px-4 py-4 space-y-3">
            {user ? (
              <>
                <div className="pb-2 border-b border-[var(--border)]">
                  <p className="text-sm font-medium text-[var(--text)]">{user.name}</p>
                  <p className="text-xs text-[var(--text-muted)]">{user.email}</p>
                </div>
                <nav className="flex flex-col gap-1">
                  <NavLink
                    to="/events"
                    onClick={() => setDrawerOpen(false)}
                    className={({ isActive }) =>
                      `min-h-[44px] flex items-center px-3 rounded-lg text-sm font-medium ${
                        isActive
                          ? 'bg-[var(--surface-2)] text-[var(--primary)]'
                          : 'text-[var(--text)] hover:bg-[var(--surface-2)]'
                      }`
                    }
                  >
                    Events
                  </NavLink>
                  <NavLink
                    to="/bookings"
                    onClick={() => setDrawerOpen(false)}
                    className={({ isActive }) =>
                      `min-h-[44px] flex items-center px-3 rounded-lg text-sm font-medium ${
                        isActive
                          ? 'bg-[var(--surface-2)] text-[var(--primary)]'
                          : 'text-[var(--text)] hover:bg-[var(--surface-2)]'
                      }`
                    }
                  >
                    My Bookings
                  </NavLink>
                  {user.role === 'ADMIN' && (
                    <NavLink
                      to="/admin/events"
                      onClick={() => setDrawerOpen(false)}
                      className={({ isActive }) =>
                        `min-h-[44px] flex items-center px-3 rounded-lg text-sm font-medium ${
                          isActive
                            ? 'bg-[var(--surface-2)] text-[var(--primary)]'
                            : 'text-[var(--text)] hover:bg-[var(--surface-2)]'
                        }`
                      }
                    >
                      Admin
                    </NavLink>
                  )}
                </nav>
                <div className="pt-2">
                  <Button
                    variant="secondary"
                    fullWidth
                    onClick={() => {
                      setDrawerOpen(false);
                      void logout();
                    }}
                  >
                    <LogOut className="h-4 w-4" aria-hidden="true" />
                    <span>Log out</span>
                  </Button>
                </div>
              </>
            ) : (
              <div className="flex flex-col gap-2">
                <Link to="/login" onClick={() => setDrawerOpen(false)}>
                  <Button variant="secondary" fullWidth>
                    Log in
                  </Button>
                </Link>
                <Link to="/register" onClick={() => setDrawerOpen(false)}>
                  <Button fullWidth>Get started</Button>
                </Link>
              </div>
            )}
          </div>
        )}
      </header>

      <main className="flex-1 w-full">
        <Outlet />
      </main>
    </div>
  );
}
