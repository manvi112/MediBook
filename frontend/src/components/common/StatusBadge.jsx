const STYLES = {
  awaiting_payment: 'bg-chart-4/25 text-foreground',
  pending: 'bg-muted text-muted-foreground',
  confirmed: 'bg-primary/25 text-foreground',
  cancelled: 'bg-destructive/10 text-destructive',
  completed: 'bg-accent text-accent-foreground',
  expired: 'bg-muted text-muted-foreground',
};

const LABELS = {
  awaiting_payment: 'Awaiting payment',
  pending: 'Awaiting confirmation',
  confirmed: 'Confirmed',
  cancelled: 'Cancelled',
  completed: 'Completed',
  expired: 'Expired',
};

const StatusBadge = ({ status }) => (
  <span
    className={`inline-flex shrink-0 items-center rounded-full px-3 py-1 text-xs font-medium ${
      STYLES[status] ?? 'bg-muted text-muted-foreground'
    }`}
  >
    {LABELS[status] ?? status}
  </span>
);

export default StatusBadge;
