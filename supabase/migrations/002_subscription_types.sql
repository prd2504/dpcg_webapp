-- =====================================================
-- DPCG Gymkhana - Subscription Types & Pricing
-- Created: 2025-01-03
-- Purpose: Store subscription types and quarterly pricing
-- =====================================================

-- =====================================================
-- TABLE: subscription_types
-- Purpose: Master list of all subscription types and their pricing
-- =====================================================
CREATE TABLE subscription_types (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  
  -- Subscription details
  name TEXT UNIQUE NOT NULL,
  code TEXT UNIQUE NOT NULL, -- e.g., 'IDOD_ORD', 'GYM_ORD', etc.
  description TEXT,
  
  -- Category
  category TEXT CHECK (
    category IN ('games', 'gymnasium', 'billiards', 'locker', 'other')
  ),
  
  -- Member type eligibility
  eligible_for_lifemember BOOLEAN DEFAULT true,
  eligible_for_ordinary BOOLEAN DEFAULT true,
  eligible_for_patron BOOLEAN DEFAULT true,
  eligible_for_senior BOOLEAN DEFAULT true,
  eligible_for_temporary BOOLEAN DEFAULT false,
  
  -- Age restrictions
  age_restriction TEXT, -- e.g., 'Above 18', 'All ages', etc.
  
  -- Pricing (quarterly billing)
  amount DECIMAL(10, 2) NOT NULL,
  tax DECIMAL(10, 2) NOT NULL,
  total DECIMAL(10, 2) NOT NULL,
  
  -- Billing cycle
  billing_cycle TEXT DEFAULT 'quarterly' CHECK (
    billing_cycle IN ('monthly', 'quarterly', 'annual', 'one_time')
  ),
  
  -- Status
  is_active BOOLEAN DEFAULT true,
  
  -- Additional info
  notes TEXT
);

-- Create indexes
CREATE INDEX idx_subscription_types_category ON subscription_types(category);
CREATE INDEX idx_subscription_types_active ON subscription_types(is_active);

COMMENT ON TABLE subscription_types IS 'Master list of subscription types with quarterly pricing';

-- =====================================================
-- Insert Current Subscription Types from Image
-- =====================================================

INSERT INTO subscription_types (code, name, description, category, age_restriction, amount, tax, total, eligible_for_ordinary, eligible_for_lifemember) VALUES
  -- IDOD Subscriptions
  ('IDOD_ORD_18', 'IDOD SUBSCRIPTION ABOVE 18 - ORDINARY MEMBER', 'Indoor games subscription for ordinary members above 18', 'games', 'Above 18', 825.00, 148.50, 973.50, true, false),
  ('IDOD_LIFE_18', 'IDOD SUBSCRIPTION ABOVE 18 - LIFE MEMBER', 'Indoor games subscription for life members above 18', 'games', 'Above 18', 825.00, 148.50, 973.50, false, true),
  ('IDOD_GAMES', 'IDOD SUBSCRIPTION - GAMES MEMBER', 'Indoor games subscription for games members', 'games', 'All ages', 412.50, 74.25, 486.75, true, true),
  
  -- Gymnasium Subscriptions
  ('GYM_ORD', 'GYMNASIUM SUBSCRIPTION - ORDINARY MEMBER', 'Full gymnasium access for ordinary members', 'gymnasium', 'All ages', 2550.00, 459.00, 3009.00, true, false),
  ('GYM_LIFE', 'Gymnasium Subscription - Life Member', 'Full gymnasium access for life members', 'gymnasium', 'All ages', 2550.00, 459.00, 3009.00, false, true),
  ('GYM_GAMES', 'Gymnasium Subscription - Games Member', 'Gymnasium access for games members', 'gymnasium', 'All ages', 1275.00, 229.50, 1504.50, true, true),
  
  -- Billiards Subscriptions
  ('BILL_ORD_18', 'Billiards Subscription Above 18 - Ordinary Member', 'Billiards access for ordinary members above 18', 'billiards', 'Above 18', 1650.00, 297.00, 1947.00, true, false),
  
  -- Card Room
  ('CARD_ORD', 'Card Subscription - Ordinary Member', 'Card room access for ordinary members', 'games', 'All ages', 750.00, 135.00, 885.00, true, false),
  
  -- Locker Rentals
  ('LOCKER_BILL', 'LOCKER RENT - BILLIARDS LOCKER', 'Locker rental for billiards area', 'locker', 'All ages', 100.00, 18.00, 118.00, true, true),
  ('LOCKER_GEN', 'GENERAL LOCKER RENT', 'General locker rental', 'locker', 'All ages', 150.00, 27.00, 177.00, true, true);

