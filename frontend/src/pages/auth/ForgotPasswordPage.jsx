import { useState } from 'react';
import { Link } from 'react-router-dom';
import AuthShell from './AuthShell';
import Field from '@/components/common/Field';
import { Button } from '@/components/ui/button';
import * as authApi from '@/api/auth';
import { splitError } from '@/utils/form';

const ForgotPasswordPage = () => {
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

  const submit = async (event) => {
    event.preventDefault();
    setError('');
    setFieldErrors({});
    setSubmitting(true);

    try {
      await authApi.forgotPassword(email);
      setSent(true);
    } catch (err) {
      const { banner, fields } = splitError(err);
      setError(banner);
      setFieldErrors(fields);
    } finally {
      setSubmitting(false);
    }
  };

  const backToLogin = (
    <>
      Remembered it?{' '}
      <Link
        to="/login"
        className="font-medium underline underline-offset-4 transition-opacity hover:opacity-70"
      >
        Back to sign in
      </Link>
    </>
  );

  if (sent) {
    return (
      <AuthShell
        title="Check your email"
        subtitle="If that email is registered, a reset link is on its way."
        footer={backToLogin}
      >
        <div className="rounded-lg border border-border bg-card px-4 py-4 text-sm leading-relaxed text-muted-foreground">
          <p>
            The link works once and expires in an hour. If nothing arrives in a few minutes, check
            your spam folder.
          </p>
          <Button
            variant="ghost"
            className="mt-3 h-9 rounded-lg px-0 text-sm"
            onClick={() => setSent(false)}
          >
            Use a different email
          </Button>
        </div>
      </AuthShell>
    );
  }

  return (
    <AuthShell
      title="Forgot your password?"
      subtitle="Enter your email and we will send you a link to set a new one."
      footer={backToLogin}
    >
      {error && (
        <div className="mb-5 rounded-lg border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm leading-relaxed text-destructive">
          {error}
        </div>
      )}

      <form onSubmit={submit} noValidate>
        <Field
          label="Email"
          name="email"
          type="email"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          error={fieldErrors.email}
          placeholder="you@example.com"
          autoComplete="email"
        />

        <Button type="submit" disabled={submitting} className="h-11 w-full rounded-lg text-sm">
          {submitting ? 'Sending...' : 'Send reset link'}
        </Button>
      </form>
    </AuthShell>
  );
};

export default ForgotPasswordPage;
