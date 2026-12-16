import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import ConfirmButton from '@/components/common/ConfirmButton';
import ErrorBanner from '@/components/common/ErrorBanner';
import StatusBadge from '@/components/common/StatusBadge';
import { inputClass } from '@/components/common/Field';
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

  useEffect(() => {
    if (!profile) return;
    setPeriods(
      (profile.timeOff ?? []).map(period => ({
        ...period,
        startDate: asDate(period.startDate),
        endDate: asDate(period.endDate),
      })),
    );
  }, [profile]);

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

  const valid = draft.startDate && draft.endDate && draft.startDate <= draft.endDate;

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
    const { name, value, type, checked } = event.target;
    setDraft(current => ({ ...current, [name]: type === 'checkbox' ? checked : value }));
    setSaved(false);
  };

  const add = () => {
    setPeriods(current => [
      ...current,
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
    setDraft(BLANK);
    setSaved(false);
  };

  const remove = (index) => {
    setPeriods(current => current.filter((_, i) => i !== index));
    setSaved(false);
  };

  const save = async () => {
    setSaving(true);
    setSaveError('');
    setSaved(false);

    try {
      await doctorsApi.updateTimeOff(periods);
      await onSaved?.();
      setSaved(true);
    } catch (err) {
      setSaveError(err.message);
    } finally {
      setSaving(false);
    }
  };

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
              className={inputClass}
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
              className={inputClass}
            />
          </label>
        </div>

        <label className="mt-4 flex items-center gap-2.5 text-sm">
          <input
            type="checkbox"
            name="allDay"
            checked={draft.allDay}
            onChange={change}
            className="size-4 accent-primary"
          />
          Away the whole day
        </label>

        {!draft.allDay && (
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <input
              type="time"
              name="startTime"
              aria-label="Away from"
              value={draft.startTime}
              onChange={change}
              className={`${inputClass} w-auto`}
            />
            <span className="text-sm text-muted-foreground">to</span>
            <input
              type="time"
              name="endTime"
              aria-label="Away until"
              value={draft.endTime}
              onChange={change}
              className={`${inputClass} w-auto`}
            />
          </div>
        )}

        <input
          name="reason"
          value={draft.reason}
          onChange={change}
          placeholder="Reason (optional, for your own reference)"
          maxLength={120}
          className={`${inputClass} mt-4`}
        />

        {/* what this period would cost, before it is committed to */}
        {valid && (
          <div className="mt-4">
            {conflicts.isLoading && (
              <p className="text-sm text-muted-foreground">Checking for clashes...</p>
            )}

            {!conflicts.isLoading && clashing.length === 0 && (
              <p className="text-sm text-muted-foreground">
                Nothing booked in this period.
              </p>
            )}

            {!conflicts.isLoading && clashing.length > 0 && (
              <div className="rounded-lg border border-border bg-muted/40 p-4">
                <p className="text-sm font-medium">
                  {counts?.confirmed ?? 0} confirmed and {counts?.pending ?? 0} awaiting you fall
                  in this period
                </p>
                <p className="mt-1 text-sm text-muted-foreground">
                  You can still save the time off. Anything you cancel here tells the patient.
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

        <Button className="mt-4 h-10 rounded-lg px-5" disabled={!valid} onClick={add}>
          Add to list
        </Button>
      </section>

      <section className="rounded-xl border border-border bg-card p-5">
        <h2 className="mb-4 font-medium">Your time off</h2>

        {periods.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            Nothing scheduled. Your normal week applies to every date.
          </p>
        ) : (
          <ul className="grid gap-2">
            {periods.map((period, index) => (
              <li
                key={index}
                className="flex items-center gap-3 rounded-lg border border-border px-3.5 py-2.5"
              >
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm">{describe(period)}</p>
                  {period.reason && (
                    <p className="truncate text-xs text-muted-foreground">{period.reason}</p>
                  )}
                </div>

                <Button
                  variant="ghost"
                  className="h-8 rounded-lg px-3 text-xs text-destructive"
                  onClick={() => remove(index)}
                >
                  Remove
                </Button>
              </li>
            ))}
          </ul>
        )}
      </section>

      <ErrorBanner message={saveError} className="mt-6" />

      <div className="mt-6 flex items-center gap-4">
        <Button className="h-11 rounded-lg px-6" disabled={saving} onClick={save}>
          {saving ? 'Saving...' : 'Save time off'}
        </Button>
        {saved && <p className="text-sm text-muted-foreground">Saved.</p>}
      </div>
    </div>
  );
};

export default TimeOffSection;
