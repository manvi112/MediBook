import { useEffect, useMemo, useState } from 'react';
import { ExternalLink, FileText } from 'lucide-react';
import { useQueryClient } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import ErrorBanner from '@/components/common/ErrorBanner';
import Field from '@/components/common/Field';
import PhotoDialog from '@/components/common/PhotoDialog';
import Stepper from '@/components/common/Stepper';
import * as doctorsApi from '@/api/doctors';
import { useToast } from '@/context/useToast';
import { openLocalFile, openSignedLink } from '@/lib/openLink';
import { queryKeys } from '@/lib/queryKeys';
import { REJECTION_REASONS } from '@/lib/verification';
import { splitError } from '@/utils/form';

const STEPS = [
  { title: 'Practice', detail: 'Your practice details' },
  { title: 'Documents', detail: 'Photo and certificates' },
  { title: 'Review', detail: 'Check and send' },
];

const FIELD_STEP = {
  specialization: 1, qualification: 1, experienceYears: 1, city: 1, clinicAddress: 1, nmcRegistrationNumber: 1,
  photo: 2, degreeCertificate: 2, registrationCertificate: 2,
};

const CERTIFICATES = [
  ['degreeCertificate', 'Degree certificate', 'Attach your degree certificate'],
  ['registrationCertificate', 'Medical council registration certificate',
    'Attach your medical council registration certificate'],
];

const MAX_FILE_BYTES = 5 * 1024 * 1024; // the server's limit

const FILE_INPUT =
  'min-w-0 flex-1 rounded-lg border border-input bg-background p-2.5 text-sm text-muted-foreground file:mr-3 file:rounded-md file:border-0 file:bg-accent file:px-3 file:py-1.5 file:text-xs file:font-medium file:text-accent-foreground hover:file:opacity-80';

