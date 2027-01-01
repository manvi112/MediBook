import { useEffect, useState } from 'react';
import { CalendarOff, Plus, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import ConfirmButton from '@/components/common/ConfirmButton';
import ErrorBanner from '@/components/common/ErrorBanner';
import StatusBadge from '@/components/common/StatusBadge';
import * as doctorsApi from '@/api/doctors';
import * as appointmentsApi from '@/api/appointments';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { queryKeys } from '@/lib/queryKeys';
import { useDebounced } from '@/hooks/useDebounced';
import { formatDate, formatTime, todayIso } from '@/utils/date';

const BLANK = {
  startDate: todayIso(),
  endDate: todayIso(),
  allDay: true,
  startTime: '13:00',
  endTime: '14:00',
  reason: '',
};

const asDate = (value) => String(value).slice(0, 10);

// Field's inputClass is always w-full, so the two time fields each took a
// whole line ("13:00 / to / 14:00" stacked). With this class every field says
// its own width: full width for dates and reason, a fixed width for times.
const fieldClass =
  'h-10 rounded-lg border border-input bg-background px-3 text-sm outline-none ' +
  'transition-colors placeholder:text-muted-foreground/70 focus-visible:border-ring ' +
  'focus-visible:ring-3 focus-visible:ring-ring/40';

const describe = (period) => {
  const span =
    asDate(period.startDate) === asDate(period.endDate)
      ? formatDate(period.startDate)
      : `${formatDate(period.startDate)} – ${formatDate(period.endDate)}`;

  const hours = period.allDay
    ? 'All day'
    : `${formatTime(period.startTime)} – ${formatTime(period.endTime)}`;

  return `${span} · ${hours}`;
};


const TimeOffSection = ({ profile, onSaved }) => {
  const [periods, setPeriods] = useState([]);
  const [draft, setDraft] = useState(BLANK);
  const [saveError, setSaveError] = useState('');
  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState(null);

  // reloads only when the SAVED time off changes, so saving the weekly
  // schedule (which also refreshes the profile) leaves this form alone
  const savedTimeOff = profile ? JSON.stringify(profile.timeOff ?? []) : null;
  useEffect(() => {
    if (savedTimeOff === null) return;
    setPeriods(
      JSON.parse(savedTimeOff).map(period => ({
        ...period,
        startDate: asDate(period.startDate),
        endDate: asDate(period.endDate),
      })),
    );
  }, [savedTimeOff]);

  const query = useDebounced(
    JSON.stringify({
      startDate: draft.startDate,
      endDate: draft.endDate,
      allDay: String(draft.allDay),
      startTime: draft.startTime,
      endTime: draft.endTime,
    }),
    400,
  );

  const valid =
    draft.startDate &&
    draft.endDate &&
    draft.startDate <= draft.endDate &&
    (draft.allDay || draft.startTime < draft.endTime);

  const queryClient = useQueryClient();
  const conflicts = useQuery({
    queryKey: queryKeys.doctors.timeOffConflicts(query),
    queryFn: () => doctorsApi.getTimeOffConflicts(JSON.parse(query)),
    enabled: valid,
    staleTime: 0,
  });

  const clashing = conflicts.data?.appointments ?? [];
  const counts = conflicts.data?.counts;

  const change = (event) => {
    const { name, value } = event.target;
    setDraft(current => ({ ...current, [name]: value }));
    setSaved(false);
  };

  // Adding or removing saves straight away: there used to be an "Add to list"
  // step and then a separate Save, and a period added but never saved was easy
  // to leave behind without noticing.
  const persist = async (next) => {
    const previous = periods;
    setPeriods(next);
    setSaving(true);
    setSaveError('');
    setSaved(false);

    try {
      await doctorsApi.updateTimeOff(next);
      await onSaved?.();
      setSaved(true);
      return true;
    } catch (err) {
      setPeriods(previous); // put the list back as it was
      setSaveError(err.message);
      return false;
    } finally {
      setSaving(false);
    }
  };

  const add = async () => {
    const ok = await persist([
      ...periods,
      {
        startDate: draft.startDate,
        endDate: draft.endDate,
        allDay: draft.allDay,
        // the backend ignores times on a whole day, but sending them would make
        // the stored document claim something the UI never meant
        ...(draft.allDay ? {} : { startTime: draft.startTime, endTime: draft.endTime }),
        ...(draft.reason.trim() && { reason: draft.reason.trim() }),
      },
    ]);
    if (ok) setDraft(BLANK);
  };

  const remove = (index) => persist(periods.filter((_, i) => i !== index));

  const cancelAppointment = async (id) => {
    setBusyId(id);
    setSaveError('');

    try {
      await appointmentsApi.updateStatus(id, 'cancelled');
      await conflicts.refetch();
      // the doctor's own appointment list and the patient's both just changed
      queryClient.invalidateQueries({ queryKey: queryKeys.appointments.all });
      queryClient.invalidateQueries({ queryKey: queryKeys.notifications.all });
    } catch (err) {
      setSaveError(err.message);
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div>
      <div className="mb-4">
        <h2 className="text-lg font-semibold tracking-[-0.01em]">Time off</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Days and hours you are away. These slots disappear for patients.
        </p>
      </div>

      <section className="mb-6 rounded-xl border border-border bg-card p-5">
        <h2 className="mb-4 font-medium">Add a period</h2>

        <div className="grid gap-3 sm:grid-cols-2">
          <label className="text-sm">
            <span className="mb-1.5 block font-medium">From</span>
            <input
              type="date"
              name="startDate"
              value={draft.startDate}
              min={todayIso()}
              onChange={change}
              className={`${fieldClass} w-full`}
            />
          </label>

          <label className="text-sm">
            <span className="mb-1.5 block font-medium">To</span>
            <input
              type="date"
              name="endDate"
              value={draft.endDate}
              min={draft.startDate || todayIso()}
              onChange={change}
              className={`${fieldClass} w-full`}
            />
          </label>
        </div>

        <label htmlFor="whole-day" className="mt-4 flex items-center gap-2.5 text-sm">
          <Checkbox
            id="whole-day"
            // the theme's input border is nearly white, so an unticked box vanished
            className="border-muted-foreground/50"
            checked={draft.allDay}
            onCheckedChange={checked => {
              setDraft(current => ({ ...current, allDay: checked }));
              setSaved(false);
            }}
          />
          Away the whole day
        </label>

        {!draft.allDay && (
          // "from - to" on ONE line: each field sets its own width, so neither
          // stretches to the full row and pushes the other onto the next line
          <div className="mt-3 flex items-center gap-2">
            <input
              type="time"
              name="startTime"
              aria-label="Away from"
              value={draft.startTime}
              onChange={change}
              className={`${fieldClass} w-32`}
            />
            <span className="text-sm text-muted-foreground">to</span>
            <input
              type="time"
              name="endTime"
              aria-label="Away until"
              value={draft.endTime}
              onChange={change}
              className={`${fieldClass} w-32`}
            />
          </div>
        )}

        <input
          name="reason"
          value={draft.reason}
          onChange={change}
          aria-label="Reason"
          placeholder="Reason (optional, for your own reference)"
          maxLength={120}
          className={`${fieldClass} mt-4 w-full`}
        />

        {!draft.allDay && draft.startTime >= draft.endTime && (
          <p className="mt-2 text-sm text-destructive">The end time must be after the start time.</p>
        )}

        {/* what this period would cost, before it is committed to */}
        {valid && (
          <div className="mt-4">
            {conflicts.isLoading && (
              <p className="text-sm text-muted-foreground">Checking for clashes...</p>
            )}

            {!conflicts.isLoading && clashing.length === 0 && (
              <p className="text-sm text-muted-foreground">Nothing booked in this period.</p>
            )}

            {!conflicts.isLoading && clashing.length > 0 && (
              <div className="rounded-lg border border-border bg-muted/40 p-4">
                <p className="text-sm font-medium">
                  {counts?.confirmed ?? 0} confirmed and {counts?.pending ?? 0} awaiting you fall
                  in this period
                </p>
                <p className="mt-1 text-sm text-muted-foreground">
                  You can still add the time off. Anything you cancel here tells the patient.
                </p>

                <ul className="mt-3 grid gap-2">
                  {clashing.map(appointment => (
                    <li
                      key={appointment._id}
                      className="flex flex-wrap items-center gap-3 rounded-lg border border-border bg-card px-3.5 py-2.5"
                    >
                      <span className="text-sm">
                        {formatDate(appointment.date)}, {formatTime(appointment.startTime)}
                      </span>
                      <span className="min-w-0 flex-1 truncate text-sm text-muted-foreground">
                        {appointment.patient?.name}
                      </span>
                      <StatusBadge status={appointment.status} />
                      <ConfirmButton
                        label={appointment.status === 'pending' ? 'Decline' : 'Cancel'}
                        confirmLabel="Yes, tell them"
                        title="Free up this slot?"
                        description="The patient is notified that this appointment will not go ahead."
                        pending={busyId === appointment._id}
                        onConfirm={() => cancelAppointment(appointment._id)}
                      />
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}

        <Button className="mt-4 h-10 rounded-lg px-5" disabled={!valid || saving} onClick={add}>
          <Plus aria-hidden="true" />
          {saving ? 'Saving...' : 'Add time off'}
        </Button>
      </section>

      <ErrorBanner message={saveError} className="mb-4" />
      {saved && <p className="mb-4 text-sm text-muted-foreground">Saved.</p>}

      <h3 className="mb-3 text-sm font-medium text-muted-foreground">Your time off</h3>

      {periods.length === 0 ? (
        <p className="rounded-xl border border-dashed border-border bg-card px-5 py-8 text-center text-sm text-muted-foreground">
          Nothing scheduled. Your normal week applies to every date.
        </p>
      ) : (
        <ul className="grid gap-2">
          {periods.map((period, index) => (
            <li
              key={index}
              className="flex items-center gap-3 rounded-xl border border-border bg-card px-4 py-3"
            >
              <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary/10">
                <CalendarOff className="size-4 text-primary" aria-hidden="true" />
              </span>

              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium">{describe(period)}</p>
                {period.reason && (
                  <p className="truncate text-xs text-muted-foreground">{period.reason}</p>
                )}
              </div>

              <Button
                variant="ghost"
                size="icon"
                aria-label={`Remove time off: ${describe(period)}`}
                className="text-muted-foreground hover:text-destructive"
                disabled={saving}
                onClick={() => remove(index)}
              >
                <X aria-hidden="true" />
              </Button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};

export default TimeOffSection;
