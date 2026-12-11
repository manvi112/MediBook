import { useState } from 'react';
import { Button } from '@/components/ui/button';

const ConfirmButton = ({
  label,
  confirmLabel = 'Yes, continue',
  cancelLabel = 'Keep',
  pendingLabel = 'Working...',
  onConfirm,
  pending = false,
  variant = 'outline',
  confirmVariant = 'destructive',
}) => {
  const [armed, setArmed] = useState(false);

  if (!armed) {
    return (
      <Button variant={variant} className="h-8 rounded-lg px-3 text-xs" onClick={() => setArmed(true)}>
        {label}
      </Button>
    );
  }

  return (
    <div className="flex items-center gap-1.5">
      <Button
        variant={confirmVariant}
        className="h-8 rounded-lg px-3 text-xs"
        disabled={pending}
        onClick={onConfirm}
      >
        {pending ? pendingLabel : confirmLabel}
      </Button>
      <Button variant="ghost" className="h-8 rounded-lg px-3 text-xs" onClick={() => setArmed(false)}>
        {cancelLabel}
      </Button>
    </div>
  );
};

export default ConfirmButton;
