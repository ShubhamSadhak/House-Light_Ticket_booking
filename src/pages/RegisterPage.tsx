import { zodResolver } from '@hookform/resolvers/zod';
import { AlertCircle, Eye, EyeOff } from 'lucide-react';
import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link, useNavigate } from 'react-router-dom';
import { extractApiError } from '../api/client.ts';
import { Button } from '../components/ui/Button.tsx';
import { Input } from '../components/ui/Input.tsx';
import { useAuth } from '../context/AuthContext.tsx';
import { useToast } from '../context/ToastContext.tsx';
import {
  getPasswordStrength,
  registerFormSchema,
  type RegisterFormValues,
} from '../lib/validators.ts';

export function RegisterPage() {
  const { register: registerUser } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [showPassword, setShowPassword] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [emailTaken, setEmailTaken] = useState(false);

  const {
    register,
    handleSubmit,
    watch,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<RegisterFormValues>({
    resolver: zodResolver(registerFormSchema),
    mode: 'onBlur',
    defaultValues: {
      name: '',
      email: '',
      password: '',
      confirmPassword: '',
    },
  });

  const passwordValue = watch('password');
  const strength = getPasswordStrength(passwordValue);

  const onSubmit = async (values: RegisterFormValues) => {
    setFormError(null);
    setEmailTaken(false);

    try {
      const user = await registerUser(values.name, values.email, values.password);
      showToast(`Welcome to House Lights, ${user.name}!`, 'success');
      navigate('/events', { replace: true });
    } catch (err) {
      const apiErr = extractApiError(err);
      if (apiErr.code === 'EMAIL_TAKEN') {
        setEmailTaken(true);
        setError('email', {
          type: 'server',
          message: 'This email is already registered.',
        });
        return;
      }
      if (apiErr.code === 'VALIDATION_ERROR' && apiErr.details) {
        for (const d of apiErr.details) {
          if (d.field === 'name' || d.field === 'email' || d.field === 'password') {
            setError(d.field, { type: 'server', message: d.issue });
          }
        }
        return;
      }
      setFormError(apiErr.message);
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
            Create your account
          </h1>
          <p className="mt-1.5 text-sm text-[var(--text-muted)]">
            Register once to discover upcoming shows and book tickets.
          </p>
        </div>

        {formError && (
          <div
            role="alert"
            className="mb-5 flex items-start gap-2.5 rounded-lg border border-[var(--danger)]/40 bg-[var(--danger)]/10 px-3.5 py-3 text-sm text-[var(--danger)]"
          >
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
            <span>{formError}</span>
          </div>
        )}

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
          <Input
            label="Full name"
            type="text"
            autoComplete="name"
            placeholder="Asha Roy"
            error={errors.name?.message}
            {...register('name')}
          />

          <div>
            <Input
              label="Email"
              type="email"
              autoComplete="email"
              placeholder="asha@example.com"
              error={errors.email?.message}
              {...register('email')}
            />
            {emailTaken && (
              <p className="mt-1 text-xs text-[var(--text-muted)]">
                Already have an account?{' '}
                <Link to="/login" className="font-medium text-[var(--primary)] hover:underline">
                  Log in instead
                </Link>
              </p>
            )}
          </div>

          <div>
            <Input
              label="Password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="new-password"
              placeholder="At least 8 characters"
              error={errors.password?.message}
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
              {...register('password')}
            />

            {passwordValue && (
              <div className="mt-2 space-y-1">
                <div className="grid grid-cols-3 gap-1.5" aria-hidden="true">
                  {[1, 2, 3].map((step) => (
                    <div
                      key={step}
                      className={`h-1 rounded-full transition-colors ${
                        strength.score >= step
                          ? strength.score === 1
                            ? 'bg-[var(--danger)]'
                            : strength.score === 2
                              ? 'bg-[var(--warning)]'
                              : 'bg-[var(--success)]'
                          : 'bg-[var(--border)]'
                      }`}
                    />
                  ))}
                </div>
                <p className="text-xs text-[var(--text-muted)]">{strength.label}</p>
              </div>
            )}
          </div>

          <Input
            label="Confirm password"
            type={showPassword ? 'text' : 'password'}
            autoComplete="new-password"
            placeholder="Re-enter password"
            error={errors.confirmPassword?.message}
            {...register('confirmPassword')}
          />

          <div className="pt-2">
            <Button type="submit" fullWidth size="lg" loading={isSubmitting}>
              Create account
            </Button>
          </div>
        </form>

        <div className="mt-6 pt-5 border-t border-[var(--border)] text-center text-sm text-[var(--text-muted)]">
          Already registered?{' '}
          <Link
            to="/login"
            className="font-medium text-[var(--primary)] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)] rounded"
          >
            Log in
          </Link>
        </div>
      </div>
    </div>
  );
}
