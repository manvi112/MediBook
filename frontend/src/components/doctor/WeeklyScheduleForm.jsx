import { useEffect, useState } from 'react';
import { Plus, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Select, SelectContent, SelectItem, SelectTrigger } from '@/components/ui/select';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import ErrorBanner from '@/components/common/ErrorBanner';
import * as doctorsApi from '@/api/doctors';
import { defaultWeeklyAvailability } from '@/utils/defaultSchedule';

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
const SLOT_LENGTHS = [10, 15, 20, 30, 45, 60];
const NEW_BLOCK = { startTime: '09:00', endTime: '17:00', slotDurationMinutes: 30 };

const timeInput =
  'h-10 rounded-lg border border-input bg-background px-3 text-sm outline-none ' +
  'transition-colors focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/40';

const byStart = (a, b) => a.startTime.localeCompare(b.startTime);
const sameBlocks = (a, b) =>
  a.length === b.length &&
  a.every((x, i) => x.startTime === b[i].startTime && x.endTime === b[i].endTime &&
    Number(x.slotDurationMinutes) === Number(b[i].slotDurationMinutes));

/**
 * Turns the stored list of shifts ({ day, startTime, endTime, slotDurationMinutes })
 * into the form's two shapes, and picks which one to open in:
 *   - "same hours every day": the working days plus ONE list of blocks, used
 *     when every working day has exactly the same blocks (or nothing is set yet)
 *   - "per day": a separate list of blocks for each day
 */
const fromShifts = (shifts) => {
  const perDay = Object.fromEntries(DAYS.map(day => [day, []]));
  for (const { day, startTime, endTime, slotDurationMinutes } of shifts) {
    perDay[day]?.push({ startTime, endTime, slotDurationMinutes });
  }
  for (const day of DAYS) perDay[day].sort(byStart);

  const working = DAYS.filter(day => perDay[day].length > 0);
  if (working.length === 0) {
    return { sameHours: true, days: DAYS.slice(0, 6), blocks: [{ ...NEW_BLOCK }], perDay };
  }

  const first = perDay[working[0]];
  const allAlike = working.every(day => sameBlocks(perDay[day], first));
  return { sameHours: allAlike, days: working, blocks: first.map(b => ({ ...b })), perDay };
};

/**
 * The weekly schedule as a form.
 *
 * By default "Same hours every day" is ticked: pick the working days, then
 * give one set of hours (start, end, slot length) that applies to all of them.
 * The plus adds another set (a morning and an evening, say); the cross removes one.
 * Unticking it shows each day on its own row, so Monday can differ from
 * Saturday. Saving turns either shape back into the list the server stores.
 */
