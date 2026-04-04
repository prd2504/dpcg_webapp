// Payment Processing Routes for DPCG Gymkhana
import { Hono } from 'npm:hono';
import { createClient } from 'npm:@supabase/supabase-js';
import * as crypto from 'node:crypto';
import * as kv from './kv_store.tsx';

const payments = new Hono();

// Initialize Supabase client
const getSupabaseClient = () => {
  return createClient(
    Deno.env.get('SUPABASE_URL') ?? '',
    Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
  );
};

// Razorpay configuration
const RAZORPAY_KEY_ID = Deno.env.get('RAZORPAY_KEY_ID') ?? '';
const RAZORPAY_KEY_SECRET = Deno.env.get('RAZORPAY_KEY_SECRET') ?? '';

// =====================================================
// CREATE RAZORPAY ORDER
// =====================================================
payments.post('/create-order', async (c) => {
  try {
    const body = await c.req.json();
    const { amount, subscriptionId, memberCode, description } = body;

    // Validate input
    if (!amount || !subscriptionId || !memberCode) {
      return c.json({ error: 'Missing required fields' }, 400);
    }

    // Create order ID
    const orderId = `order_${Date.now()}_${Math.random().toString(36).substring(7)}`;
    
    // Store order details in KV store for verification later
    await kv.set(`order:${orderId}`, {
      orderId,
      amount,
      subscriptionId,
      memberCode,
      description,
      status: 'created',
      createdAt: new Date().toISOString(),
    });

    console.log(`Created order: ${orderId} for member: ${memberCode}, amount: ${amount}`);

    return c.json({
      success: true,
      orderId,
      amount: amount * 100, // Razorpay expects amount in paise
      currency: 'INR',
      key: RAZORPAY_KEY_ID,
    });
  } catch (error) {
    console.error('Error creating order:', error);
    return c.json({ error: 'Failed to create order' }, 500);
  }
});

// =====================================================
// VERIFY PAYMENT & CREATE SUBSCRIPTION
// =====================================================
payments.post('/verify-payment', async (c) => {
  try {
    const body = await c.req.json();
    const {
      razorpay_payment_id,
      razorpay_order_id,
      razorpay_signature,
      subscriptionId,
      memberCode,
      amount,
      startDate,
      endDate,
    } = body;

    // Validate input
    if (!razorpay_payment_id || !razorpay_order_id || !razorpay_signature) {
      return c.json({ error: 'Missing payment details' }, 400);
    }

    // Step 1: Verify signature (Razorpay security check)
    const generatedSignature = crypto
      .createHmac('sha256', RAZORPAY_KEY_SECRET)
      .update(`${razorpay_order_id}|${razorpay_payment_id}`)
      .digest('hex');

    if (generatedSignature !== razorpay_signature) {
      console.error('Signature verification failed');
      return c.json({ error: 'Invalid payment signature' }, 400);
    }

    console.log('Payment signature verified successfully');

    // Step 2: Retrieve order details
    const orderData = await kv.get(`order:${razorpay_order_id}`);
    if (!orderData) {
      return c.json({ error: 'Order not found' }, 404);
    }

    // Step 3: Get Supabase client and subscription type details
    const supabase = getSupabaseClient();
    
    const { data: subscriptionType, error: subError } = await supabase
      .from('subscription_types')
      .select('*')
      .eq('id', subscriptionId)
      .single();

    if (subError || !subscriptionType) {
      console.error('Subscription type not found:', subError);
      return c.json({ error: 'Subscription type not found' }, 404);
    }

    // Step 4: Calculate dates
    const start = new Date(startDate);
    const end = new Date(startDate);
    end.setMonth(end.getMonth() + 3); // Add 3 months for quarterly
    const nextBilling = new Date(end);

    // Step 5: Create subscription record
    const { data: subscription, error: subscriptionError } = await supabase
      .from('member_subscriptions')
      .insert({
        mbr_code: memberCode,
        subscription_type_id: subscriptionId,
        start_date: start.toISOString().split('T')[0],
        end_date: end.toISOString().split('T')[0],
        next_billing_date: nextBilling.toISOString().split('T')[0],
        amount_charged: subscriptionType.amount,
        tax_charged: subscriptionType.tax,
        total_charged: subscriptionType.total,
        status: 'active',
        last_payment_date: new Date().toISOString().split('T')[0],
        added_by: 'Self (Online)',
      })
      .select()
      .single();

    if (subscriptionError) {
      console.error('Error creating subscription:', subscriptionError);
      return c.json({ error: 'Failed to create subscription' }, 500);
    }

    console.log(`Created subscription ${subscription.id} for member ${memberCode}`);

    // Step 6: Generate receipt number
    const year = new Date().getFullYear();
    const month = String(new Date().getMonth() + 1).padStart(2, '0');
    const random = Math.floor(Math.random() * 10000).toString().padStart(4, '0');
    const receiptNumber = `RCP-${year}${month}-${random}`;

    // Step 7: Create payment record
    const { data: payment, error: paymentError } = await supabase
      .from('payments')
      .insert({
        mbr_code: memberCode,
        payment_type: 'subscription',
        amount: subscriptionType.amount,
        tax: subscriptionType.tax,
        total: subscriptionType.total,
        payment_method: 'online',
        transaction_id: razorpay_payment_id,
        payment_date: new Date().toISOString(),
        status: 'completed',
        reference_type: 'subscription',
        reference_id: subscription.id,
        subscription_id: subscription.id,
        receipt_number: receiptNumber,
        processed_by: 'System (Razorpay)',
        notes: `Online payment for ${subscriptionType.name}`,
      })
      .select()
      .single();

    if (paymentError) {
      console.error('Error creating payment record:', paymentError);
      // Subscription is already created, so we'll continue
    }

    console.log(`Payment record created: ${receiptNumber}`);

    // Step 8: Update order status
    await kv.set(`order:${razorpay_order_id}`, {
      ...orderData,
      status: 'completed',
      paymentId: razorpay_payment_id,
      subscriptionId: subscription.id,
      receiptNumber,
      completedAt: new Date().toISOString(),
    });

    // Step 9: Send confirmation email (will implement later)
    // await sendSubscriptionConfirmationEmail(memberCode, subscription, receiptNumber);

    // Step 10: Generate and store receipt PDF (will implement later)
    // const receiptUrl = await generateReceiptPDF(payment, subscription, subscriptionType);

    return c.json({
      success: true,
      subscription: subscription,
      payment: payment,
      receiptNumber: receiptNumber,
      message: 'Subscription activated successfully!',
    });
  } catch (error) {
    console.error('Error verifying payment:', error);
    return c.json({ error: 'Payment verification failed: ' + error.message }, 500);
  }
});

