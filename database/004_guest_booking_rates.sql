-- =====================================================
-- MIGRATION 004: Guest Booking Rates & Enhancements
-- =====================================================
-- Purpose: Add support for guest bookings (pay per use) alongside subscriptions
-- Date: 2026-01-04
-- =====================================================

-- =====================================================
-- STEP 1: CREATE FACILITY RATES TABLE
-- =====================================================

CREATE TABLE IF NOT EXISTS facility_rates (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  facility_name TEXT NOT NULL,
  facility_code TEXT NOT NULL,
  category TEXT NOT NULL, -- 'gymnasium', 'billiards', 'games', etc.
  rate_type TEXT NOT NULL CHECK (rate_type IN ('per_hour', 'half_day', 'full_day', 'per_session')),
  
  -- Pricing
  amount DECIMAL(10,2) NOT NULL,
  tax DECIMAL(10,2) NOT NULL,
  total DECIMAL(10,2) NOT NULL,
  
  -- Member category specific rates (optional)
  member_category TEXT, -- 'OM', 'ON', 'PM', 'SM', 'TM', NULL = applies to all
  
  -- Duration
  duration_hours DECIMAL(4,2), -- For per_hour, half_day, etc.
  
  -- Availability
  active BOOLEAN DEFAULT true,
  available_from TIME,
  available_to TIME,
  
  -- Metadata
  description TEXT,
  terms_conditions TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  
  -- Indexes
  CONSTRAINT unique_facility_rate UNIQUE(facility_code, rate_type, member_category)
);

-- Create indexes
CREATE INDEX idx_facility_rates_facility ON facility_rates(facility_code);
CREATE INDEX idx_facility_rates_category ON facility_rates(category);
CREATE INDEX idx_facility_rates_active ON facility_rates(active);

COMMENT ON TABLE facility_rates IS 'Guest booking rates for facilities (pay-per-use model)';
COMMENT ON COLUMN facility_rates.rate_type IS 'Pricing model: per_hour, half_day, full_day, per_session';
COMMENT ON COLUMN facility_rates.member_category IS 'Specific member category rate, NULL = applies to all';

-- =====================================================
-- STEP 2: INSERT DEFAULT FACILITY RATES
-- =====================================================

-- NOTE: These are placeholder rates. Get actual rates from Rohinton Sir!

-- GYMNASIUM RATES
INSERT INTO facility_rates (facility_name, facility_code, category, rate_type, amount, tax, total, duration_hours, description) VALUES
('Gymnasium', 'GYM_GUEST', 'gymnasium', 'per_hour', 100.00, 18.00, 118.00, 1, 'Per hour access to gymnasium'),
('Gymnasium', 'GYM_GUEST', 'gymnasium', 'half_day', 300.00, 54.00, 354.00, 4, '4 hours access to gymnasium'),
('Gymnasium', 'GYM_GUEST', 'gymnasium', 'full_day', 500.00, 90.00, 590.00, 8, 'Full day access to gymnasium (8 hours)');

-- BILLIARDS RATES
INSERT INTO facility_rates (facility_name, facility_code, category, rate_type, amount, tax, total, duration_hours, description) VALUES
('Billiards', 'BILL_GUEST', 'billiards', 'per_hour', 150.00, 27.00, 177.00, 1, 'Per hour billiards table booking'),
('Billiards', 'BILL_GUEST', 'billiards', 'half_day', 400.00, 72.00, 472.00, 4, '4 hours billiards access'),
('Billiards', 'BILL_GUEST', 'billiards', 'full_day', 700.00, 126.00, 826.00, 8, 'Full day billiards access');

-- INDOOR GAMES RATES
INSERT INTO facility_rates (facility_name, facility_code, category, rate_type, amount, tax, total, duration_hours, description) VALUES
('Indoor Games', 'IDOD_GUEST', 'games', 'per_hour', 50.00, 9.00, 59.00, 1, 'Per hour access to indoor games (table tennis, carrom, chess)'),
('Indoor Games', 'IDOD_GUEST', 'games', 'half_day', 150.00, 27.00, 177.00, 4, '4 hours indoor games access'),
('Indoor Games', 'IDOD_GUEST', 'games', 'full_day', 250.00, 45.00, 295.00, 8, 'Full day indoor games access');