const WeeklyScheduleForm = ({ profile, onSaved }) => {
  const [sameHours, setSameHours] = useState(true);
  const [days, setDays] = useState([]);
  const [blocks, setBlocks] = useState([]);
  const [perDay, setPerDay] = useState({});
  const [saveError, setSaveError] = useState('');
  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);

  const load = (shifts) => {
    const state = fromShifts(shifts);
    setSameHours(state.sameHours);
    setDays(state.days);
    setBlocks(state.blocks);
    setPerDay(state.perDay);
  };

  // Reloads only when the SAVED schedule changes, not on every profile refresh:
  // saving time off also refreshes the profile, and that must not wipe edits
  // made here but not saved yet.
  // (null until the profile arrives, so an empty schedule still loads once)
  const savedSchedule = profile ? JSON.stringify(profile.weeklyAvailability ?? []) : null;
  useEffect(() => {
    if (savedSchedule !== null) load(JSON.parse(savedSchedule));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [savedSchedule]);

  const touched = () => {
    setSaved(false);
    setSaveError('');
  };

  // ---- switching between the two shapes, without losing what was entered ----
  const changeSameHours = (checked) => {
    if (checked) {
      // every working day takes the hours of the first one
      const working = DAYS.filter(day => (perDay[day] ?? []).length > 0);
      setDays(working.length ? working : DAYS.slice(0, 6));
      setBlocks(working.length ? perDay[working[0]].map(b => ({ ...b })) : [{ ...NEW_BLOCK }]);
    } else {
      // each selected day starts with a copy of the shared hours
      setPerDay(Object.fromEntries(
        DAYS.map(day => [day, days.includes(day) ? blocks.map(b => ({ ...b })) : []]),
      ));
    }
    setSameHours(checked);
    touched();
  };

  // ---- editing a list of blocks (the shared one, or one day's) ----
  const editList = (list, index, field, value) =>
    list.map((block, i) => (i === index ? { ...block, [field]: value } : block));

  const updateBlocks = (day, change) => {
    if (day) setPerDay(current => ({ ...current, [day]: change(current[day] ?? []) }));
    else setBlocks(change);
    touched();
  };

  // ---- turning the form back into what the server stores ----
  const toShifts = () =>
    sameHours
      ? DAYS.filter(day => days.includes(day)).flatMap(day => blocks.map(b => ({ day, ...b })))
      : DAYS.flatMap(day => (perDay[day] ?? []).map(b => ({ day, ...b })));

  const problem = (shifts) => {
    for (const day of DAYS) {
      const list = shifts.filter(s => s.day === day).sort(byStart);
      const label = sameHours ? 'Your hours' : day;
      for (const block of list) {
        if (block.startTime >= block.endTime) return `${label}: each time slot must end after it starts.`;
      }
      for (let i = 1; i < list.length; i += 1) {
        if (list[i].startTime < list[i - 1].endTime) return `${label}: two time slots overlap.`;
      }
    }
    return '';
  };

  const save = async () => {
    const shifts = toShifts();
    const issue = problem(shifts);
    if (issue) return setSaveError(issue);

    setSaving(true);
    touched();
    try {
      await doctorsApi.updateAvailability(
        shifts.map(s => ({ ...s, slotDurationMinutes: Number(s.slotDurationMinutes) })),
      );
      await onSaved?.();
      setSaved(true);
    } catch (err) {
      setSaveError(err.message);
    } finally {
      setSaving(false);
    }
  };

  // One "from – to, slots of" row, with its cross. A plain function called
  // inline, not a component: a component defined inside this one would be a
  // new type on every render, so React would rebuild the inputs on each
  // keystroke and the time field would lose focus while typing.
  const blockRow = (block, index, day) => {
    const name = `${day ?? 'Every day'}, time slot ${index + 1}`;
    const lengths = SLOT_LENGTHS.includes(Number(block.slotDurationMinutes))
      ? SLOT_LENGTHS
      : [...SLOT_LENGTHS, Number(block.slotDurationMinutes)].sort((a, b) => a - b);

    return (
      <div key={index} className="flex flex-wrap items-center gap-2">
        <input
          type="time"
          aria-label={`${name} start`}
          value={block.startTime}
          onChange={e => updateBlocks(day, list => editList(list, index, 'startTime', e.target.value))}
          className={timeInput}
        />
        <span className="text-sm text-muted-foreground">to</span>
        <input
          type="time"
          aria-label={`${name} end`}
          value={block.endTime}
          onChange={e => updateBlocks(day, list => editList(list, index, 'endTime', e.target.value))}
          className={timeInput}
        />

        <Select
          value={String(block.slotDurationMinutes)}
          onValueChange={value => updateBlocks(day, list => editList(list, index, 'slotDurationMinutes', Number(value)))}
        >
          {/* text written out, as in Pagination: SelectValue would show "30" */}
          <SelectTrigger aria-label={`${name} slot length`} className="w-32 rounded-lg data-[size=default]:h-10">
            {block.slotDurationMinutes} min slots
          </SelectTrigger>
          <SelectContent>
            {lengths.map(length => (
              <SelectItem key={length} value={String(length)}>{length} min slots</SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Button
          variant="ghost"
          size="icon"
          aria-label={`Remove ${name}`}
          className="text-muted-foreground hover:text-destructive"
          onClick={() => updateBlocks(day, list => list.filter((_, i) => i !== index))}
        >
          <X aria-hidden="true" />
        </Button>
      </div>
    );
  };

  const addButton = (label, day) => (
    <Button
      variant="outline"
      size="icon"
      aria-label={label}
      className="rounded-lg"
      onClick={() => updateBlocks(day, list => [...list, { ...NEW_BLOCK }])}
    >
      <Plus aria-hidden="true" />
    </Button>
  );

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold tracking-[-0.01em]">Weekly schedule</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            The hours you consult every week. A gap between two time slots is a break.
          </p>
        </div>
        {/* fills in Monday to Saturday, 9-1 and 3-7, as a starting point */}
        <Button
          variant="outline"
          className="h-9 rounded-lg px-4 text-sm"
          onClick={() => { load(defaultWeeklyAvailability()); touched(); }}
        >
          Use standard hours
        </Button>
      </div>

      <section className="rounded-xl border border-border bg-card p-5">
        <label htmlFor="same-hours" className="flex items-center gap-2.5 text-sm font-medium">
          <Checkbox
            id="same-hours"
            // the theme's input border is nearly white, so an unticked box vanished
            className="border-muted-foreground/50"
            checked={sameHours}
            onCheckedChange={changeSameHours}
          />
          Same hours every day
        </label>

        {sameHours ? (
          <div className="mt-5 grid gap-5">
            <div>
              <p className="mb-2 text-sm font-medium">Working days</p>
              <ToggleGroup
                multiple
                variant="outline"
                value={days}
                onValueChange={value => { setDays(value); touched(); }}
                className="flex-wrap"
              >
                {DAYS.map(day => (
                  <ToggleGroupItem
                    key={day}
                    value={day}
                    aria-label={day}
                    className="px-3 aria-pressed:bg-primary aria-pressed:text-primary-foreground aria-pressed:hover:bg-primary/90 aria-pressed:hover:text-primary-foreground"
                  >
                    {day.slice(0, 3)}
                  </ToggleGroupItem>
                ))}
              </ToggleGroup>
            </div>

            <div>
              <p className="mb-2 text-sm font-medium">Hours</p>
              <div className="grid gap-2">
                {blocks.map((block, index) => blockRow(block, index))}
                <div>{addButton('Add another time slot')}</div>
              </div>
            </div>
          </div>
        ) : (
          // one row per day; a day with no time slots is a day off
          <ul className="mt-5 grid divide-y divide-border">
            {DAYS.map(day => (
              <li key={day} className="grid gap-2 py-3 first:pt-0 last:pb-0 sm:grid-cols-[7rem_1fr] sm:items-start">
                <p className="pt-2 text-sm font-medium">{day}</p>
                <div className="grid gap-2">
                  {(perDay[day] ?? []).length === 0 && (
                    <p className="text-sm text-muted-foreground">Not working</p>
                  )}
                  {(perDay[day] ?? []).map((block, index) => blockRow(block, index, day))}
                  <div>{addButton(`Add a time slot on ${day}`, day)}</div>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <ErrorBanner message={saveError} className="mt-6" />

      <div className="mt-6 flex items-center gap-4">
        <Button className="h-11 rounded-lg px-6" disabled={saving} onClick={save}>
          {saving ? 'Saving...' : 'Save schedule'}
        </Button>
        {saved && <p className="text-sm text-muted-foreground">Saved.</p>}
      </div>
    </div>
  );
};

export default WeeklyScheduleForm;
