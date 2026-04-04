# ✅ Razorpay Integration Checklist

## 🎯 Complete Setup in 30 Minutes

---

## Step 1: Create Razorpay Account (15 min)

### **A. Sign Up**
1. Go to https://razorpay.com
2. Click "Sign Up"
3. Enter business details:
   - Business Name: **DPCG - Dadar Parsee Colony Gymkhana**
   - Business Type: **Club/Association**
   - Contact: Your phone/email

### **B. Get Test API Keys**
1. Dashboard → Settings → API Keys
2. Click "Generate Test Keys"
3. Copy both keys:
   ```
   Key ID: rzp_test_xxxxxxxxxxxxxx
   Key Secret: xxxxxxxxxxxxxxxxxxxxxx
   ```
4. **Save these securely!**

---

## Step 2: Configure Supabase (5 min)

### **Add Environment Variables:**

1. Supabase Dashboard → Project Settings → Edge Functions
2. Add secrets:
   ```
   RAZORPAY_KEY_ID = rzp_test_xxxxxxxxxxxxxx
   RAZORPAY_KEY_SECRET = xxxxxxxxxxxxxxxxxxxxxx
   ```

---

## Step 3: Configure Frontend (2 min)

### **Create `.env.local` file:**

```bash
# In project root, create .env.local
NEXT_PUBLIC_RAZORPAY_KEY_ID=rzp_test_xxxxxxxxxxxxxx
```

---

## Step 4: Update Server Index (5 min)

### **Add payment routes to server:**

Edit `/supabase/functions/server/index.tsx`:

```typescript
import payments from './payments.ts';

// Add this line:
app.route('/make-server-34703121/payments', payments);
```

---

## Step 5: Test Payment Flow (10 min)

### **Test Cards (Razorpay Test Mode):**

**Credit Card:**
```
Card: 4111 1111 1111 1111
CVV: 123
Expiry: 12/25
OTP: 123456
```

**Debit Card:**
```
Card: 5104 0600 0000 0008
CVV: 123
Expiry: 12/25
```

**UPI:**
```
UPI ID: success@razorpay
```

**Net Banking:**
```
Select any bank → Enter any credentials
```

---

## Step 6: Test Workflow

### **Complete Test Flow:**

1. ✅ Member logs in
2. ✅ Goes to "My Subscriptions"
3. ✅ Clicks "Available Subscriptions" tab
4. ✅ Selects "Gymnasium Subscription"
5. ✅ Clicks "Subscribe Now"
6. ✅ Chooses start date
7. ✅ Clicks "Pay ₹3,009"
8. ✅ Razorpay checkout opens
9. ✅ Pays with test card/UPI
10. ✅ Payment succeeds
11. ✅ Subscription appears in "Active" tab
12. ✅ Receipt generated
13. ✅ Email sent (if configured)

---

## Step 7: Verify Database

### **Check data was created:**

```sql
-- Check subscription was created
SELECT * FROM member_subscriptions 
ORDER BY created_at DESC 
LIMIT 1;

-- Check payment was recorded
SELECT * FROM payments 
ORDER BY created_at DESC 
LIMIT 1;

-- Check receipt number generated
SELECT receipt_number, total, status 
FROM payments 
ORDER BY created_at DESC 
LIMIT 5;
```

---

## Step 8: Go Live (When Ready)

### **A. Complete Razorpay KYC:**
1. Dashboard → Account & Settings
2. Upload documents:
   - Club registration certificate
   - PAN card
   - Bank account details
   - Address proof
3. Wait for approval (1-2 days)

### **B. Get Live Keys:**
1. Dashboard → Settings → API Keys
2. Click "Generate Live Keys"
3. Replace test keys with live keys

### **C. Test with Real Money:**
```
Pay ₹1 using your own card
Verify everything works
Refund the ₹1 (optional)
```

### **D. Launch!**
```
Announce to members:
"Online subscriptions now available!"
```

---

## 🔒 Security Checklist

- [ ] API keys stored in environment variables (NOT in code)
- [ ] Test keys used for testing
- [ ] Live keys only in production
- [ ] Signature verification enabled
- [ ] HTTPS enabled (Supabase provides this)
- [ ] Member authentication required
- [ ] Amount validation on backend
- [ ] Payment webhook configured (future)

---

## 💰 Razorpay Fees

**Standard Pricing:**
- ✅ Credit Card: 2% + GST
- ✅ Debit Card: 2% + GST
- ✅ UPI: 2% + GST (free for <₹2000)
- ✅ Net Banking: 2% + GST

**Example:**
```
Member pays: ₹3,009
Razorpay fee: ₹60 (2%)
GST on fee: ₹11 (18% of fee)
You receive: ₹2,938
```

**Settlement:** Next business day

---

## 📧 Email Configuration (Optional)

### **For sending receipts via email:**

1. Use SendGrid/AWS SES
2. Add to Supabase Edge Function
3. Template the receipt email
4. Send on successful payment

**We can add this later!**

---

## 🧪 Testing Checklist

### **Test Cases:**

- [ ] Successful payment (card)
- [ ] Successful payment (UPI)
- [ ] Failed payment (insufficient funds)
- [ ] Payment timeout
- [ ] Member already has subscription
- [ ] Invalid member code
- [ ] Amount mismatch
- [ ] Duplicate payment prevention
- [ ] Receipt generation
- [ ] Database updates correctly
- [ ] Email sent (if configured)

---

## 🚨 Troubleshooting

### **Issue: Razorpay checkout doesn't open**
```
✅ Check NEXT_PUBLIC_RAZORPAY_KEY_ID is set
✅ Check Razorpay script loaded (browser console)
✅ Check for JavaScript errors
```

### **Issue: Payment succeeds but subscription not created**
```
✅ Check server logs
✅ Check payment verification endpoint
✅ Check database permissions
✅ Check Supabase connection
```

### **Issue: Signature verification fails**
```
✅ Check RAZORPAY_KEY_SECRET is correct
✅ Check order_id and payment_id match
✅ Check no extra spaces in secret key
```

### **Issue: Receipt not generated**
```
✅ Check receipt number generation logic
✅ Check payments table has receipt_number column
✅ Check database insert succeeded
```

---

## 📞 Support

**Razorpay Support:**
- Email: support@razorpay.com
- Phone: 080-68216821
- Docs: https://razorpay.com/docs

**Testing Resources:**
- Test Cards: https://razorpay.com/docs/payments/payments/test-card-details
- Webhooks: https://razorpay.com/docs/webhooks

---

## 🎯 Success Criteria

**You're ready to launch when:**

- [x] Test payment completes successfully
- [x] Subscription created in database
- [x] Payment recorded with receipt number
- [x] Member sees subscription in dashboard
- [x] Receipt can be downloaded
- [x] No errors in server logs
- [x] Live keys configured (for production)

---

## 🎊 You're Ready!

**Once all steps are complete:**

1. ✅ Razorpay account created
2. ✅ API keys configured
3. ✅ Test payment works
4. ✅ Database updates correctly
5. ✅ Ready to launch!

**Time to revolutionize DPCG subscriptions!** 🚀

**Members will LOVE this!** ✨