-- =====================================================
-- STEP 3: UPDATE BOOKINGS TABLE FOR GUEST BOOKINGS
-- =====================================================

-- Add guest booking columns
ALTER TABLE bookings
ADD COLUMN IF NOT EXISTS booking_type TEXT DEFAULT 'subscription'
CHECK (booking_type IN ('subscription', 'guest'));

ALTER TABLE bookings
ADD COLUMN IF NOT EXISTS guest_rate_id UUID REFERENCES facility_rates(id);

ALTER TABLE bookings
ADD COLUMN IF NOT EXISTS guest_rate_type TEXT;

ALTER TABLE bookings
ADD COLUMN IF NOT EXISTS guest_duration_hours DECIMAL(4,2);

ALTER TABLE bookings
ADD COLUMN IF NOT EXISTS guest_amount DECIMAL(10,2);

ALTER TABLE bookings
ADD COLUMN IF NOT EXISTS guest_tax DECIMAL(10,2);

ALTER TABLE bookings
ADD COLUMN IF NOT EXISTS guest_total DECIMAL(10,2);

ALTER TABLE bookings
ADD COLUMN IF NOT EXISTS payment_status TEXT DEFAULT 'pending'
CHECK (payment_status IN ('pending', 'completed', 'failed', 'refunded'));

ALTER TABLE bookings
ADD COLUMN IF NOT EXISTS payment_id UUID REFERENCES payments(id);

-- Add index
CREATE INDEX IF NOT EXISTS idx_bookings_type ON bookings(booking_type);
CREATE INDEX IF NOT EXISTS idx_bookings_payment_status ON bookings(payment_status);

COMMENT ON COLUMN bookings.booking_type IS 'Type: subscription (free with sub) or guest (pay per use)';
COMMENT ON COLUMN bookings.guest_rate_id IS 'Reference to facility_rates for guest bookings';
COMMENT ON COLUMN bookings.payment_status IS 'Payment status for guest bookings';

-- =====================================================
-- STEP 4: CREATE VIEW FOR AVAILABLE FACILITIES
-- =====================================================

CREATE OR REPLACE VIEW v_member_facility_status AS
SELECT 
  m.id as member_id,
  m.mbr_code,
  m.mbr_firstname,
  m.mbr_lastname,
  st.category,
  st.name as subscription_name,
  ms.status as subscription_status,
  ms.end_date as subscription_end_date,
  CASE 
    WHEN ms.status = 'active' AND ms.end_date >= CURRENT_DATE THEN true
    ELSE false
  END as has_active_subscription
FROM members m
CROSS JOIN subscription_types st  -- All facility categories
LEFT JOIN member_subscriptions ms ON 
  m.mbr_code = ms.mbr_code AND 
  ms.subscription_type_id = st.id AND 
  ms.status = 'active' AND
  ms.end_date >= CURRENT_DATE;

COMMENT ON VIEW v_member_facility_status IS 'Shows which facilities each member has access to via subscription';

-- =====================================================
-- STEP 5: RLS POLICIES FOR FACILITY_RATES
-- =====================================================

-- Enable RLS
ALTER TABLE facility_rates ENABLE ROW LEVEL SECURITY;

-- Everyone can view active rates
CREATE POLICY "Anyone can view active facility rates"
ON facility_rates
FOR SELECT
TO authenticated
USING (active = true);

-- Only admins can modify rates
CREATE POLICY "Admins can manage facility rates"
ON facility_rates
FOR ALL
TO authenticated
USING (is_admin())
WITH CHECK (is_admin());

-- =====================================================
-- STEP 6: UPDATE BOOKINGS RLS POLICIES
-- =====================================================

-- Drop and recreate booking policies to include guest bookings

