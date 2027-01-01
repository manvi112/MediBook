import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import * as paymentsApi from '@/api/payments';
import { useAuth } from '@/context/useAuth';
import { openCheckout } from '@/lib/razorpay';
import { queryKeys } from '@/lib/queryKeys';

export const usePayAppointment = () => {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  const [payingId, setPayingId] = useState(null);
  const [payError, setPayError] = useState('');

  const pay = async (appointmentId, { payment, description = 'Consultation fee' } = {}) => {
    setPayingId(appointmentId);
    setPayError('');

    try {
      const details = payment ?? (await paymentsApi.getOrder(appointmentId)).payment;
      const result = await openCheckout(details, {
        name: user?.name,
        email: user?.email,
        phone: user?.phone,
        description,
      });
      await paymentsApi.verify(result);
      return 'paid';
    } catch (err) {
      if (err.dismissed) return 'dismissed';
      setPayError(err.message);
      return 'failed';
    } finally {
      setPayingId(null);
      await queryClient.invalidateQueries({ queryKey: queryKeys.appointments.all });
      queryClient.invalidateQueries({ queryKey: queryKeys.notifications.all });
    }
  };

  return { pay, payingId, payError };
};
