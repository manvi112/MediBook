import { useState } from 'react';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import { Button } from '@/components/ui/button';


const ConfirmButton = ({
  label,
  confirmLabel = 'Yes, continue',
  cancelLabel,
  pendingLabel = 'Working...',
  title = 'Are you sure?',
  description = 'This cannot be undone.',
  onConfirm,
  pending = false,
  variant = 'outline',
  tone = 'destructive',
}) => {
  const [open, setOpen] = useState(false);

  const positive = tone === 'positive';
  const backLabel = cancelLabel ?? (positive ? 'Not now' : 'Keep');

  const confirm = () => {
    setOpen(false);
    onConfirm();
  };

  return (
    <AlertDialog open={open} onOpenChange={setOpen}>
      <AlertDialogTrigger
        render={<Button variant={variant} className="h-8 rounded-lg px-3 text-xs" />}
        disabled={pending}
      >
        {pending ? pendingLabel : label}
      </AlertDialogTrigger>

      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{title}</AlertDialogTitle>
          <AlertDialogDescription>{description}</AlertDialogDescription>
        </AlertDialogHeader>

        <AlertDialogFooter>
          {positive ? (
            <>
              <AlertDialogCancel variant="outline">{backLabel}</AlertDialogCancel>
              <AlertDialogAction onClick={confirm}>{confirmLabel}</AlertDialogAction>
            </>
          ) : (
            <>
              <AlertDialogAction
                variant="ghost"
                className="bg-destructive/10 text-destructive hover:bg-destructive/20 hover:text-destructive"
                onClick={confirm}
              >
                {confirmLabel}
              </AlertDialogAction>

              <AlertDialogCancel variant="default">{backLabel}</AlertDialogCancel>
            </>
          )}
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
};

export default ConfirmButton;
