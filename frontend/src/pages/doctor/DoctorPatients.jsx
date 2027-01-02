import EmptyState from '@/components/common/EmptyState';
import ErrorBanner from '@/components/common/ErrorBanner';
import PageHeader from '@/components/common/PageHeader';
import { RowListSkeleton } from '@/components/common/ListSkeletons';
import { useQuery } from '@tanstack/react-query';
import { myPatientsQuery } from '@/lib/queries';
import { formatDate } from '@/utils/date';

const DoctorPatients = () => {
  const { data, isLoading: loading, error } = useQuery(myPatientsQuery);

  const patients = data?.patients ?? [];

  return (
    <div>
      <PageHeader
        title="My patients"
        subtitle={
          loading
            ? 'Loading...'
            : patients.length > 0
              ? `${patients.length} patient${patients.length === 1 ? '' : 's'} seen`
              : undefined
        }
      />

      {loading && <RowListSkeleton count={5} />}

      <ErrorBanner message={!loading ? error?.message : ''} />

      {!loading && !error && patients.length === 0 && (
        <EmptyState
          title="No patients yet"
          body="Anyone who books an appointment with you appears here, with their visit history."
        />
      )}

      {!loading && !error && patients.length > 0 && (
        <div className="grid gap-2">
          {patients.map(({ patient, totalAppointments, lastAppointment }) => (
            <div
              key={patient._id}
              className="flex items-center gap-4 rounded-lg border border-border bg-card px-4 py-3"
            >
              <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-accent text-sm font-semibold text-accent-foreground">
                {patient.name?.charAt(0)?.toUpperCase() ?? '?'}
              </span>

              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium">{patient.name}</p>
                <p className="truncate text-xs text-muted-foreground">
                  {[patient.phone, patient.email].filter(Boolean).join(' · ')}
                </p>
              </div>

              <div className="shrink-0 text-right text-xs text-muted-foreground">
                <p>
                  {totalAppointments} visit{totalAppointments === 1 ? '' : 's'}
                </p>
                <p>Last: {formatDate(lastAppointment)}</p>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default DoctorPatients;
