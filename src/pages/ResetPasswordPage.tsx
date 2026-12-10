import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'motion/react';
import {
  ArrowLeft,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { BrandLogo } from '../components/ui/BrandLogo';
import { FuturisticBackdrop } from '../components/ui/AnimatedEffects';

export const ResetPasswordPage: React.FC = () => {
  const navigate = useNavigate();
  const { authSession, authLoading, updatePassword, notify } = useApp();

  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [updated, setUpdated] = useState(false);

  useEffect(() => {
    document.title = 'Reset Password | TestWeb';
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!password || password.length < 6) {
      setFormError('New password must be at least 6 characters.');
      return;
    }
    if (password !== confirmPassword) {
      setFormError('Passwords do not match.');
      return;
    }

    setIsSubmitting(true);
    try {
      await updatePassword(password);
      setUpdated(true);
      notify({
        title: 'Password updated',
        message: 'Your TestWeb password has been reset successfully.',
        variant: 'success',
      });
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : 'Unable to update password.'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="relative flex min-h-screen flex-col justify-center bg-[#111111] px-4 py-10 text-white sm:px-6 lg:px-8">
      <FuturisticBackdrop subtle />

      <motion.div
        initial={{ opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="relative mx-auto w-full max-w-md"
      >
        <div className="mb-8 flex items-center justify-between">
          <Link
            to="/login"
            className="inline-flex items-center gap-2 text-xs font-medium text-white/70 transition-colors hover:text-[#E11D2E]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Back to Login</span>
          </Link>
          <BrandLogo size="sm" />
        </div>

        <div className="animate-red-glow rounded-2xl border border-[#E11D2E]/50 bg-[#151515] p-6 sm:p-8">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-[#E11D2E]">
            <KeyRound className="h-3.5 w-3.5" />
            <span>Password Recovery</span>
          </div>

          <h1 className="mt-2 font-display text-2xl font-bold tracking-tight text-white">
            Set a new password
          </h1>
          <p className="mt-1.5 text-sm text-white/65">
            Choose a strong password for your TestWeb account.
          </p>

          {authLoading ? (
            <div className="flex items-center gap-3 py-8 text-sm text-white/75">
              <Loader2 className="h-5 w-5 animate-spin text-[#E11D2E]" />
              <span>Verifying recovery session...</span>
            </div>
          ) : updated ? (
            <div className="mt-6 space-y-4 rounded-xl border border-white/15 bg-[#111111] p-5">
              <div className="flex items-start gap-3">
                <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[#E11D2E]" />
                <div className="text-xs leading-relaxed text-white/85">
                  <p className="text-sm font-semibold text-white">
                    Password updated successfully
                  </p>
                  <p className="mt-1">
                    You can now continue into your TestWeb dashboard.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => navigate('/dashboard', { replace: true })}
                className="inline-flex w-full items-center justify-center rounded-xl bg-[#E11D2E] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#B91C1C]"
              >
                Open Dashboard
              </button>
            </div>
          ) : !authSession.isAuthenticated ? (
            <div className="mt-6 space-y-4 rounded-xl border border-[#E11D2E]/40 bg-[#E11D2E]/10 p-4 text-xs text-white/85">
              <p>
                No active password recovery session was detected. Request a fresh password reset link from the Login page.
              </p>
              <Link
                to="/login"
                className="inline-flex items-center justify-center rounded-xl bg-[#E11D2E] px-4 py-2 text-xs font-semibold text-white hover:bg-[#B91C1C]"
              >
                Return to Login
              </Link>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="mt-6 space-y-4">
              {formError && (
                <div className="rounded-xl border border-[#E11D2E] bg-[#E11D2E]/15 p-3.5 text-xs text-white">
                  {formError}
                </div>
              )}

              <div>
                <label
                  htmlFor="reset-new-password"
                  className="block text-xs font-semibold text-white/85"
                >
                  New Password
                </label>
                <div className="relative mt-1.5">
                  <input
                    id="reset-new-password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="new-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="At least 6 characters"
                    className="w-full rounded-xl border border-white/25 bg-white py-2.5 pr-10 pl-3.5 text-sm text-[#111111] placeholder:text-black/45 focus:border-[#E11D2E] focus:outline-none focus:ring-2 focus:ring-[#E11D2E]/30"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute top-1/2 right-3 -translate-y-1/2 text-black/60 hover:text-[#E11D2E]"
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              <div>
                <label
                  htmlFor="reset-confirm-password"
                  className="block text-xs font-semibold text-white/85"
                >
                  Confirm New Password
                </label>
                <input
                  id="reset-confirm-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Re-enter your new password"
                  className="mt-1.5 w-full rounded-xl border border-white/25 bg-white px-3.5 py-2.5 text-sm text-[#111111] placeholder:text-black/45 focus:border-[#E11D2E] focus:outline-none focus:ring-2 focus:ring-[#E11D2E]/30"
                />
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#E11D2E] px-4 py-3 text-sm font-semibold text-white shadow-[0_0_24px_rgba(225,29,46,0.45)] transition-all hover:bg-[#B91C1C] disabled:opacity-60"
              >
                {isSubmitting && <Loader2 className="h-4 w-4 animate-spin" />}
                <span>{isSubmitting ? 'Updating Password...' : 'Update Password'}</span>
              </button>
            </form>
          )}
        </div>
      </motion.div>
    </div>
  );
};
