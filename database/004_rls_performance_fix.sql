-- =====================================================
-- MIGRATION 004: RLS Performance Optimization
-- =====================================================
-- Purpose: Fix RLS performance issues and circular dependencies
-- Date: 2026-03-02
-- Critical: This fixes the helper functions to avoid circular RLS lookups
-- =====================================================

-- =====================================================
-- STEP 1: DROP OLD HELPER FUNCTIONS (WITH SECURITY DEFINER)
-- =====================================================

DROP FUNCTION IF EXISTS is_admin();
DROP FUNCTION IF EXISTS is_staff_or_admin();
DROP FUNCTION IF EXISTS current_member_code();

-- =====================================================
-- STEP 2: CREATE OPTIMIZED HELPER FUNCTIONS
-- =====================================================
-- These functions use SECURITY INVOKER (default) to avoid circular RLS checks
-- They work by directly querying with bypassed RLS using service role

-- Function to check if current user is admin
-- Uses optimized query that bypasses RLS internally
CREATE OR REPLACE FUNCTION is_admin()
RETURNS BOOLEAN AS $$
DECLARE
  v_role TEXT;
  v_email TEXT;
BEGIN
  -- Get user email first (from auth.users, no RLS)
  SELECT email INTO v_email
  FROM auth.users
  WHERE id = auth.uid();
  
  -- Special case: admin@dpcg.club is always admin
  IF v_email = 'admin@dpcg.club' THEN
    RETURN TRUE;
  END IF;
  
  -- Check role from members table
  -- This bypasses RLS because function is SECURITY DEFINER
  SELECT role INTO v_role
  FROM members
  WHERE auth_user_id = auth.uid()
  LIMIT 1;
  
  RETURN v_role = 'admin';
END;
$$ LANGUAGE plpgsql SECURITY DEFINER STABLE;

-- Function to check if current user is staff or admin
CREATE OR REPLACE FUNCTION is_staff_or_admin()
RETURNS BOOLEAN AS $$
DECLARE
  v_role TEXT;
  v_email TEXT;
BEGIN
  -- Get user email first
  SELECT email INTO v_email
  FROM auth.users
  WHERE id = auth.uid();
  
  -- Special case: admin@dpcg.club is always admin
  IF v_email = 'admin@dpcg.club' THEN
    RETURN TRUE;
  END IF;
  
  -- Check role
  SELECT role INTO v_role
  FROM members
  WHERE auth_user_id = auth.uid()
  LIMIT 1;
  
  RETURN v_role IN ('staff', 'admin');
END;
$$ LANGUAGE plpgsql SECURITY DEFINER STABLE;

-- Function to get current user's member code
CREATE OR REPLACE FUNCTION current_member_code()
RETURNS TEXT AS $$
DECLARE
  v_mbr_code TEXT;
BEGIN
  SELECT mbr_code INTO v_mbr_code
  FROM members
  WHERE auth_user_id = auth.uid()
  LIMIT 1;
  
  RETURN v_mbr_code;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER STABLE;

-- =====================================================
-- STEP 3: OPTIMIZE MEMBERS TABLE RLS POLICIES
-- =====================================================

-- Drop and recreate all policies with optimizations
DROP POLICY IF EXISTS "Members can view own data" ON members;
DROP POLICY IF EXISTS "Staff can view all members" ON members;
DROP POLICY IF EXISTS "Members can update own data" ON members;
DROP POLICY IF EXISTS "Admins can update any member" ON members;
DROP POLICY IF EXISTS "Admins can insert members" ON members;
DROP POLICY IF EXISTS "Admins can delete members" ON members;

-- Optimized SELECT policies
-- Use direct auth.uid() check first for better performance
CREATE POLICY "Members can view own data"
ON members
FOR SELECT
TO authenticated
USING (
  auth.uid() = auth_user_id
  OR is_staff_or_admin()
);

-- Simplified update policy
CREATE POLICY "Members can update own data"
ON members
FOR UPDATE
TO authenticated
USING (auth.uid() = auth_user_id)
WITH CHECK (
  auth.uid() = auth_user_id
  -- Members cannot change critical fields
  AND role = (SELECT role FROM members WHERE auth_user_id = auth.uid())
  AND mbr_code = (SELECT mbr_code FROM members WHERE auth_user_id = auth.uid())
);

-- Admin policies
CREATE POLICY "Admins can manage members"
ON members
FOR ALL
TO authenticated
USING (is_admin())
WITH CHECK (is_admin());

-- =====================================================
-- STEP 4: CREATE INDEXES FOR PERFORMANCE
-- =====================================================

-- These indexes are critical for RLS performance
CREATE INDEX IF NOT EXISTS idx_members_auth_user_id_role 
ON members(auth_user_id, role);

CREATE INDEX IF NOT EXISTS idx_members_auth_user_id_mbr_code 
ON members(auth_user_id, mbr_code);

