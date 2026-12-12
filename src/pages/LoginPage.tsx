import { zodResolver } from '@hookform/resolvers/zod';
import { AlertCircle, Eye, EyeOff, Shield } from 'lucide-react';
import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { extractApiError } from '../api/client.ts';
import { Button } from '../components/ui/Button.tsx';
import { Input } from '../components/ui/Input.tsx';
import { useAuth } from '../context/AuthContext.tsx';
import { useToast } from '../context/ToastContext.tsx';
import {
  loginFormSchema,
  registerFormSchema,
  type LoginFormValues,
  type RegisterFormValues,
} from '../lib/validators.ts';

export function LoginPage() {
  const { login, setupAdmin, isAdminConfigured } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const [showPassword, setShowPassword] = useState(false);
  const [bannerError, setBannerError] = useState<string | null>(null);
  const [claimMode, setClaimMode] = useState(false);

  const nextPath = searchParams.get('next');
  const safeNext = nextPath && nextPath.startsWith('/') && !nextPath.startsWith('//') ? nextPath : '/events';

  const loginForm = useForm<LoginFormValues>({
    resolver: zodResolver(loginFormSchema),
    mode: 'onBlur',
    defaultValues: { email: '', password: '' },
  });

  const adminSetupForm = useForm<RegisterFormValues>({
    resolver: zodResolver(registerFormSchema),
    mode: 'onBlur',
    defaultValues: { name: '', email: '', password: '', confirmPassword: '' },
  });

  const onLoginSubmit = async (values: LoginFormValues) => {
    setBannerError(null);
    try {
      await login(values.email, values.password);
      navigate(safeNext, { replace: true });
    } catch (err) {
      const apiErr = extractApiError(err);
      if (apiErr.code === 'INVALID_CREDENTIALS') {
        setBannerError('Email or password is incorrect.');
        loginForm.setValue('password', '');
      } else {
        setBannerError(apiErr.message);
      }
    }
  };

  const onClaimAdminSubmit = async (values: RegisterFormValues) => {
    setBannerError(null);
    try {
      await setupAdmin(values.name, values.email, values.password);
      showToast('Admin account configured. Welcome to House Lights.', 'success');
      navigate('/admin/events', { replace: true });
    } catch (err) {
      const apiErr = extractApiError(err);
      setBannerError(apiErr.message);
    }
  };

  return (
    <div className="relative min-h-[calc(100vh-4rem)] flex items-center justify-center px-4 py-12">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-10 left-1/2 -translate-x-1/2 h-72 w-96 rounded-full opacity-15 blur-[95px]"
        style={{ background: 'radial-gradient(circle, var(--primary) 0%, transparent 70%)' }}
      />

      <div
        style={{ boxShadow: 'var(--shadow-card)' }}
        className="relative w-full max-w-[420px] rounded-xl border border-[var(--border)] bg-[var(--surface)] p-6 sm:p-8"
      >
        <div className="mb-6">
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[var(--text)]">
            {claimMode ? 'Claim admin account' : 'Welcome back'}
          </h1>
          <p className="mt-1.5 text-sm text-[var(--text-muted)]">
            {claimMode
              ? 'First-run setup: create the initial administrator account.'
              : 'Log in to browse upcoming events and manage your bookings.'}
          </p>
        </div>

        {bannerError && (
          <div
            role="alert"
            className="mb-5 flex items-start gap-2.5 rounded-lg border border-[var(--danger)]/40 bg-[var(--danger)]/10 px-3.5 py-3 text-sm text-[var(--danger)]"
          >
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
            <span>{bannerError}</span>
          </div>
        )}

        {!claimMode ? (
          <form onSubmit={loginForm.handleSubmit(onLoginSubmit)} className="space-y-4" noValidate>
            <Input
              label="Email"
              type="email"
              autoComplete="email"
              placeholder="you@example.com"
              error={loginForm.formState.errors.email?.message}
              {...loginForm.register('email')}
            />

            <Input
              label="Password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="current-password"
              placeholder="Enter your password"
              error={loginForm.formState.errors.password?.message}
              suffixNode={
                <button
                  type="button"
                  onClick={() => setShowPassword((s) => !s)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="min-h-[36px] min-w-[36px] inline-flex items-center justify-center rounded text-[var(--text-muted)] hover:text-[var(--text)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)]"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              }
              {...loginForm.register('password')}
            />

            <div className="pt-2">
              <Button
                type="submit"
                fullWidth
                size="lg"
                loading={loginForm.formState.isSubmitting}
              >
                Log in
              </Button>
            </div>
          </form>
        ) : (
          <form
            onSubmit={adminSetupForm.handleSubmit(onClaimAdminSubmit)}
            className="space-y-4"
            noValidate
          >
            <Input
              label="Admin name"
              type="text"
              placeholder="Alex Mercer"
              error={adminSetupForm.formState.errors.name?.message}
              {...adminSetupForm.register('name')}
            />
            <Input
              label="Admin email"
              type="email"
              placeholder="admin@example.com"
              error={adminSetupForm.formState.errors.email?.message}
              {...adminSetupForm.register('email')}
            />
            <Input
              label="Password"
              type={showPassword ? 'text' : 'password'}
              placeholder="Min 8 chars with letter & number"
              error={adminSetupForm.formState.errors.password?.message}
              suffixNode={
                <button
                  type="button"
                  onClick={() => setShowPassword((s) => !s)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="min-h-[36px] min-w-[36px] inline-flex items-center justify-center rounded text-[var(--text-muted)] hover:text-[var(--text)]"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              }
              {...adminSetupForm.register('password')}
            />
            <Input
              label="Confirm password"
              type={showPassword ? 'text' : 'password'}
              placeholder="Re-enter password"
              error={adminSetupForm.formState.errors.confirmPassword?.message}
              {...adminSetupForm.register('confirmPassword')}
            />
            <div className="pt-2 space-y-2">
              <Button
                type="submit"
                fullWidth
                size="lg"
                loading={adminSetupForm.formState.isSubmitting}
              >
                Create admin account
              </Button>
              <Button
                type="button"
                variant="ghost"
                fullWidth
                onClick={() => {
                  setClaimMode(false);
                  setBannerError(null);
                }}
              >
                Back to log in
              </Button>
            </div>
          </form>
        )}

        <div className="mt-6 pt-5 border-t border-[var(--border)] space-y-3 text-center text-sm">
          <p className="text-[var(--text-muted)]">
            New to House Lights?{' '}
            <Link
              to="/register"
              className="font-medium text-[var(--primary)] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)] rounded"
            >
              Create an account
            </Link>
          </p>

          {!isAdminConfigured && !claimMode && (
            <button
              type="button"
              onClick={() => {
                setClaimMode(true);
                setBannerError(null);
              }}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--text-muted)] hover:text-[var(--primary)] transition-colors"
            >
              <Shield className="h-3.5 w-3.5" aria-hidden="true" />
              <span>First run? Claim the admin account</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
