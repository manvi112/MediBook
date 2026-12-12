import { useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import AuthShell from './AuthShell';
import Field from '@/components/common/Field';
import Spinner from '@/components/common/Spinner';
import { Button } from '@/components/ui/button';
import * as authApi from '@/api/auth';
import { useAuth } from '@/context/useAuth';
import { homeFor } from '@/utils/routes';
import { splitError } from '@/utils/form';

const FILE_INPUT =
  'w-full rounded-lg border border-input bg-background p-2.5 text-sm text-muted-foreground file:mr-3 file:rounded-md file:border-0 file:bg-accent file:px-3 file:py-1.5 file:text-xs file:font-medium file:text-accent-foreground hover:file:opacity-80';


const DoctorSignupPage = () => {
  const { user, loading } = useAuth();

  const [form, setForm] = useState({
    name: '', email: '', phone: '', specialization: '', city: '',
    nmcRegistrationNumber: '', password: '',
  });
  const [degree, setDegree] = useState(null);
  const [registration, setRegistration] = useState(null);

  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  if (loading) return <Spinner fullScreen label="Checking your session" />;
  if (user) return <Navigate to={homeFor(user.role)} replace />;

  const change = (e) => setForm((f) => ({ ...f, [e.target.name]: e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    setFieldErrors({});

    if (!degree || !registration) {
      setError('Please attach both your degree certificate and your registration certificate.');
      return;
    }

    setSubmitting(true);

    try {
      const data = new FormData();
      Object.entries(form).forEach(([key, value]) => {
        if (value) data.append(key, value);
      });
      data.append('degreeCertificate', degree);
      data.append('registrationCertificate', registration);

      await authApi.signupDoctor(data);
      setSubmitted(true);
    } catch (err) {
      const { banner, fields } = splitError(err);
      setError(banner);
      setFieldErrors(fields);
    } finally {
      setSubmitting(false);
    }
  };

  if (submitted) {
    return (
      <AuthShell title="You are registered" subtitle="Your account is waiting for approval.">
        <div className="rounded-xl border border-border bg-accent/60 p-5">
          <p className="text-sm leading-relaxed">
            An admin will review your degree and registration certificates. Once
            your account is approved you can sign in, set your weekly
            availability and start receiving appointments.
          </p>
        </div>

        <Button nativeButton={false} render={<Link to="/login" />} className="mt-6 h-11 w-full rounded-lg text-sm">
          Go to sign in
        </Button>
      </AuthShell>
    );
  }

  return (
    <AuthShell
      wide
      title="Register as a doctor"
      subtitle="Every doctor is verified before their profile goes live, so have your certificates to hand."
      footer={<>Booking instead? <Link to="/signup" className="font-medium underline underline-offset-4 transition-opacity hover:opacity-70">Sign up as a patient</Link></>}
    >
      {error && <div className="mb-5 rounded-lg border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm leading-relaxed text-destructive">{error}</div>}

      <form onSubmit={submit} noValidate>
        <div className="grid gap-x-4 sm:grid-cols-2">
          <Field label="Full name" name="name" value={form.name} onChange={change}
            error={fieldErrors.name} placeholder="Dr Anjali Shah" autoComplete="name" />
          <Field label="Email" name="email" type="email" value={form.email} onChange={change}
            error={fieldErrors.email} placeholder="you@clinic.com" autoComplete="email" />
          <Field label="Phone" name="phone" value={form.phone} onChange={change}
            error={fieldErrors.phone} placeholder="9876543210" hint="10 digits" autoComplete="tel" />
          <Field label="Specialization" name="specialization" value={form.specialization}
            onChange={change} error={fieldErrors.specialization} placeholder="Cardiology" />
          <Field label="City" name="city" value={form.city} onChange={change}
            error={fieldErrors.city} placeholder="Ahmedabad" />
          <Field label="NMC registration number" name="nmcRegistrationNumber"
            value={form.nmcRegistrationNumber} onChange={change}
            error={fieldErrors.nmcRegistrationNumber} placeholder="NMC12345"
            hint="Optional, but speeds up approval" />
        </div>

        <Field label="Password" name="password" type="password" value={form.password}
          onChange={change} error={fieldErrors.password} placeholder="At least 8 characters"
          autoComplete="new-password" />

        <div className="grid gap-x-4 sm:grid-cols-2">
          <Field label="Degree certificate" name="degreeCertificate">
            <input id="degreeCertificate" type="file" accept=".jpg,.jpeg,.png,.pdf"
              onChange={(e) => setDegree(e.target.files?.[0] ?? null)} className={FILE_INPUT} />
          </Field>

          <Field label="Registration certificate" name="registrationCertificate">
            <input id="registrationCertificate" type="file" accept=".jpg,.jpeg,.png,.pdf"
              onChange={(e) => setRegistration(e.target.files?.[0] ?? null)} className={FILE_INPUT} />
          </Field>
        </div>

        <p className="mb-5 text-xs text-muted-foreground">JPG, PNG or PDF, up to 5MB each.</p>

        <Button type="submit" disabled={submitting} className="h-11 w-full rounded-lg text-sm">
          {submitting ? 'Submitting...' : 'Submit for approval'}
        </Button>
      </form>

      <p className="mt-5 text-center text-sm text-muted-foreground">
        Already registered? <Link to="/login" className="font-medium underline underline-offset-4 transition-opacity hover:opacity-70">Sign in</Link>
      </p>
    </AuthShell>
  );
};

export default DoctorSignupPage;
