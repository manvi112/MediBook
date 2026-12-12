import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import AuthShell from './AuthShell';
import Field from '@/components/common/Field';
import Spinner from '@/components/common/Spinner';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/context/useAuth';
import { homeFor } from '@/utils/routes';
import { splitError } from '@/utils/form';


const PatientSignupPage = () => {
  const { signupPatient, user, loading } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({ name: '', email: '', phone: '', password: '' });
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

  if (loading) return <Spinner fullScreen label="Checking your session" />;
  if (user) return <Navigate to={homeFor(user.role)} replace />;

  const change = (e) => setForm((f) => ({ ...f, [e.target.name]: e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    setFieldErrors({});
    setSubmitting(true);

    try {
      const created = await signupPatient(form);
      navigate(homeFor(created.role), { replace: true });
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
      title="Create your account"
      subtitle="Book appointments and keep track of your visits."
      footer={<>Already have an account? <Link to="/login" className="font-medium underline underline-offset-4 transition-opacity hover:opacity-70">Sign in</Link></>}
    >
      {error && <div className="mb-5 rounded-lg border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm leading-relaxed text-destructive">{error}</div>}

      <form onSubmit={submit} noValidate>
        <Field label="Full name" name="name" value={form.name} onChange={change}
          error={fieldErrors.name} placeholder="Manvi Patel" autoComplete="name" />
        <Field label="Email" name="email" type="email" value={form.email} onChange={change}
          error={fieldErrors.email} placeholder="you@example.com" autoComplete="email" />
        <Field label="Phone" name="phone" value={form.phone} onChange={change}
          error={fieldErrors.phone} placeholder="9876543210"
          hint="10 digits, no spaces or country code" autoComplete="tel" />
        <Field label="Password" name="password" type="password" value={form.password} onChange={change}
          error={fieldErrors.password} placeholder="At least 8 characters" autoComplete="new-password" />

        <Button type="submit" disabled={submitting} className="h-11 w-full rounded-lg text-sm">
          {submitting ? 'Creating account...' : 'Create account'}
        </Button>
      </form>

      <p className="mt-5 text-center text-sm text-muted-foreground">
        Are you a doctor? <Link to="/signup/doctor" className="font-medium underline underline-offset-4 transition-opacity hover:opacity-70">Register here</Link>
      </p>
    </AuthShell>
  );
};

export default PatientSignupPage;
