import { useState } from 'react';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Card } from '@/components/ui/card';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import AppointmentCard from '@/components/common/AppointmentCard';
import ConfirmButton from '@/components/common/ConfirmButton';
import EmptyState from '@/components/common/EmptyState';
import ErrorBanner from '@/components/common/ErrorBanner';
import PageHeader from '@/components/common/PageHeader';
import StatusBadge from '@/components/common/StatusBadge';
import PaymentStatus from '@/components/common/PaymentStatus';
import * as paymentsApi from '@/api/payments';
import { CardGridSkeleton, RowListSkeleton } from '@/components/common/ListSkeletons';
import * as appointmentsApi from '@/api/appointments';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { queryKeys } from '@/lib/queryKeys';
import { doctorAppointmentsQuery } from '@/lib/queries';
import { cancelDescription, canMarkDone, canMarkPaidAtClinic } from '@/lib/appointmentRules';
import { formatDate, formatDateShort, formatTime, todayIso } from '@/utils/date';
import { useToast } from '@/context/useToast';

const byDate = (a, b) =>
  a.date.localeCompare(b.date) || a.startTime.localeCompare(b.startTime);

const dayOf = (appointment) => appointment.date.slice(0, 10);

const ScheduleRow = ({ appointment }) => {
  const name = appointment.patient?.name ?? 'Patient';

  return (
    <li className="flex items-center gap-3 rounded-[10px] bg-muted/40 px-3 py-2.5 sm:gap-4">
      <span className="shrink-0 whitespace-nowrap text-sm font-medium">
        {formatTime(appointment.startTime)} &ndash; {formatTime(appointment.endTime)}
      </span>

      <Avatar className="size-8 shrink-0">
        <AvatarFallback className="bg-accent text-xs font-semibold text-accent-foreground">
          {name.charAt(0).toUpperCase()}
        </AvatarFallback>
      </Avatar>

      <p className="min-w-0 flex-1 truncate text-sm font-medium">{name}</p>

      {appointment.status === 'pending' && <StatusBadge status="pending" />}
    </li>
  );
};

