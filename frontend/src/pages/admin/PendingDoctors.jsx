import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { ExternalLink } from 'lucide-react';
import RejectDoctorDialog from '@/components/admin/RejectDoctorDialog';
import PhotoDialog from '@/components/common/PhotoDialog';
import { openSignedLink } from '@/lib/openLink';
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
  const [rejecting, setRejecting] = useState(null);

  const doctors = data?.doctors ?? [];

  const viewDocument = async (profileId, field) => {
    setActionError('');
    try {
      await openSignedLink(() => adminApi.getDoctorDocumentLink(profileId, field).then(r => r.url));
    } catch (err) {
      setActionError(err.message || 'Could not open the certificate');
    }
  };

  const act = async (profileId, action, payload) => {
    setBusyId(profileId);
    setActionError('');

    try {
      await (action === 'approve'
        ? adminApi.approveDoctor(profileId)
        : adminApi.rejectDoctor(profileId, payload));
      setRejecting(null);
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
          body="Doctors who send their details for verification appear here. They can take bookings once approved."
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
                  <div className="flex min-w-0 items-center gap-4">
                  {/* the photo, to compare with the one on the registration certificate */}
                  {doctor.photo ? (
                    // click to see it full size
                    <PhotoDialog src={doctor.photo} alt={`${doctor.user?.name}'s photo`}>
                      <img src={doctor.photo} alt="" className="size-16 rounded-full border border-border object-cover" />
                    </PhotoDialog>
                  ) : (
                    <span className="flex size-16 shrink-0 items-center justify-center rounded-full border border-dashed border-border text-xs text-muted-foreground">
                      No photo
                    </span>
                  )}
                  <div className="min-w-0">
                    <p className="font-semibold">{doctor.user?.name}</p>
                    <p className="text-sm text-primary">{doctor.specialization}</p>
                    <p className="mt-1 text-sm text-muted-foreground">
                      {[doctor.user?.email, doctor.user?.phone].filter(Boolean).join(' · ')}
                    </p>
                  </div>
                  </div>

                  <p className="text-xs text-muted-foreground">
                    Sent {formatDate(doctor.submittedAt ?? doctor.createdAt)}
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
                  <div className="flex gap-2">
                    <dt className="text-muted-foreground">Experience</dt>
                    <dd className="font-medium">
                      {doctor.experienceYears != null ? `${doctor.experienceYears} years` : 'Not given'}
                    </dd>
                  </div>
                  <div className="flex gap-2 sm:col-span-2">
                    <dt className="shrink-0 text-muted-foreground">Clinic</dt>
                    <dd className="min-w-0 font-medium">{doctor.clinicAddress || 'Not given'}</dd>
                  </div>
                </dl>

                <div className="mt-4 flex flex-wrap gap-2">
                  {[
                    ['degreeCertificate', 'Degree certificate'],
                    ['registrationCertificate', 'Medical council registration certificate'],
                  ].map(([field, label]) =>
                    docs[field] ? (
                      <Button
                        key={field}
                        variant="outline"
                        className="h-9 rounded-lg px-3.5"
                        onClick={() => viewDocument(doctor._id, field)}
                      >
                        {label}
                        <ExternalLink aria-hidden="true" />
                      </Button>
                    ) : (
                      <span
                        key={field}
                        className="rounded-lg border border-dashed border-border px-3.5 py-2 text-sm text-muted-foreground"
                      >
                        {label} missing
                      </span>
                    ),
                  )}
                </div>

                <div className="mt-5 flex items-center justify-end gap-2 border-t border-border pt-4">
                  <Button
                    variant="outline"
                    className="h-8 rounded-lg px-4 text-xs"
                    disabled={busy}
                    onClick={() => setRejecting(doctor)}
                  >
                    Reject
                  </Button>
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

      <RejectDoctorDialog
        doctor={rejecting}
        pending={busyId === rejecting?._id}
        onClose={() => setRejecting(null)}
        onReject={(payload) => act(rejecting._id, 'reject', payload)}
      />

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
