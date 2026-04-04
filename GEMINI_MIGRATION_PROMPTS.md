# 🤖 Gemini AI Migration Prompts for Supabase → Firebase

> **Use these prompts with Gemini in Firebase Console or Google AI Studio to automate your migration!**

---

## 🎯 **How to Use Gemini for Migration**

### **Option 1: Firebase Console (Coming Soon)**
Firebase is integrating Gemini directly - check your console for AI assistant

### **Option 2: Google AI Studio** ⭐ **RECOMMENDED**
1. Go to: https://aistudio.google.com/
2. Sign in with your Google account (same as Firebase)
3. Copy-paste the prompts below
4. Get automated scripts and code!

### **Option 3: Gemini Code Assist**
Available in VS Code with Google Cloud extension

---

## 📋 **Master Migration Prompt** (Use This First!)

```
I'm migrating a Sports Club Management System from Supabase to Firebase. Here are the details:

**Current Supabase Setup:**
- PostgreSQL database with these tables:
  • members (1248 records) - columns: id, mbr_code, mbr_email, mbr_first_name, mbr_last_name, mbr_full_name, mbr_mobile, role, account_status, auth_user_id, membership_type, created_at, updated_at
  • billing (419 records) - columns: id, mbr_code, bill_date, bill_amount, due_date, status, payment_date, auth_user_id
  • bookings - columns: id, mbr_code, facility_name, booking_date, start_time, end_time, status, auth_user_id
  • complaints - columns: id, mbr_code, subject, description, status, created_at, auth_user_id
  • images - columns: id, url, category, title, description
  • facilities - columns: id, name, description, capacity, price_per_hour, available_hours

- RLS (Row Level Security) policies on all tables
- Supabase Auth with email/password
- Storage for images

**Target Firebase Setup:**
- Firestore Database (NoSQL) in asia-south1 (Mumbai)
- Firebase Authentication
- Firebase Storage
- Security Rules (equivalent to RLS)

**What I need you to help me with:**

1. **Generate Firestore data structure** (convert SQL tables to Firestore collections)
2. **Create migration scripts** to export from Supabase and import to Firebase
3. **Convert RLS policies to Firestore Security Rules**
4. **Create data validation scripts** to ensure nothing is lost
5. **Provide step-by-step migration plan**

Please provide:
- Complete Firestore collection structure
- Node.js migration script using Firebase Admin SDK
- Security Rules for Firestore
- Validation checklist

Generate the complete solution optimized for 1200+ members in India (Mumbai region).
```

---

## 🔧 **Specific Task Prompts**

### **1. Data Structure Conversion**

```
Convert this Supabase PostgreSQL schema to Firestore collection structure:

**Members Table (SQL):**
```sql
CREATE TABLE members (
  id UUID PRIMARY KEY,
  mbr_code VARCHAR(50) UNIQUE,
  mbr_email VARCHAR(255) UNIQUE,
  mbr_first_name VARCHAR(100),
  mbr_last_name VARCHAR(100),
  mbr_full_name VARCHAR(200),
  mbr_mobile VARCHAR(20),
  role VARCHAR(20) DEFAULT 'member',
  account_status VARCHAR(20) DEFAULT 'active',
  auth_user_id UUID,
  membership_type VARCHAR(50),
  membership_start_date DATE,
  membership_end_date DATE,
  address TEXT,
  city VARCHAR(100),
  state VARCHAR(100),
  pincode VARCHAR(10),
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);
```

Provide:
1. Optimal Firestore collection structure
2. Document ID strategy (use mbr_code or UUID?)
3. Indexing recommendations
4. Best practices for querying
5. Sample document structure in JSON

Also consider:
- 1248 existing members
- Need fast lookups by email and mbr_code
- Admin queries to list all members
- Member queries to get own data
```

### **2. Security Rules Conversion**

```
Convert these Supabase RLS policies to Firebase Security Rules:

**Supabase RLS for Members Table:**
```sql
-- Anyone can read members (needed for login)
CREATE POLICY "members_select_all" ON members FOR SELECT USING (true);

-- Only admins can insert/update/delete
CREATE POLICY "members_admin_all" ON members FOR ALL 
  USING (auth.jwt()->>'email' = 'admin@dpcg.club' OR 
         (SELECT role FROM members WHERE auth_user_id = auth.uid()) = 'admin');
```

**Supabase RLS for Billing:**
```sql
-- Users can read their own bills, admins can read all
CREATE POLICY "billing_select_own_or_admin" ON billing FOR SELECT
  USING (auth_user_id = auth.uid() OR 
         (SELECT role FROM members WHERE auth_user_id = auth.uid()) = 'admin');

-- Only admins can modify
CREATE POLICY "billing_admin_modify" ON billing FOR ALL
  USING ((SELECT role FROM members WHERE auth_user_id = auth.uid()) = 'admin');
```

Convert these to Firestore Security Rules syntax. Make sure to:
1. Use efficient helper functions
2. Avoid get() calls where possible (performance)
3. Support admin@dpcg.club as admin
4. Allow proper read/write access
5. Include validation rules
```

