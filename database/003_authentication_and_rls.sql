-- =====================================================
-- MIGRATION 003: Authentication & Row Level Security
-- =====================================================
-- Purpose: Add authentication columns, enable RLS, create security policies
-- Date: 2026-01-03
-- =====================================================

-- =====================================================
-- STEP 1: ADD AUTH COLUMNS TO MEMBERS TABLE
-- =====================================================

-- Add auth_user_id column (links to auth.users table)
ALTER TABLE members 
ADD COLUMN IF NOT EXISTS auth_user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE;

-- Add role column for access control
ALTER TABLE members 
ADD COLUMN IF NOT EXISTS role TEXT DEFAULT 'member' 
CHECK (role IN ('member', 'staff', 'admin'));

-- Add status column for account management
ALTER TABLE members 
ADD COLUMN IF NOT EXISTS account_status TEXT DEFAULT 'pending' 
CHECK (account_status IN ('pending', 'active', 'suspended', 'inactive'));

-- Add password reset tracking
ALTER TABLE members 
ADD COLUMN IF NOT EXISTS last_login_at TIMESTAMPTZ;

ALTER TABLE members 
ADD COLUMN IF NOT EXISTS password_changed_at TIMESTAMPTZ;

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_members_auth_user_id ON members(auth_user_id);
CREATE INDEX IF NOT EXISTS idx_members_role ON members(role);
CREATE INDEX IF NOT EXISTS idx_members_account_status ON members(account_status);

COMMENT ON COLUMN members.auth_user_id IS 'Links to auth.users table for authentication';
COMMENT ON COLUMN members.role IS 'User role: member (default), staff, admin';
COMMENT ON COLUMN members.account_status IS 'Account status: pending, active, suspended, inactive';

-- =====================================================
-- STEP 2: ENABLE ROW LEVEL SECURITY (RLS) ON ALL TABLES
-- =====================================================

-- Enable RLS on all tables (makes them "Restricted")
ALTER TABLE members ENABLE ROW LEVEL SECURITY;
ALTER TABLE subscription_types ENABLE ROW LEVEL SECURITY;
ALTER TABLE member_subscriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE bookings ENABLE ROW LEVEL SECURITY;
ALTER TABLE payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE complaints ENABLE ROW LEVEL SECURITY;
ALTER TABLE events ENABLE ROW LEVEL SECURITY;
ALTER TABLE announcements ENABLE ROW LEVEL SECURITY;
ALTER TABLE activity_log ENABLE ROW LEVEL SECURITY;

-- =====================================================
-- STEP 3: CREATE HELPER FUNCTIONS FOR RLS
-- =====================================================