const VerificationDialog = ({ open, onOpenChange, profile }) => {
  const queryClient = useQueryClient();
  const toast = useToast();

  const [step, setStep] = useState(1);
  const [direction, setDirection] = useState('forward');
  const [form, setForm] = useState({});
  const [files, setFiles] = useState({});
  const [fieldErrors, setFieldErrors] = useState({});
  const [banner, setBanner] = useState('');
  const [sending, setSending] = useState(false);

  useEffect(() => {
    if (!open || !profile) return;
    setStep(1);
    setDirection('forward');
    setFiles({});
    setFieldErrors({});
    setBanner('');
    setForm({
      specialization: profile.specialization ?? '',
      qualification: profile.qualification ?? '',
      experienceYears: profile.experienceYears ?? '',
      city: profile.city ?? '',
      clinicAddress: profile.clinicAddress ?? '',
      nmcRegistrationNumber: profile.nmcRegistrationNumber ?? '',
    });
  }, [open, profile]);

  const photoPreview = useMemo(
    () => (files.photo ? URL.createObjectURL(files.photo) : profile?.photo ?? null),
    [files.photo, profile?.photo],
  );
  useEffect(() => () => {
    if (files.photo && photoPreview) URL.revokeObjectURL(photoPreview);
  }, [files.photo, photoPreview]);

  const onFile = {
    photo: profile?.photo,
    degreeCertificate: profile?.documents?.degreeCertificate,
    registrationCertificate: profile?.documents?.registrationCertificate,
  };

  const goTo = (next) => {
    setDirection(next > step ? 'forward' : 'back');
    setStep(next);
  };

  const change = (event) => {
    const { name, value } = event.target;
    setForm(current => ({ ...current, [name]: value }));
    setFieldErrors(current => ({ ...current, [name]: undefined }));
  };

  const pickFile = (name) => (event) => {
    const file = event.target.files?.[0] ?? null;
    setFiles(current => ({ ...current, [name]: file }));
    setFieldErrors(current => ({ ...current, [name]: undefined }));
  };

  const viewFile = async (name) => {
    if (files[name]) return openLocalFile(files[name]);
    try {
      await openSignedLink(() => doctorsApi.getMyDocumentLink(name).then(data => data.url));
    } catch (err) {
      toast.error(err.message || 'Could not open the certificate');
    }
  };

  const checkStep = (n) => {
    const problems = {};
    if (n === 1) {
      if ((form.specialization ?? '').trim().length < 2) problems.specialization = 'Specialization is required';
      const years = String(form.experienceYears ?? '').trim();
      if (years === '') problems.experienceYears = 'Years of experience is required';
      else if (!Number.isInteger(Number(years)) || Number(years) < 0 || Number(years) > 70) {
        problems.experienceYears = 'Enter whole years from 0 to 70';
      }
      if ((form.city ?? '').trim().length < 2) problems.city = 'City is required';
      if ((form.clinicAddress ?? '').trim().length < 5) problems.clinicAddress = 'Clinic address is required';
      if ((form.nmcRegistrationNumber ?? '').trim().length < 3) {
        problems.nmcRegistrationNumber = 'Registration number is required';
      }
    }
    if (n === 2) {
      const required = { photo: 'Add a profile photo' };
      CERTIFICATES.forEach(([name, , message]) => { required[name] = message; });
      for (const [name, message] of Object.entries(required)) {
        const file = files[name];
        if (!file && !onFile[name]) problems[name] = message;
        else if (file && file.size > MAX_FILE_BYTES) problems[name] = 'This file is over 5MB';
      }
      if (files.photo && !files.photo.type.startsWith('image/')) {
        problems.photo = 'The profile photo must be a JPG or PNG image';
      }
    }
    setFieldErrors(problems);
    return Object.keys(problems).length === 0;
  };

  const next = () => {
    if (checkStep(step)) goTo(step + 1);
  };

  const send = async () => {
    setSending(true);
    setBanner('');

    try {
      const data = new FormData();
      Object.entries(form).forEach(([key, value]) => {
        const text = String(value ?? '').trim();
        if (text) data.append(key, text);
      });
      Object.entries(files).forEach(([key, file]) => {
        if (file) data.append(key, file);
      });

      await doctorsApi.submitVerification(data);
      await queryClient.invalidateQueries({ queryKey: queryKeys.doctors.all });
      toast.success('Sent for review');
      onOpenChange(false);
    } catch (err) {
      const split = splitError(err);
      setFieldErrors(split.fields);
      setBanner(split.banner);
      // go back to the first step that has a problem
      const steps = Object.keys(split.fields).map(field => FIELD_STEP[field]).filter(Boolean);
      if (steps.length > 0) goTo(Math.min(...steps));
    } finally {
      setSending(false);
    }
  };

  const viewButton = (name) =>
    (files[name] || onFile[name]) && (
      <Button type="button" variant="outline" className="h-auto shrink-0 rounded-lg px-3" onClick={() => viewFile(name)}>
        <ExternalLink aria-hidden="true" />
        View
      </Button>
    );

  const panel = () =>
    `animate-in fade-in-0 duration-300 motion-reduce:animate-none ${
      direction === 'forward' ? 'slide-in-from-right-8' : 'slide-in-from-left-8'
    }`;

  const rejection = profile?.verificationStatus === 'rejected' ? profile.rejection : null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90svh] overflow-x-hidden overflow-y-auto p-6 sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle className="text-lg">Get verified</DialogTitle>
          <DialogDescription>
            We check these against your certificates. Once you are verified, patients can find and book you.
          </DialogDescription>
        </DialogHeader>

        <div className="py-2">
          <Stepper steps={STEPS} current={step} />
        </div>

        {rejection && (
          <p className="rounded-lg border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive">
            What to fix: {REJECTION_REASONS[rejection.reason] ?? REJECTION_REASONS.other}
            {rejection.note ? `. ${rejection.note}` : ''}
          </p>
        )}

        <ErrorBanner message={banner} />

        <div hidden={step !== 1} className={panel()}>
          <div className="gap-x-4 sm:grid sm:grid-cols-2">
            <Field label="Specialization" name="specialization" value={form.specialization ?? ''} onChange={change}
              error={fieldErrors.specialization} placeholder="Cardiology" />
            <Field label="Qualification" name="qualification" value={form.qualification ?? ''} onChange={change}
              error={fieldErrors.qualification} placeholder="MBBS, MD" />
            <Field label="Years of experience" name="experienceYears" type="number" min="0" max="70"
              inputMode="numeric" value={form.experienceYears ?? ''} onChange={change}
              error={fieldErrors.experienceYears} placeholder="8" />
            <Field label="Registration number" name="nmcRegistrationNumber" value={form.nmcRegistrationNumber ?? ''}
              onChange={change} error={fieldErrors.nmcRegistrationNumber} placeholder="GMC12345" />
            <Field label="City" name="city" value={form.city ?? ''} onChange={change}
              error={fieldErrors.city} placeholder="Ahmedabad" />
          </div>
          <Field label="Clinic address" name="clinicAddress" value={form.clinicAddress ?? ''} onChange={change}
            error={fieldErrors.clinicAddress} placeholder="12 CG Road, Navrangpura" />
        </div>

        <div hidden={step !== 2} className={panel()}>
          <div className="mb-4 flex items-center gap-4">
            <PhotoDialog src={photoPreview} alt="Your profile photo">
              <span className="flex size-20 shrink-0 items-center justify-center overflow-hidden rounded-full border border-border bg-muted">
                {photoPreview ? (
                  <img src={photoPreview} alt="" className="size-full object-cover" />
                ) : (
                  <span className="text-xs text-muted-foreground">No photo</span>
                )}
              </span>
            </PhotoDialog>
            <p className="text-sm text-muted-foreground">
              A clear photo of your face. Patients see it when they book, and we compare it with the photo on
              your registration certificate.{photoPreview ? ' Click it to see it full size.' : ''}
            </p>
          </div>

          <Field label="Profile photo" name="photo" error={fieldErrors.photo}
            hint={onFile.photo && !files.photo ? 'Already on file. Choose a file only to replace it.' : 'JPG or PNG, up to 5MB'}>
            <input id="photo" type="file" accept="image/jpeg,image/png" onChange={pickFile('photo')}
              className={`w-full ${FILE_INPUT}`} />
          </Field>

          {CERTIFICATES.map(([name, label]) => (
            <Field key={name} label={label} name={name} error={fieldErrors[name]}
              hint={onFile[name] && !files[name] ? 'Already on file. Choose a file only to replace it.' : 'JPG, PNG or PDF, up to 5MB'}>
              <div className="flex gap-2">
                <input id={name} type="file" accept=".jpg,.jpeg,.png,.pdf" onChange={pickFile(name)} className={FILE_INPUT} />
                {viewButton(name)}
              </div>
            </Field>
          ))}
        </div>

        <div hidden={step !== 3} className={panel()}>
          <dl className="grid gap-2 rounded-lg border border-border p-4 text-sm">
            {[
              ['Specialization', form.specialization],
              ['Qualification', form.qualification || 'Not given'],
              ['Experience', form.experienceYears !== '' ? `${form.experienceYears} years` : ''],
              ['Registration number', form.nmcRegistrationNumber],
              ['City', form.city],
              ['Clinic address', form.clinicAddress],
            ].map(([label, value]) => (
              <div key={label} className="flex justify-between gap-3">
                <dt className="shrink-0 text-muted-foreground">{label}</dt>
                <dd className="min-w-0 truncate text-right font-medium">{value}</dd>
              </div>
            ))}
          </dl>

          <div className="mt-3 flex items-center gap-4 rounded-lg border border-border p-4">
            <PhotoDialog src={photoPreview} alt="Your profile photo">
              <span className="flex size-14 items-center justify-center overflow-hidden rounded-full border border-border bg-muted">
                {photoPreview && <img src={photoPreview} alt="" className="size-full object-cover" />}
              </span>
            </PhotoDialog>
            <ul className="grid min-w-0 flex-1 gap-2 text-sm">
              {CERTIFICATES.map(([name, label]) => (
                <li key={name} className="flex items-center gap-2">
                  <FileText className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                  <span className="min-w-0 flex-1 truncate">
                    {label}
                    <span className="text-muted-foreground"> · {files[name]?.name ?? (onFile[name] ? 'already on file' : 'missing')}</span>
                  </span>
                  {(files[name] || onFile[name]) && (
                    <Button type="button" variant="link" className="h-auto shrink-0 p-0" onClick={() => viewFile(name)}>
                      View
                    </Button>
                  )}
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="flex justify-between gap-2 border-t border-border pt-4">
          <Button variant="outline" className="h-10 rounded-lg px-5" disabled={step === 1 || sending}
            onClick={() => goTo(step - 1)}>
            Back
          </Button>
          {step < STEPS.length ? (
            <Button className="h-10 rounded-lg px-6" onClick={next}>Next</Button>
          ) : (
            <Button className="h-10 rounded-lg px-6" disabled={sending} onClick={send}>
              {sending ? 'Sending...' : 'Send for review'}
            </Button>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default VerificationDialog;
