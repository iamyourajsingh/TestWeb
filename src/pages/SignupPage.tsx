import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'motion/react';
import {
  ArrowLeft,
  CheckCircle2,
  Eye,
  EyeOff,
  Info,
  Loader2,
  ShieldPlus,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { BrandLogo } from '../components/ui/BrandLogo';
import { FuturisticBackdrop } from '../components/ui/AnimatedEffects';

export const SignupPage: React.FC = () => {
  const navigate = useNavigate();
  const { signup, isSupabaseReady, notify } = useApp();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState<{
    name?: string;
    email?: string;
    password?: string;
    confirmPassword?: string;
  }>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [confirmationSentEmail, setConfirmationSentEmail] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    document.title = 'Sign Up | TestWeb';
  }, []);

  const validate = (): boolean => {
    const next: typeof errors = {};
    if (!name.trim() || name.trim().length < 2) {
      next.name = 'Please enter your full name (at least 2 characters).';
    }
    if (!email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      next.email = 'Please enter a valid email address.';
    }
    if (!password || password.length < 6) {
      next.password = 'Password must be at least 6 characters.';
    }
    if (confirmPassword !== password) {
      next.confirmPassword = 'Passwords do not match.';
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError(null);
    if (!validate()) return;

    setIsSubmitting(true);
    try {
      const result = await signup({
        name: name.trim(),
        email: email.trim(),
        password,
      });

      if (result.requiresEmailConfirmation) {
        setConfirmationSentEmail(email.trim());
        notify({
          title: 'Verification email sent',
          message: 'Confirm your email address to complete your TestWeb registration.',
          variant: 'info',
        });
      } else {
        notify({
          title: 'Account created',
          message: 'Your TestWeb account is active.',
          variant: 'success',
        });
        navigate('/dashboard', { replace: true });
      }
    } catch (err) {
      setSubmitError(
        err instanceof Error ? err.message : 'Unable to create account.'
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
            to="/"
            className="inline-flex items-center gap-2 text-xs font-medium text-white/70 transition-colors hover:text-[#E11D2E]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Back to Home</span>
          </Link>
          <BrandLogo size="sm" />
        </div>

        <div className="animate-red-glow rounded-2xl border border-[#E11D2E]/50 bg-[#151515] p-6 sm:p-8">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-[#E11D2E]">
              <ShieldPlus className="h-3.5 w-3.5" />
              <span>Supabase Registration</span>
            </div>
            <span className="rounded-md border border-white/15 bg-[#111111] px-2 py-0.5 font-mono text-[10px] text-white/70">
              {isSupabaseReady ? 'Connected' : 'Env Not Configured'}
            </span>
          </div>

          <h1 className="mt-2 font-display text-2xl font-bold tracking-tight text-white">
            Create your account
          </h1>
          <p className="mt-1.5 text-sm text-white/65">
            Register with Supabase Auth to scan websites and track regressions in TestWeb.
          </p>

          {!isSupabaseReady && (
            <div className="mt-5 flex items-start gap-2.5 rounded-xl border border-[#E11D2E]/40 bg-[#E11D2E]/10 p-3.5 text-xs text-white/85">
              <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#E11D2E]" />
              <span>
                <strong>Supabase Configuration Needed:</strong> Add{' '}
                <code className="font-mono text-white">VITE_SUPABASE_URL</code> and{' '}
                <code className="font-mono text-white">VITE_SUPABASE_PUBLISHABLE_KEY</code> to enable account registration.
              </span>
            </div>
          )}

          {confirmationSentEmail ? (
            <div className="mt-6 space-y-4 rounded-xl border border-[#E11D2E]/45 bg-[#111111] p-5">
              <div className="flex items-start gap-3">
                <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[#E11D2E]" />
                <div className="space-y-1.5 text-xs leading-relaxed text-white/85">
                  <p className="text-sm font-semibold text-white">
                    Verify your email address
                  </p>
                  <p>
                    We sent a confirmation link to{' '}
                    <span className="font-mono text-white">{confirmationSentEmail}</span>.
                    Open the link in your inbox, then return here to sign in.
                  </p>
                </div>
              </div>
              <Link
                to="/login"
                className="inline-flex w-full items-center justify-center rounded-xl bg-[#E11D2E] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#B91C1C]"
              >
                Go to Login
              </Link>
            </div>
          ) : (
            <>
              {submitError && (
                <div className="mt-4 rounded-xl border border-[#E11D2E] bg-[#E11D2E]/15 p-3.5 text-xs text-white">
                  {submitError}
                </div>
              )}

              <form onSubmit={handleSubmit} className="mt-6 space-y-4">
                <div>
                  <label
                    htmlFor="signup-name"
                    className="block text-xs font-semibold text-white/85"
                  >
                    Full Name
                  </label>
                  <input
                    id="signup-name"
                    type="text"
                    autoComplete="name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Alex Morgan"
                    className="mt-1.5 w-full rounded-xl border border-white/25 bg-white px-3.5 py-2.5 text-sm text-[#111111] placeholder:text-black/45 focus:border-[#E11D2E] focus:outline-none focus:ring-2 focus:ring-[#E11D2E]/30"
                  />
                  {errors.name && (
                    <p className="mt-1 text-xs text-[#E11D2E]">{errors.name}</p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="signup-email"
                    className="block text-xs font-semibold text-white/85"
                  >
                    Email Address
                  </label>
                  <input
                    id="signup-email"
                    type="email"
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="alex@company.com"
                    className="mt-1.5 w-full rounded-xl border border-white/25 bg-white px-3.5 py-2.5 text-sm text-[#111111] placeholder:text-black/45 focus:border-[#E11D2E] focus:outline-none focus:ring-2 focus:ring-[#E11D2E]/30"
                  />
                  {errors.email && (
                    <p className="mt-1 text-xs text-[#E11D2E]">{errors.email}</p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="signup-password"
                    className="block text-xs font-semibold text-white/85"
                  >
                    Password
                  </label>
                  <div className="relative mt-1.5">
                    <input
                      id="signup-password"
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
                  {errors.password && (
                    <p className="mt-1 text-xs text-[#E11D2E]">{errors.password}</p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="signup-confirm"
                    className="block text-xs font-semibold text-white/85"
                  >
                    Confirm Password
                  </label>
                  <input
                    id="signup-confirm"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="new-password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Re-enter your password"
                    className="mt-1.5 w-full rounded-xl border border-white/25 bg-white px-3.5 py-2.5 text-sm text-[#111111] placeholder:text-black/45 focus:border-[#E11D2E] focus:outline-none focus:ring-2 focus:ring-[#E11D2E]/30"
                  />
                  {errors.confirmPassword && (
                    <p className="mt-1 text-xs text-[#E11D2E]">{errors.confirmPassword}</p>
                  )}
                </div>

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#E11D2E] px-4 py-3 text-sm font-semibold text-white shadow-[0_0_24px_rgba(225,29,46,0.45)] transition-all hover:bg-[#B91C1C] disabled:opacity-60"
                >
                  {isSubmitting && <Loader2 className="h-4 w-4 animate-spin" />}
                  <span>{isSubmitting ? 'Creating Account...' : 'Create Account'}</span>
                </button>
              </form>
            </>
          )}

          <p className="mt-6 text-center text-xs text-white/60">
            Already have an account?{' '}
            <Link to="/login" className="font-semibold text-[#E11D2E] hover:underline">
              Login
            </Link>
          </p>
        </div>
      </motion.div>
    </div>
  );
};
