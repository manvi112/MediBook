
const WORKING_DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

const BLOCKS = [
  { startTime: '09:00', endTime: '13:00' },
  { startTime: '15:00', endTime: '19:00' },
];

export const defaultWeeklyAvailability = () =>
  WORKING_DAYS.flatMap(day =>
    BLOCKS.map(block => ({ day, ...block, slotDurationMinutes: 30 })),
  );
