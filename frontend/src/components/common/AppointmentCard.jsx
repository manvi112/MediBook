import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Clock, MapPin, Phone, Wallet } from 'lucide-react';
import StatusBadge from '@/components/common/StatusBadge';
import PaymentStatus from '@/components/common/PaymentStatus';
import { dateParts, durationMinutes, formatTime } from '@/utils/date';
import { genderLabel } from '@/lib/patientFields';

const AppointmentCard = ({ appointment, viewer = 'patient', actions = null, highlight = false }) => {
  const { doctor, patient, doctorSnapshot, doctorInfo, patientInfo, status } = appointment;
  const minutes = durationMinutes(appointment.startTime, appointment.endTime);

  const forPatient = viewer === 'patient';
  const person = forPatient ? doctor : patient;
  const name = person?.name ?? (forPatient ? 'Doctor' : 'Patient');

  const location = doctorInfo?.clinicAddress || doctorInfo?.city;
  const { weekday, day, month } = dateParts(appointment.date);

  return (
    <article
      className={`flex flex-col gap-4 rounded-[14px] border bg-card p-4 sm:flex-row sm:items-center sm:gap-5 ${
        highlight ? 'border-primary/60 shadow-sm' : 'border-border'
      }`}
    >
      <div className="flex w-16 shrink-0 flex-col items-center rounded-[12px] bg-primary/10 px-2 py-3 text-center">
        <span className="text-xs font-medium text-muted-foreground">{weekday}</span>
        <span className="text-2xl font-semibold leading-tight">{day}</span>
        <span className="text-xs font-medium text-muted-foreground">{month}</span>
      </div>

      {/* a plain border rather than a Separator: this one has to disappear when
          the card stacks on narrow screens */}
      <div className="hidden self-stretch border-l border-border sm:block" />

      <Avatar className="size-12 shrink-0">
        <AvatarFallback className="bg-accent font-semibold text-accent-foreground">
          {name.charAt(0).toUpperCase()}
        </AvatarFallback>
      </Avatar>

      <div className="min-w-0 flex-1">
        {/* justify-between pushes the badge to the far edge of the content
            column instead of letting it sit against the name */}
        <div className="flex flex-wrap items-center gap-2">
          <p className="font-semibold">{name}</p>

          {!forPatient && appointment.visitCount === 1 && (
            <Badge variant="outline" className="font-normal">
              New patient
            </Badge>
          )}
        </div>

        {forPatient && doctorSnapshot?.specialization && (
          <p className="mt-0.5 text-sm text-muted-foreground">{doctorSnapshot.specialization}</p>
        )}

        {forPatient && location && (
          <p className="mt-1.5 flex items-center gap-1.5 text-sm text-muted-foreground">
            <MapPin className="size-3.5 shrink-0" aria-hidden="true" />
            <span className="truncate">{location}</span>
          </p>
        )}

        {!forPatient && patientInfo && (
          <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted-foreground">
            {typeof patientInfo.age === 'number' && <span>{patientInfo.age} yrs</span>}
            {genderLabel(patientInfo.gender) && <span>{genderLabel(patientInfo.gender)}</span>}
            {patientInfo.bloodGroup && <span>Blood group {patientInfo.bloodGroup}</span>}
          </div>
        )}

        {!forPatient && patientInfo?.allergies?.length > 0 && (
          <div className="mt-2 flex flex-wrap items-center gap-1.5">
            <span className="text-xs font-medium uppercase tracking-wide text-destructive">
              Allergies
            </span>
            {patientInfo.allergies.map(item => (
              <Badge
                key={item}
                variant="outline"
                className="border-destructive/40 font-normal text-destructive"
              >
                {item}
              </Badge>
            ))}
          </div>
        )}

        {!forPatient && patientInfo?.existingConditions?.length > 0 && (
          <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
            <span className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
              Conditions
            </span>
            {patientInfo.existingConditions.map(item => (
              <Badge key={item} variant="outline" className="font-normal">
                {item}
              </Badge>
            ))}
          </div>
        )}

        <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted-foreground">
          <span className="flex items-center gap-1.5">
            <Clock className="size-3.5 shrink-0" aria-hidden="true" />
            {formatTime(appointment.startTime)} &ndash; {formatTime(appointment.endTime)}
            {minutes ? <span className="text-muted-foreground/70">({minutes} min)</span> : null}
          </span>

          {forPatient && typeof doctorSnapshot?.consultationFee === 'number' && (
            <span className="flex items-center gap-1.5">
              <Wallet className="size-3.5 shrink-0" aria-hidden="true" />
              {'₹'}
              {doctorSnapshot.consultationFee}
            </span>
          )}

          <PaymentStatus appointment={appointment} />

          {person?.phone && (
            <span className="flex items-center gap-1.5">
              <Phone className="size-3.5 shrink-0" aria-hidden="true" />
              {person.phone}
            </span>
          )}

          {/* the doctor needs a way to reach the patient; a patient does not
              email the doctor directly */}
          {!forPatient && patient?.email && (
            <span className="truncate">{patient.email}</span>
          )}
        </div>

        {!forPatient && appointment.reason && (
          <p className="mt-2.5 rounded-[8px] bg-muted/60 px-3 py-2 text-sm text-muted-foreground">
            {appointment.reason}
          </p>
        )}
      </div>

      <div className="flex shrink-0 flex-col items-end gap-2.5 sm:ml-2">
        <StatusBadge status={status} />
        {actions}
      </div>
    </article>
  );
};

export default AppointmentCard;
