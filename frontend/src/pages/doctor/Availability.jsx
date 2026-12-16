import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import ErrorBanner from '@/components/common/ErrorBanner';
import PageHeader from '@/components/common/PageHeader';
import Spinner from '@/components/common/Spinner';
import * as doctorsApi from '@/api/doctors';
import TimeOffSection from '@/components/doctor/TimeOffSection';
import { defaultWeeklyAvailability } from '@/utils/defaultSchedule';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { queryKeys } from '@/lib/queryKeys';
import { myDoctorProfileQuery } from '@/lib/queries';

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

const NEW_SHIFT = { startTime: '09:00', endTime: '13:00', slotDurationMinutes: 30 };

const timeInput =
  'h-10 rounded-lg border border-input bg-background px-3 text-sm outline-none ' +
  'transition-colors focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/40';

const Availability = () => {
  const queryClient = useQueryClient();

  const { data, isLoading: loading, error } = useQuery(myDoctorProfileQuery);

  const refreshProfile = () =>
    queryClient.invalidateQueries({ queryKey: queryKeys.doctors.all });

  const [shifts, setShifts] = useState([]);
  const [isOnline, setIsOnline] = useState(true);
  const [saveError, setSaveError] = useState('');
  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);

  const profile = data?.profile;

  useEffect(() => {
    if (!profile) return;
    setShifts(profile.weeklyAvailability ?? []);
    setIsOnline(profile.isOnline !== false);
  }, [profile]);

  const shiftsFor = (day) =>
    shifts
      .map((shift, index) => ({ shift, index }))
      .filter(entry => entry.shift.day === day);

  const addShift = (day) => {
    setShifts(current => [...current, { day, ...NEW_SHIFT }]);
    setSaved(false);
  };

  const copyToAllDays = (day) => {
    const source = shiftsFor(day).map(entry => entry.shift);
    if (source.length === 0) return;

    setShifts(current => {
      const daysInUse = new Set(current.map(shift => shift.day));
      daysInUse.add(day);

      return [...daysInUse].flatMap(target =>
        source.map(shift => ({ ...shift, day: target })),
      );
    });
    setSaved(false);
  };

  const useStandardHours = () => {
    setShifts(defaultWeeklyAvailability());
    setSaved(false);
  };

  const editShift = (index, field, value) => {
    setShifts(current =>
      current.map((shift, i) => (i === index ? { ...shift, [field]: value } : shift)),
    );
    setSaved(false);
  };

  const removeShift = (index) => {
    setShifts(current => current.filter((_, i) => i !== index));
    setSaved(false);
  };

  const localProblem = () => {
    for (const shift of shifts) {
      if (shift.startTime >= shift.endTime) {
        return `${shift.day}: a block must end after it starts.`;
      }
      if (!(Number(shift.slotDurationMinutes) >= 5)) {
        return `${shift.day}: slots must be at least 5 minutes.`;
      }
    }

    for (const day of DAYS) {
      const sorted = shiftsFor(day)
        .map(entry => entry.shift)
        .sort((a, b) => a.startTime.localeCompare(b.startTime));
      for (let i = 1; i < sorted.length; i += 1) {
        if (sorted[i].startTime < sorted[i - 1].endTime) {
          return `${day}: two blocks overlap.`;
        }
      }
    }

    return '';
  };

  const save = async () => {
    const problem = localProblem();
    if (problem) {
      setSaveError(problem);
      return;
    }

    setSaving(true);
    setSaveError('');
    setSaved(false);

    try {
      await doctorsApi.updateAvailability(
        shifts.map(shift => ({ ...shift, slotDurationMinutes: Number(shift.slotDurationMinutes) })),
      );
      await refreshProfile();
      setSaved(true);
    } catch (err) {
      setSaveError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const toggleOnline = async () => {
    const next = !isOnline;
    setIsOnline(next);
    setSaveError('');

    try {
      await doctorsApi.updateMyProfile({ isOnline: next });
      await refreshProfile();
    } catch (err) {
      setIsOnline(!next); 
      setSaveError(err.message);
    }
  };

  if (loading) {
    return (
      <div className="py-20">
        <Spinner label="Loading your schedule" />
      </div>
    );
  }

  if (error) return <ErrorBanner message={error.message} />;

  return (
    <div className="max-w-4xl">
      <PageHeader
        title="Availability"
        subtitle="Set the blocks you consult in. Patients see the slots these produce."
        action={
          <Button variant="outline" className="h-9 rounded-lg px-4 text-sm" onClick={useStandardHours}>
            Use standard hours
          </Button>
        }
      />

      <section className="mb-6 flex items-center justify-between gap-4 rounded-xl border border-border bg-card p-5">
        <div>
          <p className="font-medium">Accepting bookings</p>
          <p className="mt-0.5 text-sm text-muted-foreground">
            Turn this off and your slots stop appearing, without losing your schedule.
          </p>
        </div>

        <button
          type="button"
          role="switch"
          aria-checked={isOnline}
          aria-label="Accepting bookings"
          onClick={toggleOnline}
          className={`relative h-6 w-11 shrink-0 rounded-full transition-colors ${
            isOnline ? 'bg-primary' : 'bg-muted'
          }`}
        >
          <span
            className={`absolute top-0.5 size-5 rounded-full bg-background transition-all ${
              isOnline ? 'left-[1.375rem]' : 'left-0.5'
            }`}
          />
        </button>
      </section>

      <div className="mb-4">
        <h2 className="text-lg font-semibold tracking-[-0.01em]">Weekly schedule</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          The pattern that applies to every week. A gap between two blocks is a break.
        </p>
      </div>

      <div className="grid gap-3">
        {DAYS.map(day => {
          const dayShifts = shiftsFor(day);

          return (
            <section key={day} className="rounded-xl border border-border bg-card p-5">
              <div className="flex items-center justify-between gap-4">
                <h2 className="font-medium">{day}</h2>

                <div className="flex items-center gap-1">
                  {dayShifts.length > 0 && (
                    <Button
                      variant="ghost"
                      className="h-8 rounded-lg px-3 text-xs"
                      onClick={() => copyToAllDays(day)}
                    >
                      Copy to all days
                    </Button>
                  )}
                  <Button
                    variant="ghost"
                    className="h-8 rounded-lg px-3 text-xs"
                    onClick={() => addShift(day)}
                  >
                    Add block
                  </Button>
                </div>
              </div>

              {dayShifts.length === 0 ? (
                <p className="mt-2 text-sm text-muted-foreground">Not consulting</p>
              ) : (
                <div className="mt-4 grid gap-3">
                  {dayShifts.map(({ shift, index }, position) => (
                    <div key={index} className="flex flex-wrap items-center gap-2">
                      <input
                        type="time"
                        aria-label={`${day} block ${position + 1} start`}
                        value={shift.startTime}
                        onChange={e => editShift(index, 'startTime', e.target.value)}
                        className={timeInput}
                      />
                      <span className="text-sm text-muted-foreground">to</span>
                      <input
                        type="time"
                        aria-label={`${day} block ${position + 1} end`}
                        value={shift.endTime}
                        onChange={e => editShift(index, 'endTime', e.target.value)}
                        className={timeInput}
                      />

                      <span className="ml-2 text-sm text-muted-foreground">slots of</span>
                      <input
                        type="number"
                        min="5"
                        max="240"
                        step="5"
                        aria-label={`${day} block ${position + 1} slot length`}
                        value={shift.slotDurationMinutes}
                        onChange={e => editShift(index, 'slotDurationMinutes', e.target.value)}
                        className={`${timeInput} w-20`}
                      />
                      <span className="text-sm text-muted-foreground">min</span>

                      <Button
                        variant="ghost"
                        className="ml-auto h-8 rounded-lg px-3 text-xs text-destructive"
                        onClick={() => removeShift(index)}
                      >
                        Remove
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </section>
          );
        })}
      </div>

      <ErrorBanner message={saveError} className="mt-6" />

      <div className="mt-6 flex items-center gap-4">
        <Button className="h-11 rounded-lg px-6" disabled={saving} onClick={save}>
          {saving ? 'Saving...' : 'Save schedule'}
        </Button>
        {saved && <p className="text-sm text-muted-foreground">Saved.</p>}
      </div>

      <div className="mt-12 border-t border-border pt-10">
        <TimeOffSection profile={profile} onSaved={refreshProfile} />
      </div>
    </div>
  );
};

export default Availability;
