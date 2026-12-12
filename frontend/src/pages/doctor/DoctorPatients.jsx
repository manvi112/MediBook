import EmptyState from '@/components/common/EmptyState';
import ErrorBanner from '@/components/common/ErrorBanner';
import PageHeader from '@/components/common/PageHeader';
import Spinner from '@/components/common/Spinner';
import * as doctorsApi from '@/api/doctors';
import { useApiData } from '@/hooks/useApiData';
import { formatDate } from '@/utils/date';

const DoctorPatients = () => {
  const { data, loading, error } = useApiData(() => doctorsApi.getMyPatients({ limit: 50 }), []);

  const patients = data?.patients ?? [];

  return (
    <div>
      <PageHeader
        title="My patients"
        subtitle={
          loading
            ? 'Loading...'
            : `${patients.length} patient${patients.length === 1 ? '' : 's'} seen`
        }
      />

      {loading && (
        <div className="py-16">
          <Spinner label="Loading patients" />
        </div>
      )}

      <ErrorBanner message={!loading ? error : ''} />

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
