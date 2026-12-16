import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import NotificationDrawer from '@/components/layout/NotificationDrawer';
import { notificationsUnreadQuery } from '@/lib/queries';

const NotificationsPanel = ({ children }) => {
  const { data } = useQuery(notificationsUnreadQuery);
  const [open, setOpen] = useState(false);

  const unread = data?.unreadCount ?? 0;

  const trigger = (
    <Button
      variant="ghost"
      className="relative h-9 w-9 rounded-lg p-0"
      onClick={() => setOpen(true)}
      aria-haspopup="dialog"
      aria-expanded={open}
      aria-label={unread > 0 ? `Notifications, ${unread} unread` : 'Notifications'}
    >
      <svg viewBox="0 0 20 20" className="size-[18px]" fill="none" aria-hidden="true">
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

      {/* only rendered when there is actually something unread */}
      {unread > 0 && (
        <Badge className="absolute -right-0.5 -top-0.5 h-4 min-w-4 justify-center rounded-full px-1 text-[10px] leading-none">
          {unread > 9 ? '9+' : unread}
        </Badge>
      )}
    </Button>
  );

  return (
    <>
      {children(trigger)}
      <NotificationDrawer open={open} onClose={() => setOpen(false)} />
    </>
  );
};

export default NotificationsPanel;
