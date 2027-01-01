import { useEffect, useState } from 'react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import LabeledSwitch from '@/components/common/LabeledSwitch';
import ErrorBanner from '@/components/common/ErrorBanner';
import PageHeader from '@/components/common/PageHeader';
import Spinner from '@/components/common/Spinner';
import * as doctorsApi from '@/api/doctors';
import TimeOffSection from '@/components/doctor/TimeOffSection';
import WeeklyScheduleForm from '@/components/doctor/WeeklyScheduleForm';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { queryKeys } from '@/lib/queryKeys';
import { myDoctorProfileQuery } from '@/lib/queries';

/**
 * Availability: the "accepting new appointments" switch at the top, then two
 * tabs. The weekly schedule and time off each live in their own component
 * (WeeklyScheduleForm, TimeOffSection) with their own saving, so this page only
 * loads the profile and holds the switch.
 */
const Availability = () => {
  const queryClient = useQueryClient();
  const { data, isLoading: loading, error } = useQuery(myDoctorProfileQuery);

  const refreshProfile = () =>
    queryClient.invalidateQueries({ queryKey: queryKeys.doctors.all });

  const [isOnline, setIsOnline] = useState(true);
  const [switchError, setSwitchError] = useState('');

  const profile = data?.profile;

  useEffect(() => {
    if (profile) setIsOnline(profile.isOnline !== false);
  }, [profile]);

  // saves the moment it is flipped; flips back if saving fails
  const toggleOnline = async () => {
    const next = !isOnline;
    setIsOnline(next);
    setSwitchError('');

    try {
      await doctorsApi.updateMyProfile({ isOnline: next });
      await refreshProfile();
    } catch (err) {
      setIsOnline(!next);
      setSwitchError(err.message);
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
        subtitle="Set the hours you consult in."
      />

      {/* first on the page: it overrides everything below it */}
      <section className="mb-6 flex items-center justify-between gap-4 rounded-xl border border-border bg-card p-5">
        <div>
          <p id="accepting-label" className="font-medium">Accepting new appointments</p>
          {/* says what is true right now, so it changes with the switch */}
          <p className="mt-0.5 text-sm text-muted-foreground">
            {isOnline
              ? 'Patients can currently book your available slots.'
              : 'Patients cannot book your available slots.'}
          </p>
        </div>

        <LabeledSwitch
          aria-labelledby="accepting-label"
          checked={isOnline}
          onCheckedChange={() => toggleOnline()}
        />
      </section>

      <ErrorBanner message={switchError} className="mb-6" />

      {/* Two tabs, because they are two separate jobs: the weekly schedule is set
          once and rarely touched, time off is added every few weeks. The "line"
          style is the plain underlined tab. keepMounted keeps a tab's unsaved
          edits when switching to the other one. */}
      <Tabs defaultValue="schedule">
        <TabsList variant="line" className="mb-4">
          <TabsTrigger value="schedule">Weekly schedule</TabsTrigger>
          <TabsTrigger value="time-off">Time off</TabsTrigger>
        </TabsList>

        <TabsContent value="schedule" keepMounted>
          <WeeklyScheduleForm profile={profile} onSaved={refreshProfile} />
        </TabsContent>

        <TabsContent value="time-off" keepMounted>
          <TimeOffSection profile={profile} onSaved={refreshProfile} />
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default Availability;
