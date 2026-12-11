import StatusBadge from '@/components/common/StatusBadge';
import { formatDateShort, formatTime } from '@/utils/date';

const AppointmentRow = ({ appointment, viewer = 'patient' }) => {
  const { doctor, patient, doctorSnapshot, status } = appointment;

  const forPatient = viewer === 'patient';
  const person = forPatient ? doctor : patient;

  return (
    <div className="flex items-center gap-4 rounded-lg border border-border bg-card px-4 py-3">
      <div className="w-24 shrink-0 text-sm">
        <p className="font-medium">{formatDateShort(appointment.date)}</p>
        <p className="text-xs text-muted-foreground">{formatTime(appointment.startTime)}</p>
      </div>

      <p className="min-w-0 flex-1 truncate text-sm">
        <span className="font-medium">{person?.name ?? (forPatient ? 'Doctor' : 'Patient')}</span>
        {forPatient && doctorSnapshot?.specialization && (
          <span className="text-muted-foreground"> &middot; {doctorSnapshot.specialization}</span>
        )}
      </p>

      <StatusBadge status={status} />
    </div>
  );
};

export default AppointmentRow;
