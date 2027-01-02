import { useState } from 'react';
import { Button } from '@/components/ui/button';
import ConfirmButton from '@/components/common/ConfirmButton';
import EmptyState from '@/components/common/EmptyState';
import ErrorBanner from '@/components/common/ErrorBanner';
import PageHeader from '@/components/common/PageHeader';
import { CardGridSkeleton } from '@/components/common/ListSkeletons';
import Pagination from '@/components/common/Pagination';
import * as adminApi from '@/api/admin';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { queryKeys } from '@/lib/queryKeys';
import { adminPendingDoctorsQuery } from '@/lib/queries';
import { formatDate } from '@/utils/date';

const PendingDoctors = () => {
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(20);
  const queryClient = useQueryClient();

  const { data, isLoading: loading, error } = useQuery({
    ...adminPendingDoctorsQuery(page, limit),
    placeholderData: previous => previous,
  });

  const [busyId, setBusyId] = useState(null);
  const [actionError, setActionError] = useState('');

  const doctors = data?.doctors ?? [];

  const act = async (profileId, action) => {
    setBusyId(profileId);
    setActionError('');

    try {
      await (action === 'approve'
        ? adminApi.approveDoctor(profileId)
        : adminApi.rejectDoctor(profileId));
      await queryClient.invalidateQueries({ queryKey: queryKeys.admin.allPendingDoctors });
      queryClient.invalidateQueries({ queryKey: queryKeys.doctors.all });
    } catch (err) {
      setActionError(err.message);
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div>
      <PageHeader
        title="Pending doctors"
        subtitle={
          loading
            ? 'Loading...'
            : doctors.length > 0
              ? `${data?.pagination?.total ?? doctors.length} waiting for review`
              : 'Nothing waiting for review.'
        }
      />

      {loading && <CardGridSkeleton count={2} columns="" />}

      <ErrorBanner message={!loading ? error?.message : ''} />
      <ErrorBanner message={actionError} className="mb-4" />

      {!loading && !error && doctors.length === 0 && (
        <EmptyState
          title="Queue is empty"
          body="New doctor registrations appear here for review before they can sign in or take bookings."
        />
      )}

      {!loading && !error && doctors.length > 0 && (
        <div className="grid gap-4">
          {doctors.map(doctor => {
            const busy = busyId === doctor._id;
            const docs = doctor.documents ?? {};

            return (
              <article key={doctor._id} className="rounded-xl border border-border bg-card p-5">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="min-w-0">
                    <p className="font-semibold">{doctor.user?.name}</p>
                    <p className="text-sm text-primary">{doctor.specialization}</p>
                    <p className="mt-1 text-sm text-muted-foreground">
                      {[doctor.user?.email, doctor.user?.phone].filter(Boolean).join(' · ')}
                    </p>
                  </div>

                  <p className="text-xs text-muted-foreground">
                    Applied {formatDate(doctor.createdAt)}
                  </p>
                </div>

                <dl className="mt-4 grid gap-2 border-t border-border pt-4 text-sm sm:grid-cols-2">
                  <div className="flex gap-2">
                    <dt className="text-muted-foreground">City</dt>
                    <dd className="font-medium">{doctor.city || 'Not given'}</dd>
                  </div>
                  <div className="flex gap-2">
                    <dt className="text-muted-foreground">Registration no.</dt>
                    <dd className="font-medium">{doctor.nmcRegistrationNumber || 'Not given'}</dd>
                  </div>
                </dl>

                <div className="mt-4 flex flex-wrap gap-2">
                  {[
                    ['Degree certificate', docs.degreeCertificate],
                    ['Medical council registration certificate', docs.registrationCertificate],
                  ].map(([label, url]) =>
                    url ? (
                      <a
                        key={label}
                        href={url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="rounded-lg border border-border px-3.5 py-2 text-sm transition-colors hover:bg-muted"
                      >
                        {label}
                      </a>
                    ) : (
                      <span
                        key={label}
                        className="rounded-lg border border-dashed border-border px-3.5 py-2 text-sm text-muted-foreground"
                      >
                        {label} missing
                      </span>
                    ),
                  )}
                </div>

                <div className="mt-5 flex items-center justify-end gap-2 border-t border-border pt-4">
                  <ConfirmButton
                    label="Reject"
                    confirmLabel="Yes, delete"
                    title="Reject this application?"
                    description="The application and its uploaded certificates are removed. They would have to sign up again."
                    pending={busy}
                    onConfirm={() => act(doctor._id, 'reject')}
                  />
                  <Button
                    className="h-8 rounded-lg px-4 text-xs"
                    disabled={busy}
                    onClick={() => act(doctor._id, 'approve')}
                  >
                    {busy ? 'Working...' : 'Approve'}
                  </Button>
                </div>
              </article>
            );
          })}
        </div>
      )}

      <Pagination
        pagination={data?.pagination}
        onChange={setPage}
        pageSize={limit}
        onPageSizeChange={(size) => {
          setLimit(size);
          setPage(1);
        }}
        loading={loading}
      />
    </div>
  );
};

export default PendingDoctors;
