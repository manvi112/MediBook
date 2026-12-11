import StatusBadge from '@/components/common/StatusBadge';
import { durationMinutes, formatDate, formatTime, relativeDay } from '@/utils/date';

const AppointmentCard = ({ appointment, viewer = 'patient', actions = null, highlight = false }) => {
  const { doctor, patient, doctorSnapshot, doctorInfo, status } = appointment;
  const minutes = durationMinutes(appointment.startTime, appointment.endTime);

  const forPatient = viewer === 'patient';
  const person = forPatient ? doctor : patient;


  const location = doctorInfo?.clinicAddress || doctorInfo?.city;

  const meta = forPatient
    ? [
        typeof doctorSnapshot?.consultationFee === 'number' &&
          `₹${doctorSnapshot.consultationFee}`,
        doctor?.phone,
      ].filter(Boolean)
    : [patient?.phone, patient?.email].filter(Boolean);

  return (
    <article
      className={`flex flex-col rounded-xl border bg-card p-5 ${
        highlight ? 'border-primary/60 shadow-sm' : 'border-border'
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
          {formatDate(appointment.date)}
        </p>
        <StatusBadge status={status} />
      </div>

      <p className="mt-1.5 text-lg font-semibold">
        {formatTime(appointment.startTime)} &ndash; {formatTime(appointment.endTime)}
        {minutes ? (
          <span className="ml-2 text-sm font-normal text-muted-foreground">{minutes} min</span>
        ) : null}
      </p>

      <div className="mt-4 border-t border-border pt-4">
        <p className="font-medium">{person?.name ?? (forPatient ? 'Doctor' : 'Patient')}</p>

        {forPatient && doctorSnapshot?.specialization && (
          <p className="text-sm text-muted-foreground">{doctorSnapshot.specialization}</p>
        )}

        {forPatient && location && (
          <p className="mt-2 text-sm text-muted-foreground">{location}</p>
        )}

        {meta.length > 0 && (
          <p className="mt-0.5 text-sm text-muted-foreground">{meta.join(' · ')}</p>
        )}
      </div>

      {appointment.reason && (
        <p className="mt-3 rounded-lg bg-muted/60 px-3.5 py-2.5 text-sm text-muted-foreground">
          {appointment.reason}
        </p>
      )}

      <div className="mt-auto flex items-center justify-between gap-3 pt-4">
        <p className="text-xs text-muted-foreground">{relativeDay(appointment.date)}</p>
        {actions}
      </div>
    </article>
  );
};

export default AppointmentCard;
