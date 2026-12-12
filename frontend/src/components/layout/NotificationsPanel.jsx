import { useState } from 'react';
import NotificationDrawer from '@/components/layout/NotificationDrawer';
import * as notificationsApi from '@/api/notifications';
import { useApiData } from '@/hooks/useApiData';


const NotificationsPanel = ({ children }) => {
  const { data, reload } = useApiData(() => notificationsApi.list({ limit: 1 }), []);
  const [open, setOpen] = useState(false);

  const unread = data?.unreadCount ?? 0;

  const trigger = (
    <button
      type="button"
      onClick={() => setOpen(true)}
      aria-haspopup="dialog"
      aria-expanded={open}
      className="flex w-full items-center gap-3 rounded-xl border border-border px-3.5 py-3 text-left text-sm transition-colors hover:bg-muted"
    >
      <svg viewBox="0 0 20 20" className="size-4 shrink-0" fill="none" aria-hidden="true">
        <path
          d="M10 3a4.5 4.5 0 0 0-4.5 4.5c0 3-1.5 4-1.5 4.5h12c0-.5-1.5-1.5-1.5-4.5A4.5 4.5 0 0 0 10 3Z"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinejoin="round"
        />
        <path
          d="M8.25 15a1.75 1.75 0 0 0 3.5 0"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
        />
      </svg>

      <span className="flex-1">Notifications</span>

      {/* only rendered when there is actually something unread */}
      {unread > 0 && (
        <span className="flex min-w-5 items-center justify-center rounded-full bg-primary px-1.5 py-0.5 text-[11px] font-semibold text-primary-foreground">
          {unread > 9 ? '9+' : unread}
        </span>
      )}
    </button>
  );

  return (
    <>
      {children(trigger)}
      <NotificationDrawer open={open} onClose={() => setOpen(false)} onChange={reload} />
    </>
  );
};

export default NotificationsPanel;