### **3. Data Migration Script**

```
Create a Node.js migration script to transfer data from Supabase to Firebase:

**Requirements:**
1. Use Supabase JS client to export data
2. Use Firebase Admin SDK to import data
3. Handle these collections: members, billing, bookings, complaints, images, facilities
4. Batch writes for performance (500 docs per batch)
5. Progress logging and error handling
6. Dry-run mode for testing
7. Rollback capability
8. Data validation before/after migration

**Environment:**
- Node.js 18+
- Supabase URL and anon key from env
- Firebase Admin credentials from service account JSON

Provide complete script with:
- Setup instructions
- Usage examples
- Error handling
- Progress tracking
- Validation checks
- Transaction support where needed

Make it production-ready and safe to run multiple times (idempotent).
```

### **4. Auth Migration**

```
Create a script to migrate users from Supabase Auth to Firebase Auth:

**Current Supabase Auth users:**
- Email/password authentication
- ~1248 users (one per member)
- One admin: admin@dpcg.club

**Requirements:**
1. Export users from Supabase Auth
2. Import to Firebase Auth
3. Preserve user UIDs if possible (to maintain auth_user_id references)
4. Generate temporary passwords or send password reset emails
5. Link Firebase Auth users to Firestore members collection
6. Update auth_user_id in all collections

**Challenges:**
- Cannot export password hashes from Supabase
- Need to notify users about password reset

Provide:
1. Export script
2. Import script using Firebase Admin SDK
3. Strategy for user notifications
4. SQL queries to update auth_user_id references

Make it handle 1200+ users efficiently.
```

### **5. Complete Migration Plan**

```
Create a detailed, step-by-step migration plan for Supabase → Firebase with minimal downtime:

**System Details:**
- 1200+ active members in Mumbai, India
- Currently on Supabase (blocked by Jio ISP)
- React frontend already has Firebase code ready
- Need to migrate: database, auth, storage

**Requirements:**
1. Minimal downtime (< 1 hour ideal)
2. Data integrity guaranteed
3. Rollback plan if issues
4. Testing strategy
5. User communication plan

Provide:
1. **Pre-migration checklist** (backups, testing, etc.)
2. **Migration steps** (in order, with time estimates)
3. **Validation steps** (how to verify data integrity)
4. **Rollback procedure** (if something goes wrong)
5. **Post-migration tasks** (monitoring, user support)
6. **Timeline** (when to do each step)

Consider:
- Some members might be using the system during migration
- Need to test on staging first
- Jio users currently can't access (main reason for migration)
```

---

## 🔥 **Firebase-Specific Prompts**

### **6. Firestore Composite Indexes**

```
Based on these common queries in my DPCG system, generate required Firestore composite indexes:

**Common Queries:**
1. Get all bookings for a facility on a specific date:
   - WHERE facility_name == "Badminton" AND booking_date == "2024-03-15"

2. Get user's pending bills ordered by due date:
   - WHERE auth_user_id == userId AND status == "pending" ORDER BY due_date ASC

3. Get recent complaints by status:
   - WHERE status == "open" ORDER BY created_at DESC

4. Get active members by membership type:
   - WHERE account_status == "active" AND membership_type == "annual"

5. Search bookings by date range:
   - WHERE auth_user_id == userId AND booking_date >= startDate AND booking_date <= endDate

Generate:
1. firestore.indexes.json file
2. Required composite indexes
3. Single-field index exemptions
4. Performance optimization tips
```

### **7. Cloud Functions for Migration**

```
Create Firebase Cloud Functions to help with the migration:

**Functions Needed:**

1. **migrateSupabaseData** (HTTPS callable)
   - Triggered manually by admin
   - Fetches data from Supabase API
   - Writes to Firestore in batches
   - Returns progress status

2. **validateMigration** (HTTPS callable)
   - Compares record counts between Supabase and Firestore
   - Validates data integrity
   - Returns detailed report

3. **syncAuthUsers** (HTTPS callable)
   - Syncs auth_user_id between Auth and Firestore
   - Updates all collections with correct auth references

4. **sendPasswordResetEmails** (HTTPS callable)
   - Sends password reset to all migrated users
   - Tracks sent emails

Provide complete TypeScript code using:
- Firebase Admin SDK
- Supabase JS client
- Proper error handling
- Logging
- Rate limiting
```

---

## 📊 **Data Validation Prompts**

### **8. Migration Validation Script**

```
Create a comprehensive validation script that compares Supabase and Firebase data:

**Validate:**
1. Record counts match (per collection/table)
2. Sample records are identical
3. All relationships preserved (auth_user_id references)
4. No duplicate records
5. Data types correct
6. Required fields present
7. Timestamps preserved

**Output:**
- Detailed report showing:
  ✅ Passed validations
  ❌ Failed validations
  ⚠️ Warnings
  📊 Statistics (count, size, etc.)

Use Node.js and provide:
- Side-by-side comparison
- Diff of any mismatches
- Export results to CSV
- Color-coded console output
```

---

