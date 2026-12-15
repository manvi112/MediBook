import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import EmptyState from '@/components/common/EmptyState';
import Spinner from '@/components/common/Spinner';
import * as doctorsApi from '@/api/doctors';
import * as appointmentsApi from '@/api/appointments';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { queryKeys } from '@/lib/queryKeys';
import { addDays, dateParts, formatDate, formatTime, relativeDay, todayIso } from '@/utils/date';

const MAX_DAYS_AHEAD = 30;

const BookAppointment = () => {
  const { doctorId } = useParams();
  const navigate = useNavigate();

  const [date, setDate] = useState(todayIso());
  const [slot, setSlot] = useState('');
  const [reason, setReason] = useState('');
  const [booking, setBooking] = useState(false);
  const [bookError, setBookError] = useState('');

  const queryClient = useQueryClient();

  const doctorQuery = useQuery({
    queryKey: queryKeys.doctors.byId(doctorId),
    queryFn: () => doctorsApi.getById(doctorId),
  });

  const slotsQuery = useQuery({
    queryKey: queryKeys.doctors.slots(doctorId, date),
    queryFn: () => doctorsApi.getSlots(doctorId, date),
    staleTime: 0,
  });

  const doctor = doctorQuery.data?.doctor;
  const slots = slotsQuery.data?.availableSlots ?? [];

  const days = Array.from({ length: 7 }, (_, index) => addDays(todayIso(), index));

  const pickDate = (value) => {
    setDate(value);
    setSlot('');
    setBookError('');
  };

  const book = async () => {
    setBooking(true);
    setBookError('');

    try {
      await appointmentsApi.book({
        doctorId,
        date,
        startTime: slot,
        ...(reason.trim() && { reason: reason.trim() }),
      });
      await queryClient.invalidateQueries({ queryKey: queryKeys.appointments.all });
      queryClient.invalidateQueries({ queryKey: queryKeys.doctors.slots(doctorId, date) });

      navigate('/patient/appointments');
    } catch (err) {
      setBookError(err.message);
      setSlot('');
      slotsQuery.refetch();
    } finally {
      setBooking(false);
    }
  };

  if (doctorQuery.isLoading) {
    return (
      <div className="py-20">
        <Spinner label="Loading doctor" />
      </div>
    );
  }

  if (doctorQuery.error || !doctor) {
    return (
      <EmptyState
        title="Doctor not found"
        body={doctorQuery.error?.message || 'This doctor may no longer be accepting appointments.'}
        action={
          <Button nativeButton={false} variant="outline" className="rounded-lg" render={<Link to="/patient/doctors" />}>
            Back to search
          </Button>
        }
      />
    );
  }

  const credentials = [
    doctor.qualification,
    typeof doctor.experienceYears === 'number' && `${doctor.experienceYears} yrs exp`,
    typeof doctor.consultationFee === 'number' && `₹${doctor.consultationFee} / visit`,
  ].filter(Boolean);

  return (
    <div>
      <Link
        to="/patient/doctors"
        className="text-sm text-muted-foreground transition-colors hover:text-foreground"
      >
        &larr; Back to doctors
      </Link>

      <header className="mt-4 mb-8">
        <h1 className="text-2xl font-semibold tracking-[-0.02em]">{doctor.user?.name}</h1>
        <p className="mt-1 text-sm text-primary">{doctor.specialization}</p>
        {credentials.length > 0 && (
          <p className="mt-2 text-sm text-muted-foreground">{credentials.join(' · ')}</p>
        )}
        {(doctor.clinicAddress || doctor.city) && (
          <p className="mt-0.5 text-sm text-muted-foreground">
            {doctor.clinicAddress || doctor.city}
          </p>
        )}
        {doctor.bio && (
          <p className="mt-4 max-w-2xl text-sm leading-relaxed text-muted-foreground">
            {doctor.bio}
          </p>
        )}
      </header>

      {/* step 1 - the day */}
      <section className="mb-8">
        <h2 className="mb-3 text-sm font-semibold">Pick a day</h2>

        <div className="flex flex-wrap gap-2">
          {days.map((day) => {
            const { weekday, day: dayNumber, month } = dateParts(day);
            const selected = day === date;

            return (
              <button
                key={day}
                type="button"
                onClick={() => pickDate(day)}
                className={`w-16 rounded-lg border px-2 py-2.5 text-center transition-colors ${
                  selected
                    ? 'border-primary bg-primary/20 font-semibold'
                    : 'border-border bg-card hover:bg-muted'
                }`}
              >
                <span className="block text-xs text-muted-foreground">{weekday}</span>
                <span className="block text-base leading-tight">{dayNumber}</span>
                <span className="block text-xs text-muted-foreground">{month}</span>
              </button>
            );
          })}

          <label className="flex flex-col justify-center gap-1 text-xs text-muted-foreground">
            Other date
            <input
              type="date"
              value={date}
              min={todayIso()}
              max={addDays(todayIso(), MAX_DAYS_AHEAD)}
              onChange={(event) => pickDate(event.target.value)}
              className="h-9 rounded-lg border border-input bg-background px-3 text-sm text-foreground outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/40"
            />
          </label>
        </div>
      </section>

      {/* step 2 - the slot */}
      <section className="mb-8">
        <h2 className="mb-1 text-sm font-semibold">Pick a time</h2>
        <p className="mb-3 text-sm text-muted-foreground">
          {formatDate(date)} &middot; {relativeDay(date)}
        </p>

        {slotsQuery.isLoading && (
          <div className="py-10">
            <Spinner label="Checking availability" />
          </div>
        )}

        {!slotsQuery.isLoading && slotsQuery.error && (
          <div className="rounded-xl border border-destructive/30 bg-destructive/10 px-5 py-4 text-sm text-destructive">
            {slotsQuery.error.message}
          </div>
        )}

        {!slotsQuery.isLoading && !slotsQuery.error && slots.length === 0 && (
          <EmptyState
            title="No slots on this day"
            body="The doctor either does not consult on this day, or is fully booked. Try another date."
          />
        )}

        {!slotsQuery.isLoading && !slotsQuery.error && slots.length > 0 && (
          <div className="grid grid-cols-3 gap-2 sm:grid-cols-5 lg:grid-cols-6">
            {slots.map((time) => (
              <button
                key={time}
                type="button"
                onClick={() => setSlot(time)}
                className={`rounded-lg border px-2 py-2.5 text-sm transition-colors ${
                  slot === time
                    ? 'border-primary bg-primary/20 font-semibold'
                    : 'border-border bg-card hover:bg-muted'
                }`}
              >
                {formatTime(time)}
              </button>
            ))}
          </div>
        )}
      </section>

      {/* step 3 - confirm */}
      <section className="rounded-xl border border-border bg-card p-5">
        <h2 className="mb-1 text-sm font-semibold">Reason for the visit</h2>
        <p className="mb-3 text-sm text-muted-foreground">
          Optional, but it helps the doctor prepare.
        </p>

        <textarea
          value={reason}
          onChange={(event) => setReason(event.target.value)}
          rows={3}
          maxLength={500}
          placeholder="Symptoms, or what you would like to discuss"
          className="w-full resize-none rounded-lg border border-input bg-background px-4 py-3 text-sm outline-none transition-colors placeholder:text-muted-foreground/70 focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/40"
        />

        {bookError && (
          <p className="mt-3 rounded-lg border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive">
            {bookError}
          </p>
        )}

        <div className="mt-4 flex items-center justify-between gap-4">
          <p className="text-sm text-muted-foreground">
            {slot ? (
              <>
                {formatDate(date)} at{' '}
                <span className="font-medium text-foreground">{formatTime(slot)}</span>
              </>
            ) : (
              'Pick a time above to continue.'
            )}
          </p>

          <Button
            className="h-11 rounded-lg px-6"
            disabled={!slot || booking}
            onClick={book}
          >
            {booking ? 'Booking...' : 'Confirm booking'}
          </Button>
        </div>
      </section>
    </div>
  );
};

export default BookAppointment;
