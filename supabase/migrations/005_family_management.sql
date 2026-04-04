-- Family Management System Migration
-- Adds columns to support linking family members as dependents

-- Add columns to members table
ALTER TABLE members 
ADD COLUMN IF NOT EXISTS primary_member_id UUID REFERENCES members(id) ON DELETE SET NULL,
ADD COLUMN IF NOT EXISTS relationship_type TEXT;

-- Add constraint for relationship_type values
ALTER TABLE members 
DROP CONSTRAINT IF EXISTS relationship_type_check;

ALTER TABLE members 
ADD CONSTRAINT relationship_type_check 
CHECK (relationship_type IN ('son', 'daughter', 'wife', 'parent') OR relationship_type IS NULL);

-- Create index for faster queries on primary_member_id
CREATE INDEX IF NOT EXISTS idx_members_primary_member_id ON members(primary_member_id);

-- Add comment for documentation
COMMENT ON COLUMN members.primary_member_id IS 'Reference to the primary family member who manages this account';
COMMENT ON COLUMN members.relationship_type IS 'Relationship to primary member: son, daughter, wife, or parent';
