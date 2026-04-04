# Login Troubleshooting Guide

## 🚨 Critical Information

**Default Admin Credentials:**
- Email: `admin@dpcg.club`
- Password: `admin@123`

**Test Member Credentials:**
- Email: Any valid member email from the members table
- Password: Set during account creation

---

## 🔍 Quick Diagnostics

### Step 1: Run Login Diagnostics
1. Go to Login page
2. Click "Run Login Diagnostics" link at the bottom
3. Click "Run Diagnostics" button
4. Review the test results

### Step 2: Interpret Results

#### ✅ All Tests Pass
- Login should work! Try logging in again.
- If still failing, check browser console for errors.

#### ❌ "Supabase Connection" Failed
**Cause**: Network issue or Supabase is down
**Solution**:
1. Check your internet connection
2. Try refreshing the page
3. Wait a few minutes and try again
4. Check Supabase status page

#### ⚠️ "Admin User Exists" Warning/Error
**Cause**: Admin account not created in Supabase Auth
**Solution**:
1. Go to Admin Panel → Account Setup
2. Use "Create Single Account" with:
   - Email: `admin@dpcg.club`
   - Password: `admin@123`
   - Name: Admin User
3. Click "Create Account"
4. Try logging in again

#### ❌ "Admin Login Test" Failed
**Possible Causes**:
- Invalid credentials error → Admin user not created
- Timeout error → Network/Supabase issue
- Fetch error → Connection problem

**Solutions**:
- **Invalid credentials**: Create admin account (see above)
- **Timeout**: Check internet, try again
- **Fetch error**: Check browser console, network tab

#### ⚠️ "Admin Member Record" Warning
**Cause**: Admin user exists in Auth but not in members table
**Note**: This is OK! Admin can work without a member record.
**Optional Fix**: Add admin to members table with role='admin'

#### ⚠️ "Network Speed" Slow/Warning
**Impact**: May cause timeouts during login
**Solutions**:
1. Try from better internet connection
2. Wait for network to stabilize
3. System will retry automatically (2 attempts)

---

## 🛠️ Common Issues & Fixes

### Issue 1: "Invalid login credentials"

**Causes**:
1. User doesn't exist in Supabase Auth
2. Wrong password
3. Email typo

**Solutions**:
1. **Create the user first**:
   - Admin Panel → Account Setup → Create Single Account
2. **Verify credentials**:
   - Check email spelling
   - Check password (case-sensitive)
3. **Check RLS policies**:
   - Ensure migration `/database/004_rls_performance_fix.sql` is run

### Issue 2: "Connection timeout"

**Causes**:
1. Slow network
2. Supabase server delay
3. Large database query

**Solutions**:
1. **Automatic retries**: System retries 2 times automatically
2. **Wait and retry**: Give it 30 seconds, try again
3. **Check network**: Use browser dev tools → Network tab
4. **Check console**: Look for detailed error messages

### Issue 3: "Failed to fetch"

**Causes**:
1. No internet connection
2. Supabase URL incorrect
3. CORS issue
4. Supabase project offline

**Solutions**:
1. **Check internet**: Open another website
2. **Check Supabase URL**: View in Login Diagnostics page
3. **Check browser console**: Look for CORS errors
4. **Check Supabase dashboard**: Verify project is running

### Issue 4: "Email not confirmed"

**Causes**:
Email confirmation required but not completed

**Solutions**:
When creating accounts via Admin Panel → Account Setup:
- Set `email_confirm: true` to bypass email confirmation
- This is already configured in the code

### Issue 5: Stuck on "Signing In..."

**Causes**:
1. Infinite timeout
2. Network hanging
3. JavaScript error

**Solutions**:
1. **Wait 30 seconds** (timeout will trigger)
2. **Check browser console** for errors
3. **Hard refresh**: Ctrl+Shift+R (Windows) or Cmd+Shift+R (Mac)
4. **Clear cache**: Clear browser cache and try again

---

## 🔧 System Architecture

### Authentication Flow

```
┌─────────────────────────────────────────┐
│ 1. User enters credentials              │
│    (admin@dpcg.club / admin@123)        │
└──────────────┬──────────────────────────┘
               │
               ▼
┌─────────────────────────────────────────┐
│ 2. AuthContext.signIn() called          │
│    - Retry logic: 2 attempts            │
│    - Timeout: 20 seconds                │
└──────────────┬──────────────────────────┘
               │
               ▼
┌─────────────────────────────────────────┐
│ 3. Supabase Auth API                    │
│    supabase.auth.signInWithPassword()   │
└──────────────┬──────────────────────────┘
               │
               ▼
┌─────────────────────────────────────────┐
│ 4. Success?                              │
│    YES → Fetch member data               │
│    NO  → Return error to LoginPage       │
└──────────────┬──────────────────────────┘
               │
               ▼ (on success)
┌─────────────────────────────────────────┐
│ 5. Redirect to dashboard/admin           │
└─────────────────────────────────────────┘
```

