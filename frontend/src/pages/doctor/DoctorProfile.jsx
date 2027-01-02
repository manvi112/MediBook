import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import ErrorBanner from '@/components/common/ErrorBanner';
import Field from '@/components/common/Field';
import PageHeader from '@/components/common/PageHeader';
import Spinner from '@/components/common/Spinner';
import * as doctorsApi from '@/api/doctors';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { queryKeys } from '@/lib/queryKeys';
import { myDoctorProfileQuery } from '@/lib/queries';
import { useAuth } from '@/context/useAuth';
import { splitError } from '@/utils/form';
import { missingProfileFields } from '@/utils/doctorProfile';
import { useToast } from '@/context/useToast';
import VerificationCard from '@/components/doctor/VerificationCard';
import CurrencyInput from '@/components/common/CurrencyInput';
import PhotoDialog from '@/components/common/PhotoDialog';
import MyCertificates from '@/components/doctor/MyCertificates';
import { isVerified } from '@/lib/verification';

const BIO_MAX = 200;

const EMPTY = {
  phone: '',
  specialization: '',
  qualification: '',
  experienceYears: '',
  consultationFee: '',
  city: '',
  clinicAddress: '',
  bio: '',
};
const bookingStateOf = (profile, missing) => {
  if (!profile?.isApproved) return 'Closed - not verified yet';
  if (missing.length > 0) return 'Closed - profile incomplete';
  if (profile.isOnline === false) return 'Paused by you';
  return 'Open';
};

