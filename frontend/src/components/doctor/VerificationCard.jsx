import { useState } from 'react';
import { BadgeCheck, Clock, TriangleAlert } from 'lucide-react';
import { Button } from '@/components/ui/button';
import VerificationDialog from '@/components/doctor/VerificationDialog';
import { REJECTION_REASONS } from '@/lib/verification';
import { formatDate } from '@/utils/date';

const VerificationCard = ({ profile }) => {
  const [open, setOpen] = useState(false);
  const status = profile?.verificationStatus ?? 'not_submitted';

  if (status === 'approved') return null;

  const content = {
    not_submitted: {
      icon: BadgeCheck,
      tone: 'border-primary/40 bg-primary/10',
      title: 'Get verified to start taking appointments',
      body: 'Send your practice details, a profile photo and your certificates. We check them and let you know by email.',
      action: 'Get verified',
    },
    under_review: {
      icon: Clock,
      tone: 'border-border bg-card',
      title: 'Your details are under review',
      body: `Sent ${formatDate(profile?.submittedAt)}. We will email you once we have checked them.`,
    },
    rejected: {
      icon: TriangleAlert,
      tone: 'border-destructive/30 bg-destructive/10',
      title: 'We could not verify you yet',
      body: REJECTION_REASONS[profile?.rejection?.reason] ?? REJECTION_REASONS.other,
      note: profile?.rejection?.note,
      action: 'Fix and resend',
    },
  }[status];

  const Icon = content.icon;

  return (
    <section className={`mb-6 flex flex-wrap items-center gap-4 rounded-xl border px-5 py-4 ${content.tone}`}>
      <Icon className="size-5 shrink-0" aria-hidden="true" />
      <div className="min-w-0 flex-1">
        <p className="text-sm font-medium">{content.title}</p>
        <p className="mt-1 text-sm text-muted-foreground">{content.body}</p>
        {content.note && <p className="mt-1 text-sm text-muted-foreground">Note: {content.note}</p>}
      </div>
      {content.action && (
        <Button className="h-10 rounded-lg px-5" onClick={() => setOpen(true)}>
          {content.action}
        </Button>
      )}

      <VerificationDialog open={open} onOpenChange={setOpen} profile={profile} />
    </section>
  );
};

export default VerificationCard;