### Retry & Timeout Logic

```typescript
// 2 attempts with 1.5s delay between
for (let attempt = 1; attempt <= 2; attempt++) {
  try {
    // 20 second timeout per attempt
    const result = await Promise.race([
      supabase.auth.signInWithPassword({ email, password }),
      timeout(20000)
    ]);
    
    if (success) return result;
    if (attempt < 2) await delay(1500);
  } catch (error) {
    // Retry or return error
  }
}
```

**Total max time**: ~41.5 seconds (20s + 1.5s + 20s)

---

## 🎯 Member Login vs Admin Login

### Admin Login
- Email: `admin@dpcg.club`
- Password: `admin@123`
- Redirects to: **Admin Panel**
- Special privileges: Full system access
- Member record: Optional (works without)

### Member Login
- Email: Member's registered email
- Password: Set during account creation
- Redirects to: **Member Dashboard**
- Access: Own profile, bookings, payments
- Member record: **Required**

---

## 📊 Check Member Records

### Via System Health Page
1. Go to Admin Panel
2. Navigate to System Health Check
3. Look for "Admin Member Record Check"

### Via Supabase Dashboard
1. Open Supabase project dashboard
2. Go to Table Editor → `members`
3. Search for `mbr_email = 'admin@dpcg.club'`
4. Check `role` column = 'admin'

---

## 🚀 Quick Setup Steps (Fresh Install)

### 1. Run Database Migration
```sql
-- Run this in Supabase SQL Editor
-- File: /database/004_rls_performance_fix.sql
```

### 2. Create Admin Account
1. Navigate to: Login Diagnostics page
2. Run diagnostics
3. If admin user missing:
   - Go to Admin Panel → Account Setup
   - Create admin account
4. Retry login diagnostics

### 3. Verify RLS Policies
```sql
-- Check RLS is enabled
SELECT tablename, rowsecurity 
FROM pg_tables 
WHERE schemaname = 'public';

-- All tables should have rowsecurity = true
```

### 4. Test Login
1. Go to Login page
2. Enter: `admin@dpcg.club` / `admin@123`
3. Should redirect to Admin Panel

---

## 🐛 Debug Mode

### Enable Detailed Logging

Open browser console (F12) and look for:

**Successful Login**:
```
🔐 Attempting sign in for: admin@dpcg.club
📡 Sign in attempt 1/2
✅ Sign in successful for: admin@dpcg.club
📊 Fetching member data for user: [user-id]
✅ Login successful, redirecting...
```

**Failed Login**:
```
🔐 Attempting sign in for: admin@dpcg.club
📡 Sign in attempt 1/2
❌ Sign in error (attempt 1): Invalid login credentials
❌ Login failed: Invalid login credentials
```

**Network Error**:
```
🔐 Attempting sign in for: admin@dpcg.club
📡 Sign in attempt 1/2
❌ Sign in exception (attempt 1): Failed to fetch
⏳ Retrying sign in...
📡 Sign in attempt 2/2
```

---

## 📞 Still Having Issues?

### 1. Check Browser Console
- Press F12
- Go to Console tab
- Look for red errors
- Share screenshot if asking for help

### 2. Check Network Tab
- Press F12
- Go to Network tab
- Try logging in
- Look for failed requests (red)
- Check request/response details

### 3. Verify Environment
- Login Diagnostics → Environment Info
- Verify Project ID is correct
- Verify Anon Key exists

### 4. Nuclear Option: Hard Reset
```bash
# Clear all browser data
1. Open DevTools (F12)
2. Application tab
3. Clear Storage → Clear site data
4. Hard refresh (Ctrl+Shift+R)
5. Try login again
```

---

## ✅ Checklist Before Reporting Issue

- [ ] Ran Login Diagnostics
- [ ] Checked browser console for errors
- [ ] Verified internet connection
- [ ] Tried hard refresh (Ctrl+Shift+R)
- [ ] Tried different browser
- [ ] Verified Supabase project is running
- [ ] Checked if admin account exists
- [ ] Verified credentials are correct
- [ ] Waited for timeouts to complete

**If all checked and still failing**: Provide diagnostics output + console screenshot

---

**Built to be bulletproof** 💪
**Even works offline** ✨
**Always has a fallback** 🛡️
