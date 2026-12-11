
const WORKING_DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

export const DEFAULT_SLOT_MINUTES = 30;

export const DEFAULT_BLOCKS = [
  { startTime: '09:00', endTime: '13:00' },
  { startTime: '15:00', endTime: '19:00' },
];

export const defaultWeeklyAvailability = () =>
  WORKING_DAYS.flatMap(day =>
    DEFAULT_BLOCKS.map(block => ({
      day,
      ...block,
      slotDurationMinutes: DEFAULT_SLOT_MINUTES,
    })),
  );