-- =====================================================
-- Update the dept_subscribed table structure
-- We'll use this to track ACTIVE subscriptions
-- =====================================================

-- Drop the old dept_subscribed table if it exists (we haven't imported data yet)
DROP TABLE IF EXISTS dept_subscribed;

-- Recreate with better structure
CREATE TABLE member_subscriptions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  
  -- Links
  mbr_code TEXT NOT NULL REFERENCES members(mbr_code) ON DELETE CASCADE,
  subscription_type_id UUID NOT NULL REFERENCES subscription_types(id) ON DELETE RESTRICT,
  
  -- Subscription period
  start_date DATE NOT NULL DEFAULT CURRENT_DATE,
  end_date DATE, -- Null = ongoing, or set to end of quarter
  
  -- Status
  status TEXT DEFAULT 'active' CHECK (
    status IN ('active', 'expired', 'cancelled', 'suspended')
  ),
  
  -- Billing info
  amount_charged DECIMAL(10, 2),
  tax_charged DECIMAL(10, 2),
  total_charged DECIMAL(10, 2),
  
  -- Payment tracking
  last_payment_date DATE,
  next_billing_date DATE,
  
  -- Who added this subscription
  added_by TEXT, -- Admin username
  
  -- Notes
  notes TEXT,
  
  -- Unique constraint: member can't have same subscription type active twice
  UNIQUE(mbr_code, subscription_type_id, status)
);

-- Create indexes
CREATE INDEX idx_member_subscriptions_mbr_code ON member_subscriptions(mbr_code);
CREATE INDEX idx_member_subscriptions_type ON member_subscriptions(subscription_type_id);
CREATE INDEX idx_member_subscriptions_status ON member_subscriptions(status);
CREATE INDEX idx_member_subscriptions_dates ON member_subscriptions(start_date, end_date);

COMMENT ON TABLE member_subscriptions IS 'Active subscriptions assigned to members by admin staff';

-- =====================================================
-- Update payments table to link to subscriptions
-- =====================================================

-- Add subscription_id column to payments table
ALTER TABLE payments 
ADD COLUMN subscription_id UUID REFERENCES member_subscriptions(id) ON DELETE SET NULL;

CREATE INDEX idx_payments_subscription ON payments(subscription_id);

-- =====================================================
-- Trigger for auto-updating updated_at
-- =====================================================
CREATE TRIGGER update_subscription_types_updated_at BEFORE UPDATE ON subscription_types
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_member_subscriptions_updated_at BEFORE UPDATE ON member_subscriptions
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- =====================================================
-- Helper Views
-- =====================================================

-- View: Active member subscriptions with details
CREATE VIEW v_active_member_subscriptions AS
SELECT 
  ms.id,
  ms.mbr_code,
  m.mbr_firstname,
  m.mbr_lastname,
  m.mbr_email,
  st.name as subscription_name,
  st.category,
  st.total as quarterly_amount,
  ms.start_date,
  ms.end_date,
  ms.next_billing_date,
  ms.status
FROM member_subscriptions ms
JOIN members m ON ms.mbr_code = m.mbr_code
JOIN subscription_types st ON ms.subscription_type_id = st.id
WHERE ms.status = 'active'
ORDER BY m.mbr_lastname, m.mbr_firstname;

COMMENT ON VIEW v_active_member_subscriptions IS 'Easy view of all active member subscriptions';

-- =====================================================
-- Success Message
-- =====================================================
DO $$
BEGIN
  RAISE NOTICE 'Subscription management system created successfully!';
  RAISE NOTICE 'Tables: subscription_types, member_subscriptions';
  RAISE NOTICE 'Inserted 10 subscription types from pricing sheet';
  RAISE NOTICE 'Ready to build admin dashboard feature!';
END $$;