const DoctorAppointments = () => {
  const toast = useToast();
  const queryClient = useQueryClient();

  const { data, isLoading: loading, error } = useQuery(doctorAppointmentsQuery);

  const [busyId, setBusyId] = useState(null);
  const [actionError, setActionError] = useState('');

  const appointments = data?.appointments ?? [];
  const today = todayIso();

  const todaysSchedule = appointments
    .filter(a => dayOf(a) === today && ['pending', 'confirmed'].includes(a.status))
    .sort(byDate);

  const needsResponse = appointments.filter(a => a.status === 'pending').sort(byDate);

  const upcomingLater = appointments
    .filter(a => a.status === 'confirmed' && dayOf(a) > today)
    .sort(byDate);

  const past = appointments
    .filter(
      a =>
        ['completed', 'cancelled', 'expired'].includes(a.status) ||
        (a.status === 'confirmed' && dayOf(a) < today),
    )
    .sort((a, b) => byDate(b, a));

  const nothingAtAll =
    needsResponse.length === 0 &&
    todaysSchedule.length === 0 &&
    upcomingLater.length === 0 &&
    past.length === 0;

  const setStatus = async (id, status) => {
    setBusyId(id);
    setActionError('');

    try {
      await appointmentsApi.updateStatus(id, status);
      await queryClient.invalidateQueries({ queryKey: queryKeys.appointments.all });
      toast.success(
        { confirmed: 'Appointment confirmed', cancelled: 'Appointment cancelled', completed: 'Marked as done' }[status],
      );
      queryClient.invalidateQueries({ queryKey: queryKeys.notifications.all });
    } catch (err) {
      setActionError(err.message);
    } finally {
      setBusyId(null);
    }
  };

  // the patient paid at reception: record it so the app shows it as paid
  const markPaid = async (id) => {
    setBusyId(id);
    setActionError('');

    try {
      await paymentsApi.markPaidAtClinic(id);
      await queryClient.invalidateQueries({ queryKey: queryKeys.appointments.all });
      toast.success('Marked as paid');
    } catch (err) {
      setActionError(err.message);
    } finally {
      setBusyId(null);
    }
  };

  const markPaidButton = (appointment) =>
    canMarkPaidAtClinic(appointment) ? (
      <ConfirmButton
        label="Mark paid"
        confirmLabel="Yes, mark paid"
        pendingLabel="Working..."
        title="Mark this visit as paid?"
        description={`Only if the patient paid the ₹${appointment.doctorSnapshot?.consultationFee} fee at your clinic. They will no longer be asked to pay online.`}
        tone="positive"
        pending={busyId === appointment._id}
        onConfirm={() => markPaid(appointment._id)}
      />
    ) : null;

  const actionsFor = (appointment) => {
    const busy = busyId === appointment._id;

    if (appointment.status === 'pending') {
      return (
        <div className="flex items-center gap-1.5">
          <ConfirmButton
            label="Confirm"
            confirmLabel="Yes, confirm"
            pendingLabel="Working..."
            title="Confirm this appointment?"
            description="The patient is told the time is booked in with you."
            tone="positive"
            variant="default"
            pending={busy}
            onConfirm={() => setStatus(appointment._id, 'confirmed')}
          />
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
        {/* an appointment is not done until it has happened; before then the
            only thing left to offer is calling it off */}
        {markPaidButton(appointment)}
        {canMarkDone(appointment) && (
        <ConfirmButton
          label="Mark done"
          confirmLabel="Yes, mark done"
          pendingLabel="Working..."
          title="Mark this appointment as done?"
          description="It closes the appointment and moves it into your past list."
          tone="positive"
          pending={busy}
          onConfirm={() => setStatus(appointment._id, 'completed')}
        />
        )}
        <ConfirmButton
          label="Cancel"
          confirmLabel="Yes, cancel"
          title="Cancel this appointment?"
          description={cancelDescription(appointment, 'doctor')}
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
            : needsResponse.length > 0
              ? `${needsResponse.length} request${needsResponse.length === 1 ? '' : 's'} waiting on you`
              // nothing at all: the "No appointments yet" box already says it
              : nothingAtAll
                ? undefined
                : 'Nothing waiting on you.'
        }
      />

      <ErrorBanner message={!loading ? error?.message : ''} />
      <ErrorBanner message={actionError} className="mb-4" />

      {loading && (
        <div className="grid gap-10">
          <CardGridSkeleton count={2} />
          <RowListSkeleton count={4} />
        </div>
      )}

      {/* only sections that have something in them are shown; with nothing in
          any of them, one empty state stands in for the whole page */}
      {!loading && !error && nothingAtAll && (
        <EmptyState
          title="No appointments yet"
          body="When patients book with you, their requests and appointments show up here."
        />
      )}

      {!loading && !error && !nothingAtAll && (
        <div className="grid gap-10">
          {needsResponse.length > 0 && (
          <section>
            <h2 className="mb-4 text-sm font-medium text-muted-foreground">
              Needs your response
            </h2>

              <div className="grid gap-4">
                {needsResponse.map(appointment => (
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

          {todaysSchedule.length > 0 && (
          <section>
            <h2 className="mb-4 text-sm font-medium text-muted-foreground">
              Today&rsquo;s schedule
            </h2>

            <Card className="gap-0 rounded-[14px] p-5">
              <p className="mb-4 text-sm font-semibold">{formatDate(today)}</p>

                <ul className="grid gap-2">
                  {todaysSchedule.map(appointment => (
                    <ScheduleRow key={appointment._id} appointment={appointment} />
                  ))}
                </ul>
            </Card>
          </section>
          )}

          {upcomingLater.length > 0 && (
          <section>
            <h2 className="mb-4 text-sm font-medium text-muted-foreground">Upcoming</h2>

              <div className="grid gap-4">
                {upcomingLater.map(appointment => (
                  <AppointmentCard
                    key={appointment._id}
                    appointment={appointment}
                    viewer="doctor"
                    actions={actionsFor(appointment)}
                  />
                ))}
              </div>
          </section>
          )}

          {past.length > 0 && (
            <section>
              <h2 className="mb-4 text-sm font-medium text-muted-foreground">Past</h2>
              <div className="overflow-x-auto rounded-[14px] border border-border bg-card">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="w-28">Date</TableHead>
                      <TableHead>Patient</TableHead>
                      <TableHead className="w-28">Time</TableHead>
                      <TableHead className="hidden sm:table-cell">Phone</TableHead>
                      <TableHead className="w-36">Status</TableHead>
                      <TableHead className="w-44 text-right">{''}</TableHead>
                    </TableRow>
                  </TableHeader>

                  <TableBody>
                    {past.map(appointment => (
                      <TableRow key={appointment._id}>
                        <TableCell className="font-medium">
                          {formatDateShort(appointment.date)}
                        </TableCell>

                        <TableCell className="max-w-[14rem] truncate">
                          {appointment.patient?.name ?? 'Patient'}
                        </TableCell>

                        <TableCell className="text-muted-foreground">
                          {formatTime(appointment.startTime)}
                        </TableCell>

                        <TableCell className="hidden text-muted-foreground sm:table-cell">
                          {appointment.patient?.phone ?? '—'}
                        </TableCell>

                        <TableCell>
                          <div className="flex flex-col items-start gap-1">
                            <StatusBadge status={appointment.status} />
                            <PaymentStatus appointment={appointment} className="text-xs" />
                          </div>
                        </TableCell>

                        <TableCell className="text-right">
                          {appointment.status === 'confirmed' ? (
                            <div className="flex justify-end">{actionsFor(appointment)}</div>
                          ) : (
                            <div className="flex justify-end">{markPaidButton(appointment)}</div>
                          )}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </section>
          )}
        </div>
      )}
    </div>
  );
};

export default DoctorAppointments;
