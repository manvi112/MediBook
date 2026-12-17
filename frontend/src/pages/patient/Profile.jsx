import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import Field from '@/components/common/Field';
import { GENDER_OPTIONS, genderLabel } from '@/lib/patientFields';
import Spinner from '@/components/common/Spinner';
import * as patientApi from '@/api/patient';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { queryKeys } from '@/lib/queryKeys';
import { patientProfileQuery } from '@/lib/queries';
import { useAuth } from '@/context/useAuth';
import { splitError } from '@/utils/form';

const BLOOD_GROUPS = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];

const toLine = (values) => (Array.isArray(values) ? values.join(', ') : '');
const toList = (line) =>
  line
    .split(',')
    .map(item => item.trim())
    .filter(Boolean); 

const EMPTY = {
  phone: '',
  age: '',
  gender: '',
  bloodGroup: '',
  allergies: '',
  existingConditions: '',
  emergencyName: '',
  emergencyPhone: '',
  emergencyRelation: '',
};


const Profile = () => {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  const { data, isLoading: loading, error } = useQuery(patientProfileQuery);

  const [form, setForm] = useState(EMPTY);
  const [fieldErrors, setFieldErrors] = useState({});
  const [banner, setBanner] = useState('');
  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);

  const profile = data?.profile;

  useEffect(() => {
    if (!profile) return;

    setForm({
      phone: profile.user?.phone ?? '',
      age: profile.age ?? '',
      gender: profile.gender ?? '',
      bloodGroup: profile.bloodGroup ?? '',
      allergies: toLine(profile.allergies),
      existingConditions: toLine(profile.existingConditions),
      emergencyName: profile.emergencyContact?.name ?? '',
      emergencyPhone: profile.emergencyContact?.phone ?? '',
      emergencyRelation: profile.emergencyContact?.relation ?? '',
    });
  }, [profile]);

  const change = (event) => {
    const { name, value } = event.target;
    setForm(current => ({ ...current, [name]: value }));
    setSaved(false);
  };

  const save = async (event) => {
    event.preventDefault();
    setSaving(true);
    setFieldErrors({});
    setBanner('');
    setSaved(false);


    const payload = {
      allergies: toList(form.allergies),
      existingConditions: toList(form.existingConditions),
      ...(form.phone && { phone: form.phone }),
      ...(form.age !== '' && { age: form.age }),
      ...(form.gender && { gender: form.gender }),
      ...(form.bloodGroup && { bloodGroup: form.bloodGroup }),
    };

    const emergencyContact = {
      ...(form.emergencyName && { name: form.emergencyName }),
      ...(form.emergencyPhone && { phone: form.emergencyPhone }),
      ...(form.emergencyRelation && { relation: form.emergencyRelation }),
    };
    if (Object.keys(emergencyContact).length > 0) payload.emergencyContact = emergencyContact;

    try {
      await patientApi.updateMyProfile(payload);
      await queryClient.invalidateQueries({ queryKey: queryKeys.patient.myProfile });
      setSaved(true);
    } catch (err) {
      const split = splitError(err);
      setFieldErrors(split.fields);
      setBanner(split.banner);
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="py-20">
        <Spinner label="Loading your profile" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-xl border border-destructive/30 bg-destructive/10 px-5 py-4 text-sm text-destructive">
        {error.message}
      </div>
    );
  }

  const summary = [
    ['Age', profile?.age ? `${profile.age}` : 'Not set'],
    ['Gender', genderLabel(profile?.gender) ?? 'Not set'],
    ['Blood group', profile?.bloodGroup || 'Not set'],
    ['Allergies', profile?.allergies?.length ? `${profile.allergies.length} listed` : 'None'],
    [
      'Conditions',
      profile?.existingConditions?.length ? `${profile.existingConditions.length} listed` : 'None',
    ],
  ];

  return (
    <div>
      <header className="mb-8">
        <h1 className="text-2xl font-semibold tracking-[-0.02em]">Profile</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Details a doctor sees before your consultation.
        </p>
      </header>

      <div className="grid items-start gap-6 lg:grid-cols-[18rem_1fr]">
        <aside className="grid gap-4 lg:sticky lg:top-24">
          {/* identity: shown, not edited */}
          <section className="flex items-center gap-4 rounded-xl border border-border bg-card p-5">
            <span className="flex size-12 shrink-0 items-center justify-center rounded-full bg-accent text-lg font-semibold text-accent-foreground">
              {user?.name?.charAt(0)?.toUpperCase() ?? '?'}
            </span>
            <div className="min-w-0">
              <p className="truncate font-semibold">{user?.name}</p>
              <p className="truncate text-sm text-muted-foreground">{user?.email}</p>
            </div>
          </section>

          <section className="rounded-xl border border-border bg-card p-5">
            <h2 className="mb-3 text-sm font-medium">At a glance</h2>
            <dl className="grid gap-2 text-sm">
              {summary.map(([label, value]) => (
                <div key={label} className="flex items-center justify-between gap-3">
                  <dt className="text-muted-foreground">{label}</dt>
                  <dd className="truncate font-medium">{value}</dd>
                </div>
              ))}
            </dl>
          </section>
        </aside>

        <form onSubmit={save}>
          <section className="mb-6 rounded-xl border border-border bg-card p-5">
            <h2 className="mb-4 font-medium">Medical details</h2>

            <div className="gap-x-4 sm:grid sm:grid-cols-2">
              <Field
                label="Phone"
                name="phone"
                value={form.phone}
                onChange={change}
                error={fieldErrors.phone}
                hint="10 digits"
                placeholder="9876543210"
                inputMode="numeric"
              />

              <Field
                label="Age"
                name="age"
                type="number"
                min="0"
                max="120"
                value={form.age}
                onChange={change}
                error={fieldErrors.age}
              />
            </div>
            <Field label="Gender" name="gender" error={fieldErrors.gender}>
              <select
                id="gender"
                name="gender"
                value={form.gender}
                onChange={change}
                className="h-11 w-full rounded-lg border border-input bg-background px-4 text-sm outline-none transition-colors focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/40"
              >
                <option value="">Not set</option>
                {GENDER_OPTIONS.map(option => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </Field>

            <Field label="Blood group" name="bloodGroup" error={fieldErrors.bloodGroup}>
              <select
                id="bloodGroup"
                name="bloodGroup"
                value={form.bloodGroup}
                onChange={change}
                className="h-11 w-full rounded-lg border border-input bg-background px-4 text-sm outline-none transition-colors focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/40"
              >
                <option value="">Not set</option>
                {BLOOD_GROUPS.map(group => (
                  <option key={group} value={group}>
                    {group}
                  </option>
                ))}
              </select>
            </Field>

            <Field
              label="Allergies"
              name="allergies"
              value={form.allergies}
              onChange={change}
              error={fieldErrors.allergies}
              hint="Separate with commas, e.g. penicillin, peanuts"
              placeholder="None"
            />

            <Field
              label="Existing conditions"
              name="existingConditions"
              value={form.existingConditions}
              onChange={change}
              error={fieldErrors.existingConditions}
              hint="Separate with commas, e.g. asthma, hypertension"
              placeholder="None"
            />
          </section>

          <section className="mb-6 rounded-xl border border-border bg-card p-5">
            <h2 className="mb-1 font-medium">Emergency contact</h2>
            <p className="mb-4 text-sm text-muted-foreground">
              Who the clinic should call if they cannot reach you.
            </p>

            <div className="gap-x-4 sm:grid sm:grid-cols-3">
              <Field
                label="Name"
                name="emergencyName"
                value={form.emergencyName}
                onChange={change}
                error={fieldErrors['emergencyContact.name']}
              />
              <Field
                label="Phone"
                name="emergencyPhone"
                value={form.emergencyPhone}
                onChange={change}
                error={fieldErrors['emergencyContact.phone']}
                inputMode="numeric"
              />
              <Field
                label="Relation"
                name="emergencyRelation"
                value={form.emergencyRelation}
                onChange={change}
                error={fieldErrors['emergencyContact.relation']}
                placeholder="Spouse, parent..."
              />
            </div>
          </section>

          {banner && (
            <p className="mb-4 rounded-lg border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive">
              {banner}
            </p>
          )}

          <div className="flex items-center gap-4">
            <Button type="submit" className="h-11 rounded-lg px-6" disabled={saving}>
              {saving ? 'Saving...' : 'Save changes'}
            </Button>

            {saved && <p className="text-sm text-muted-foreground">Saved.</p>}
          </div>
        </form>
      </div>
    </div>
  );
};

export default Profile;
