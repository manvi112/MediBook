import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { CalendarDays, History, Hourglass } from 'lucide-react';
import { Button } from '@/components/ui/button';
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
import Pagination from '@/components/common/Pagination';
import StatusBadge from '@/components/common/StatusBadge';
import PaymentStatus from '@/components/common/PaymentStatus';
import { usePayAppointment } from '@/hooks/usePayAppointment';
import { RowListSkeleton } from '@/components/common/ListSkeletons';
import * as appointmentsApi from '@/api/appointments';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { queryKeys } from '@/lib/queryKeys';
import { patientAppointmentsQuery } from '@/lib/queries';
import { cancelDescription, canPatientCancel, canPayNow } from '@/lib/appointmentRules';
import { formatDate, formatDateShort, formatTime, isUpcoming, relativeDay } from '@/utils/date';
import { useToast } from '@/context/useToast';

const StatTile = ({ icon: Icon, value, label, loading }) => (
  <div className="flex items-center gap-4 rounded-[14px] border border-border bg-card p-4">
    <span className="flex size-11 shrink-0 items-center justify-center rounded-[10px] bg-primary/10">
      <Icon className="size-5 text-primary" aria-hidden="true" />
    </span>

    <div className="min-w-0">
      {/* a dash while loading, because 0 is itself a real answer */}
      <p className="text-xl font-semibold leading-tight">{loading ? '—' : value}</p>
      <p className="truncate text-sm text-muted-foreground">{label}</p>
    </div>
  </div>
);

