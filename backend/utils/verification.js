export const REJECTION_REASONS = {
  blurry_certificate: 'A certificate is blurry or unreadable',
  photo_mismatch: 'Your photo does not match the photo on your registration certificate',
  photo_unclear: 'Your profile photo does not clearly show your face',
  registration_not_found: 'We could not find your registration number with the medical council',
  details_mismatch: 'Your details do not match your certificates',
  other: 'Something else needs fixing (see the note)',
};

export const rejectionLabel = (key) => REJECTION_REASONS[key] ?? REJECTION_REASONS.other;