-- Members can view their own bookings (both types)
DROP POLICY IF EXISTS "Members can view own bookings" ON bookings;
CREATE POLICY "Members can view own bookings"
ON bookings
FOR SELECT
TO authenticated
USING (mbr_code = current_member_code());

-- Members can create their own bookings (both types)
DROP POLICY IF EXISTS "Members can create own bookings" ON bookings;
CREATE POLICY "Members can create own bookings"
ON bookings
FOR INSERT
TO authenticated
WITH CHECK (mbr_code = current_member_code());

-- Members can update own bookings (only if pending)
DROP POLICY IF EXISTS "Members can update own bookings" ON bookings;
CREATE POLICY "Members can update own bookings"
ON bookings
FOR UPDATE
TO authenticated
USING (
  mbr_code = current_member_code() 
  AND status = 'pending'
  AND booking_date >= CURRENT_DATE
);

-- Members can cancel their own bookings
DROP POLICY IF EXISTS "Members can cancel own bookings" ON bookings;
CREATE POLICY "Members can cancel own bookings"
ON bookings
FOR UPDATE
TO authenticated
USING (
  mbr_code = current_member_code()
  AND status IN ('pending', 'confirmed')
  AND booking_date >= CURRENT_DATE
)
WITH CHECK (
  mbr_code = current_member_code()
  AND status = 'cancelled'
);

-- =====================================================
-- STEP 7: CREATE FUNCTION TO CHECK BOOKING CONFLICTS
-- =====================================================

CREATE OR REPLACE FUNCTION check_booking_conflict(
  p_facility_name TEXT,
  p_booking_date DATE,
  p_start_time TIME,
  p_end_time TIME,
  p_exclude_booking_id UUID DEFAULT NULL
)
RETURNS BOOLEAN AS $$
DECLARE
  v_conflict_count INTEGER;
BEGIN
  SELECT COUNT(*) INTO v_conflict_count
  FROM bookings
  WHERE facility_name = p_facility_name
    AND booking_date = p_booking_date
    AND status IN ('pending', 'confirmed')
    AND (id IS DISTINCT FROM p_exclude_booking_id)
    AND (
      -- Check for time overlap
      (start_time < p_end_time AND end_time > p_start_time)
    );
  
  RETURN v_conflict_count > 0;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

COMMENT ON FUNCTION check_booking_conflict IS 'Check if a booking conflicts with existing bookings';

-- =====================================================
-- STEP 8: CREATE VIEW FOR BOOKING SUMMARY
-- =====================================================

CREATE OR REPLACE VIEW v_booking_summary AS
SELECT 
  b.id,
  b.mbr_code,
  m.mbr_firstname || ' ' || m.mbr_lastname as member_name,
  m.mbr_email,
  m.mbr_mobile,
  b.facility_name,
  b.booking_date,
  b.start_time,
  b.end_time,
  b.status,
  b.booking_type,
  
  -- Subscription details (if applicable)
  CASE WHEN b.booking_type = 'subscription' THEN st.name ELSE NULL END as subscription_name,
  
  -- Guest booking details (if applicable)
  CASE WHEN b.booking_type = 'guest' THEN fr.rate_type ELSE NULL END as guest_rate_type,
  CASE WHEN b.booking_type = 'guest' THEN b.guest_duration_hours ELSE NULL END as guest_duration,
  CASE WHEN b.booking_type = 'guest' THEN b.guest_total ELSE 0 END as guest_amount,
  CASE WHEN b.booking_type = 'guest' THEN b.payment_status ELSE NULL END as payment_status,
  
  b.created_at,
  b.notes
FROM bookings b
LEFT JOIN members m ON b.mbr_code = m.mbr_code
LEFT JOIN member_subscriptions ms ON b.subscription_id = ms.id
LEFT JOIN subscription_types st ON ms.subscription_type_id = st.id
LEFT JOIN facility_rates fr ON b.guest_rate_id = fr.id;

-- Grant access
GRANT SELECT ON v_booking_summary TO authenticated;
ALTER VIEW v_booking_summary SET (security_invoker = true);

