export const queryKeys = {
  appointments: {
    all: ['appointments'],
    patient: ['appointments', 'patient'],
    doctor: ['appointments', 'doctor'],
  },

  doctors: {
    all: ['doctors'],
    list: (filters) => ['doctors', 'list', filters],
    byId: (id) => ['doctors', 'detail', id],
    slots: (id, date) => ['doctors', 'detail', id, 'slots', date],
    myProfile: ['doctors', 'me', 'profile'],
    myPatients: ['doctors', 'me', 'patients'],
    timeOffConflicts: (period) => ['doctors', 'me', 'time-off-conflicts', period],
  },

  notifications: {
    all: ['notifications'],
    list: ['notifications', 'list'],
    unread: ['notifications', 'unread'],
  },

  patient: {
    myProfile: ['patient', 'me', 'profile'],
  },

  admin: {
    users: (page) => ['admin', 'users', page],
    allUsers: ['admin', 'users'],
    pendingDoctors: (page) => ['admin', 'doctors', 'pending', page],
    allPendingDoctors: ['admin', 'doctors'],
  },
};
