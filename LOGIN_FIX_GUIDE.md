# Login Error Fix Guide - DPCG System

## Problem: "Invalid login credentials"

This error occurs because **member accounts in the database don't have corresponding Supabase Auth accounts yet**.

The DPCG system uses a two-step authentication:
1. **Supabase Auth** - Handles login/authentication
2. **Members Table** - Stores member data

These must be linked via the `auth_user_id` field in the members table.

---

## Solution: Create Auth Accounts for Members

### Option 1: Create Account for Admin (Fastest)

Run this in Supabase SQL Editor:

```sql
-- First, check if admin account exists in members table
SELECT id, mbr_code, mbr_email, auth_user_id, role 
FROM members 
WHERE mbr_email = 'admin@dpcg.club';
```

**If the admin row exists but `auth_user_id` is NULL**, you need to create the auth account.

#### Steps:

1. **Open Postman or use curl:**

```bash
curl -X POST https://YOUR_PROJECT_ID.supabase.co/functions/v1/make-server-34703121/admin/create-member-account \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_ANON_KEY" \
  -d '{
    "memberId": "ADMIN_MEMBER_ID_FROM_ABOVE_QUERY",
    "email": "admin@dpcg.club",
    "password": "admin@123",
    "memberCode": "ADMIN",
    "firstName": "Admin",
    "lastName": "User"
  }'
```

2. **Or use the Supabase Dashboard:**
   - Go to Authentication → Users
   - Click "Add User"
   - Email: `admin@dpcg.club`
   - Password: `admin@123`
   - Auto-confirm user: ✅ YES
   - Click "Create User"
   - Copy the User ID

3. **Link the auth account to the member:**

```sql
UPDATE members 
SET auth_user_id = 'PASTE_USER_ID_HERE',
    account_status = 'active'
WHERE mbr_email = 'admin@dpcg.club';
```

---

### Option 2: Create Auth Account for Test Member

To test the member dashboard, create a test member account:

```sql
-- Find a test member
SELECT id, mbr_code, mbr_firstname, mbr_lastname, mbr_email 
FROM members 
WHERE mbr_code = 'M001' -- or any member code
LIMIT 1;
```

**Using Supabase Dashboard:**
1. Go to Authentication → Users → Add User
2. Email: (use the email from query above)
3. Password: `DPCG@M001` (format: DPCG@MemberCode)
4. Auto-confirm user: ✅ YES
5. Copy the User ID
6. Run this SQL:

```sql
UPDATE members 
SET auth_user_id = 'PASTE_USER_ID_HERE',
    account_status = 'active'
WHERE mbr_code = 'M001';
```

---

### Option 3: Bulk Create All 1248 Member Accounts (Recommended)

This creates auth accounts for ALL members at once.

**Using Postman/curl:**

```bash
curl -X POST https://YOUR_PROJECT_ID.supabase.co/functions/v1/make-server-34703121/admin/create-all-accounts \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_ANON_KEY"
```

**What this does:**
- Creates Supabase Auth accounts for all 1248 members
- Password format: `DPCG@{member_code}` (e.g., `DPCG@M001`)
- Auto-confirms all emails
- Links auth accounts to member records
- Returns a detailed report

**Expected output:**
```json
{
  "success": true,
  "total": 1248,
  "successCount": 1248,
  "skippedCount": 0,
  "errorCount": 0,
  "passwordFormat": "DPCG@MemberCode"
}
```

---

## Verification Steps

After creating accounts, test the login:

### Test Admin Login:
- Email: `admin@dpcg.club`
- Password: `admin@123`
- Should redirect to: Admin Dashboard

### Test Member Login:
- Email: (member's email from database)
- Password: `DPCG@M001` (use their member code)
- Should redirect to: Member Dashboard

---

## Common Issues & Solutions

### Issue 1: "User already registered"
**Solution:** The auth account exists but isn't linked. Run:

```sql
-- Find the auth user ID
-- Go to Supabase Dashboard → Authentication → Users
-- Search for the email and copy the User ID

-- Then link it
UPDATE members 
SET auth_user_id = 'PASTE_USER_ID_HERE'
WHERE mbr_email = 'member@email.com';
```

### Issue 2: "Email not confirmed"
**Solution:** In Supabase Dashboard → Authentication → Users:
- Find the user
- Click the three dots menu
- Select "Confirm email"

### Issue 3: "Invalid email format"
**Solution:** Check that member emails are valid:

```sql
-- Find members with invalid emails
SELECT mbr_code, mbr_email 
FROM members 
WHERE mbr_email NOT LIKE '%@%.%' 
   OR mbr_email IS NULL;
```

Fix invalid emails before creating auth accounts.

---

## Password Format Reference

The system uses this password format for all members:

```
DPCG@{MemberCode}
```

**Examples:**
- Member M001 → Password: `DPCG@M001`
- Member M123 → Password: `DPCG@M123`
- Member M1234 → Password: `DPCG@M1234`
- Admin → Password: `admin@123`

---

## Quick Checklist

- [ ] Member exists in `members` table
- [ ] Member has valid email address
- [ ] Auth user created in Supabase Auth
- [ ] Email is confirmed in Supabase Auth
- [ ] `auth_user_id` in members table matches Auth User ID
- [ ] `account_status` is set to 'active'
- [ ] Password matches the format: `DPCG@{MemberCode}`

---

## Alternative: Create Test Member from Scratch

If you want to create a completely new test member:

```sql
-- 1. Insert a new member
INSERT INTO members (
  mbr_code,
  mbr_firstname,
  mbr_lastname,
  mbr_email,
  mbr_mobile,
  mbr_category,
  status,
  role,
  account_status
) VALUES (
  'TEST001',
  'Test',
  'Member',
  'test@dpcg.club',
  '9876543210',
  'OM',
  'N',
  'member',
  'pending'
) RETURNING id;

-- 2. Copy the returned ID, then create auth account via Supabase Dashboard
-- Email: test@dpcg.club
-- Password: DPCG@TEST001

-- 3. Link them (replace with actual IDs)
UPDATE members 
SET auth_user_id = 'AUTH_USER_ID_FROM_DASHBOARD',
    account_status = 'active'
WHERE mbr_code = 'TEST001';
```

---

## Need Help?

If you're still having issues:

1. **Check Supabase Logs:**
   - Go to Supabase Dashboard → Logs → API Logs
   - Look for authentication errors

2. **Check Browser Console:**
   - Press F12
   - Look for errors in the Console tab

3. **Verify Environment:**
   - Confirm SUPABASE_URL and SUPABASE_ANON_KEY are set correctly

4. **Test the server endpoint:**
   ```bash
   curl https://YOUR_PROJECT_ID.supabase.co/functions/v1/make-server-34703121/health
   ```
   Should return: `{"status":"ok"}`