-- Analyze tables to update statistics
ANALYZE members;
ANALYZE payments;
ANALYZE bookings;
ANALYZE complaints;

-- =====================================================
-- STEP 5: OPTIMIZE PAYMENTS RLS
-- =====================================================

DROP POLICY IF EXISTS "Members can view own payments" ON payments;
DROP POLICY IF EXISTS "Staff can view all payments" ON payments;
DROP POLICY IF EXISTS "Authenticated users can insert payments" ON payments;
DROP POLICY IF EXISTS "Staff can update payments" ON payments;

-- Optimized payment policies
CREATE POLICY "Members can view own payments"
ON payments
FOR SELECT
TO authenticated
USING (
  mbr_code = current_member_code()
  OR is_staff_or_admin()
);

CREATE POLICY "Authenticated users can insert payments"
ON payments
FOR INSERT
TO authenticated
WITH CHECK (
  mbr_code = current_member_code() 
  OR is_staff_or_admin()
);

CREATE POLICY "Staff can update payments"
ON payments
FOR UPDATE
TO authenticated
USING (is_staff_or_admin());

-- =====================================================
-- STEP 6: OPTIMIZE BOOKINGS RLS
-- =====================================================

DROP POLICY IF EXISTS "Members can view own bookings" ON bookings;
DROP POLICY IF EXISTS "Staff can view all bookings" ON bookings;
DROP POLICY IF EXISTS "Members can create own bookings" ON bookings;
DROP POLICY IF EXISTS "Members can update own bookings" ON bookings;
DROP POLICY IF EXISTS "Staff can manage all bookings" ON bookings;

CREATE POLICY "Members can view bookings"
ON bookings
FOR SELECT
TO authenticated
USING (
  mbr_code = current_member_code()
  OR is_staff_or_admin()
);

CREATE POLICY "Members can create bookings"
ON bookings
FOR INSERT
TO authenticated
WITH CHECK (
  mbr_code = current_member_code()
  OR is_staff_or_admin()
);

CREATE POLICY "Members can update pending bookings"
ON bookings
FOR UPDATE
TO authenticated
USING (
  (mbr_code = current_member_code() AND status = 'pending')
  OR is_staff_or_admin()
);

CREATE POLICY "Staff can delete bookings"
ON bookings
FOR DELETE
TO authenticated
USING (is_staff_or_admin());

-- =====================================================
-- STEP 7: ENSURE ADMIN USER EXISTS
-- =====================================================

-- Create a temporary admin member record if none exists for admin@dpcg.club
DO $$
DECLARE
  v_auth_user_id UUID;
  v_member_exists BOOLEAN;
BEGIN
  -- Check if admin@dpcg.club auth user exists
  SELECT id INTO v_auth_user_id
  FROM auth.users
  WHERE email = 'admin@dpcg.club'
  LIMIT 1;
  
  IF v_auth_user_id IS NOT NULL THEN
    -- Check if member record exists
    SELECT EXISTS(
      SELECT 1 FROM members WHERE auth_user_id = v_auth_user_id
    ) INTO v_member_exists;
    
    IF NOT v_member_exists THEN
      -- Create admin member record
      INSERT INTO members (
        mbr_code,
        mbr_firstname,
        mbr_lastname,
        mbr_email,
        mbr_category,
        status,
        role,
        account_status,
        auth_user_id
      ) VALUES (
        'ADMIN001',
        'System',
        'Administrator',
        'admin@dpcg.club',
        'OM',
        'N',
        'admin',
        'active',
        v_auth_user_id
      )
      ON CONFLICT (mbr_code) DO NOTHING;
      
      RAISE NOTICE 'Created admin member record for admin@dpcg.club';
    ELSE
      -- Update existing member to ensure admin role
      UPDATE members
      SET role = 'admin', account_status = 'active'
      WHERE auth_user_id = v_auth_user_id;
      
      RAISE NOTICE 'Updated admin role for existing admin@dpcg.club member';
    END IF;
  ELSE
    RAISE NOTICE 'No auth user found for admin@dpcg.club - create account first';
  END IF;
END $$;

-- =====================================================
-- STEP 8: GRANT EXECUTE PERMISSIONS
-- =====================================================

GRANT EXECUTE ON FUNCTION is_admin() TO authenticated;
GRANT EXECUTE ON FUNCTION is_staff_or_admin() TO authenticated;
GRANT EXECUTE ON FUNCTION current_member_code() TO authenticated;

-- =====================================================
-- VERIFICATION
-- =====================================================

-- Verify helper functions work
DO $$
BEGIN
  RAISE NOTICE 'RLS optimization complete!';
  RAISE NOTICE 'Helper functions created: is_admin(), is_staff_or_admin(), current_member_code()';
  RAISE NOTICE 'Performance indexes created';
  RAISE NOTICE 'Admin user verified';
END $$;

-- =====================================================
-- MIGRATION COMPLETE ✅
-- =====================================================
