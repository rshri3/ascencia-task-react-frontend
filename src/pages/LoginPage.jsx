import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, Loader2, ShieldCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { extractErrorMessage, extractValidationErrors } from '../utils/format';

export function LoginPage() {
  const { isAuthenticated, user, login } = useAuth();
  const { addToast } = useToast();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [remember, setRemember] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (isAuthenticated && user) {
    return <Navigate to={user.role === 'ADMIN' ? '/dashboard' : '/my-tasks'} replace />;
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    setServerError('');

    const clientErrors = {};
    if (!email.trim()) clientErrors.email = ['Email address is required.'];
    if (!password) clientErrors.password = ['Password is required.'];

    if (Object.keys(clientErrors).length > 0) {
      setErrors(clientErrors);
      return;
    }

    setErrors({});
    setSubmitting(true);
    try {
      const loggedIn = await login({ email: email.trim(), password, remember });
      addToast(`Welcome back, ${loggedIn.name}.`, 'success');
      navigate(loggedIn.role === 'ADMIN' ? '/dashboard' : '/my-tasks', { replace: true });
    } catch (err) {
      const validation = extractValidationErrors(err);
      if (Object.keys(validation).length > 0) {
        setErrors(validation);
      } else {
        setServerError(extractErrorMessage(err, 'Invalid credentials.'));
      }
    } finally {
      setSubmitting(false);
    }
  };

  const fillDemoAccount = (demoEmail, demoPassword) => {
    setEmail(demoEmail);
    setPassword(demoPassword);
    setErrors({});
    setServerError('');
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 px-4 py-12">
      <div className="w-full max-w-md space-y-6">
        <div className="text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-sm">
            <ShieldCheck className="h-7 w-7" />
          </div>
          <h1 className="mt-4 text-2xl font-bold tracking-tight text-slate-900">
            Ascencia Task Management
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Sign in to access your projects and assigned tasks
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
          {serverError && (
            <div
              role="alert"
              className="mb-4 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800"
            >
              {serverError}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
            <div>
              <label htmlFor="login-email" className="block text-sm font-medium text-slate-700">
                Email Address
              </label>
              <input
                id="login-email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                placeholder="you@ascencia-demo.com"
              />
              {errors.email && <p className="mt-1 text-xs text-rose-600">{errors.email[0]}</p>}
            </div>

            <div>
              <div className="flex items-center justify-between">
                <label
                  htmlFor="login-password"
                  className="block text-sm font-medium text-slate-700"
                >
                  Password
                </label>
                <Link
                  to="/forgot-password"
                  className="text-xs font-medium text-indigo-600 hover:text-indigo-500"
                >
                  Forgot password?
                </Link>
              </div>
              <div className="relative mt-1">
                <input
                  id="login-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 pr-10 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                  placeholder="Enter your password"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute inset-y-0 right-0 flex items-center pr-3 text-slate-400 hover:text-slate-600"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
              {errors.password && (
                <p className="mt-1 text-xs text-rose-600">{errors.password[0]}</p>
              )}
            </div>

            <div className="flex items-center justify-between">
              <label className="inline-flex items-center gap-2 text-sm text-slate-600">
                <input
                  type="checkbox"
                  checked={remember}
                  onChange={(e) => setRemember(e.target.checked)}
                  className="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                />
                Remember me
              </label>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="flex w-full items-center justify-center gap-2 rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
              {submitting ? 'Signing in...' : 'Sign In'}
            </button>
          </form>

          <p className="mt-5 text-center text-sm text-slate-500">
            Need a team account?{' '}
            <Link to="/register" className="font-medium text-indigo-600 hover:text-indigo-500">
              Register as User
            </Link>
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4 text-xs text-slate-600">
          <p className="mb-2 font-semibold uppercase tracking-wide text-slate-500">
            Demo-Only Credentials
          </p>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
            <button
              type="button"
              onClick={() => fillDemoAccount('admin@ascencia-demo.com', 'Admin@12345')}
              className="rounded-lg border border-slate-200 px-2.5 py-2 text-left transition hover:border-indigo-300 hover:bg-indigo-50/40"
            >
              <span className="block font-semibold text-slate-900">Admin</span>
              <span className="block truncate text-[11px] text-slate-500">
                admin@ascencia-demo.com
              </span>
            </button>
            <button
              type="button"
              onClick={() => fillDemoAccount('john@ascencia-demo.com', 'User@12345')}
              className="rounded-lg border border-slate-200 px-2.5 py-2 text-left transition hover:border-indigo-300 hover:bg-indigo-50/40"
            >
              <span className="block font-semibold text-slate-900">John (User)</span>
              <span className="block truncate text-[11px] text-slate-500">
                john@ascencia-demo.com
              </span>
            </button>
            <button
              type="button"
              onClick={() => fillDemoAccount('sarah@ascencia-demo.com', 'User@12345')}
              className="rounded-lg border border-slate-200 px-2.5 py-2 text-left transition hover:border-indigo-300 hover:bg-indigo-50/40"
            >
              <span className="block font-semibold text-slate-900">Sarah (User)</span>
              <span className="block truncate text-[11px] text-slate-500">
                sarah@ascencia-demo.com
              </span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
