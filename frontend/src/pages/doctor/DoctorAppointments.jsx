import { useState } from 'react';
import { Button } from '@/components/ui/button';
import AppointmentCard from '@/components/common/AppointmentCard';
import AppointmentRow from '@/components/common/AppointmentRow';
import ConfirmButton from '@/components/common/ConfirmButton';
import EmptyState from '@/components/common/EmptyState';
import ErrorBanner from '@/components/common/ErrorBanner';
import PageHeader from '@/components/common/PageHeader';
import { CardGridSkeleton, RowListSkeleton } from '@/components/common/ListSkeletons';
import * as appointmentsApi from '@/api/appointments';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { queryKeys } from '@/lib/queryKeys';
import { doctorAppointmentsQuery } from '@/lib/queries';

const byDate = (a, b) =>
  a.date.localeCompare(b.date) || a.startTime.localeCompare(b.startTime);

const DoctorAppointments = () => {
  const queryClient = useQueryClient();

  const { data, isLoading: loading, error } = useQuery(doctorAppointmentsQuery);

  const [busyId, setBusyId] = useState(null);
  const [actionError, setActionError] = useState('');

  const appointments = data?.appointments ?? [];
  const pending = appointments.filter(a => a.status === 'pending').sort(byDate);
  const confirmed = appointments.filter(a => a.status === 'confirmed').sort(byDate);
  const settled = appointments.filter(a => ['completed', 'cancelled'].includes(a.status));

  const setStatus = async (id, status) => {
    setBusyId(id);
    setActionError('');

    try {
      await appointmentsApi.updateStatus(id, status);
      await queryClient.invalidateQueries({ queryKey: queryKeys.appointments.all });
      queryClient.invalidateQueries({ queryKey: queryKeys.notifications.all });
    } catch (err) {
      setActionError(err.message);
    } finally {
      setBusyId(null);
    }
  };

  const actionsFor = (appointment) => {
    const busy = busyId === appointment._id;

    if (appointment.status === 'pending') {
      return (
        <div className="flex items-center gap-1.5">
          <Button
            className="h-8 rounded-lg px-3 text-xs"
            disabled={busy}
            onClick={() => setStatus(appointment._id, 'confirmed')}
          >
            {busy ? 'Working...' : 'Confirm'}
          </Button>
          <ConfirmButton
            label="Decline"
            confirmLabel="Yes, decline"
            title="Decline this appointment?"
            description="The patient is notified and the slot is freed for someone else."
            pending={busy}
            onConfirm={() => setStatus(appointment._id, 'cancelled')}
          />
        </div>
      );
    }

    return (
      <div className="flex items-center gap-1.5">
        <Button
          variant="outline"
          className="h-8 rounded-lg px-3 text-xs"
          disabled={busy}
          onClick={() => setStatus(appointment._id, 'completed')}
        >
          {busy ? 'Working...' : 'Mark done'}
        </Button>
        <ConfirmButton
          label="Cancel"
          confirmLabel="Yes, cancel"
          title="Cancel this appointment?"
          description="The patient is notified and the slot is freed for someone else."
          pending={busy}
          onConfirm={() => setStatus(appointment._id, 'cancelled')}
        />
      </div>
    );
  };

  return (
    <div>
      <PageHeader
        title="Appointments"
        subtitle={
          loading
            ? 'Loading...'
            : pending.length > 0
              ? `${pending.length} request${pending.length === 1 ? '' : 's'} waiting on you`
              : 'Nothing waiting on you.'
        }
      />

      {loading && (
        <div className="grid gap-10">
          <section>
            <h2 className="mb-4 text-sm font-medium text-muted-foreground">Confirmed</h2>
            <CardGridSkeleton count={2} />
          </section>
          <section>
            <h2 className="mb-4 text-sm font-medium text-muted-foreground">Done</h2>
            <RowListSkeleton count={3} />
          </section>
        </div>
      )}

      <ErrorBanner message={!loading ? error?.message : ''} />
      <ErrorBanner message={actionError} className="mb-4" />

      {!loading && !error && (
        <div className="grid gap-10">
          {pending.length > 0 && (
            <section>
              <h2 className="mb-4 text-sm font-medium text-muted-foreground">
                Needs your response
              </h2>
              <div className="grid gap-4 sm:grid-cols-2">
                {pending.map(appointment => (
                  <AppointmentCard
                    key={appointment._id}
                    appointment={appointment}
                    viewer="doctor"
                    highlight
                    actions={actionsFor(appointment)}
                  />
                ))}
              </div>
            </section>
          )}

          <section>
            <h2 className="mb-4 text-sm font-medium text-muted-foreground">Confirmed</h2>

            {confirmed.length === 0 ? (
              <EmptyState
                title="No confirmed appointments"
                body={
                  pending.length > 0
                    ? 'Confirm a request above and it will appear here.'
                    : 'Patients can book you once your availability is set.'
                }
              />
            ) : (
              <div className="grid gap-4 sm:grid-cols-2">
                {confirmed.map(appointment => (
                  <AppointmentCard
                    key={appointment._id}
                    appointment={appointment}
                    viewer="doctor"
                    actions={actionsFor(appointment)}
                  />
                ))}
              </div>
            )}
          </section>

          {settled.length > 0 && (
            <section>
              <h2 className="mb-4 text-sm font-medium text-muted-foreground">Done</h2>
              <div className="grid gap-2">
                {settled.map(appointment => (
                  <AppointmentRow key={appointment._id} appointment={appointment} viewer="doctor" />
                ))}
              </div>
            </section>
          )}
        </div>
      )}
    </div>
  );
};

export default DoctorAppointments;
