-- =====================================================
-- DPCG Gymkhana - Initial Database Schema (SAFE VERSION)
-- Created: 2025-01-03
-- Updated: 2025-01-03 - Made safe for existing tables
-- Purpose: Production database for member management
-- Note: Uses CREATE TABLE IF NOT EXISTS to avoid conflicts
-- =====================================================

-- Enable UUID extension for generating unique IDs
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- =====================================================
-- TABLE: members
-- Purpose: Store all member information from Excel
-- Source: Rohinton Sir's member data
-- Note: Skips if already exists (you imported 1,248 members)
-- =====================================================
CREATE TABLE IF NOT EXISTS members (
  -- System fields
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  
  -- Member identification (from Excel)
  mbr_code TEXT UNIQUE NOT NULL,
  mbr_firstname TEXT NOT NULL,
  mbr_middlename TEXT,
  mbr_lastname TEXT NOT NULL,
  
  -- Contact information
  mbr_mobile TEXT,
  mbr_email TEXT UNIQUE,
  
  -- Member classification
  mbr_category TEXT NOT NULL CHECK (
    mbr_category IN ('OM', 'ON', 'PM', 'SM', 'TM')
  ),
  -- OM = Ordinary Member
  -- ON = Ordinary Member (Non Resident)
  -- PM = Patron Member
  -- SM = Senior Member
  -- TM = Temporary Member
  
  -- Member status (I column from Excel)
  status TEXT NOT NULL DEFAULT 'N' CHECK (
    status IN ('N', 'T', 'E', 'F', 'R')
  ),
  -- N = Active
  -- T = Terminated
  -- E = Expired
  -- F = Transferred
  -- R = Resigned
  
  -- Authentication
  password_hash TEXT,
  last_login TIMESTAMPTZ,
  
  -- Additional info
  date_of_birth DATE,
  address TEXT,
  emergency_contact TEXT,
  emergency_phone TEXT,
  photo_url TEXT,
  notes TEXT
);

