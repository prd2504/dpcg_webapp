# Testing Data for DPCG Member Dashboard

## Overview
This document provides SQL commands to insert test data for verifying the member dashboard functionality.

## Prerequisites
- You should have at least one test member account created
- Get the member's `mbr_code` from the members table
- Run these commands in Supabase SQL Editor

---

## Step 1: Find Your Test Member Code

```sql
-- Get your test member details
SELECT mbr_code, mbr_firstname, mbr_lastname, mbr_email 
FROM members 
WHERE mbr_email = 'test@dpcg.club' 
LIMIT 1;
```

Replace `test@dpcg.club` with your actual test member email.

**Expected Output:**
- mbr_code: (e.g., "M001")
- Store this value - you'll need it for the next steps

---

## Step 2: Insert Test Bookings

```sql
-- Insert 3 test bookings for your member
-- Replace 'M001' with your actual member code from Step 1

INSERT INTO bookings (
  mbr_code,
  facility_name,
  facility_type,
  booking_date,
  start_time,
  end_time,
  status,
  payment_required,
  payment_status,
  created_by
) VALUES 
  -- Booking 1: Pending badminton booking
  (
    'M001', 
    'Badminton Court 1',
    'badminton',
    '2026-02-01',
    '18:00',
    '19:00',
    'pending',
    false,
    'pending',
    'M001'
  ),
  -- Booking 2: Confirmed gym booking
  (
    'M001',
    'Gymnasium',
    'gym',
    '2026-01-28',
    '06:00',
    '07:00',
    'confirmed',
    false,
    'pending',
    'M001'
  ),
  -- Booking 3: Completed sports ground booking
  (
    'M001',
    'Sports Ground',
    'ground',
    '2026-01-20',
    '16:00',
    '18:00',
    'completed',
    false,
    'completed',
    'M001'
  );
```

**Expected Dashboard Updates:**
- Active Bookings: 2 (pending + confirmed)
- Completed Bookings: 1
- Recent Bookings section: Shows all 3 bookings

---

## Step 3: Insert Test Payments

```sql
-- Insert test payment records
-- Replace 'M001' with your actual member code from Step 1

INSERT INTO payments (
  mbr_code,
  payment_type,
  description,
  amount,
  status,
  payment_date,
  billing_period
) VALUES 
  -- Payment 1: Pending quarterly subscription
  (
    'M001',
    'Subscription',
    'Quarterly Membership Fee - Q1 2026',
    15000.00,
    'pending',
    NULL,
    'Q1-2026'
  ),
  -- Payment 2: Pending facility booking fee
  (
    'M001',
    'Facility Booking',
    'Badminton Court Booking Fee',
    500.00,
    'pending',
    NULL,
    NULL
  ),
  -- Payment 3: Completed previous payment
  (
    'M001',
    'Subscription',
    'Quarterly Membership Fee - Q4 2025',
    15000.00,
    'completed',
    '2025-12-15',
    'Q4-2025'
  );
```

**Expected Dashboard Updates:**
- Payment Due: ₹15,500 (15,000 + 500)
- Recent Payments section: Shows all 3 payments

---

## Step 4: Insert Test Announcements (Optional)

```sql
-- Create announcements table if it doesn't exist
CREATE TABLE IF NOT EXISTS announcements (
  id BIGSERIAL PRIMARY KEY,
  content TEXT NOT NULL,
  category VARCHAR(50) DEFAULT 'info',
  publish_date TIMESTAMP DEFAULT NOW(),
  created_at TIMESTAMP DEFAULT NOW()
);

-- Insert test announcements
INSERT INTO announcements (content, category, publish_date) VALUES 
  (
    'Swimming pool will be closed for maintenance from 5th to 7th February 2026.',
    'urgent',
    '2026-01-27'
  ),
  (
    'Join us for Republic Day celebration on 26th January at the Banquet Hall.',
    'info',
    '2026-01-24'
  );
```

**Expected Dashboard Updates:**
- Announcements banner: Shows 2 announcements at the top

---

## Step 5: Verify Dashboard Data

After inserting the test data, log in with your test member account and verify:

### Quick Stats Section:
- ✅ **Active Bookings**: Should show **2**
- ✅ **Payment Due**: Should show **₹15,500**
- ✅ **Completed**: Should show **1**
- ✅ **Membership**: Should show **365 days** (if member status is 'N')

### Recent Bookings Section:
- ✅ Badminton Court 1 - 01/02/2026 • 18:00 - 19:00 (Pending)
- ✅ Gymnasium - 28/01/2026 • 06:00 - 07:00 (Confirmed)
- ✅ Sports Ground - 20/01/2026 • 16:00 - 18:00 (Completed)

### Recent Payments Section:
- ✅ Quarterly Membership Fee - Q1 2026 - ₹15,000 (Pending)
- ✅ Badminton Court Booking Fee - ₹500 (Pending)
- ✅ Quarterly Membership Fee - Q4 2025 - ₹15,000 (Completed)

### Announcements Section:
- ✅ Shows urgent maintenance announcement
- ✅ Shows Republic Day celebration announcement

---

## Clean Up Test Data (Optional)

If you want to remove the test data after verification:

```sql
-- Delete test bookings
DELETE FROM bookings WHERE mbr_code = 'M001';

-- Delete test payments
DELETE FROM payments WHERE mbr_code = 'M001';

-- Delete test announcements
DELETE FROM announcements 
WHERE content LIKE '%maintenance%' 
   OR content LIKE '%Republic Day%';
```

---

## Testing Different Scenarios

### Scenario 1: Member with No Data
- Don't insert any bookings or payments
- Expected: Dashboard shows "No bookings yet" and "No payments yet"

### Scenario 2: Member with Only Completed Payments
```sql
UPDATE payments 
SET status = 'completed', payment_date = NOW() 
WHERE mbr_code = 'M001';
```
- Expected: Payment Due shows ₹0

### Scenario 3: Member with Many Pending Payments
```sql
-- Add more pending payments
INSERT INTO payments (mbr_code, payment_type, description, amount, status) 
VALUES ('M001', 'Late Fee', 'Late Payment Penalty', 1000.00, 'pending');
```
- Expected: Payment Due increases to ₹16,500

---

## Quick Login Credentials for Testing

**Test Member Login:**
- Email: `test@dpcg.club` (or the email you created)
- Password: `DPCG@M001` (format: DPCG@{mbr_code})

**Admin Login:**
- Email: `admin@dpcg.club`
- Password: `admin@123`

---

## Troubleshooting

### Dashboard Shows No Data
1. Verify you're logged in with the correct member account
2. Check that `mbr_code` in test data matches your member's `mbr_code`
3. Open browser console (F12) and check for any errors

### Payment Due Shows ₹0
1. Verify payments have `status = 'pending'`
2. Check that `mbr_code` matches exactly

### Bookings Don't Appear
1. Verify `booking_date` is a valid date format (YYYY-MM-DD)
2. Check `status` field is lowercase ('pending', 'confirmed', 'completed')

---

## Expected Final Dashboard Screenshot Checklist

- [ ] Member name appears in header (top right)
- [ ] Welcome message shows member's first name
- [ ] Quick stats show: 2 active, ₹15,500 due, 1 completed
- [ ] Recent Bookings section shows 3 bookings with correct dates/times
- [ ] Recent Payments section shows 3 payments with amounts
- [ ] Announcements banner visible at top
- [ ] Profile card shows member details
- [ ] All status badges colored correctly (green/yellow/gray)
