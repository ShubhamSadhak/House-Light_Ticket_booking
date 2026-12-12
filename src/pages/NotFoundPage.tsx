import { Compass } from 'lucide-react';
import React from 'react';
import { Link } from 'react-router-dom';
import { Button } from '../components/ui/Button.tsx';
import { useAuth } from '../context/AuthContext.tsx';

export function NotFoundPage() {
  const { user } = useAuth();

  return (
    <div className="min-h-[calc(100vh-4rem)] flex items-center justify-center px-4">
      <div className="text-center max-w-md space-y-4">
        <div className="mx-auto h-12 w-12 rounded-xl border border-[var(--border)] bg-[var(--surface)] flex items-center justify-center text-[var(--text-muted)]">
          <Compass className="h-6 w-6" aria-hidden="true" />
        </div>
        <h1 className="font-display text-3xl font-bold text-[var(--text)]">Page not found</h1>
        <p className="text-sm text-[var(--text-muted)]">
          The page you are looking for doesn't exist or has moved.
        </p>
        <div className="pt-2">
          <Link to={user ? '/events' : '/'}>
            <Button>{user ? 'Back to dashboard' : 'Back to home'}</Button>
          </Link>
        </div>
      </div>
    </div>
  );
}
