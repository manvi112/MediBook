import { useState } from 'react';
import { Button } from '@/components/ui/button';
import ConfirmButton from '@/components/common/ConfirmButton';
import ErrorBanner from '@/components/common/ErrorBanner';
import PageHeader from '@/components/common/PageHeader';
import { RowListSkeleton } from '@/components/common/ListSkeletons';
import Pagination from '@/components/common/Pagination';
import * as adminApi from '@/api/admin';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { queryKeys } from '@/lib/queryKeys';
import { adminUsersQuery } from '@/lib/queries';
import { formatDate } from '@/utils/date';

const ROLE_STYLES = {
  doctor: 'bg-accent text-accent-foreground',
  patient: 'bg-muted text-muted-foreground',
};

const AdminUsers = () => {
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(20);

  const queryClient = useQueryClient();

  const { data, isLoading: loading, error } = useQuery({
    ...adminUsersQuery(page, limit),
    placeholderData: previous => previous,
  });

  const [busyId, setBusyId] = useState(null);
  const [actionError, setActionError] = useState('');
  const [notice, setNotice] = useState('');

  const users = data?.users ?? [];

  const act = async (userId, action) => {
    setBusyId(userId);
    setActionError('');
    setNotice('');

    try {
      const result = await (action === 'deactivate'
        ? adminApi.deactivateUser(userId)
        : adminApi.reactivateUser(userId));
      setNotice(result?.message ?? '');
      await queryClient.invalidateQueries({ queryKey: queryKeys.admin.allUsers });
    } catch (err) {
      setActionError(err.message);
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div>
      <PageHeader
        title="Users"
        subtitle={
          loading ? 'Loading...' : `${users.length} account${users.length === 1 ? '' : 's'}`
        }
      />

      {loading && <RowListSkeleton count={6} />}

      <ErrorBanner message={!loading ? error?.message : ''} />
      <ErrorBanner message={actionError} className="mb-4" />
      {notice && (
        <p className="mb-4 rounded-[10px] border border-border bg-card px-4 py-3 text-sm">{notice}</p>
      )}

      {!loading && !error && (
        <div className="grid gap-2">
          {users.map(user => {
            const busy = busyId === user._id;

            return (
              <div
                key={user._id}
                className={`flex flex-wrap items-center gap-4 rounded-lg border px-4 py-3 ${
                  user.isActive === false
                    ? 'border-dashed border-border bg-card/50'
                    : 'border-border bg-card'
                }`}
              >
                <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-accent text-sm font-semibold text-accent-foreground">
                  {user.name?.charAt(0)?.toUpperCase() ?? '?'}
                </span>

                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">{user.name}</p>
                  <p className="truncate text-xs text-muted-foreground">
                    {[user.email, user.phone].filter(Boolean).join(' · ')}
                  </p>
                </div>

                <span
                  className={`shrink-0 rounded-full px-3 py-1 text-xs font-medium capitalize ${
                    ROLE_STYLES[user.role] ?? ROLE_STYLES.patient
                  }`}
                >
                  {user.role}
                </span>

                <p className="hidden w-28 shrink-0 text-xs text-muted-foreground sm:block">
                  Joined {formatDate(user.createdAt)}
                </p>

                <div className="shrink-0">
                  {user.isActive === false ? (
                    <Button
                      variant="outline"
                      className="h-8 rounded-lg px-3 text-xs"
                      disabled={busy}
                      onClick={() => act(user._id, 'reactivate')}
                    >
                      {busy ? 'Working...' : 'Reactivate'}
                    </Button>
                  ) : (
                    <ConfirmButton
                      label="Deactivate"
                      confirmLabel="Yes, deactivate"
                      title="Deactivate this account?"
                      description={
                        user.role === 'doctor'
                          ? 'They will not be able to sign in, and they leave search. Every upcoming appointment with them is cancelled and each patient is told. Reactivating later restores the account, not the appointments.'
                          : 'They will not be able to sign in. Every upcoming appointment they have is cancelled and each doctor is told. Reactivating later restores the account, not the appointments.'
                      }
                      pending={busy}
                      onConfirm={() => act(user._id, 'deactivate')}
                    />
                  )}
                </div>
              </div>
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

export default AdminUsers;
