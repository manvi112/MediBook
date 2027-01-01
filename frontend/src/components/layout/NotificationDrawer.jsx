import { useEffect, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { RowListSkeleton } from '@/components/common/ListSkeletons';
import ErrorBanner from '@/components/common/ErrorBanner';
import * as notificationsApi from '@/api/notifications';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { queryKeys } from '@/lib/queryKeys';
import { notificationsListQuery } from '@/lib/queries';
import { timeAgo } from '@/utils/date';


const NotificationDrawer = ({ open, onClose }) => {
  const [busyId, setBusyId] = useState(null);
  const [markingAll, setMarkingAll] = useState(false);
  const [actionError, setActionError] = useState('');

  const queryClient = useQueryClient();

  const { data, isLoading: loading, error } = useQuery({
    ...notificationsListQuery,
    enabled: open,
  });

  const refresh = () => queryClient.invalidateQueries({ queryKey: queryKeys.notifications.all });

  const notifications = data?.notifications ?? [];
  const unreadCount = data?.unreadCount ?? 0;

  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    if (!open) return undefined;

    const onKey = (event) => {
      if (event.key === 'Escape') onCloseRef.current();
    };
    window.addEventListener('keydown', onKey);

    document.body.style.overflow = 'hidden';

    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [open]);

  const markRead = async (id) => {
    setBusyId(id);
    setActionError('');
    try {
      await notificationsApi.markAsRead(id);
      await refresh();
    } catch (err) {
      setActionError(err.message || 'Could not mark this notification as read.');
    } finally {
      setBusyId(null);
    }
  };

  const markAllRead = async () => {
    setMarkingAll(true);
    setActionError('');
    try {
      await notificationsApi.markAllAsRead();
      await refresh();
    } catch (err) {
      setActionError(err.message || 'Could not mark your notifications as read.');
    } finally {
      setMarkingAll(false);
    }
  };

  return (
    <>
      <div
        onClick={onClose}
        aria-hidden="true"
        className={`fixed inset-0 z-40 bg-black/50 transition-opacity duration-200 ${
          open ? 'opacity-100' : 'pointer-events-none opacity-0'
        }`}
      />

      <aside
        role="dialog"
        aria-modal="true"
        aria-label="Notifications"
        className={`fixed inset-y-0 right-0 z-50 flex w-full max-w-sm flex-col border-l border-border bg-background shadow-xl transition-transform duration-200 ease-out ${
          open ? 'translate-x-0' : 'translate-x-full'
        }`}
      >
        <header className="flex shrink-0 items-center justify-between gap-3 border-b border-border px-5 py-4">
          <div>
            <h2 className="font-semibold">Notifications</h2>
            <p className="text-xs text-muted-foreground">
              {unreadCount > 0 ? `${unreadCount} unread` : 'All caught up'}
            </p>
          </div>

          <div className="flex items-center gap-1">
            {unreadCount > 0 && (
              <Button
                variant="ghost"
                className="h-8 rounded-lg px-2.5 text-xs"
                disabled={markingAll}
                onClick={markAllRead}
              >
                {markingAll ? 'Marking...' : 'Mark all read'}
              </Button>
            )}

            <Button
              variant="ghost"
              className="h-8 w-8 rounded-lg p-0"
              aria-label="Close notifications"
              onClick={onClose}
            >
              <svg viewBox="0 0 20 20" className="size-4" fill="none" aria-hidden="true">
                <path
                  d="M5 5l10 10M15 5L5 15"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                />
              </svg>
            </Button>
          </div>
        </header>

        <div className="min-h-0 flex-1 overflow-y-auto p-4">
          {loading && <RowListSkeleton count={4} />}

          {actionError && <ErrorBanner message={actionError} className="mb-3" />}

          {!loading && error && (
            <p className="rounded-lg border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive">
              {error.message}
            </p>
          )}

          {!loading && !error && notifications.length === 0 && (
            <div className="px-2 py-12 text-center">
              <p className="text-sm font-medium">Nothing yet</p>
              <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
                When a doctor confirms, cancels or completes one of your appointments, you will
                hear about it here.
              </p>
            </div>
          )}

          {!loading && !error && notifications.length > 0 && (
            <ul className="grid gap-2">
              {notifications.map((item) => (
                <li key={item._id}>
                  <button
                    type="button"
                    disabled={item.isRead || busyId === item._id}
                    onClick={() => markRead(item._id)}
                    className={`flex w-full items-start gap-3 rounded-lg border px-3.5 py-3 text-left transition-colors ${
                      item.isRead
                        ? 'border-border bg-card'
                        : 'border-primary/40 bg-primary/10 hover:bg-primary/15'
                    }`}
                  >
                    <span
                      className={`mt-1.5 size-2 shrink-0 rounded-full ${
                        item.isRead ? 'bg-transparent' : 'bg-primary'
                      }`}
                      aria-hidden="true"
                    />

                    <span className="min-w-0 flex-1">
                      <span className={`block text-sm ${item.isRead ? '' : 'font-medium'}`}>
                        {item.message}
                      </span>
                      <span className="mt-1 block text-xs text-muted-foreground">
                        {timeAgo(item.createdAt)}
                        {!item.isRead && ' · tap to mark as read'}
                      </span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </aside>
    </>
  );
};

export default NotificationDrawer;
