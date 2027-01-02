import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import {
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle,
} from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { REJECTION_REASON_OPTIONS } from '@/lib/verification';

const NOTE_MAX = 300;

const RejectDoctorDialog = ({ doctor, onClose, onReject, pending }) => {
  const [reason, setReason] = useState('');
  const [note, setNote] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    setReason('');
    setNote('');
    setError('');
  }, [doctor?._id]);

  const label = REJECTION_REASON_OPTIONS.find(([key]) => key === reason)?.[1];

  const submit = () => {
    if (!reason) return setError('Pick a reason');
    if (reason === 'other' && !note.trim()) return setError('Add a note saying what needs fixing');
    onReject({ reason, note: note.trim() || undefined });
  };

  return (
    <Dialog open={Boolean(doctor)} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="p-6 sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Reject {doctor?.user?.name}?</DialogTitle>
          <DialogDescription>
            Their account stays. They get this reason by email and can fix it and send again.
          </DialogDescription>
        </DialogHeader>

        <div className="grid gap-4">
          <div>
            <p className="mb-1.5 text-sm font-medium">Reason</p>
            <Select value={reason} onValueChange={(value) => { setReason(value); setError(''); }}>
              {/* text written out, as in Pagination: SelectValue would show the key */}
              <SelectTrigger aria-label="Reason" className="w-full rounded-lg data-[size=default]:h-10">
                {label ?? <span className="text-muted-foreground">Pick a reason</span>}
              </SelectTrigger>
              <SelectContent>
                {REJECTION_REASON_OPTIONS.map(([key, text]) => (
                  <SelectItem key={key} value={key}>{text}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div>
            <label htmlFor="reject-note" className="mb-1.5 block text-sm font-medium">
              Note {reason === 'other' ? '' : '(optional)'}
            </label>
            <Textarea
              id="reject-note"
              rows={3}
              maxLength={NOTE_MAX}
              value={note}
              onChange={(event) => { setNote(event.target.value); setError(''); }}
              placeholder="e.g. The registration certificate is cut off at the bottom"
            />
            <p className="mt-1 text-right text-xs text-muted-foreground">{note.length}/{NOTE_MAX}</p>
          </div>

          {error && <p className="text-sm text-destructive">{error}</p>}
        </div>

        <DialogFooter>
          <Button variant="outline" className="h-10 rounded-lg" onClick={onClose} disabled={pending}>
            Cancel
          </Button>
          <Button variant="destructive" className="h-10 rounded-lg" onClick={submit} disabled={pending}>
            {pending ? 'Rejecting...' : 'Reject'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default RejectDoctorDialog;
