import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  BadgeCheck,
  BriefcaseMedical,
  CalendarDays,
  ChevronLeft,
  GraduationCap,
  MapPin,
} from 'lucide-react';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Calendar } from '@/components/ui/calendar';
import { Card } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import { Textarea } from '@/components/ui/textarea';
import EmptyState from '@/components/common/EmptyState';
import ErrorBanner from '@/components/common/ErrorBanner';
import Spinner from '@/components/common/Spinner';
import ClampedText from '@/components/common/ClampedText';
import * as doctorsApi from '@/api/doctors';
import * as appointmentsApi from '@/api/appointments';
import { queryKeys } from '@/lib/queryKeys';
import { usePayAppointment } from '@/hooks/usePayAppointment';
import {
  addDays,
  dateFromIso,
  formatDate,
  formatTime,
  isoFromDate,
  relativeDay,
  todayIso,
} from '@/utils/date';

const MAX_DAYS_AHEAD = 30;

const partOfDay = (time) => {
  const hour = Number(time.slice(0, 2));
  if (hour < 12) return 'Morning';
  if (hour < 17) return 'Afternoon';
  return 'Evening';
};

const InfoRow = ({ icon: Icon, label, children }) => (
  <div className="flex gap-3">
    <Icon className="mt-0.5 size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
    <div className="min-w-0">
      <p className="text-xs uppercase tracking-wide text-muted-foreground">{label}</p>
      <div className="mt-0.5 text-sm">{children}</div>
    </div>
  </div>
);

