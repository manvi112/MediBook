import { useState } from 'react';
import { Link } from 'react-router-dom';
import Field from '@/components/common/Field';
import { Button } from '@/components/ui/button';
import * as authApi from '@/api/auth';
import { splitError } from '@/utils/form';
import { checkFields, passwordHint } from '@/utils/signupRules';

const FILE_INPUT =
  'w-full rounded-lg border border-input bg-background p-2.5 text-sm text-muted-foreground file:mr-3 file:rounded-md file:border-0 file:bg-accent file:px-3 file:py-1.5 file:text-xs file:font-medium file:text-accent-foreground hover:file:opacity-80';


const STEP_ONE = ['name', 'email', 'phone', 'password'];
const STEP_TWO = ['specialization', 'city'];

const DoctorSignupForm = ({ onSubmitted }) => {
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
  const [checkingEmail, setCheckingEmail] = useState(false);


  const change = (e) => {
    const { name, value } = e.target;
    setForm(f => ({ ...f, [name]: value }));
    setFieldErrors(f => ({ ...f, [name]: undefined }));
  };

  const goToStepTwo = async () => {
    const problems = checkFields(form, STEP_ONE);

    if (Object.keys(problems).length > 0) {
      setFieldErrors(problems);
      return;
    }

    setCheckingEmail(true);
    try {
      const { available } = await authApi.checkEmail(form.email.trim());
      if (!available) {
        setFieldErrors({ email: 'This email is already registered. Log in instead.' });
        return;
      }
    } catch {
      // if the check itself fails (offline, rate limit), let them carry on:
      // Submit checks the email again anyway
    } finally {
      setCheckingEmail(false);
    }

    setFieldErrors({});
    setError('');
    setStep(2);
  };

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    setFieldErrors({});

    const problems = {
      ...checkFields(form, STEP_TWO),
      ...(!degree && { degreeCertificate: 'Attach your degree certificate' }),
      ...(!registration && { registrationCertificate: 'Attach your medical council registration certificate' }),
    };
    if (Object.keys(problems).length > 0) {
      setFieldErrors(problems);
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
      onSubmitted?.();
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
            Once your account is approved, you can sign in, set your weekly availability and start
            receiving appointments. We&rsquo;ll email you as soon as it&rsquo;s approved.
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
          <div hidden={step !== 1}>
            <div className="grid gap-x-4 sm:grid-cols-2">
              <Field label="Full name" name="name" value={form.name} onChange={change}
                error={fieldErrors.name} placeholder="Dr Anjali Shah" autoComplete="name" />
              <Field label="Email" name="email" type="email" value={form.email} onChange={change}
                error={fieldErrors.email} placeholder="you@clinic.com" autoComplete="email" />
              <Field label="Phone" name="phone" value={form.phone} onChange={change}
                error={fieldErrors.phone} placeholder="9876543210" autoComplete="tel" />
              <Field label="Password" name="password" type="password" value={form.password}
                onChange={change} error={fieldErrors.password} hint={passwordHint(form.password)} hintTone="danger"
                autoComplete="new-password" />
            </div>

            <Button
              type="button"
              onClick={goToStepTwo}
              disabled={checkingEmail}
              className="mt-1 h-11 w-full rounded-lg text-sm"
            >
              {checkingEmail ? 'Checking...' : 'Next'}
            </Button>
          </div>

          <div hidden={step !== 2}>
            <div className="grid gap-x-4 sm:grid-cols-2">
              <Field label="Specialization" name="specialization" value={form.specialization}
                onChange={change} error={fieldErrors.specialization} placeholder="Cardiology" />
              <Field label="City" name="city" value={form.city} onChange={change}
                error={fieldErrors.city} placeholder="Ahmedabad" />
            </div>

            <Field label="NMC registration number" name="nmcRegistrationNumber"
              value={form.nmcRegistrationNumber} onChange={change}
              error={fieldErrors.nmcRegistrationNumber} placeholder="NMC12345" />


            <Field label="Degree certificate" name="degreeCertificate"
              error={fieldErrors.degreeCertificate} hint="JPG, PNG or PDF, up to 5MB">
              <input id="degreeCertificate" type="file" accept=".jpg,.jpeg,.png,.pdf"
                onChange={(e) => setDegree(e.target.files?.[0] ?? null)} className={FILE_INPUT} />
            </Field>

            <Field label="Medical council registration certificate" name="registrationCertificate"
              error={fieldErrors.registrationCertificate} hint="JPG, PNG or PDF, up to 5MB">
              <input id="registrationCertificate" type="file" accept=".jpg,.jpeg,.png,.pdf"
                onChange={(e) => setRegistration(e.target.files?.[0] ?? null)}
                className={FILE_INPUT} />
            </Field>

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
          </div>
      </form>
    </>
  );
};

export default DoctorSignupForm;
