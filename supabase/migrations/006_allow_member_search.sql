-- =====================================================
-- Allow members to search for other members
-- Needed for Family/Dependent Management feature
-- =====================================================

-- Drop existing policy if it exists
DROP POLICY IF EXISTS "Members can search other members for dependents" ON members;

-- Create new policy: Allow authenticated members to view basic info of ALL members
-- This is needed so members can search and add dependents
CREATE POLICY "Members can search other members for dependents"
ON members
FOR SELECT
TO authenticated
USING (true);  -- All authenticated users can view all members

-- Note: This replaces the more restrictive policies that only allowed
-- members to see their own data. Members need to search for dependents.
-- Sensitive data should be handled at the application level if needed.

-- Drop the old restrictive policy
DROP POLICY IF EXISTS "Members can view own data" ON members;

-- The "Staff can view all members" policy is now redundant since everyone can view
-- But we'll keep it for clarity
