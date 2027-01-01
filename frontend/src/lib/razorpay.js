const CHECKOUT_SRC = 'https://checkout.razorpay.com/v1/checkout.js';

const BRAND_COLOR = '#008a50';

let loading = null;

const loadCheckout = () => {
  if (window.Razorpay) return Promise.resolve();

  if (!loading) {
    loading = new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = CHECKOUT_SRC;
      script.async = true;
      script.onload = () => resolve();
      script.onerror = () => {
        loading = null;
        reject(new Error('Could not open the payment window. Check your connection and try again.'));
      };
      document.body.appendChild(script);
    });
  }
  return loading;
};


export const openCheckout = async (payment, { name, email, phone, description }) => {
  await loadCheckout();

  const secondsLeft = payment.holdExpiresAt
    ? Math.floor((new Date(payment.holdExpiresAt).getTime() - Date.now()) / 1000)
    : null;

  return new Promise((resolve, reject) => {
    const checkout = new window.Razorpay({
      key: payment.keyId,
      order_id: payment.orderId,
      amount: payment.amount,
      currency: payment.currency,
      name: 'MediBook',
      description,
      prefill: { name, email, contact: phone },
      theme: { color: BRAND_COLOR },
      ...(secondsLeft > 0 && { timeout: secondsLeft }),
      handler: (response) =>
        resolve({
          orderId: response.razorpay_order_id,
          paymentId: response.razorpay_payment_id,
          signature: response.razorpay_signature,
        }),
      modal: {
        ondismiss: () => {
          const error = new Error('The payment was not completed');
          error.dismissed = true;
          reject(error);
        },
      },
    });

    checkout.open();
  });
};
