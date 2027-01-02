import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import ConfirmButton from '@/components/common/ConfirmButton';
import EmptyState from '@/components/common/EmptyState';
import ErrorBanner from '@/components/common/ErrorBanner';
import PageHeader from '@/components/common/PageHeader';
import { RowListSkeleton } from '@/components/common/ListSkeletons';
import * as paymentsApi from '@/api/payments';
import { queryKeys } from '@/lib/queryKeys';
import { doctorRefundsQuery } from '@/lib/queries';
import { formatDateShort, formatTime } from '@/utils/date';
import { useToast } from '@/context/useToast';


const rupees = (paise) => `₹${(paise ?? 0) / 100}`;

const CANCELLED_BY = {
  patient: 'Patient',
  doctor: 'You',
  admin: 'Admin (account closed)',
  system: 'Paid after the slot was released',
};

const refundedOn = (value) =>
  new Date(value).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });

const refundOf = (appointment) => appointment.refund?.amount ?? appointment.payment?.amount;

const When = ({ appointment }) => (
  <>
    <span className="font-medium">{formatDateShort(appointment.date)}</span>
    <span className="block text-xs text-muted-foreground">{formatTime(appointment.startTime)}</span>
  </>
);

const DoctorRefunds = () => {
  const toast = useToast();
  const queryClient = useQueryClient();
  const { data, isLoading: loading, error } = useQuery(doctorRefundsQuery);

  const [busyId, setBusyId] = useState(null);
  const [actionError, setActionError] = useState('');

  const due = data?.due ?? [];
  const sent = data?.sent ?? [];

  const send = async (id) => {
    setBusyId(id);
    setActionError('');

    try {
      await paymentsApi.sendRefund(id);
      toast.success('Refund sent');
    } catch (err) {
      setActionError(err.message);
    } finally {
      // refresh either way: a failed attempt is saved with its reason
      await queryClient.invalidateQueries({ queryKey: queryKeys.appointments.all });
      setBusyId(null);
    }
  };

  const actionFor = (appointment) => {
    const amount = rupees(refundOf(appointment));
    const name = appointment.patient?.name ?? 'the patient';

    return appointment.payment?.method === 'clinic' ? (
      <ConfirmButton
        label="Mark refunded"
        confirmLabel="Yes, I've refunded it"
        pendingLabel="Saving..."
        title="Mark this refund as done?"
        description={`This was paid at your clinic, so it can't be refunded online. Hand ${amount} back to ${name}, then mark it here.`}
        tone="positive"
        pending={busyId === appointment._id}
        onConfirm={() => send(appointment._id)}
      />
    ) : (
      <ConfirmButton
        label={`Refund ${amount}`}
        confirmLabel="Yes, send refund"
        pendingLabel="Sending..."
        title="Send this refund?"
        description={`${amount} goes back to ${name} through Razorpay, to the card, UPI or bank they paid with. It can take 5-7 working days to reach them, and it can't be undone.`}
        tone="positive"
        variant="default"
        pending={busyId === appointment._id}
        onConfirm={() => send(appointment._id)}
      />
    );
  };

  return (
    <div>
      <PageHeader
        title="Refunds"
        subtitle={
          loading
            ? 'Loading...'
            : due.length > 0
              ? `${due.length} refund${due.length === 1 ? '' : 's'} to send`
              : 'Nothing to refund.'
        }
      />

      <ErrorBanner message={!loading ? error?.message : ''} />
      <ErrorBanner message={actionError} className="mb-4" />

      {loading && <RowListSkeleton count={3} />}

      {/* as on Appointments: only sections with something in them are shown */}
      {!loading && !error && due.length === 0 && sent.length === 0 && (
        <EmptyState
          title="No refunds"
          body="When a paid appointment is cancelled, the money owed to the patient shows up here for you to send."
        />
      )}

      {!loading && !error && (due.length > 0 || sent.length > 0) && (
        <div className="grid gap-10">
          {due.length > 0 && (
            <section>
              <h2 className="mb-4 text-sm font-medium text-muted-foreground">To refund</h2>
              <div className="overflow-x-auto rounded-[14px] border border-border bg-card">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="w-28">Appointment</TableHead>
                      <TableHead>Patient</TableHead>
                      <TableHead className="hidden md:table-cell">Cancelled by</TableHead>
                      <TableHead className="hidden sm:table-cell">Paid</TableHead>
                      <TableHead className="w-28">Refund</TableHead>
                      <TableHead className="w-44 text-right">{''}</TableHead>
                    </TableRow>
                  </TableHeader>

                  <TableBody>
                    {due.map(appointment => (
                      <TableRow key={appointment._id}>
                        <TableCell>
                          <When appointment={appointment} />
                        </TableCell>

                        <TableCell className="max-w-[14rem] truncate">
                          {appointment.patient?.name ?? 'Patient'}
                        </TableCell>

                        <TableCell className="hidden text-muted-foreground md:table-cell">
                          {CANCELLED_BY[appointment.cancelledBy] ?? '—'}
                        </TableCell>

                        <TableCell className="hidden text-muted-foreground sm:table-cell">
                          {rupees(appointment.payment?.amount)}{' '}
                          {appointment.payment?.method === 'clinic' ? 'at clinic' : 'online'}
                        </TableCell>

                        <TableCell className="font-medium">
                          {rupees(refundOf(appointment))}
                          {appointment.cancelledBy === 'patient' && (
                            <span className="block text-xs font-normal text-muted-foreground">90% of fee</span>
                          )}
                        </TableCell>

                        <TableCell className="text-right">
                          <div className="flex flex-col items-end gap-1">
                            {actionFor(appointment)}
                            {appointment.refund?.status === 'failed' && (
                              <span className="max-w-48 text-right text-xs text-destructive">
                                Last try failed: {appointment.refund.failureReason}
                              </span>
                            )}
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </section>
          )}

          {sent.length > 0 && (
            <section>
              <h2 className="mb-4 text-sm font-medium text-muted-foreground">Sent</h2>
              <div className="overflow-x-auto rounded-[14px] border border-border bg-card">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="w-28">Appointment</TableHead>
                      <TableHead>Patient</TableHead>
                      <TableHead className="w-24">Amount</TableHead>
                      <TableHead className="hidden sm:table-cell">How</TableHead>
                      <TableHead className="w-32 text-right">Status</TableHead>
                    </TableRow>
                  </TableHeader>

                  <TableBody>
                    {sent.map(appointment => (
                      <TableRow key={appointment._id}>
                        <TableCell>
                          <When appointment={appointment} />
                        </TableCell>

                        <TableCell className="max-w-[14rem] truncate">
                          {appointment.patient?.name ?? 'Patient'}
                        </TableCell>

                        <TableCell className="font-medium">{rupees(refundOf(appointment))}</TableCell>

                        <TableCell className="hidden text-muted-foreground sm:table-cell">
                          {appointment.refund?.method === 'clinic' ? 'Handed back at clinic' : 'Online'}
                        </TableCell>

                        <TableCell className="text-right text-sm">
                          {appointment.refund?.status === 'processed' ? (
                            <>
                              Refunded
                              {appointment.refund.processedAt && (
                                <span className="block text-xs text-muted-foreground">
                                  {refundedOn(appointment.refund.processedAt)}
                                </span>
                              )}
                            </>
                          ) : (
                            <span className="text-muted-foreground">Processing</span>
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

export default DoctorRefunds;