const BookAppointment = () => {
  const { doctorId } = useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const [date, setDate] = useState(todayIso());
  const [slot, setSlot] = useState('');
  const [reason, setReason] = useState('');
  const [booking, setBooking] = useState(false);
  const [bookError, setBookError] = useState('');
  const { pay } = usePayAppointment();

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

  const pickDate = (value) => {
    if (!value) return;
    setDate(isoFromDate(value));
    setSlot('');
    setBookError('');
  };
  const unavailable = (day) => {
    const iso = isoFromDate(day);
    if (iso < todayIso() || iso > addDays(todayIso(), MAX_DAYS_AHEAD)) return true;

    const weekday = day.toLocaleDateString('en-US', { weekday: 'long' });
    const works = (doctor?.weeklyAvailability ?? []).some(shift => shift.day === weekday);
    if (!works) return true;

    return (doctor?.timeOff ?? []).some(
      period =>
        period.allDay !== false &&
        iso >= String(period.startDate).slice(0, 10) &&
        iso <= String(period.endDate).slice(0, 10),
    );
  };

  const available = (day) => !unavailable(day);

  const book = async () => {
    setBooking(true);
    setBookError('');

    try {
      const result = await appointmentsApi.book({
        doctorId,
        date,
        startTime: slot,
        ...(reason.trim() && { reason: reason.trim() }),
      });

      await queryClient.invalidateQueries({ queryKey: queryKeys.appointments.all });
      queryClient.invalidateQueries({ queryKey: queryKeys.doctors.slots(doctorId, date) });

      if (result.payment) {
        const outcome = await pay(result.appointment._id, {
          payment: result.payment,
          description: `Consultation with ${doctor.user?.name ?? 'your doctor'}`,
        });

        navigate('/patient/appointments', {
          state: {
            notice:
              outcome === 'paid'
                ? { tone: 'info', text: 'Paid. Your appointment is confirmed.' }
                : {
                    tone: outcome === 'failed' ? 'error' : 'info',
                    text: 'Your payment was not completed. The slot is held for a few minutes: tap Pay now to finish, or cancel it.',
                  },
          },
        });
        return;
      }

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
        body={
          doctorQuery.error?.message || 'This doctor may no longer be accepting appointments.'
        }
        action={
          <Button
            nativeButton={false}
            variant="outline"
            className="rounded-lg"
            render={<Link to="/patient/doctors" />}
          >
            Back to search
          </Button>
        }
      />
    );
  }

  const name = doctor.user?.name ?? 'Doctor';

  const fee = doctor.consultationFee ?? 0;
  const payNow = Boolean(doctor.autoConfirm) && fee > 0;
  const groups = ['Morning', 'Afternoon', 'Evening']
    .map(part => [part, slots.filter(time => partOfDay(time) === part)])
    .filter(([, times]) => times.length > 0);

  const weekday = dateFromIso(date).toLocaleDateString('en-US', { weekday: 'long' });
  const slotMinutes = slot
    ? (doctor.weeklyAvailability ?? []).find(
        shift => shift.day === weekday && slot >= shift.startTime && slot < shift.endTime,
      )?.slotDurationMinutes ?? null
    : null;

  return (
    <div>
      <Link
        to="/patient/doctors"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
      >
        <ChevronLeft className="size-4" aria-hidden="true" />
        Back to doctors
      </Link>

      <h1 className="mt-4 mb-6 text-2xl font-semibold tracking-[-0.02em]">
        Select an appointment time
      </h1>

      <div className="grid items-start gap-6 lg:grid-cols-[1fr_22rem]">
        <Card className="grid gap-6 rounded-[14px] p-6 md:grid-cols-[18rem_1fr]">
          <div>
            <Calendar
              mode="single"
              selected={dateFromIso(date)}
              onSelect={pickDate}
              disabled={unavailable}
              modifiers={{ available }}
              modifiersClassNames={{ available: 'bg-primary/10' }}
              startMonth={dateFromIso(todayIso())}
              endMonth={dateFromIso(addDays(todayIso(), MAX_DAYS_AHEAD))}
              showOutsideDays={false}
              className="w-full bg-transparent p-0 [--cell-radius:9px] [--cell-size:2.125rem]"
              classNames={{
                today: 'font-semibold',
                disabled: 'text-muted-foreground/40',
                weekdays: 'flex gap-1',
                week: 'mt-1 flex w-full gap-1',
              }}
            />
            <div className="mt-4 flex items-center gap-4 text-xs text-muted-foreground">
              <span className="flex items-center gap-1.5">
                <span className="size-3.5 rounded-[4px] bg-primary/10" aria-hidden="true" />
                Open
              </span>
              <span className="flex items-center gap-1.5">
                <span className="size-3.5 rounded-[4px] bg-primary" aria-hidden="true" />
                Selected
              </span>
              <span className="flex items-center gap-1.5">
                <span className="size-3.5 rounded-[4px] border border-border" aria-hidden="true" />
                Closed
              </span>
            </div>
          </div>

          <div className="md:border-l md:border-border md:pl-6">
            <p className="font-semibold">{formatDate(date)}</p>
            <p className="mt-0.5 text-sm text-muted-foreground">
              {relativeDay(date)}
              {slotMinutes ? ` · ${slotMinutes} min` : ''}
            </p>

            <Separator className="my-4" />

            {slotsQuery.isLoading && (
              <div className="py-10">
                <Spinner label="Checking availability" />
              </div>
            )}

            <ErrorBanner message={!slotsQuery.isLoading ? slotsQuery.error?.message : ''} />

            {!slotsQuery.isLoading && !slotsQuery.error && slots.length === 0 && (
              <p className="py-8 text-sm text-muted-foreground">
                Nothing free on this day. Pick another date from the calendar.
              </p>
            )}

            {groups.map(([part, times]) => (
              <div key={part} className="mb-5 last:mb-0">
                <p className="mb-2 text-xs uppercase tracking-wide text-muted-foreground">
                  {part}
                </p>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                  {times.map(time => (
                    <Button
                      key={time}
                      variant={slot === time ? 'default' : 'outline'}
                      className="h-10 rounded-[8px] text-sm"
                      onClick={() => setSlot(time)}
                    >
                      {formatTime(time)}
                    </Button>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </Card>

        <Card className="gap-0 rounded-[14px] p-6 lg:sticky lg:top-24">
          <h2 className="font-semibold">Booking summary</h2>

          <Separator className="my-4" />

          <div className="flex items-center gap-3">
            <Avatar className="size-12">
              {doctor.photo && <AvatarImage src={doctor.photo} alt="" className="object-cover" />}
              <AvatarFallback className="bg-accent font-semibold text-accent-foreground">
                {name.charAt(0).toUpperCase()}
              </AvatarFallback>
            </Avatar>
            <div className="min-w-0">
              <p className="truncate font-semibold">{name}</p>
              {doctor.specialization && (
                <Badge variant="outline" className="mt-1">
                  {doctor.specialization}
                </Badge>
              )}
            </div>
          </div>

          <p className="mt-3 flex items-center gap-1.5 text-sm text-muted-foreground">
            <BadgeCheck className="size-4 shrink-0 text-primary" aria-hidden="true" />
            <span className="font-medium text-foreground">Verified</span>
            {doctor.nmcRegistrationNumber && <span className="truncate">· Reg. no. {doctor.nmcRegistrationNumber}</span>}
          </p>

          {doctor.bio && (
            <ClampedText text={doctor.bio} className="mt-4 text-sm leading-relaxed text-muted-foreground" />
          )}

          <Separator className="my-5" />

          <div className="grid gap-4">
            <InfoRow icon={CalendarDays} label="Date and time">
              {slot ? (
                <>
                  <p className="font-medium">{formatDate(date)}</p>
                  <p className="text-muted-foreground">
                    {formatTime(slot)}
                    {slotMinutes ? ` \u00B7 ${slotMinutes} min` : ''}
                  </p>
                </>
              ) : (
                <p className="text-muted-foreground">Pick a time to continue</p>
              )}
            </InfoRow>

            {(doctor.clinicAddress || doctor.city) && (
              <InfoRow icon={MapPin} label="Where">
                {doctor.clinicAddress || doctor.city}
              </InfoRow>
            )}

            {doctor.qualification && (
              <InfoRow icon={GraduationCap} label="Qualification">
                {doctor.qualification}
              </InfoRow>
            )}

            {typeof doctor.experienceYears === 'number' && (
              <InfoRow icon={BriefcaseMedical} label="Experience">
                {doctor.experienceYears} {doctor.experienceYears === 1 ? 'year' : 'years'}
              </InfoRow>
            )}
          </div>

          {typeof doctor.consultationFee === 'number' && (
            <div className="mt-5 flex items-center justify-between rounded-[10px] bg-muted/60 px-4 py-3">
              <span className="text-sm text-muted-foreground">Consultation fee</span>
              <span className="font-semibold">
                {'₹'}
                {doctor.consultationFee}
              </span>
            </div>
          )}

          {/* how this doctor's bookings work, so the button below is no surprise */}
          <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
            {payNow
              ? 'You pay now, and the appointment is confirmed as soon as the payment goes through.'
              : doctor.autoConfirm
                ? 'Free consultation. Your appointment is confirmed straight away.'
                : 'The doctor confirms your request. You pay after the visit, online or at the clinic.'}
          </p>

          <div className="mt-5">
            <label htmlFor="reason" className="mb-1.5 block text-sm font-medium">
              Reason for the visit
            </label>
            <Textarea
              id="reason"
              value={reason}
              onChange={event => setReason(event.target.value)}
              rows={3}
              maxLength={500}
              placeholder="Optional - it helps the doctor prepare"
              className="rounded-[8px]"
            />
          </div>

          <ErrorBanner message={bookError} className="mt-4" />

          <Button
            className="mt-5 h-11 w-full rounded-[8px]"
            disabled={!slot || booking}
            onClick={book}
          >
            {booking
              ? payNow
                ? 'Opening payment...'
                : 'Booking...'
              : payNow
                ? `Pay ₹${fee} and book`
                : doctor.autoConfirm
                  ? 'Book appointment'
                  : 'Request appointment'}
          </Button>

          <Button
            nativeButton={false}
            variant="ghost"
            className="mt-1 h-10 w-full rounded-[8px] text-sm"
            render={<Link to="/patient/doctors" />}
          >
            Cancel
          </Button>
        </Card>
      </div>
    </div>
  );
};

export default BookAppointment;
