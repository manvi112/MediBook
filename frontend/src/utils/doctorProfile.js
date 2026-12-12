const TEXT_FIELDS = [
  ['specialization', 'Specialization'],
  ['qualification', 'Qualification'],
  ['city', 'City'],
  ['clinicAddress', 'Clinic address'],
];

const NUMBER_FIELDS = [
  ['experienceYears', 'Years of experience'],
  ['consultationFee', 'Consultation fee'],
];

export const missingProfileFields = (profile) => [
  ...TEXT_FIELDS.filter(
    ([key]) => !(typeof profile?.[key] === 'string' && profile[key].trim() !== ''),
  ).map(([, label]) => label),
  ...NUMBER_FIELDS.filter(([key]) => typeof profile?.[key] !== 'number').map(([, label]) => label),
];
