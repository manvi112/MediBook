import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import AuthShell from './AuthShell';
import Field from '@/components/common/Field';
import { Button } from '@/components/ui/button';
import * as authApi from '@/api/auth';
import { splitError } from '@/utils/form';
import { passwordHint } from '@/utils/signupRules';

const ResetPasswordPage = () => {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const token = params.get('token') ?? '';

  const [form, setForm] = useState({ password: '', confirm: '' });
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

  const change = (event) =>
    setForm(current => ({ ...current, [event.target.name]: event.target.value }));

  const submit = async (event) => {
    event.preventDefault();
    setError('');
    setFieldErrors({});

    if (form.password !== form.confirm) {
      setFieldErrors({ confirm: 'The two passwords do not match' });
      return;
    }

    setSubmitting(true);

    try {
      await authApi.resetPassword({ token, password: form.password });
      navigate('/login', {
        replace: true,
        state: { notice: 'Password updated. Sign in with your new password.' },
      });
    } catch (err) {
      const { banner, fields } = splitError(err);
      setError(banner || fields.token || '');
      setFieldErrors(fields);
    } finally {
      setSubmitting(false);
    }
  };

  const backToLogin = (
    <Link
      to="/login"
      className="font-medium underline underline-offset-4 transition-opacity hover:opacity-70"
    >
      Back to sign in
    </Link>
  );

  if (!token) {
    return (
      <AuthShell title="Link not valid" subtitle="This reset link is missing its token.">
        <p className="mb-5 text-sm leading-relaxed text-muted-foreground">
          Open the link straight from the email, or ask for a new one.
        </p>
        <Button
          nativeButton={false}
          className="h-11 w-full rounded-lg text-sm"
          render={<Link to="/forgot-password" />}
        >
          Request a new link
        </Button>
      </AuthShell>
    );
  }

  return (
    <AuthShell
      title="Set a new password"
      subtitle="Choose something you have not used here before."
      footer={backToLogin}
    >
      {error && (
        <div className="mb-5 rounded-lg border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm leading-relaxed text-destructive">
          {error}
        </div>
      )}

      <form onSubmit={submit} noValidate>
        <Field
          label="New password"
          name="password"
          type="password"
          value={form.password}
          onChange={change}
          error={fieldErrors.password}
          hint={passwordHint(form.password)} hintTone="danger"
          autoComplete="new-password"
        />
        <Field
          label="Confirm new password"
          name="confirm"
          type="password"
          value={form.confirm}
          onChange={change}
          error={fieldErrors.confirm}
          autoComplete="new-password"
        />

        <Button type="submit" disabled={submitting} className="h-11 w-full rounded-lg text-sm">
          {submitting ? 'Updating...' : 'Update password'}
        </Button>
      </form>
    </AuthShell>
  );
};

export default ResetPasswordPage;
