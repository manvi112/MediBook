import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import AppointmentCard from '@/components/common/AppointmentCard';
import AppointmentRow from '@/components/common/AppointmentRow';
import ConfirmButton from '@/components/common/ConfirmButton';
import EmptyState from '@/components/common/EmptyState';
import ErrorBanner from '@/components/common/ErrorBanner';
import PageHeader from '@/components/common/PageHeader';
import { RowListSkeleton } from '@/components/common/ListSkeletons';
import * as appointmentsApi from '@/api/appointments';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { queryKeys } from '@/lib/queryKeys';
import { patientAppointmentsQuery } from '@/lib/queries';
import { formatDate, isUpcoming, relativeDay } from '@/utils/date';

const MyAppointments = () => {
  const queryClient = useQueryClient();

  const { data, isLoading: loading, error } = useQuery(patientAppointmentsQuery);

  const [cancellingId, setCancellingId] = useState(null);
  const [cancelError, setCancelError] = useState('');

  const appointments = data?.appointments ?? [];
  const upcoming = appointments
    .filter(isUpcoming)
    .sort((a, b) => a.date.localeCompare(b.date) || a.startTime.localeCompare(b.startTime));

  const past = appointments.filter(a => !isUpcoming(a));

  const cancel = async (id) => {
    setCancellingId(id);
    setCancelError('');

    try {

      await appointmentsApi.updateStatus(id, 'cancelled');
      await queryClient.invalidateQueries({ queryKey: queryKeys.appointments.all });
      queryClient.invalidateQueries({ queryKey: queryKeys.notifications.all });
    } catch (err) {
      setCancelError(err.message);
    } finally {
      setCancellingId(null);
    }
  };

  return (
    <div>
      <PageHeader
        title="My appointments"
        subtitle={
          loading
            ? 'Loading...'
            : upcoming.length > 0
              ? `Next: ${formatDate(upcoming[0].date)}, ${relativeDay(upcoming[0].date)}`
              : 'Nothing booked at the moment.'
        }
      />

      {loading && (
        <div className="grid gap-10">
          <section>
            <h2 className="mb-4 text-sm font-medium text-muted-foreground">Upcoming</h2>
            <RowListSkeleton count={1} />
          </section>
          <section>
            <h2 className="mb-4 text-sm font-medium text-muted-foreground">Past</h2>
            <RowListSkeleton count={3} />
          </section>
        </div>
      )}

      <ErrorBanner message={!loading ? error?.message : ''} />
      <ErrorBanner message={cancelError} className="mb-4" />

      {!loading && !error && (
        <div className="grid gap-10">
          <section>
            <h2 className="mb-4 text-sm font-medium text-muted-foreground">Upcoming</h2>

            {upcoming.length === 0 ? (
              <EmptyState
                title="No upcoming appointments"
                body="Find a doctor and pick a time that works for you."
                action={
                  <Button
                    nativeButton={false}
                    render={<Link to="/patient/doctors" />}
                    className="h-11 rounded-lg px-6"
                  >
                    Find a doctor
                  </Button>
                }
              />
            ) : (
              <div className="grid gap-4 sm:grid-cols-2">
                {upcoming.map((appointment, index) => (
                  <AppointmentCard
                    key={appointment._id}
                    appointment={appointment}
                    viewer="patient"
                    highlight={index === 0}
                    actions={
                      <ConfirmButton
                        label="Cancel"
                        confirmLabel="Yes, cancel"
                        pendingLabel="Cancelling..."
                        pending={cancellingId === appointment._id}
                        onConfirm={() => cancel(appointment._id)}
                      />
                    }
                  />
                ))}
              </div>
            )}
          </section>

          {past.length > 0 && (
            <section>
              <h2 className="mb-4 text-sm font-medium text-muted-foreground">Past</h2>
              <div className="grid gap-2">
                {past.map(appointment => (
                  <AppointmentRow key={appointment._id} appointment={appointment} viewer="patient" />
                ))}
              </div>
            </section>
          )}
        </div>
      )}
    </div>
  );
};

export default MyAppointments;
