import { useState } from 'react';
import { Link } from 'react-router-dom';
import Field from '@/components/common/Field';
import { Button } from '@/components/ui/button';
import * as authApi from '@/api/auth';
import { splitError } from '@/utils/form';

const FILE_INPUT =
  'w-full rounded-lg border border-input bg-background p-2.5 text-sm text-muted-foreground file:mr-3 file:rounded-md file:border-0 file:bg-accent file:px-3 file:py-1.5 file:text-xs file:font-medium file:text-accent-foreground hover:file:opacity-80';


const STEP_ONE = ['name', 'email', 'phone', 'password'];

const REQUIRED_LABELS = {
  name: 'Full name is required',
  email: 'Email is required',
  phone: 'Phone is required',
  password: 'Password is required',
};

const DoctorSignupForm = () => {
  const [step, setStep] = useState(1);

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

  const change = (e) => setForm(f => ({ ...f, [e.target.name]: e.target.value }));

  /*
    Only enough checking to stop someone filling in step two and then being
    bounced back for a blank name. The real validation is the backend's; this
    just catches the obvious before the step hides these fields from view.
  */
  const goToStepTwo = () => {
    const missing = {};
    STEP_ONE.forEach(field => {
      if (!form[field].trim()) missing[field] = REQUIRED_LABELS[field];
    });

    if (Object.keys(missing).length > 0) {
      setFieldErrors(missing);
      return;
    }

    setFieldErrors({});
    setError('');
    setStep(2);
  };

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

      if (Object.keys(fields).some(field => STEP_ONE.includes(field))) {
        setStep(1);
      }
    } finally {
      setSubmitting(false);
    }
  };

  if (submitted) {
    return (
      <div>
        <div className="rounded-xl border border-border bg-accent/60 p-5">
          <p className="text-sm leading-relaxed">
            An admin will review your degree and registration certificates. Once your account is
            approved you can sign in, set your weekly availability and start receiving
            appointments.
          </p>
        </div>

        <Button
          nativeButton={false}
          render={<Link to="/login" />}
          className="mt-6 h-11 w-full rounded-lg text-sm"
        >
          Go to sign in
        </Button>
      </div>
    );
  }

  return (
    <>
      {error && (
        <div className="mb-5 rounded-lg border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm leading-relaxed text-destructive">
          {error}
        </div>
      )}

      <form onSubmit={submit} noValidate>
        {step === 1 ? (
          <>
            <div className="grid gap-x-4 sm:grid-cols-2">
              <Field label="Full name" name="name" value={form.name} onChange={change}
                error={fieldErrors.name} placeholder="Dr Anjali Shah" autoComplete="name" />
              <Field label="Email" name="email" type="email" value={form.email} onChange={change}
                error={fieldErrors.email} placeholder="you@clinic.com" autoComplete="email" />
              <Field label="Phone" name="phone" value={form.phone} onChange={change}
                error={fieldErrors.phone} placeholder="9876543210" autoComplete="tel" />
              <Field label="Password" name="password" type="password" value={form.password}
                onChange={change} error={fieldErrors.password} placeholder="At least 8 characters"
                autoComplete="new-password" />
            </div>

            <Button
              type="button"
              onClick={goToStepTwo}
              className="mt-1 h-11 w-full rounded-lg text-sm"
            >
              Continue
            </Button>
          </>
        ) : (
          <>
            <div className="grid gap-x-4 sm:grid-cols-2">
              <Field label="Specialization" name="specialization" value={form.specialization}
                onChange={change} error={fieldErrors.specialization} placeholder="Cardiology" />
              <Field label="City" name="city" value={form.city} onChange={change}
                error={fieldErrors.city} placeholder="Ahmedabad" />
            </div>

            <Field label="NMC registration number" name="nmcRegistrationNumber"
              value={form.nmcRegistrationNumber} onChange={change}
              error={fieldErrors.nmcRegistrationNumber} placeholder="NMC12345" />

            <div className="grid gap-x-4 sm:grid-cols-2">
              <Field label="Degree certificate" name="degreeCertificate">
                <input id="degreeCertificate" type="file" accept=".jpg,.jpeg,.png,.pdf"
                  onChange={(e) => setDegree(e.target.files?.[0] ?? null)} className={FILE_INPUT} />
              </Field>

              <Field label="Registration certificate" name="registrationCertificate">
                <input id="registrationCertificate" type="file" accept=".jpg,.jpeg,.png,.pdf"
                  onChange={(e) => setRegistration(e.target.files?.[0] ?? null)}
                  className={FILE_INPUT} />
              </Field>
            </div>

            <p className="-mt-2.5 mb-6 text-xs text-muted-foreground">
              JPG, PNG or PDF, up to 5MB each.
            </p>

            <div className="flex gap-2">
              <Button
                type="button"
                variant="outline"
                className="h-11 rounded-lg px-5 text-sm"
                onClick={() => setStep(1)}
              >
                Back
              </Button>
              <Button type="submit" disabled={submitting} className="h-11 flex-1 rounded-lg text-sm">
                {submitting ? 'Submitting...' : 'Submit for approval'}
              </Button>
            </div>
          </>
        )}
      </form>
    </>
  );
};

export default DoctorSignupForm;
