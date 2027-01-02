import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Field from '@/components/common/Field';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/context/useAuth';
import { homeFor } from '@/utils/routes';
import { splitError } from '@/utils/form';
import { checkFields, passwordHint } from '@/utils/signupRules';


const SignupForm = ({ role = 'patient' }) => {
  const { signupPatient, signupDoctor } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({ name: '', email: '', phone: '', password: '' });
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);


  const change = (e) => {
    const { name, value } = e.target;
    setForm(f => ({ ...f, [name]: value }));
    setFieldErrors(f => ({ ...f, [name]: undefined }));
  };

  const submit = async (e) => {
    e.preventDefault();
    setError('');

    const problems = checkFields(form, ['name', 'email', 'phone', 'password']);
    setFieldErrors(problems);
    if (Object.keys(problems).length > 0) return;

    setSubmitting(true);

    try {
      const created = await (role === 'doctor' ? signupDoctor(form) : signupPatient(form));
      navigate(role === 'doctor' ? '/doctor/profile' : homeFor(created.role), { replace: true });
    } catch (err) {
      const { banner, fields } = splitError(err);
      setError(banner);
      setFieldErrors(fields);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      {error && (
        <div className="mb-5 rounded-lg border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm leading-relaxed text-destructive">
          {error}
        </div>
      )}

      <form onSubmit={submit} noValidate>
        <div className="grid gap-x-4 sm:grid-cols-2">
          <Field label="Full name" name="name" value={form.name} onChange={change}
            error={fieldErrors.name} placeholder={role === 'doctor' ? 'Dr Anjali Shah' : 'Manvi Patel'} autoComplete="name" />
          <Field label="Email" name="email" type="email" value={form.email} onChange={change}
            error={fieldErrors.email} placeholder="you@example.com" autoComplete="email" />
          <Field label="Phone" name="phone" value={form.phone} onChange={change}
            error={fieldErrors.phone} placeholder="9876543210" autoComplete="tel" />
          <Field label="Password" name="password" type="password" value={form.password}
            onChange={change} error={fieldErrors.password} hint={passwordHint(form.password)} hintTone="danger"
            autoComplete="new-password" />
        </div>

        <Button type="submit" disabled={submitting} className="mt-1 h-11 w-full rounded-lg text-sm">
          {submitting ? 'Creating account...' : 'Create account'}
        </Button>
      </form>
    </>
  );
};

export default SignupForm;
