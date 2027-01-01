import { CircleCheck } from 'lucide-react';


const PaymentStatus = ({ appointment, className = '' }) => {
  const fee = appointment.doctorSnapshot?.consultationFee ?? 0;
  if (!fee) return null;

  const refunded = (appointment.refund?.amount ?? appointment.payment?.amount ?? 0) / 100;

  if (appointment.refundDue) {
    return <span className={`text-sm font-medium text-destructive ${className}`}>Refund due</span>;
  }
  if (appointment.refund?.status === 'processed') {
    return <span className={`text-sm ${className}`}>Refunded ₹{refunded}</span>;
  }
  if (['sending', 'pending'].includes(appointment.refund?.status)) {
    return <span className={`text-sm text-muted-foreground ${className}`}>Refund processing</span>;
  }

  if (appointment.paymentStatus === 'paid') {
    return (
      <span className={`inline-flex items-center gap-1.5 text-sm ${className}`}>
        <CircleCheck className="size-3.5 shrink-0 text-primary" aria-hidden="true" />
        {appointment.payment?.method === 'clinic' ? 'Paid at clinic' : 'Paid online'}
      </span>
    );
  }

  if (appointment.status === 'completed') {
    return <span className={`text-sm text-muted-foreground ${className}`}>Not paid yet</span>;
  }

  return null;
};

export default PaymentStatus;
