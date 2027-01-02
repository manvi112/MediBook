import { useState } from 'react';
import { Button } from '@/components/ui/button';
import ErrorBanner from '@/components/common/ErrorBanner';
import Field from '@/components/common/Field';
import PageHeader from '@/components/common/PageHeader';
import * as authApi from '@/api/auth';
import { splitError } from '@/utils/form';
import { checkFields, passwordHint } from '@/utils/signupRules';

const EMPTY = { currentPassword: '', newPassword: '', confirmPassword: '' };

const ChangePassword = () => {
  const [form, setForm] = useState(EMPTY);
  const [fieldErrors, setFieldErrors] = useState({});
  const [banner, setBanner] = useState('');
  const [saving, setSaving] = useState(false);
  const [done, setDone] = useState(false);

  const change = (event) => {
    const { name, value } = event.target;
    setForm(current => ({ ...current, [name]: value }));
    setFieldErrors(current => ({ ...current, [name]: undefined }));
    setDone(false);
  };

  const submit = async (event) => {
    event.preventDefault();
    setBanner('');
    setDone(false);

    // checked here first for an instant message; the server checks again
    const problems = {};
    if (!form.currentPassword) problems.currentPassword = 'Enter your current password';
    const rule = checkFields({ password: form.newPassword }, ['password']).password;
    if (rule) problems.newPassword = rule;
    else if (form.newPassword === form.currentPassword) {
      problems.newPassword = 'The new password must be different from the current one';
    }
    if (form.confirmPassword !== form.newPassword) {
      problems.confirmPassword = 'The two new passwords do not match';
    }

    setFieldErrors(problems);
    if (Object.keys(problems).length > 0) return;

    setSaving(true);
    try {
      await authApi.changePassword({
        currentPassword: form.currentPassword,
        newPassword: form.newPassword,
      });
      setForm(EMPTY);
      setDone(true);
    } catch (err) {
      const split = splitError(err);
      setFieldErrors(split.fields);
      setBanner(split.banner);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-md">
      <PageHeader title="Change password" subtitle="Other devices signed in to your account will be signed out." />

      {done && (
        <p role="status" className="mb-4 rounded-xl border border-primary/40 bg-primary/10 px-5 py-4 text-sm">
          Password changed. Other devices have been signed out.
        </p>
      )}
      <ErrorBanner message={banner} className="mb-4" />

      <form onSubmit={submit} noValidate className="rounded-xl border border-border bg-card p-5">
        <Field label="Current password" name="currentPassword" type="password"
          value={form.currentPassword} onChange={change} error={fieldErrors.currentPassword}
          autoComplete="current-password" />
        <Field label="New password" name="newPassword" type="password"
          value={form.newPassword} onChange={change} error={fieldErrors.newPassword}
          hint={passwordHint(form.newPassword)} hintTone="danger" autoComplete="new-password" />
        <Field label="Confirm new password" name="confirmPassword" type="password"
          value={form.confirmPassword} onChange={change} error={fieldErrors.confirmPassword}
          autoComplete="new-password" />

        <Button type="submit" disabled={saving} className="mt-1 h-11 w-full rounded-lg text-sm">
          {saving ? 'Changing...' : 'Change password'}
        </Button>
      </form>
    </div>
  );
};

export default ChangePassword;
