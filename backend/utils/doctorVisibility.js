// present and not an empty string
const TEXT_FIELDS = ['specialization', 'qualification', 'city', 'clinicAddress'];

// present and an actual number: 0 is valid for both
const NUMBER_FIELDS = ['experienceYears', 'consultationFee'];

export const completeProfileFilter = {
  ...Object.fromEntries(TEXT_FIELDS.map(field => [field, { $nin: [null, ''] }])),
  ...Object.fromEntries(NUMBER_FIELDS.map(field => [field, { $ne: null, $exists: true }])),
};

export const isProfileComplete = (doctor) =>
  TEXT_FIELDS.every(field => typeof doctor?.[field] === 'string' && doctor[field].trim() !== '') &&
  NUMBER_FIELDS.every(field => typeof doctor?.[field] === 'number');

/** Which fields are still missing, for telling the doctor what to fill in. */
export const missingProfileFields = (doctor) => [
  ...TEXT_FIELDS.filter(f => !(typeof doctor?.[f] === 'string' && doctor[f].trim() !== '')),
  ...NUMBER_FIELDS.filter(f => typeof doctor?.[f] !== 'number'),
];
