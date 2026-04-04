# ✅ DPCG System - Testing Checklist

Use this checklist to verify everything is working correctly!

---

## 🔐 **Test 1: Admin Login**

1. Go to login page
2. Enter credentials:
   - Email: `admin@dpcg.club`
   - Password: `admin@123`
3. Click "Sign In"

**✅ Expected Result**: You should see the Admin Dashboard with stats and quick actions

---

## 👤 **Test 2: Member Login**

1. Log out from admin account
2. Go to login page
3. Enter credentials:
   - Email: `paulad.sattha@gmail.com` (or any other member email)
   - Password: `DPCG@O00500` (format: `DPCG@{MemberCode}`)
4. Click "Sign In"

**✅ Expected Result**: You should see the Member Dashboard with:
- Profile card showing member details
- Stats (bookings, payments, complaints)
- Quick action buttons

---

## 💳 **Test 3: Member Payment View**

**As a logged-in member:**

1. Click "Payments" in the navigation menu
2. Verify you see the payments page

**✅ Expected Result**: 
- Should show payment history table
- Should display pending amount if member has bills
- Should show "Amount", "Tax", and "Total" columns
- Should allow filtering by status (All/Pending/Paid)
- Search should work

---

## 🏛️ **Test 4: Admin Payment Management**

**As logged-in admin:**

1. Go to Admin Dashboard
2. Click "Payments" tab in the top navigation
3. Verify payment management interface loads

**✅ Expected Result**:
- Should show 419 billing records
- Stats cards showing pending, paid, and overdue amounts
- Able to filter by status and payment type
- Search by member code works
- "Mark as Paid" button visible for pending payments
- "Export CSV" button works

**Try marking a payment as paid:**
1. Find a pending payment
2. Click "Mark Paid" button
3. Confirm the action

**✅ Expected Result**: 
- Payment status changes to "paid"
- Stats update automatically
- Success message appears

---

## 📝 **Test 5: Complaints System**

**As a logged-in member:**

1. Click "Complaints" in navigation
2. Click "Submit New Complaint"
3. Fill out the form:
   - Title: "Test Complaint"
   - Category: Select any
   - Description: "This is a test"
   - Priority: "Medium"
4. Click "Submit Complaint"

**✅ Expected Result**:
- Form submits successfully
- Confirmation message appears
- Complaint appears in the list

---

## 📅 **Test 6: Bookings**

**As a logged-in member:**

1. Click "Bookings" in navigation
2. Verify bookings page loads

**✅ Expected Result**:
- Should see booking interface
- Facility list displays
- Calendar or booking form visible

---

## 🔄 **Test 7: Data Upload (Admin Only)**

**As logged-in admin:**

1. Go to Admin Dashboard
2. Click "Upload Billing Data" tab
3. Verify the BillingDataUploader component loads

**✅ Expected Result**:
- File upload interface visible
- Shows "419 records uploaded successfully" (from previous upload)
- Instructions and schema inspection available

---

## 📊 **Test 8: Real-Time Data Verification**

**Verify in Supabase Dashboard:**

1. Go to https://supabase.com/dashboard
2. Open your project
3. Click "Table Editor"
4. Check these tables:

### Members Table:
- Should have 1,248 rows ✅
- Columns: `mbr_code`, `mbr_firstname`, `mbr_email`, etc.

### Payments Table:
- Should have 419 rows ✅
- Columns: `mbr_code`, `payment_type`, `amount`, `tax`, `total`, `status`, `notes`
- Check `payment_type` = `"subscription"` for all rows
- Check `status` = `"pending"` or `"paid"`

### Complaints Table:
- Should have your test complaint
- Check if member code is correct

---

## 🚨 **Common Issues & Solutions**

### Issue: "No payments showing for member"
**Check**: 
- Is the member code in the payments table?
- Run this SQL in Supabase:
  ```sql
  SELECT * FROM payments WHERE mbr_code = 'O00500' LIMIT 5;
  ```

### Issue: "Can't log in as member"
**Check**:
- Was the bulk account creation run?
- Is the password format correct? (`DPCG@MemberCode`)
- Check browser console for errors (F12)

### Issue: "Payment stats not updating"
**Solution**: 
- Refresh the page
- Check if database connection is active
- Verify RLS policies allow reading

### Issue: "Slow loading"
**Check**:
- Number of records being fetched (pagination should help)
- Network connection to Supabase
- Browser cache (try Ctrl+Shift+R to hard refresh)

---

## 🎯 **Performance Checks**

### Page Load Times (should be under 3 seconds):
- ⏱️ Dashboard: ___ seconds
- ⏱️ Payments page: ___ seconds
- ⏱️ Admin payment management: ___ seconds

### Database Queries (check in Supabase logs):
- ✅ Payments query returns in < 1 second
- ✅ Member data loads instantly
- ✅ No duplicate queries

---

## 📱 **Mobile Responsiveness Test**

**Test on mobile or resize browser to mobile width (< 768px):**

1. Dashboard cards should stack vertically ✅
2. Navigation should show mobile menu ✅
3. Payment table should show mobile card view ✅
4. All buttons should be easily tappable ✅

---

## 🔒 **Security Verification**

### Row Level Security (RLS) Test:

**As a member:**
1. Open browser console (F12)
2. Try to fetch another member's payments:
   ```javascript
   // This should FAIL (not return other member's data)
   const { data } = await supabase
     .from('payments')
     .select('*')
     .eq('mbr_code', 'SOME_OTHER_MEMBER_CODE');
   ```

**✅ Expected Result**: Should only return current member's data

### Admin Access Test:

**As admin:**
1. Should see ALL members' data ✅
2. Should be able to mark any payment as paid ✅
3. Should access all admin-only features ✅

---

## ✅ **Final Checklist**

Before going live, confirm:

- [ ] Admin can log in successfully
- [ ] Members can log in successfully
- [ ] Payments display correctly for members
- [ ] Admin can manage all 419 payments
- [ ] Complaints system works
- [ ] Bookings page loads
- [ ] Data is secure (RLS working)
- [ ] Mobile view works properly
- [ ] No console errors in browser (F12)
- [ ] All 1,248 members are in database
- [ ] All 419 billing records are uploaded
- [ ] Password format is documented
- [ ] Admin password has been changed (recommended)

---

## 🎉 **All Tests Passed?**

**Congratulations!** Your DPCG Sports Club Management System is ready for production use! 🚀

**Next Steps:**
1. Deploy to Vercel (see DEPLOYMENT_GUIDE.md)
2. Send login credentials to members
3. Train admin staff on payment management
4. Monitor first week of usage
5. Gather feedback from members

**Need Help?** Check the DEPLOYMENT_GUIDE.md for troubleshooting tips!