const DoctorProfile = () => {
  const toast = useToast();
  const { user } = useAuth();
  const queryClient = useQueryClient();

  const { data, isLoading: loading, error } = useQuery(myDoctorProfileQuery);

  const [form, setForm] = useState(EMPTY);
  const [fieldErrors, setFieldErrors] = useState({});
  const [banner, setBanner] = useState('');
  const [saving, setSaving] = useState(false);

  const [autoConfirm, setAutoConfirm] = useState(false);
  const [switching, setSwitching] = useState(false);
  const [switchError, setSwitchError] = useState('');

  const profile = data?.profile;

  useEffect(() => {
    if (profile) setAutoConfirm(Boolean(profile.autoConfirm));
  }, [profile]);

  const changeAutoConfirm = async (next) => {
    setAutoConfirm(next); // flip at once, put back if saving fails
    setSwitching(true);
    setSwitchError('');

    try {
      await doctorsApi.updateMyProfile({ autoConfirm: next });
      await queryClient.invalidateQueries({ queryKey: queryKeys.doctors.all });
      toast.success(next ? 'Bookings will be confirmed automatically' : 'You will confirm each booking yourself');
    } catch (err) {
      setAutoConfirm(!next);
      setSwitchError(err.message);
    } finally {
      setSwitching(false);
    }
  };

  useEffect(() => {
    if (!profile) return;

    setForm({
      phone: profile.user?.phone ?? '',
      specialization: profile.specialization ?? '',
      qualification: profile.qualification ?? '',
      experienceYears: profile.experienceYears ?? '',
      consultationFee: profile.consultationFee ?? '',
      city: profile.city ?? '',
      clinicAddress: profile.clinicAddress ?? '',
      bio: profile.bio ?? '',
    });
  }, [profile]);

  const change = (event) => {
    const { name, value } = event.target;
    setForm(current => ({ ...current, [name]: value }));
  };

  const save = async (event) => {
    event.preventDefault();
    setSaving(true);
    setFieldErrors({});
    setBanner('');

    const payload = Object.fromEntries(
      Object.entries(form).filter(([, value]) => value !== '' && value !== null),
    );

    try {
      await doctorsApi.updateMyProfile(payload);
      await queryClient.invalidateQueries({ queryKey: queryKeys.doctors.all });
      toast.success('Profile saved');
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

  if (error) return <ErrorBanner message={error.message} />;

  const missing = missingProfileFields(profile);

  const bookingState = bookingStateOf(profile, missing);

  return (
    <div>
      <PageHeader title="Profile" subtitle="What patients see when they find you." />

      <VerificationCard profile={profile} />

      {isVerified(profile) && missing.length > 0 && (
        <div className="mb-6 rounded-xl border border-primary/40 bg-primary/10 px-5 py-4">
          <p className="text-sm font-medium">Patients cannot find you yet</p>
          <p className="mt-1 text-sm text-muted-foreground">
            Fill in {missing.join(', ')} and save. Your profile then appears in search.
          </p>
        </div>
      )}

      <div className="grid items-start gap-6 lg:grid-cols-[18rem_1fr]">
        <aside className="grid gap-4 lg:sticky lg:top-24">
          <section className="flex items-center gap-4 rounded-xl border border-border bg-card p-5">

            <PhotoDialog src={profile?.photo} alt="Your profile photo">
              <span className="flex size-12 shrink-0 items-center justify-center overflow-hidden rounded-full bg-accent text-lg font-semibold text-accent-foreground">
                {profile?.photo ? (
                  <img src={profile.photo} alt="" className="size-full object-cover" />
                ) : (
                  user?.name?.charAt(0)?.toUpperCase() ?? '?'
                )}
              </span>
            </PhotoDialog>
            <div className="min-w-0">
              <p className="truncate font-semibold">{user?.name}</p>
              <p className="truncate text-sm text-muted-foreground">{user?.email}</p>
            </div>
          </section>

          <section className="rounded-xl border border-border bg-card p-5">
            <h2 className="mb-3 text-sm font-medium">Account</h2>

            <dl className="grid gap-2 text-sm">
              <div className="flex items-start justify-between gap-3">
                <dt className="shrink-0 text-muted-foreground">Verification</dt>
                <dd className="text-right font-medium">
                  {{
                    approved: 'Verified',
                    under_review: 'Under review',
                    rejected: 'Needs changes',
                  }[profile?.verificationStatus] ?? 'Not sent'}
                </dd>
              </div>
              <div className="flex items-start justify-between gap-3">
                <dt className="shrink-0 text-muted-foreground">In search</dt>
                <dd className="text-right font-medium">
                  {profile?.isApproved && missing.length === 0 ? 'Listed' : 'Hidden'}
                </dd>
              </div>
              <div className="flex items-start justify-between gap-3">
                <dt className="shrink-0 text-muted-foreground">Bookings</dt>
                <dd className="text-right font-medium">{bookingState}</dd>
              </div>
              <div className="flex items-start justify-between gap-3">
                <dt className="shrink-0 text-muted-foreground">Registration</dt>
                <dd className="min-w-0 truncate text-right font-medium">
                  {profile?.nmcRegistrationNumber || 'Not given'}
                </dd>
              </div>
            </dl>
          </section>

          <MyCertificates profile={profile} />
        </aside>

        <form onSubmit={save}>
          <section className="mb-6 rounded-xl border border-border bg-card p-5">
            <h2 className="mb-4 font-medium">How bookings work</h2>

            <div className="flex items-start justify-between gap-4">
              <div className="min-w-0">
                <label htmlFor="autoConfirm" className="text-sm font-medium">
                  Confirm bookings automatically
                </label>
                <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
                  {autoConfirm
                    ? Number(profile?.consultationFee) > 0
                      ? "Patients pay your consultation fee when they book, and the appointment is confirmed at once. You don't approve requests."
                      : 'Your consultation is free, so bookings are confirmed at once without payment.'
                    : 'You confirm each request yourself. Patients pay after the visit, online or at your clinic.'}
                </p>
              </div>
              {/* the theme's input colour is nearly white, so the off state
                  disappeared against the card; a grey track keeps it visible */}
              <Switch
                id="autoConfirm"
                className="data-unchecked:bg-muted-foreground/40 dark:data-unchecked:bg-muted-foreground/40"
                checked={autoConfirm}
                onCheckedChange={changeAutoConfirm}
                disabled={switching}
              />
            </div>

            <ErrorBanner message={switchError} className="mt-4" />
          </section>

          <section className="mb-6 rounded-xl border border-border bg-card p-5">
            <h2 className="mb-4 font-medium">Practice</h2>

            <div className="gap-x-4 sm:grid sm:grid-cols-2">
              <Field
                label="Specialization"
                name="specialization"
                value={form.specialization}
                onChange={change}
                error={fieldErrors.specialization}
                placeholder="Cardiology"
              />
              <Field
                label="Qualification"
                name="qualification"
                value={form.qualification}
                onChange={change}
                error={fieldErrors.qualification}
                placeholder="MBBS, MD"
              />
              <Field
                label="Years of experience"
                name="experienceYears"
                type="number"
                min="0"
                max="70"
                value={form.experienceYears}
                onChange={change}
                error={fieldErrors.experienceYears}
              />
              <Field label="Consultation fee" name="consultationFee" error={fieldErrors.consultationFee}>
                <CurrencyInput
                  name="consultationFee"
                  min="0"
                  value={form.consultationFee}
                  onChange={change}
                  error={fieldErrors.consultationFee}
                />
              </Field>
            </div>

            <Field
              label="About you"
              name="bio"
              error={fieldErrors.bio}
              hint={`${form.bio.length}/${BIO_MAX}`}
            >
              <textarea
                id="bio"
                name="bio"
                value={form.bio}
                onChange={change}
                rows={4}
                maxLength={BIO_MAX}
                placeholder="Your approach, areas of interest, languages you speak..."
                className="w-full resize-none rounded-lg border border-input bg-background px-4 py-3 text-sm outline-none transition-colors placeholder:text-muted-foreground/70 focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/40"
              />
            </Field>
          </section>

          <section className="mb-6 rounded-xl border border-border bg-card p-5">
            <h2 className="mb-4 font-medium">Where to find you</h2>

            <div className="gap-x-4 sm:grid sm:grid-cols-2">
              <Field
                label="City"
                name="city"
                value={form.city}
                onChange={change}
                error={fieldErrors.city}
              />
              <Field
                label="Phone"
                name="phone"
                value={form.phone}
                onChange={change}
                error={fieldErrors.phone}
                inputMode="numeric"
              />
            </div>

            <Field
              label="Clinic address"
              name="clinicAddress"
              value={form.clinicAddress}
              onChange={change}
              error={fieldErrors.clinicAddress}
              placeholder="12 Ashram Road, Ahmedabad"
            />
          </section>

          <ErrorBanner message={banner} className="mb-4" />

          <div className="flex items-center gap-4">
            <Button type="submit" className="h-11 rounded-lg px-6" disabled={saving}>
              {saving ? 'Saving...' : 'Save changes'}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default DoctorProfile;