// =====================================================
// GET MEMBER SUBSCRIPTIONS
// =====================================================
payments.get('/subscriptions/:memberCode', async (c) => {
  try {
    const memberCode = c.req.param('memberCode');
    const supabase = getSupabaseClient();

    const { data, error } = await supabase
      .from('v_active_member_subscriptions')
      .select('*')
      .eq('mbr_code', memberCode);

    if (error) {
      console.error('Error fetching subscriptions:', error);
      return c.json({ error: 'Failed to fetch subscriptions' }, 500);
    }

    return c.json({ success: true, subscriptions: data });
  } catch (error) {
    console.error('Error:', error);
    return c.json({ error: 'Internal server error' }, 500);
  }
});

// =====================================================
// GET PAYMENT HISTORY
// =====================================================
payments.get('/history/:memberCode', async (c) => {
  try {
    const memberCode = c.req.param('memberCode');
    const supabase = getSupabaseClient();

    const { data, error } = await supabase
      .from('payments')
      .select('*')
      .eq('mbr_code', memberCode)
      .order('payment_date', { ascending: false });

    if (error) {
      console.error('Error fetching payment history:', error);
      return c.json({ error: 'Failed to fetch payment history' }, 500);
    }

    return c.json({ success: true, payments: data });
  } catch (error) {
    console.error('Error:', error);
    return c.json({ error: 'Internal server error' }, 500);
  }
});

// =====================================================
// RENEW SUBSCRIPTION
// =====================================================
payments.post('/renew', async (c) => {
  try {
    const body = await c.req.json();
    const { subscriptionId, memberCode } = body;

    const supabase = getSupabaseClient();

    // Get existing subscription
    const { data: existing, error: fetchError } = await supabase
      .from('member_subscriptions')
      .select('*, subscription_types(*)')
      .eq('id', subscriptionId)
      .eq('mbr_code', memberCode)
      .single();

    if (fetchError || !existing) {
      return c.json({ error: 'Subscription not found' }, 404);
    }

    // Create order for renewal
    const orderId = `order_${Date.now()}_${Math.random().toString(36).substring(7)}`;
    
    await kv.set(`order:${orderId}`, {
      orderId,
      amount: existing.subscription_types.total,
      subscriptionId,
      memberCode,
      description: `Renewal: ${existing.subscription_types.name}`,
      status: 'created',
      type: 'renewal',
      createdAt: new Date().toISOString(),
    });

    return c.json({
      success: true,
      orderId,
      amount: existing.subscription_types.total * 100,
      currency: 'INR',
      key: RAZORPAY_KEY_ID,
    });
  } catch (error) {
    console.error('Error creating renewal order:', error);
    return c.json({ error: 'Failed to create renewal order' }, 500);
  }
});

// =====================================================
// DOWNLOAD RECEIPT
// =====================================================
payments.get('/receipt/:receiptNumber', async (c) => {
  try {
    const receiptNumber = c.req.param('receiptNumber');
    const supabase = getSupabaseClient();

    const { data, error } = await supabase
      .from('payments')
      .select('*, members(*), member_subscriptions(*, subscription_types(*))')
      .eq('receipt_number', receiptNumber)
      .single();

    if (error || !data) {
      return c.json({ error: 'Receipt not found' }, 404);
    }

    // For now, return JSON. Later we'll generate PDF
    return c.json({ success: true, receipt: data });
  } catch (error) {
    console.error('Error fetching receipt:', error);
    return c.json({ error: 'Failed to fetch receipt' }, 500);
  }
});

export default payments;