-- Function to check if current user is admin
CREATE OR REPLACE FUNCTION is_admin()
RETURNS BOOLEAN AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM members
    WHERE auth_user_id = auth.uid()
    AND role = 'admin'
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to check if current user is staff or admin
CREATE OR REPLACE FUNCTION is_staff_or_admin()
RETURNS BOOLEAN AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM members
    WHERE auth_user_id = auth.uid()
    AND role IN ('staff', 'admin')
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to get current user's member code
CREATE OR REPLACE FUNCTION current_member_code()
RETURNS TEXT AS $$
BEGIN
  RETURN (
    SELECT mbr_code FROM members
    WHERE auth_user_id = auth.uid()
    LIMIT 1
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- =====================================================
-- STEP 4: RLS POLICIES FOR MEMBERS TABLE
-- =====================================================

-- Drop existing policies if any
DROP POLICY IF EXISTS "Members can view own data" ON members;
DROP POLICY IF EXISTS "Staff can view all members" ON members;
DROP POLICY IF EXISTS "Members can update own data" ON members;
DROP POLICY IF EXISTS "Admins can update any member" ON members;
DROP POLICY IF EXISTS "Admins can insert members" ON members;
DROP POLICY IF EXISTS "Admins can delete members" ON members;

-- Policy: Members can view their own data
CREATE POLICY "Members can view own data"
ON members
FOR SELECT
TO authenticated
USING (auth.uid() = auth_user_id);

-- Policy: Staff can view all members
CREATE POLICY "Staff can view all members"
ON members
FOR SELECT
TO authenticated
USING (is_staff_or_admin());

-- Policy: Members can update their own data (limited fields)
CREATE POLICY "Members can update own data"
ON members
FOR UPDATE
TO authenticated
USING (auth.uid() = auth_user_id)
WITH CHECK (
  auth.uid() = auth_user_id
  -- Prevent members from changing their role or member code
  AND role = (SELECT role FROM members WHERE auth_user_id = auth.uid())
  AND mbr_code = (SELECT mbr_code FROM members WHERE auth_user_id = auth.uid())
);

-- Policy: Admins can update anyone
CREATE POLICY "Admins can update any member"
ON members
FOR UPDATE
TO authenticated
USING (is_admin());

-- Policy: Admins can insert new members
CREATE POLICY "Admins can insert members"
ON members
FOR INSERT
TO authenticated
WITH CHECK (is_admin());

-- Policy: Admins can delete members
CREATE POLICY "Admins can delete members"
ON members
FOR DELETE
TO authenticated
USING (is_admin());

-- =====================================================
-- STEP 5: RLS POLICIES FOR SUBSCRIPTION_TYPES
-- =====================================================

DROP POLICY IF EXISTS "Anyone authenticated can view subscription types" ON subscription_types;
DROP POLICY IF EXISTS "Admins can manage subscription types" ON subscription_types;

-- Everyone can read subscription types
CREATE POLICY "Anyone authenticated can view subscription types"
ON subscription_types
FOR SELECT
TO authenticated
USING (true);

-- Only admins can modify
CREATE POLICY "Admins can manage subscription types"
ON subscription_types
FOR ALL
TO authenticated
USING (is_admin())
WITH CHECK (is_admin());

-- =====================================================
-- STEP 6: RLS POLICIES FOR MEMBER_SUBSCRIPTIONS
-- =====================================================

DROP POLICY IF EXISTS "Members can view own subscriptions" ON member_subscriptions;
DROP POLICY IF EXISTS "Staff can view all subscriptions" ON member_subscriptions;
DROP POLICY IF EXISTS "Members can create own subscriptions" ON member_subscriptions;
DROP POLICY IF EXISTS "Staff can create any subscriptions" ON member_subscriptions;
DROP POLICY IF EXISTS "Staff can update subscriptions" ON member_subscriptions;

-- Members can view their own subscriptions
CREATE POLICY "Members can view own subscriptions"
ON member_subscriptions
FOR SELECT
TO authenticated
USING (mbr_code = current_member_code());

-- Staff can view all subscriptions
CREATE POLICY "Staff can view all subscriptions"
ON member_subscriptions
FOR SELECT
TO authenticated
USING (is_staff_or_admin());

-- Members can create their own subscriptions (for self-service online payment)
CREATE POLICY "Members can create own subscriptions"
ON member_subscriptions
FOR INSERT
TO authenticated
WITH CHECK (mbr_code = current_member_code());

-- Staff can create any subscriptions
CREATE POLICY "Staff can create any subscriptions"
ON member_subscriptions
FOR INSERT
TO authenticated
WITH CHECK (is_staff_or_admin());

-- Staff can update any subscriptions
CREATE POLICY "Staff can update subscriptions"
ON member_subscriptions
FOR UPDATE
TO authenticated
USING (is_staff_or_admin());

-- =====================================================
-- STEP 7: RLS POLICIES FOR PAYMENTS
-- =====================================================

DROP POLICY IF EXISTS "Members can view own payments" ON payments;
DROP POLICY IF EXISTS "Staff can view all payments" ON payments;
DROP POLICY IF EXISTS "Authenticated users can insert payments" ON payments;

-- Members can view their own payments
CREATE POLICY "Members can view own payments"
ON payments
FOR SELECT
TO authenticated
USING (mbr_code = current_member_code());

-- Staff can view all payments
CREATE POLICY "Staff can view all payments"
ON payments
FOR SELECT
TO authenticated
USING (is_staff_or_admin());

-- Authenticated users can insert payments (for online payments)
-- The backend will validate the member_code matches the user
CREATE POLICY "Authenticated users can insert payments"
ON payments
FOR INSERT
TO authenticated
WITH CHECK (
  mbr_code = current_member_code() OR is_staff_or_admin()
);

-- =====================================================
-- STEP 8: RLS POLICIES FOR BOOKINGS
-- =====================================================

DROP POLICY IF EXISTS "Members can view own bookings" ON bookings;
DROP POLICY IF EXISTS "Staff can view all bookings" ON bookings;
DROP POLICY IF EXISTS "Members can create own bookings" ON bookings;
DROP POLICY IF EXISTS "Members can update own bookings" ON bookings;
DROP POLICY IF EXISTS "Staff can manage all bookings" ON bookings;

-- Members can view their own bookings
CREATE POLICY "Members can view own bookings"
ON bookings
FOR SELECT
TO authenticated
USING (mbr_code = current_member_code());

-- Staff can view all bookings
CREATE POLICY "Staff can view all bookings"
ON bookings
FOR SELECT
TO authenticated
USING (is_staff_or_admin());

-- Members can create their own bookings
CREATE POLICY "Members can create own bookings"
ON bookings
FOR INSERT
TO authenticated
WITH CHECK (mbr_code = current_member_code());

-- Members can update their own bookings (only if status is pending)
CREATE POLICY "Members can update own bookings"
ON bookings
FOR UPDATE
TO authenticated
USING (
  mbr_code = current_member_code() 
  AND status = 'pending'
);

-- Staff can manage all bookings
CREATE POLICY "Staff can manage all bookings"
ON bookings
FOR ALL
TO authenticated
USING (is_staff_or_admin())
WITH CHECK (is_staff_or_admin());

-- =====================================================
-- STEP 9: RLS POLICIES FOR COMPLAINTS
-- =====================================================

DROP POLICY IF EXISTS "Members can view own complaints" ON complaints;
DROP POLICY IF EXISTS "Staff can view all complaints" ON complaints;
DROP POLICY IF EXISTS "Members can create complaints" ON complaints;
DROP POLICY IF EXISTS "Staff can update complaints" ON complaints;

-- Members can view their own complaints
CREATE POLICY "Members can view own complaints"
ON complaints
FOR SELECT
TO authenticated
USING (mbr_code = current_member_code());

-- Staff can view all complaints
CREATE POLICY "Staff can view all complaints"
ON complaints
FOR SELECT
TO authenticated
USING (is_staff_or_admin());

-- Members can create complaints
CREATE POLICY "Members can create complaints"
ON complaints
FOR INSERT
TO authenticated
WITH CHECK (mbr_code = current_member_code());

-- Staff can update complaints (to respond)
CREATE POLICY "Staff can update complaints"
ON complaints
FOR UPDATE
TO authenticated
USING (is_staff_or_admin());

-- =====================================================
-- STEP 10: RLS POLICIES FOR EVENTS
-- =====================================================

DROP POLICY IF EXISTS "Anyone can view events" ON events;
DROP POLICY IF EXISTS "Staff can manage events" ON events;

-- Everyone can view events
CREATE POLICY "Anyone can view events"
ON events
FOR SELECT
TO authenticated
USING (true);

-- Staff can create/update/delete events
CREATE POLICY "Staff can manage events"
ON events
FOR ALL
TO authenticated
USING (is_staff_or_admin())
WITH CHECK (is_staff_or_admin());

-- =====================================================
-- STEP 11: RLS POLICIES FOR ANNOUNCEMENTS
-- =====================================================

DROP POLICY IF EXISTS "Anyone can view announcements" ON announcements;
DROP POLICY IF EXISTS "Staff can manage announcements" ON announcements;

-- Everyone can view announcements
CREATE POLICY "Anyone can view announcements"
ON announcements
FOR SELECT
TO authenticated
USING (true);

-- Staff can create/update/delete announcements
CREATE POLICY "Staff can manage announcements"
ON announcements
FOR ALL
TO authenticated
USING (is_staff_or_admin())
WITH CHECK (is_staff_or_admin());

-- =====================================================
-- STEP 12: RLS POLICIES FOR ACTIVITY_LOG
-- =====================================================

DROP POLICY IF EXISTS "Staff can view activity log" ON activity_log;
DROP POLICY IF EXISTS "System can insert activity log" ON activity_log;

-- Only staff can view activity log
CREATE POLICY "Staff can view activity log"
ON activity_log
FOR SELECT
TO authenticated
USING (is_staff_or_admin());

-- Anyone authenticated can insert (for logging)
CREATE POLICY "System can insert activity log"
ON activity_log
FOR INSERT
TO authenticated
WITH CHECK (true);

-- =====================================================
-- STEP 13: CREATE FUNCTION TO LOG ACTIVITY
-- =====================================================

CREATE OR REPLACE FUNCTION log_activity(
  p_action TEXT,
  p_entity_type TEXT,
  p_entity_id UUID,
  p_details JSONB DEFAULT NULL
)
RETURNS VOID AS $$
DECLARE
  v_member_code TEXT;
BEGIN
  -- Get current user's member code
  v_member_code := current_member_code();
  
  -- Insert activity log
  INSERT INTO activity_log (
    mbr_code,
    action,
    entity_type,
    entity_id,
    details,
    ip_address,
    user_agent
  ) VALUES (
    v_member_code,
    p_action,
    p_entity_type,
    p_entity_id,
    p_details,
    current_setting('request.headers', true)::json->>'x-forwarded-for',
    current_setting('request.headers', true)::json->>'user-agent'
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- =====================================================
-- STEP 14: CREATE TRIGGER FOR MEMBER UPDATES
-- =====================================================

-- Track when member last logged in
CREATE OR REPLACE FUNCTION update_last_login()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.auth_user_id IS NOT NULL AND OLD.last_login_at IS DISTINCT FROM CURRENT_TIMESTAMP THEN
    NEW.last_login_at := CURRENT_TIMESTAMP;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Note: This trigger will be called from backend when user logs in
-- Can't auto-trigger on SELECT, so we'll update manually

-- =====================================================
-- STEP 15: SET DEFAULT ADMIN
-- =====================================================

-- Update Rohinton Sir as admin (if he has an email)
-- This is an example - adjust based on actual data
UPDATE members 
SET role = 'admin', account_status = 'active'
WHERE mbr_email LIKE '%rohinton%' OR mbr_firstname ILIKE '%rohinton%'
LIMIT 1;

-- Alternatively, set first member as admin for testing
-- UPDATE members 
-- SET role = 'admin', account_status = 'active'
-- WHERE id = (SELECT id FROM members ORDER BY created_at LIMIT 1);

-- =====================================================
-- STEP 16: CREATE VIEW FOR USER PROFILES
-- =====================================================

CREATE OR REPLACE VIEW v_member_profiles AS
SELECT 
  m.id,
  m.mbr_code,
  m.mbr_prefix,
  m.mbr_firstname,
  m.mbr_lastname,
  m.mbr_firstname || ' ' || m.mbr_lastname AS full_name,
  m.mbr_email,
  m.mbr_mobile,
  m.mbr_category,
  m.mbr_status,
  m.role,
  m.account_status,
  m.auth_user_id,
  m.last_login_at,
  au.email AS auth_email,
  au.email_confirmed_at,
  au.last_sign_in_at AS auth_last_login,
  -- Count active subscriptions
  (SELECT COUNT(*) FROM member_subscriptions ms 
   WHERE ms.mbr_code = m.mbr_code AND ms.status = 'active') AS active_subscriptions_count,
  -- Total amount spent
  (SELECT COALESCE(SUM(total), 0) FROM payments p 
   WHERE p.mbr_code = m.mbr_code AND p.status = 'completed') AS total_spent
FROM members m
LEFT JOIN auth.users au ON m.auth_user_id = au.id;

-- Grant access to view
GRANT SELECT ON v_member_profiles TO authenticated;

-- RLS for the view
ALTER VIEW v_member_profiles SET (security_invoker = true);

-- =====================================================
-- VERIFICATION QUERIES
-- =====================================================

-- Check RLS is enabled
SELECT 
  schemaname, 
  tablename, 
  rowsecurity 
FROM pg_tables 
WHERE schemaname = 'public' 
ORDER BY tablename;

-- Check policies created
SELECT 
  schemaname,
  tablename,
  policyname,
  cmd,
  qual
FROM pg_policies
WHERE schemaname = 'public'
ORDER BY tablename, policyname;

-- Count members by role
SELECT role, COUNT(*) as count
FROM members
GROUP BY role
ORDER BY count DESC;

-- =====================================================
-- MIGRATION COMPLETE
-- =====================================================

-- All tables now have RLS enabled ✅
-- Security policies created ✅
-- Helper functions created ✅
-- Admin user set ✅
-- Ready for authentication! ✅