## 🚀 **Quick Start Prompts** (For Fast Migration)

### **9. Express Migration (< 1 Hour)**

```
Create a QUICK migration solution for emergency Supabase → Firebase migration:

**Scenario:**
- Jio blocking Supabase NOW
- Need to migrate ASAP
- 1200 members affected
- Can tolerate 1-hour downtime

**Provide:**
1. **30-minute migration script** (fastest possible)
2. **Minimal security rules** (can enhance later)
3. **CSV export/import** (simpler than API)
4. **Quick validation** (just counts)
5. **Emergency rollback plan**

Prioritize:
- Speed over perfection
- Core functionality (auth, members, billing)
- Can migrate secondary data (images, bookings) later

Give me a script I can run RIGHT NOW with minimal setup.
```

### **10. Test Migration (Staging)**

```
Create a test migration script for staging environment:

**Requirements:**
1. Use subset of data (50 members, not all 1248)
2. Create test Firebase project
3. Validate migration process
4. Generate test report
5. Clean up after test

This helps verify the migration works before doing production.

Provide:
- Test data selection logic (first 50 members)
- Staging environment setup
- Test checklist
- Success criteria
```

---

## 📦 **Complete Package Request**

### **11. Full Migration Toolkit**

```
Create a complete migration toolkit as a Node.js package:

**Package Structure:**
```
migration-toolkit/
├── src/
│   ├── export/
│   │   ├── supabase-members.js
│   │   ├── supabase-billing.js
│   │   └── supabase-auth.js
│   ├── import/
│   │   ├── firebase-members.js
│   │   ├── firebase-billing.js
│   │   └── firebase-auth.js
│   ├── validate/
│   │   └── compare-data.js
│   └── utils/
│       ├── logger.js
│       ├── batch.js
│       └── progress.js
├── config/
│   ├── firestore.rules
│   ├── firestore.indexes.json
│   └── storage.rules
├── scripts/
│   ├── migrate.js (main script)
│   ├── validate.js
│   └── rollback.js
├── .env.example
├── package.json
└── README.md
```

**Features:**
- CLI with progress bars
- Interactive prompts
- Dry-run mode
- Backup before migration
- Detailed logging
- Error recovery
- Resume from failure

Make it professional and production-ready.
```

---

## 🎯 **How to Use These Prompts**

### **Recommended Order:**

1. **Start with Master Prompt** (#1) - Get overall strategy
2. **Data Structure** (#2) - Understand Firestore design
3. **Security Rules** (#3) - Set up access control
4. **Migration Script** (#4) - Build the migration tool
5. **Validation** (#8) - Ensure data integrity
6. **Test Migration** (#10) - Test on staging
7. **Full Migration** (#5) - Execute production migration

### **For Quick Migration:**
Use prompt #9 (Express Migration) if you need to migrate urgently!

---

## 💡 **Pro Tips for Using Gemini**

### **1. Provide Context**
Always include:
- Your current Supabase schema
- Number of records
- Firebase region (asia-south1)
- Node.js version

### **2. Ask for Specific Output**
- "Provide complete working code"
- "Include error handling"
- "Add console logging"
- "Make it production-ready"

### **3. Iterate**
- Start with basic prompt
- Refine based on response
- Ask follow-up questions

### **4. Validate Output**
- Test generated code in staging
- Review security rules carefully
- Run validation scripts

---

## 📋 **Quick Copy-Paste Template**

```
I need help migrating my DPCG Sports Club Management System from Supabase to Firebase.

**Current Setup:**
- Supabase PostgreSQL with [X] tables
- [Y] members, [Z] billing records
- Email/password authentication
- Blocked by Jio ISP in India

**Target:**
- Firebase Firestore (asia-south1/Mumbai)
- Firebase Auth
- Firebase Storage

**What I need:**
[Describe specific task from prompts above]

**Requirements:**
- Production-ready code
- Error handling
- Progress logging
- Data validation
- Handles 1200+ records

Please provide complete, working code with setup instructions.
```

---

## 🔗 **Helpful Links**

- **Google AI Studio**: https://aistudio.google.com/
- **Firebase Admin SDK**: https://firebase.google.com/docs/admin/setup
- **Firestore Data Model**: https://firebase.google.com/docs/firestore/data-model
- **Security Rules**: https://firebase.google.com/docs/firestore/security/get-started

---

## ✅ **What Gemini Can Do For You**

✅ Generate migration scripts  
✅ Convert SQL schema to Firestore structure  
✅ Create Security Rules from RLS policies  
✅ Build validation scripts  
✅ Suggest optimal data structure  
✅ Create Cloud Functions  
✅ Generate test cases  
✅ Provide step-by-step plans  
✅ Debug migration issues  
✅ Optimize for performance  

---

## 🚀 **Get Started Now!**

1. Go to https://aistudio.google.com/
2. Copy **Master Migration Prompt** (above)
3. Paste and send
4. Get your custom migration solution!

**Gemini will generate everything you need in minutes!** 🤖✨

---

**Pro Tip:** Save all generated code in a `/migration-toolkit` folder for easy reuse!