-- Create indexes on members table (only if they don't exist)
CREATE INDEX IF NOT EXISTS idx_members_code ON members(mbr_code);
CREATE INDEX IF NOT EXISTS idx_members_email ON members(mbr_email);
CREATE INDEX IF NOT EXISTS idx_members_category ON members(mbr_category);
CREATE INDEX IF NOT EXISTS idx_members_status ON members(status);
CREATE INDEX IF NOT EXISTS idx_members_name ON members(mbr_lastname, mbr_firstname);

COMMENT ON TABLE members IS 'Member information imported from Excel - 1248 members total';

-- =====================================================
-- TABLE: bookings
-- Purpose: Store facility bookings made by members
-- =====================================================
CREATE TABLE IF NOT EXISTS bookings (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  
  -- Who booked
  mbr_code TEXT NOT NULL REFERENCES members(mbr_code) ON DELETE CASCADE,
  
  -- What facility
  facility_name TEXT NOT NULL,
  facility_type TEXT CHECK (
    facility_type IN ('badminton', 'swimming', 'squash', 'table_tennis', 'pickleball', 'billiards', 'cards', 'kids_play', 'multipurpose', 'gymnasium')
  ),
  
  -- When
  booking_date DATE NOT NULL,
  start_time TIME NOT NULL,
  end_time TIME NOT NULL,
  
  -- Booking details
  court_number TEXT,
  participants TEXT[], -- Array of member codes
  
  -- Status
  status TEXT DEFAULT 'confirmed' CHECK (
    status IN ('pending', 'confirmed', 'cancelled', 'completed', 'no_show')
  ),
  
  -- Payment
  payment_required BOOLEAN DEFAULT false,
  payment_amount DECIMAL(10, 2),
  payment_status TEXT DEFAULT 'pending' CHECK (
    payment_status IN ('pending', 'paid', 'refunded', 'waived')
  ),
  
  -- Admin
  created_by TEXT, -- member code or 'admin'
  cancelled_by TEXT,
  cancellation_reason TEXT,
  admin_notes TEXT
);

-- Create indexes
CREATE INDEX IF NOT EXISTS idx_bookings_member ON bookings(mbr_code);
CREATE INDEX IF NOT EXISTS idx_bookings_facility ON bookings(facility_name);
CREATE INDEX IF NOT EXISTS idx_bookings_date ON bookings(booking_date);
CREATE INDEX IF NOT EXISTS idx_bookings_status ON bookings(status);
CREATE INDEX IF NOT EXISTS idx_bookings_datetime ON bookings(booking_date, start_time);

COMMENT ON TABLE bookings IS 'Facility bookings made by members';

-- =====================================================
-- TABLE: payments
-- Purpose: Track all payments made by members
-- =====================================================
CREATE TABLE IF NOT EXISTS payments (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  
  -- Who paid
  mbr_code TEXT NOT NULL REFERENCES members(mbr_code) ON DELETE CASCADE,
  
  -- Payment details
  payment_type TEXT NOT NULL CHECK (
    payment_type IN ('subscription', 'booking', 'event', 'fine', 'membership_fee', 'other')
  ),
  
  amount DECIMAL(10, 2) NOT NULL,
  tax DECIMAL(10, 2) DEFAULT 0,
  total DECIMAL(10, 2) NOT NULL,
  
  -- Payment method
  payment_method TEXT NOT NULL CHECK (
    payment_method IN ('cash', 'card', 'upi', 'netbanking', 'cheque', 'online', 'credit')
  ),
  
  -- Transaction info
  transaction_id TEXT,
  payment_date TIMESTAMPTZ DEFAULT NOW(),
  
  -- Status
  status TEXT DEFAULT 'completed' CHECK (
    status IN ('pending', 'completed', 'failed', 'refunded')
  ),
  
  -- Reference
  reference_type TEXT, -- 'booking', 'subscription', 'event', etc.
  reference_id UUID, -- ID of related record
  
  -- Receipt
  receipt_number TEXT UNIQUE,
  receipt_url TEXT,
  
  -- Admin
  processed_by TEXT,
  notes TEXT
);

-- Create indexes
CREATE INDEX IF NOT EXISTS idx_payments_member ON payments(mbr_code);
CREATE INDEX IF NOT EXISTS idx_payments_type ON payments(payment_type);
CREATE INDEX IF NOT EXISTS idx_payments_date ON payments(payment_date);
CREATE INDEX IF NOT EXISTS idx_payments_status ON payments(status);
CREATE INDEX IF NOT EXISTS idx_payments_reference ON payments(reference_type, reference_id);

COMMENT ON TABLE payments IS 'All payment transactions made by members';

-- =====================================================
-- TABLE: complaints
-- Purpose: Member complaints and issue tracking
-- =====================================================
CREATE TABLE IF NOT EXISTS complaints (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  
  -- Who submitted
  mbr_code TEXT NOT NULL REFERENCES members(mbr_code) ON DELETE CASCADE,
  
  -- Complaint details
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  category TEXT CHECK (
    category IN ('facility', 'maintenance', 'service', 'staff', 'other')
  ),
  priority TEXT DEFAULT 'medium' CHECK (
    priority IN ('low', 'medium', 'high', 'urgent')
  ),
  
  -- Status tracking
  status TEXT DEFAULT 'open' CHECK (
    status IN ('open', 'in_progress', 'resolved', 'closed', 'rejected')
  ),
  
  -- Resolution
  assigned_to TEXT,
  resolved_at TIMESTAMPTZ,
  resolution_notes TEXT,
  
  -- Admin
  admin_notes TEXT,
  attachments TEXT[], -- Array of file URLs
  
  -- Follow up
  requires_followup BOOLEAN DEFAULT false,
  followup_date DATE
);

-- Create indexes
CREATE INDEX IF NOT EXISTS idx_complaints_member ON complaints(mbr_code);
CREATE INDEX IF NOT EXISTS idx_complaints_status ON complaints(status);
CREATE INDEX IF NOT EXISTS idx_complaints_category ON complaints(category);
CREATE INDEX IF NOT EXISTS idx_complaints_priority ON complaints(priority);
CREATE INDEX IF NOT EXISTS idx_complaints_date ON complaints(created_at);

COMMENT ON TABLE complaints IS 'Member complaints and issue tracking';

-- =====================================================
-- TABLE: announcements
-- Purpose: Club-wide announcements and notices
-- =====================================================
CREATE TABLE IF NOT EXISTS announcements (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  
  -- Announcement content
  title TEXT NOT NULL,
  content TEXT NOT NULL,
  
  -- Categorization
  category TEXT CHECK (
    category IN ('general', 'event', 'maintenance', 'policy', 'urgent')
  ),
  priority TEXT DEFAULT 'normal' CHECK (
    priority IN ('low', 'normal', 'high', 'urgent')
  ),
  
  -- Visibility
  is_active BOOLEAN DEFAULT true,
  publish_date TIMESTAMPTZ DEFAULT NOW(),
  expiry_date TIMESTAMPTZ,
  
  -- Target audience
  target_audience TEXT DEFAULT 'all' CHECK (
    target_audience IN ('all', 'members', 'admins', 'specific')
  ),
  target_member_codes TEXT[], -- If specific members
  
  -- Media
  image_url TEXT,
  attachment_url TEXT,
  
  -- Admin
  created_by TEXT NOT NULL,
  is_pinned BOOLEAN DEFAULT false
);

-- Create indexes
CREATE INDEX IF NOT EXISTS idx_announcements_active ON announcements(is_active);
CREATE INDEX IF NOT EXISTS idx_announcements_publish ON announcements(publish_date);
CREATE INDEX IF NOT EXISTS idx_announcements_category ON announcements(category);
CREATE INDEX IF NOT EXISTS idx_announcements_pinned ON announcements(is_pinned);

COMMENT ON TABLE announcements IS 'Club-wide announcements and notices';

-- =====================================================
-- TABLE: events
-- Purpose: Club events and tournaments
-- =====================================================
CREATE TABLE IF NOT EXISTS events (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  
  -- Event details
  name TEXT NOT NULL,
  description TEXT,
  event_type TEXT CHECK (
    event_type IN ('tournament', 'workshop', 'social', 'meeting', 'celebration', 'other')
  ),
  
  -- Scheduling
  start_date DATE NOT NULL,
  end_date DATE NOT NULL,
  start_time TIME,
  end_time TIME,
  
  -- Location
  venue TEXT,
  facility_type TEXT,
  
  -- Registration
  registration_required BOOLEAN DEFAULT true,
  registration_start TIMESTAMPTZ,
  registration_end TIMESTAMPTZ,
  max_participants INTEGER,
  current_participants INTEGER DEFAULT 0,
  
  -- Eligibility
  member_types_allowed TEXT[], -- ['OM', 'PM', etc.]
  age_restriction TEXT,
  
  -- Fees
  entry_fee DECIMAL(10, 2) DEFAULT 0,
  
  -- Status
  status TEXT DEFAULT 'upcoming' CHECK (
    status IN ('draft', 'upcoming', 'ongoing', 'completed', 'cancelled')
  ),
  
  -- Media
  poster_url TEXT,
  gallery_urls TEXT[],
  
  -- Admin
  organizer TEXT,
  contact_person TEXT,
  contact_phone TEXT,
  special_instructions TEXT
);

-- Create indexes
CREATE INDEX IF NOT EXISTS idx_events_type ON events(event_type);
CREATE INDEX IF NOT EXISTS idx_events_dates ON events(start_date, end_date);
CREATE INDEX IF NOT EXISTS idx_events_status ON events(status);
CREATE INDEX IF NOT EXISTS idx_events_registration ON events(registration_start, registration_end);

COMMENT ON TABLE events IS 'Club events, tournaments, and activities';

-- =====================================================
-- TABLE: event_registrations
-- Purpose: Track member registrations for events
-- =====================================================
CREATE TABLE IF NOT EXISTS event_registrations (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  
  -- Links
  event_id UUID NOT NULL REFERENCES events(id) ON DELETE CASCADE,
  mbr_code TEXT NOT NULL REFERENCES members(mbr_code) ON DELETE CASCADE,
  
  -- Registration details
  registration_date TIMESTAMPTZ DEFAULT NOW(),
  
  -- Status
  status TEXT DEFAULT 'registered' CHECK (
    status IN ('registered', 'confirmed', 'waitlist', 'cancelled', 'attended', 'no_show')
  ),
  
  -- Payment
  payment_required BOOLEAN DEFAULT false,
  payment_amount DECIMAL(10, 2),
  payment_status TEXT DEFAULT 'pending' CHECK (
    payment_status IN ('pending', 'paid', 'refunded', 'waived')
  ),
  payment_id UUID REFERENCES payments(id),
  
  -- Additional
  team_name TEXT,
  partner_member_code TEXT,
  notes TEXT,
  
  -- Admin
  checked_in_at TIMESTAMPTZ,
  checked_in_by TEXT,
  
  -- Unique constraint: member can't register for same event twice
  UNIQUE(event_id, mbr_code)
);

-- Create indexes
CREATE INDEX IF NOT EXISTS idx_event_reg_event ON event_registrations(event_id);
CREATE INDEX IF NOT EXISTS idx_event_reg_member ON event_registrations(mbr_code);
CREATE INDEX IF NOT EXISTS idx_event_reg_status ON event_registrations(status);

COMMENT ON TABLE event_registrations IS 'Member registrations for club events';

-- =====================================================
-- Trigger Function: Update updated_at timestamp
-- =====================================================
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- =====================================================
-- Apply Triggers to All Tables
-- =====================================================

-- Members
DROP TRIGGER IF EXISTS update_members_updated_at ON members;
CREATE TRIGGER update_members_updated_at BEFORE UPDATE ON members
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Bookings
DROP TRIGGER IF EXISTS update_bookings_updated_at ON bookings;
CREATE TRIGGER update_bookings_updated_at BEFORE UPDATE ON bookings
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Payments
DROP TRIGGER IF EXISTS update_payments_updated_at ON payments;
CREATE TRIGGER update_payments_updated_at BEFORE UPDATE ON payments
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Complaints
DROP TRIGGER IF EXISTS update_complaints_updated_at ON complaints;
CREATE TRIGGER update_complaints_updated_at BEFORE UPDATE ON complaints
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Announcements
DROP TRIGGER IF EXISTS update_announcements_updated_at ON announcements;
CREATE TRIGGER update_announcements_updated_at BEFORE UPDATE ON announcements
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Events
DROP TRIGGER IF EXISTS update_events_updated_at ON events;
CREATE TRIGGER update_events_updated_at BEFORE UPDATE ON events
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Event Registrations
DROP TRIGGER IF EXISTS update_event_reg_updated_at ON event_registrations;
CREATE TRIGGER update_event_reg_updated_at BEFORE UPDATE ON event_registrations
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- =====================================================
-- Helper Views
-- =====================================================

-- View: Active members with full details
DROP VIEW IF EXISTS v_active_members;
CREATE VIEW v_active_members AS
SELECT 
  mbr_code,
  mbr_firstname,
  mbr_middlename,
  mbr_lastname,
  mbr_firstname || ' ' || mbr_lastname as full_name,
  mbr_email,
  mbr_mobile,
  mbr_category,
  status,
  created_at
FROM members
WHERE status = 'N'
ORDER BY mbr_lastname, mbr_firstname;

-- View: Upcoming events
DROP VIEW IF EXISTS v_upcoming_events;
CREATE VIEW v_upcoming_events AS
SELECT 
  id,
  name,
  event_type,
  start_date,
  end_date,
  venue,
  registration_required,
  registration_end,
  max_participants,
  current_participants,
  max_participants - current_participants as spots_available,
  entry_fee,
  status
FROM events
WHERE status IN ('upcoming', 'ongoing')
  AND start_date >= CURRENT_DATE
ORDER BY start_date, start_time;

-- View: Recent payments
DROP VIEW IF EXISTS v_recent_payments;
CREATE VIEW v_recent_payments AS
SELECT 
  p.id,
  p.mbr_code,
  m.mbr_firstname || ' ' || m.mbr_lastname as member_name,
  p.payment_type,
  p.total,
  p.payment_method,
  p.payment_date,
  p.status,
  p.receipt_number
FROM payments p
JOIN members m ON p.mbr_code = m.mbr_code
ORDER BY p.payment_date DESC;

-- =====================================================
-- Success Message
-- =====================================================
DO $$
BEGIN
  RAISE NOTICE '========================================';
  RAISE NOTICE 'DPCG Database Schema Created Successfully!';
  RAISE NOTICE '========================================';
  RAISE NOTICE 'Tables created (or verified):';
  RAISE NOTICE '  1. members (your 1,248 members safe!)';
  RAISE NOTICE '  2. bookings';
  RAISE NOTICE '  3. payments';
  RAISE NOTICE '  4. complaints';
  RAISE NOTICE '  5. announcements';
  RAISE NOTICE '  6. events';
  RAISE NOTICE '  7. event_registrations';
  RAISE NOTICE '';
  RAISE NOTICE 'Views created:';
  RAISE NOTICE '  - v_active_members';
  RAISE NOTICE '  - v_upcoming_events';
  RAISE NOTICE '  - v_recent_payments';
  RAISE NOTICE '';
  RAISE NOTICE 'Next steps:';
  RAISE NOTICE '  1. Run subscription migration (002)';
  RAISE NOTICE '  2. Test the system';
  RAISE NOTICE '  3. Start building features!';
  RAISE NOTICE '========================================';
END $$;
