import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'motion/react';
import { ArrowLeft, Eye, EyeOff, Info, Loader2, Shield } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { BrandLogo } from '../components/ui/BrandLogo';
import { Modal } from '../components/ui/Modal';
import { FuturisticBackdrop } from '../components/ui/AnimatedEffects';

export const LoginPage: React.FC = () => {
  const navigate = useNavigate();
  const {
    login,
    loginAsDemo,
    requestPasswordReset,
    isSupabaseReady,
    notify,
  } = useApp();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [errors, setErrors] = useState<{ email?: string; password?: string }>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [forgotOpen, setForgotOpen] = useState(false);
  const [resetEmail, setResetEmail] = useState('');
  const [resetMessage, setResetMessage] = useState<string | null>(null);
  const [resetError, setResetError] = useState<string | null>(null);
  const [isSendingReset, setIsSendingReset] = useState(false);

  useEffect(() => {
    document.title = 'Login | TestWeb';
  }, []);

  const validate = (): boolean => {
    const next: { email?: string; password?: string } = {};
    if (!email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      next.email = 'Please enter a valid email address.';
    }
    if (!password || password.length < 6) {
      next.password = 'Password must be at least 6 characters.';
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
      await login({ email: email.trim(), password });
      notify({
        title: 'Logged in successfully',
        message: 'Welcome back to TestWeb.',
        variant: 'success',
      });
      navigate('/dashboard', { replace: true });
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : 'Unable to sign in. Verify your email, password, and Supabase configuration.';
      setSubmitError(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleQuickDemo = () => {
    loginAsDemo('demo@testweb.io', 'Demo QA Engineer');
    notify({
      title: 'Local Demo Preview activated',
      message: 'Previewing sample workspace locally — not authenticated via Supabase.',
      variant: 'info',
    });
    navigate('/dashboard', { replace: true });
  };

  const handleForgotSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setResetMessage(null);
    setResetError(null);

    if (!resetEmail.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(resetEmail.trim())) {
      setResetError('Please enter a valid email address.');
      return;
    }

    setIsSendingReset(true);
    try {
      await requestPasswordReset(resetEmail.trim());
      setResetMessage(
        'Password reset email sent. Check your inbox and follow the recovery link to set a new password.'
      );
    } catch (err) {
      setResetError(
        err instanceof Error ? err.message : 'Unable to send password reset email.'
      );
    } finally {
      setIsSendingReset(false);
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
              <Shield className="h-3.5 w-3.5" />
              <span>Supabase Auth</span>
            </div>
            <span className="rounded-md border border-white/15 bg-[#111111] px-2 py-0.5 font-mono text-[10px] text-white/70">
              {isSupabaseReady ? 'Connected' : 'Env Not Configured'}
            </span>
          </div>

          <h1 className="mt-2 font-display text-2xl font-bold tracking-tight text-white">
            Sign in to TestWeb
          </h1>
          <p className="mt-1.5 text-sm text-white/65">
            Access your website scanner, regression suites, and PDF reports.
          </p>

          {!isSupabaseReady && (
            <div className="mt-5 flex items-start gap-2.5 rounded-xl border border-[#E11D2E]/40 bg-[#E11D2E]/10 p-3.5 text-xs text-white/85">
              <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#E11D2E]" />
              <span>
                <strong>Supabase Configuration Needed:</strong> Add{' '}
                <code className="font-mono text-white">VITE_SUPABASE_URL</code> and{' '}
                <code className="font-mono text-white">VITE_SUPABASE_PUBLISHABLE_KEY</code> to enable live sign-in, or use Quick Demo Preview below.
              </span>
            </div>
          )}

          {submitError && (
            <div className="mt-4 rounded-xl border border-[#E11D2E] bg-[#E11D2E]/15 p-3.5 text-xs text-white">
              {submitError}
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div>
              <label
                htmlFor="login-email"
                className="block text-xs font-semibold text-white/85"
              >
                Email Address
              </label>
              <input
                id="login-email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@company.com"
                className="mt-1.5 w-full rounded-xl border border-white/25 bg-white px-3.5 py-2.5 text-sm text-[#111111] placeholder:text-black/45 focus:border-[#E11D2E] focus:outline-none focus:ring-2 focus:ring-[#E11D2E]/30"
              />
              {errors.email && (
                <p className="mt-1 text-xs text-[#E11D2E]">{errors.email}</p>
              )}
            </div>

            <div>
              <label
                htmlFor="login-password"
                className="block text-xs font-semibold text-white/85"
              >
                Password
              </label>
              <div className="relative mt-1.5">
                <input
                  id="login-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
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

            <div className="flex items-center justify-between text-xs">
              <label className="flex cursor-pointer items-center gap-2 text-white/75">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="h-4 w-4 rounded border-white/30 accent-[#E11D2E]"
                />
                <span>Keep session active</span>
              </label>

              <button
                type="button"
                onClick={() => {
                  setResetEmail(email);
                  setResetMessage(null);
                  setResetError(null);
                  setForgotOpen(true);
                }}
                className="font-medium text-[#E11D2E] hover:underline"
              >
                Forgot password?
              </button>
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#E11D2E] px-4 py-3 text-sm font-semibold text-white shadow-[0_0_24px_rgba(225,29,46,0.45)] transition-all hover:bg-[#B91C1C] disabled:opacity-60"
            >
              {isSubmitting && <Loader2 className="h-4 w-4 animate-spin" />}
              <span>{isSubmitting ? 'Signing in...' : 'Login'}</span>
            </button>
          </form>

          <div className="mt-4">
            <button
              type="button"
              onClick={handleQuickDemo}
              className="w-full rounded-xl border border-white/20 bg-[#111111] px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:border-[#E11D2E] hover:text-[#E11D2E]"
            >
              Quick Demo Preview (Sample Data Only)
            </button>
          </div>

          <p className="mt-6 text-center text-xs text-white/60">
            New to TestWeb?{' '}
            <Link to="/signup" className="font-semibold text-[#E11D2E] hover:underline">
              Create an account
            </Link>
          </p>
        </div>
      </motion.div>

      <Modal
        isOpen={forgotOpen}
        onClose={() => setForgotOpen(false)}
        title="Forgot Password"
        subtitle="We will send a Supabase password recovery link to your email address."
        maxWidthClass="max-w-md"
      >
        <form onSubmit={handleForgotSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-white/85">
              Email Address
            </label>
            <input
              type="email"
              value={resetEmail}
              onChange={(e) => setResetEmail(e.target.value)}
              placeholder="you@company.com"
              className="mt-1.5 w-full rounded-xl border border-white/25 bg-white px-3.5 py-2.5 text-sm text-[#111111] placeholder:text-black/45 focus:border-[#E11D2E] focus:outline-none"
            />
          </div>
          {resetError && <p className="text-xs text-[#E11D2E]">{resetError}</p>}
          {resetMessage && (
            <div className="rounded-xl border border-white/20 bg-[#111111] p-3 text-xs text-white/90">
              {resetMessage}
            </div>
          )}
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setForgotOpen(false)}
              className="rounded-xl border border-white/20 px-4 py-2 text-xs font-medium text-white hover:border-white/40"
            >
              Close
            </button>
            <button
              type="submit"
              disabled={isSendingReset}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#E11D2E] px-4 py-2 text-xs font-semibold text-white hover:bg-[#B91C1C] disabled:opacity-60"
            >
              {isSendingReset && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              <span>{isSendingReset ? 'Sending...' : 'Send Reset Link'}</span>
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
