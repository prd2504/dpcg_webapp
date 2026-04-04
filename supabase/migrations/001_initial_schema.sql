-- =====================================================
-- DPCG Gymkhana - Initial Database Schema
-- Created: 2025-01-03
-- Purpose: Production database for member management
-- =====================================================

-- Enable UUID extension for generating unique IDs
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- =====================================================
-- TABLE: members
-- Purpose: Store all member information from Excel
-- Source: Rohinton Sir's member data
-- =====================================================
CREATE TABLE members (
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
  
  -- Additional fields for future use
  address TEXT,
  city TEXT DEFAULT 'Mumbai',
  state TEXT DEFAULT 'Maharashtra',
  pincode TEXT,
  date_of_birth DATE,
  gender TEXT CHECK (gender IN ('Male', 'Female', 'Other')),
  emergency_contact_name TEXT,
  emergency_contact_phone TEXT,
  
  -- Membership dates
  joining_date DATE,
  membership_expiry DATE,
  last_renewed_date DATE,
  
  -- Photo/documents
  photo_url TEXT,
  
  -- Notes
  notes TEXT
);

-- Create indexes for fast searches
CREATE INDEX idx_members_code ON members(mbr_code);
CREATE INDEX idx_members_email ON members(mbr_email);
CREATE INDEX idx_members_status ON members(status);
CREATE INDEX idx_members_category ON members(mbr_category);
CREATE INDEX idx_members_name ON members(mbr_lastname, mbr_firstname);
CREATE INDEX idx_members_mobile ON members(mbr_mobile);

-- Add comment to table
COMMENT ON TABLE members IS 'Main member database - imported from Excel data provided by Rohinton Sir';

-- =====================================================
-- TABLE: dept_subscribed
-- Purpose: Track which facilities/departments members subscribe to
-- Source: Dept_Subscribed sheet from Excel
-- =====================================================
CREATE TABLE dept_subscribed (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  
  -- Link to member
  mbr_code TEXT NOT NULL REFERENCES members(mbr_code) ON DELETE CASCADE,
  
  -- Department/Facility information
  department TEXT NOT NULL,
  -- Examples: Badminton, Gym, Swimming, Banquet, etc.
  
  subscription_status TEXT DEFAULT 'active' CHECK (
    subscription_status IN ('active', 'inactive', 'suspended')
  ),
  
  -- Subscription dates
  subscribed_date DATE DEFAULT CURRENT_DATE,
  expiry_date DATE,
  
  -- Notes
  notes TEXT
);

-- Create indexes
CREATE INDEX idx_dept_subscribed_mbr_code ON dept_subscribed(mbr_code);
CREATE INDEX idx_dept_subscribed_department ON dept_subscribed(department);
CREATE INDEX idx_dept_subscribed_status ON dept_subscribed(subscription_status);

COMMENT ON TABLE dept_subscribed IS 'Department/facility subscriptions from Excel Dept_Subscribed sheet';

-- =====================================================
-- TABLE: bookings
-- Purpose: Track facility bookings by members
-- =====================================================
CREATE TABLE bookings (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  
  -- Member information
  mbr_code TEXT NOT NULL REFERENCES members(mbr_code) ON DELETE CASCADE,
  member_name TEXT NOT NULL,
  member_email TEXT,
  member_phone TEXT,
  
  -- Booking details
  facility TEXT NOT NULL,
  booking_date DATE NOT NULL,
  start_time TIME NOT NULL,
  end_time TIME NOT NULL,
  
  -- Status
  status TEXT DEFAULT 'pending' CHECK (
    status IN ('pending', 'confirmed', 'cancelled', 'completed')
  ),
  
  -- Payment
  payment_status TEXT DEFAULT 'unpaid' CHECK (
    payment_status IN ('paid', 'unpaid', 'refunded')
  ),
  amount DECIMAL(10, 2) DEFAULT 0,
  
  -- Additional information
  participants INTEGER DEFAULT 1,
  special_requests TEXT,
  notes TEXT,
  
  -- Admin fields
  confirmed_by TEXT,
  confirmed_at TIMESTAMPTZ,
  cancelled_by TEXT,
  cancelled_at TIMESTAMPTZ,
  cancellation_reason TEXT
);

