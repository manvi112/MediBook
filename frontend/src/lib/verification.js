export const REJECTION_REASONS = {
  blurry_certificate: 'A certificate is blurry or unreadable',
  photo_mismatch: 'Your photo does not match the photo on your registration certificate',
  photo_unclear: 'Your profile photo does not clearly show your face',
  registration_not_found: 'We could not find your registration number with the medical council',
  details_mismatch: 'Your details do not match your certificates',
  other: 'Something else needs fixing (see the note)',
};

export const REJECTION_REASON_OPTIONS = [
  ['blurry_certificate', 'Certificate blurry or unreadable'],
  ['photo_mismatch', "Photo doesn't match the certificate"],
  ['photo_unclear', 'Profile photo unclear'],
  ['registration_not_found', 'Registration number not found'],
  ['details_mismatch', "Details don't match the certificates"],
  ['other', 'Something else'],
];

\export const isVerified = (profile) => profile?.isApproved === true;
