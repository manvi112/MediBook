import { useEffect, useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import AuthShell from './AuthShell';
import Field from '@/components/common/Field';
import Spinner from '@/components/common/Spinner';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/context/useAuth';
import { homeFor } from '@/utils/routes';
import { splitError } from '@/utils/form';
import { clearSessionEnded, readSessionEnded } from '@/lib/sessionEnded';

const LoginPage = () => {
  const { login, user, loading } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [form, setForm] = useState({ email: '', password: '' });
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [ended] = useState(readSessionEnded);
  useEffect(() => clearSessionEnded(), []);

  const notice = location.state?.notice ?? ended?.notice;
  const returnTo = location.state?.from ?? ended?.from;

  if (loading) return <Spinner fullScreen label="Checking your session" />;
  if (user) return <Navigate to={homeFor(user.role)} replace />;

  const change = (e) => setForm((f) => ({ ...f, [e.target.name]: e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    setFieldErrors({});
    setSubmitting(true);

    try {
      const signedIn = await login(form);

      const home = homeFor(signedIn.role);
      navigate(returnTo?.startsWith(`/${signedIn.role}`) ? returnTo : home, { replace: true });
    } catch (err) {
      const { banner, fields } = splitError(err);
      setError(banner);
      setFieldErrors(fields);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthShell
      title="Welcome back"
      subtitle="Sign in to manage your appointments."
      footer={<>New here? <Link to="/signup" className="font-medium underline underline-offset-4 transition-opacity hover:opacity-70">Create an account</Link></>}
    >
      {notice && !error && (
        <div className="mb-5 rounded-lg border border-primary/40 bg-primary/10 px-4 py-3 text-sm leading-relaxed">
          {notice}
        </div>
      )}

      {error && <div className="mb-5 rounded-lg border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm leading-relaxed text-destructive">{error}</div>}

      <form onSubmit={submit} noValidate>
        <Field label="Email" name="email" type="email" value={form.email} onChange={change}
          error={fieldErrors.email} placeholder="you@example.com" autoComplete="email" />
        <Field label="Password" name="password" type="password" value={form.password} onChange={change}
          error={fieldErrors.password} placeholder="Your password" autoComplete="current-password" />

        <div className="mb-5 -mt-2 text-right">
          <Link to="/forgot-password" className="text-sm text-muted-foreground underline underline-offset-4 transition-colors hover:text-foreground">
            Forgot password?
          </Link>
        </div>

        <Button type="submit" disabled={submitting} className="h-11 w-full rounded-lg text-sm">
          {submitting ? 'Signing in...' : 'Sign in'}
        </Button>
      </form>

      <p className="mt-5 text-center text-sm text-muted-foreground">
        Are you a doctor? <Link to="/signup/doctor" className="font-medium underline underline-offset-4 transition-opacity hover:opacity-70">Register here</Link>
      </p>
    </AuthShell>
  );
};

export default LoginPage;