-- =====================================================
-- STEP 9: CREATE FUNCTION TO GET AVAILABLE TIME SLOTS
-- =====================================================

CREATE OR REPLACE FUNCTION get_available_time_slots(
  p_facility_name TEXT,
  p_booking_date DATE,
  p_slot_duration_hours INTEGER DEFAULT 2
)
RETURNS TABLE (
  start_time TIME,
  end_time TIME,
  is_available BOOLEAN
) AS $$
DECLARE
  v_start_time TIME;
  v_end_time TIME;
  v_current_time TIME;
  v_slot_end TIME;
BEGIN
  -- Default operating hours (6 AM to 10 PM)
  v_start_time := '06:00:00'::TIME;
  v_end_time := '22:00:00'::TIME;
  
  v_current_time := v_start_time;
  
  WHILE v_current_time < v_end_time LOOP
    v_slot_end := v_current_time + (p_slot_duration_hours || ' hours')::INTERVAL;
    
    RETURN QUERY
    SELECT 
      v_current_time,
      v_slot_end,
      NOT check_booking_conflict(p_facility_name, p_booking_date, v_current_time, v_slot_end);
    
    v_current_time := v_slot_end;
  END LOOP;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

COMMENT ON FUNCTION get_available_time_slots IS 'Get available time slots for a facility on a specific date';

-- =====================================================
-- STEP 10: CREATE TRIGGER FOR BOOKING VALIDATION
-- =====================================================

CREATE OR REPLACE FUNCTION validate_booking()
RETURNS TRIGGER AS $$
BEGIN
  -- For subscription bookings, verify active subscription
  IF NEW.booking_type = 'subscription' THEN
    IF NOT EXISTS (
      SELECT 1 FROM member_subscriptions ms
      JOIN subscription_types st ON ms.subscription_type_id = st.id
      WHERE ms.mbr_code = NEW.mbr_code
        AND ms.status = 'active'
        AND ms.end_date >= NEW.booking_date
        AND st.category IN (
          SELECT DISTINCT category FROM subscription_types 
          WHERE name LIKE '%' || NEW.facility_name || '%'
        )
    ) THEN
      RAISE EXCEPTION 'No active subscription found for this facility';
    END IF;
  END IF;
  
  -- For guest bookings, verify rate exists
  IF NEW.booking_type = 'guest' THEN
    IF NEW.guest_rate_id IS NULL THEN
      RAISE EXCEPTION 'Guest rate must be specified for guest bookings';
    END IF;
    
    IF NEW.guest_total IS NULL OR NEW.guest_total <= 0 THEN
      RAISE EXCEPTION 'Guest booking amount must be greater than zero';
    END IF;
  END IF;
  
  -- Check for conflicts
  IF check_booking_conflict(
    NEW.facility_name,
    NEW.booking_date,
    NEW.start_time,
    NEW.end_time,
    NEW.id
  ) THEN
    RAISE EXCEPTION 'Booking conflicts with existing booking';
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create trigger
DROP TRIGGER IF EXISTS booking_validation_trigger ON bookings;
CREATE TRIGGER booking_validation_trigger
  BEFORE INSERT OR UPDATE ON bookings
  FOR EACH ROW
  EXECUTE FUNCTION validate_booking();

-- =====================================================
-- VERIFICATION QUERIES
-- =====================================================

-- Check facility rates
SELECT * FROM facility_rates ORDER BY category, rate_type;

-- Check bookings table structure
SELECT column_name, data_type 
FROM information_schema.columns 
WHERE table_name = 'bookings' 
ORDER BY ordinal_position;

-- Test available time slots function
SELECT * FROM get_available_time_slots('Gymnasium', CURRENT_DATE + 1, 2);

-- =====================================================
-- MIGRATION COMPLETE
-- =====================================================

-- Guest booking support added ✅
-- Facility rates table created ✅
-- Booking validation added ✅
-- Time slot availability function ✅
-- Ready for booking system! ✅