-- Create indexes
CREATE INDEX idx_bookings_mbr_code ON bookings(mbr_code);
CREATE INDEX idx_bookings_facility ON bookings(facility);
CREATE INDEX idx_bookings_date ON bookings(booking_date);
CREATE INDEX idx_bookings_status ON bookings(status);
CREATE INDEX idx_bookings_created_at ON bookings(created_at);

COMMENT ON TABLE bookings IS 'Facility booking records';

-- =====================================================
-- TABLE: payments
-- Purpose: Track all member payments
-- =====================================================
CREATE TABLE payments (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  
  -- Member information
  mbr_code TEXT NOT NULL REFERENCES members(mbr_code) ON DELETE CASCADE,
  member_name TEXT NOT NULL,
  member_email TEXT,
  
  -- Payment details
  payment_type TEXT NOT NULL CHECK (
    payment_type IN ('membership', 'booking', 'event', 'facility', 'other')
  ),
  amount DECIMAL(10, 2) NOT NULL,
  currency TEXT DEFAULT 'INR',
  
  -- Status
  status TEXT DEFAULT 'pending' CHECK (
    status IN ('pending', 'completed', 'failed', 'refunded')
  ),
  
  -- Payment method
  payment_method TEXT CHECK (
    payment_method IN ('cash', 'card', 'upi', 'netbanking', 'razorpay', 'other')
  ),
  
  -- Transaction details
  transaction_id TEXT,
  razorpay_order_id TEXT,
  razorpay_payment_id TEXT,
  razorpay_signature TEXT,
  
  -- Dates
  payment_date TIMESTAMPTZ,
  
  -- Related records
  booking_id UUID REFERENCES bookings(id) ON DELETE SET NULL,
  
  -- Additional info
  description TEXT,
  receipt_url TEXT,
  notes TEXT
);

-- Create indexes
CREATE INDEX idx_payments_mbr_code ON payments(mbr_code);
CREATE INDEX idx_payments_status ON payments(status);
CREATE INDEX idx_payments_type ON payments(payment_type);
CREATE INDEX idx_payments_date ON payments(payment_date);
CREATE INDEX idx_payments_transaction_id ON payments(transaction_id);

COMMENT ON TABLE payments IS 'Payment transaction records';

-- =====================================================
-- TABLE: complaints
-- Purpose: Track member complaints and issues
-- =====================================================
CREATE TABLE complaints (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  
  -- Member information
  mbr_code TEXT REFERENCES members(mbr_code) ON DELETE SET NULL,
  member_name TEXT NOT NULL,
  member_email TEXT,
  member_phone TEXT,
  
  -- Complaint details
  category TEXT NOT NULL CHECK (
    category IN ('facility', 'service', 'staff', 'maintenance', 'billing', 'other')
  ),
  subject TEXT NOT NULL,
  description TEXT NOT NULL,
  
  -- Priority & Status
  priority TEXT DEFAULT 'medium' CHECK (
    priority IN ('low', 'medium', 'high', 'urgent')
  ),
  status TEXT DEFAULT 'open' CHECK (
    status IN ('open', 'in_progress', 'resolved', 'closed')
  ),
  
  -- Assignment
  assigned_to TEXT,
  assigned_at TIMESTAMPTZ,
  
  -- Resolution
  resolved_at TIMESTAMPTZ,
  resolved_by TEXT,
  resolution_notes TEXT,
  
  -- Attachments
  attachments JSONB DEFAULT '[]'::jsonb,
  
  -- Additional info
  notes TEXT
);

-- Create indexes
CREATE INDEX idx_complaints_mbr_code ON complaints(mbr_code);
CREATE INDEX idx_complaints_status ON complaints(status);
CREATE INDEX idx_complaints_priority ON complaints(priority);
CREATE INDEX idx_complaints_category ON complaints(category);
CREATE INDEX idx_complaints_created_at ON complaints(created_at);

COMMENT ON TABLE complaints IS 'Member complaints and issue tracking';

-- =====================================================
-- TABLE: announcements
-- Purpose: Club announcements and news
-- =====================================================
CREATE TABLE announcements (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  
  -- Announcement details
  title TEXT NOT NULL,
  content TEXT NOT NULL,
  
  -- Category
  category TEXT CHECK (
    category IN ('general', 'event', 'maintenance', 'urgent', 'celebration')
  ),
  
  -- Display settings
  is_published BOOLEAN DEFAULT false,
  is_pinned BOOLEAN DEFAULT false,
  
  -- Dates
  publish_date TIMESTAMPTZ DEFAULT NOW(),
  expiry_date TIMESTAMPTZ,
  
  -- Metadata
  created_by TEXT NOT NULL,
  image_url TEXT,
  
  -- Target audience
  target_categories TEXT[] DEFAULT ARRAY['OM', 'ON', 'PM', 'SM', 'TM']
);

