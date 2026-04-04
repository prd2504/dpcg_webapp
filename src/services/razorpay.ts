// Razorpay Payment Integration for DPCG Gymkhana

interface RazorpayOptions {
  key: string;
  amount: number;
  currency: string;
  name: string;
  description: string;
  order_id: string;
  handler: (response: RazorpayResponse) => void;
  prefill: {
    name: string;
    email: string;
    contact: string;
  };
  theme: {
    color: string;
  };
}

interface RazorpayResponse {
  razorpay_payment_id: string;
  razorpay_order_id: string;
  razorpay_signature: string;
}

declare global {
  interface Window {
    Razorpay: any;
  }
}

export const loadRazorpayScript = (): Promise<boolean> => {
  return new Promise((resolve) => {
    // Check if already loaded
    if (window.Razorpay) {
      resolve(true);
      return;
    }

    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
};

export interface PaymentDetails {
  subscriptionId: string;
  subscriptionName: string;
  amount: number;
  tax: number;
  total: number;
  startDate: string;
  endDate: string;
  memberCode: string;
  memberName: string;
  memberEmail: string;
  memberPhone: string;
}

export const initiateSubscriptionPayment = async (
  paymentDetails: PaymentDetails,
  onSuccess: (paymentId: string, orderId: string) => void,
  onFailure: (error: string) => void
) => {
  // Load Razorpay script
  const scriptLoaded = await loadRazorpayScript();
  
  if (!scriptLoaded) {
    onFailure('Failed to load payment gateway. Please try again.');
    return;
  }

  try {
    // Step 1: Create order on backend
    const orderResponse = await fetch('/api/payments/create-order', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        amount: paymentDetails.total,
        subscriptionId: paymentDetails.subscriptionId,
        memberCode: paymentDetails.memberCode,
        description: `Subscription: ${paymentDetails.subscriptionName}`,
      }),
    });

    if (!orderResponse.ok) {
      throw new Error('Failed to create payment order');
    }

    const orderData = await orderResponse.json();

    // Step 2: Open Razorpay checkout
    const options: RazorpayOptions = {
      key: process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID || 'rzp_test_xxxxx', // Will be set in env
      amount: paymentDetails.total * 100, // Amount in paise
      currency: 'INR',
      name: 'DPCG - Dadar Parsee Colony Gymkhana',
      description: paymentDetails.subscriptionName,
      order_id: orderData.orderId,
      handler: async (response: RazorpayResponse) => {
        // Step 3: Verify payment on backend
        try {
          const verifyResponse = await fetch('/api/payments/verify-payment', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_order_id: response.razorpay_order_id,
              razorpay_signature: response.razorpay_signature,
              subscriptionId: paymentDetails.subscriptionId,
              memberCode: paymentDetails.memberCode,
              amount: paymentDetails.total,
              startDate: paymentDetails.startDate,
              endDate: paymentDetails.endDate,
            }),
          });

          if (!verifyResponse.ok) {
            throw new Error('Payment verification failed');
          }

          const verifyData = await verifyResponse.json();
          
          // Success!
          onSuccess(response.razorpay_payment_id, response.razorpay_order_id);
        } catch (error) {
          onFailure('Payment verification failed. Please contact support.');
        }
      },
      prefill: {
        name: paymentDetails.memberName,
        email: paymentDetails.memberEmail,
        contact: paymentDetails.memberPhone,
      },
      theme: {
        color: '#1e3a8a', // DPCG navy blue
      },
    };

    const razorpay = new window.Razorpay(options);
    
    razorpay.on('payment.failed', (response: any) => {
      onFailure(response.error.description || 'Payment failed. Please try again.');
    });

    razorpay.open();
  } catch (error) {
    onFailure('Failed to initiate payment. Please try again.');
  }
};

// Utility function to format amount for display
export const formatAmount = (amount: number): string => {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: 2,
  }).format(amount);
};

// Generate receipt number
export const generateReceiptNumber = (): string => {
  const year = new Date().getFullYear();
  const month = String(new Date().getMonth() + 1).padStart(2, '0');
  const random = Math.floor(Math.random() * 10000).toString().padStart(4, '0');
  return `RCP-${year}${month}-${random}`;
};