const MyAppointments = () => {
  const toast = useToast();
  const queryClient = useQueryClient();

  const { data, isLoading: loading, error } = useQuery(patientAppointmentsQuery);

  const [cancellingId, setCancellingId] = useState(null);
  const [cancelError, setCancelError] = useState('');
  const [pastPage, setPastPage] = useState(1);
  const [pastPerPage, setPastPerPage] = useState(10);

  const { pay, payingId, payError } = usePayAppointment();

  const location = useLocation();
  const [notice, setNotice] = useState(location.state?.notice ?? null);

  const payFor = async (appointment) => {
    setNotice(null);
    const outcome = await pay(appointment._id, {
      description: `Consultation with ${appointment.doctor?.name ?? 'your doctor'}`,
    });
    if (outcome === 'paid') {
      setNotice({
        tone: 'info',
        text: appointment.status === 'completed' ? 'Paid. Thank you.' : 'Paid. Your appointment is confirmed.',
      });
    }
  };

  const holdUntil = (appointment) =>
    new Date(appointment.holdExpiresAt).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' });

  const appointments = data?.appointments ?? [];
  const upcoming = appointments
    .filter(isUpcoming)
    .sort((a, b) => a.date.localeCompare(b.date) || a.startTime.localeCompare(b.startTime));

  // newest first: the most recent visit is the one worth seeing at the top
  const past = appointments
    .filter(a => !isUpcoming(a))
    .sort((a, b) => b.date.localeCompare(a.date) || b.startTime.localeCompare(a.startTime));

  // pending means the doctor has not accepted it yet, which is the one thing
  // here a patient may still need to chase
  const awaiting = upcoming.filter(a => a.status === 'pending').length;


  const pastTotalPages = Math.max(1, Math.ceil(past.length / pastPerPage));
  const currentPastPage = Math.min(pastPage, pastTotalPages);
  const pastRows = past.slice(
    (currentPastPage - 1) * pastPerPage,
    currentPastPage * pastPerPage,
  );

  const cancel = async (id) => {
    setCancellingId(id);
    setCancelError('');

    try {

      await appointmentsApi.updateStatus(id, 'cancelled');
      await queryClient.invalidateQueries({ queryKey: queryKeys.appointments.all });
      toast.success('Appointment cancelled');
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
              : undefined
        }
      />

      <div className="mb-6 grid gap-4 sm:grid-cols-3">
        <StatTile
          icon={CalendarDays}
          value={upcoming.length}
          label={upcoming.length === 1 ? 'Upcoming appointment' : 'Upcoming appointments'}
          loading={loading}
        />
        <StatTile
          icon={Hourglass}
          value={awaiting}
          label="Awaiting confirmation"
          loading={loading}
        />
        <StatTile icon={History} value={past.length} label="Past appointments" loading={loading} />
      </div>

      <ErrorBanner message={!loading ? error?.message : ''} />
      <ErrorBanner message={cancelError} className="mb-4" />
      <ErrorBanner message={payError} className="mb-4" />
      {notice?.tone === 'error' && <ErrorBanner message={notice.text} className="mb-4" />}
      {notice?.tone === 'info' && (
        <p role="status" className="mb-4 rounded-xl border border-primary/40 bg-primary/10 px-5 py-4 text-sm">
          {notice.text}
        </p>
      )}

      {loading && (
        <div className="grid gap-10">
          <section>
            <h2 className="mb-4 text-sm font-medium text-muted-foreground">Upcoming</h2>
            <RowListSkeleton count={2} />
          </section>
          <section>
            <h2 className="mb-4 text-sm font-medium text-muted-foreground">Past</h2>
            <RowListSkeleton count={3} />
          </section>
        </div>
      )}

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
              <div className="grid gap-4">
                {upcoming.map((appointment, index) => (
                  <AppointmentCard
                    key={appointment._id}
                    appointment={appointment}
                    viewer="patient"
                    highlight={index === 0}
                    actions={
                      appointment.status === 'awaiting_payment' ? (
                        <div className="flex flex-col items-end gap-1.5">
                          {canPayNow(appointment) && (
                            <Button
                              className="h-9 rounded-lg px-4"
                              disabled={payingId === appointment._id}
                              onClick={() => payFor(appointment)}
                            >
                              {payingId === appointment._id ? 'Opening...' : 'Pay now'}
                            </Button>
                          )}
                          <p className="text-right text-xs text-muted-foreground">
                            Held until {holdUntil(appointment)}
                          </p>
                          <ConfirmButton
                            label="Cancel"
                            confirmLabel="Yes, cancel"
                            pendingLabel="Cancelling..."
                            title="Cancel this booking?"
                            description="Nothing has been paid, and the slot goes back up for anyone else to book."
                            pending={cancellingId === appointment._id}
                            onConfirm={() => cancel(appointment._id)}
                          />
                        </div>
                      ) : canPatientCancel(appointment) ? (
                      <ConfirmButton
                        label="Cancel"
                        confirmLabel="Yes, cancel"
                        pendingLabel="Cancelling..."
                        title="Cancel this appointment?"
                        description={cancelDescription(appointment, 'patient')}
                        pending={cancellingId === appointment._id}
                        onConfirm={() => cancel(appointment._id)}
                      />
                      ) : (
                        <p className="max-w-32 text-right text-xs text-muted-foreground">
                          Call the clinic to cancel
                        </p>
                      )
                    }
                  />
                ))}
              </div>
            )}
          </section>

          <section>
            <h2 className="mb-4 text-sm font-medium text-muted-foreground">Past</h2>

            {past.length === 0 ? (
              <p className="rounded-[14px] border border-dashed border-border bg-card px-5 py-10 text-center text-sm text-muted-foreground">
                Appointments you have already had will be listed here.
              </p>
            ) : (
              <div className="overflow-x-auto rounded-[14px] border border-border bg-card">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="w-28">Date</TableHead>
                      <TableHead>Doctor</TableHead>
                      <TableHead className="hidden sm:table-cell">Specialization</TableHead>
                      <TableHead className="w-28">Time</TableHead>
                      <TableHead className="hidden w-20 text-right md:table-cell">Fee</TableHead>
                      <TableHead className="w-28 text-right">Status</TableHead>
                      <TableHead className="w-32 text-right">Payment</TableHead>
                    </TableRow>
                  </TableHeader>

                  <TableBody>
                    {pastRows.map(appointment => (
                      <TableRow key={appointment._id}>
                        <TableCell className="font-medium">
                          {formatDateShort(appointment.date)}
                        </TableCell>

                        <TableCell className="max-w-[12rem] truncate">
                          {appointment.doctor?.name ?? 'Doctor'}
                        </TableCell>

                        <TableCell className="hidden text-muted-foreground sm:table-cell">
                          {appointment.doctorSnapshot?.specialization ?? '—'}
                        </TableCell>

                        <TableCell className="text-muted-foreground">
                          {formatTime(appointment.startTime)}
                        </TableCell>

                        <TableCell className="hidden text-right text-muted-foreground md:table-cell">
                          {typeof appointment.doctorSnapshot?.consultationFee === 'number'
                            ? `₹${appointment.doctorSnapshot.consultationFee}`
                            : '—'}
                        </TableCell>

                        <TableCell className="text-right">
                          <StatusBadge status={appointment.status} />
                        </TableCell>

                        {/* a finished, unpaid visit can be paid from here */}
                        <TableCell className="text-right">
                          {canPayNow(appointment) ? (
                            <Button
                              size="sm"
                              className="rounded-lg"
                              disabled={payingId === appointment._id}
                              onClick={() => payFor(appointment)}
                            >
                              {payingId === appointment._id ? 'Opening...' : `Pay ₹${appointment.doctorSnapshot.consultationFee}`}
                            </Button>
                          ) : (
                            <PaymentStatus appointment={appointment} />
                          )}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}

            {/* renders nothing while everything fits on one page */}
            <Pagination
              pagination={{
                page: currentPastPage,
                totalPages: pastTotalPages,
                total: past.length,
              }}
              onChange={setPastPage}
              pageSize={pastPerPage}
              onPageSizeChange={(size) => {
                setPastPerPage(size);
                setPastPage(1);
              }}
            />
          </section>
        </div>
      )}
    </div>
  );
};

export default MyAppointments;