-- Create indexes
CREATE INDEX idx_announcements_published ON announcements(is_published);
CREATE INDEX idx_announcements_pinned ON announcements(is_pinned);
CREATE INDEX idx_announcements_publish_date ON announcements(publish_date);

COMMENT ON TABLE announcements IS 'Club announcements and news items';

-- =====================================================
-- TABLE: events
-- Purpose: Club events (tournaments, celebrations, etc.)
-- =====================================================
CREATE TABLE events (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  
  -- Event details
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  
  -- Event type
  event_type TEXT CHECK (
    event_type IN ('tournament', 'celebration', 'workshop', 'meeting', 'social', 'other')
  ),
  
  -- Dates and times
  event_date DATE NOT NULL,
  start_time TIME,
  end_time TIME,
  
  -- Location
  venue TEXT,
  
  -- Registration
  requires_registration BOOLEAN DEFAULT false,
  max_participants INTEGER,
  registration_deadline DATE,
  
  -- Status
  status TEXT DEFAULT 'upcoming' CHECK (
    status IN ('upcoming', 'ongoing', 'completed', 'cancelled')
  ),
  
  -- Metadata
  created_by TEXT NOT NULL,
  image_url TEXT,
  
  -- Additional info
  entry_fee DECIMAL(10, 2) DEFAULT 0,
  contact_person TEXT,
  contact_phone TEXT,
  notes TEXT
);

-- Create indexes
CREATE INDEX idx_events_date ON events(event_date);
CREATE INDEX idx_events_status ON events(status);
CREATE INDEX idx_events_type ON events(event_type);

COMMENT ON TABLE events IS 'Club events and tournaments';

-- =====================================================
-- TABLE: event_registrations
-- Purpose: Track member event registrations
-- =====================================================
CREATE TABLE event_registrations (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  
  -- Links
  event_id UUID NOT NULL REFERENCES events(id) ON DELETE CASCADE,
  mbr_code TEXT NOT NULL REFERENCES members(mbr_code) ON DELETE CASCADE,
  
  -- Registration details
  member_name TEXT NOT NULL,
  member_email TEXT,
  member_phone TEXT,
  
  -- Status
  status TEXT DEFAULT 'registered' CHECK (
    status IN ('registered', 'attended', 'cancelled', 'no_show')
  ),
  
  -- Payment
  payment_status TEXT DEFAULT 'unpaid' CHECK (
    payment_status IN ('paid', 'unpaid', 'waived')
  ),
  
  -- Additional info
  team_name TEXT,
  special_requirements TEXT,
  notes TEXT,
  
  -- Unique constraint: one registration per member per event
  UNIQUE(event_id, mbr_code)
);

-- Create indexes
CREATE INDEX idx_event_registrations_event ON event_registrations(event_id);
CREATE INDEX idx_event_registrations_member ON event_registrations(mbr_code);

COMMENT ON TABLE event_registrations IS 'Event registration records';

-- =====================================================
-- FUNCTION: Update updated_at timestamp automatically
-- =====================================================
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ language 'plpgsql';

-- Add triggers to auto-update updated_at
CREATE TRIGGER update_members_updated_at BEFORE UPDATE ON members
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_dept_subscribed_updated_at BEFORE UPDATE ON dept_subscribed
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_bookings_updated_at BEFORE UPDATE ON bookings
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_payments_updated_at BEFORE UPDATE ON payments
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_complaints_updated_at BEFORE UPDATE ON complaints
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_announcements_updated_at BEFORE UPDATE ON announcements
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_events_updated_at BEFORE UPDATE ON events
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- =====================================================
-- Success Message
-- =====================================================
DO $$
BEGIN
  RAISE NOTICE 'DPCG Gymkhana database schema created successfully!';
  RAISE NOTICE 'Tables created: members, dept_subscribed, bookings, payments, complaints, announcements, events, event_registrations';
  RAISE NOTICE 'Ready to import member data from Excel.';
END $$;
