# 🔄 Complete Data Migration Guide - Supabase → Firebase

> **Migrate all 1248 members, 419 billing records, and all other data to Firebase**

---

## 📊 **What You're Migrating**

| Collection | Records | Priority |
|------------|---------|----------|
| **Members** | 1,248 | 🔴 Critical |
| **Billing** | 419 | 🔴 Critical |
| **Bookings** | ~100s | 🟡 Important |
| **Complaints** | ~50s | 🟡 Important |
| **Facilities** | ~10 | 🟢 Low |
| **Images** | ~20 | 🟢 Low |

---

## 🎯 **Three Migration Options**

### **Option 1: AI-Automated with Gemini** ⭐ **RECOMMENDED**
- **Time:** 30 minutes
- **Difficulty:** Easy
- **Reliability:** High
- **Best for:** 1200+ records

### **Option 2: Manual Export/Import**
- **Time:** 2-3 hours
- **Difficulty:** Medium
- **Reliability:** Medium
- **Best for:** Learning the process

### **Option 3: Firebase Admin Script**
- **Time:** 1 hour (coding) + 10 min (running)
- **Difficulty:** Advanced
- **Reliability:** High
- **Best for:** Developers

---

## 🤖 **OPTION 1: AI-Automated Migration (RECOMMENDED)**

### **Step 1: Get Your Supabase Credentials**

You'll need:
- Supabase URL: `https://[your-project].supabase.co`
- Supabase Anon Key: `eyJ...` (long string)

**Find them:**
1. Go to Supabase Dashboard: https://supabase.com/dashboard
2. Select your project
3. Settings → API
4. Copy **Project URL** and **anon public** key

### **Step 2: Get Firebase Service Account Key**

1. Firebase Console → Project Settings (gear icon)
2. **Service accounts** tab
3. Click **"Generate new private key"**
4. Download the JSON file
5. Save as `firebase-service-account.json`

### **Step 3: Use Gemini to Generate Migration Script**

Go to **Google AI Studio**: https://aistudio.google.com/

**Paste this prompt:**

```
I need a complete Node.js migration script to transfer data from Supabase to Firebase Firestore.

CURRENT SUPABASE SETUP:
Database: PostgreSQL
Tables to migrate:
1. members (1248 records)
   Columns: id, mbr_code, mbr_email, mbr_first_name, mbr_last_name, mbr_full_name, mbr_mobile, role, account_status, auth_user_id, membership_type, membership_start_date, membership_end_date, address, city, state, pincode, created_at, updated_at

2. billing (419 records)
   Columns: id, mbr_code, bill_date, bill_amount, due_date, status, payment_date, auth_user_id, created_at

3. bookings
   Columns: id, mbr_code, facility_name, booking_date, start_time, end_time, status, auth_user_id, created_at

4. complaints
   Columns: id, mbr_code, subject, description, status, created_at, auth_user_id

5. facilities
   Columns: id, name, description, capacity, price_per_hour, available_hours

6. images
   Columns: id, url, category, title, description

TARGET FIREBASE:
- Firestore Database in asia-south1 (Mumbai)
- Collections with same names as tables
- Document IDs should be the original UUID from Supabase

REQUIREMENTS:
1. Use @supabase/supabase-js to export data
2. Use firebase-admin SDK to import data
3. Batch writes (500 documents per batch)
4. Progress logging with percentage complete
5. Error handling and retry logic
6. Data validation (check counts match)
7. Timestamp conversion (Postgres → Firestore)
8. Handle null values properly
9. Create backup JSON files before importing
10. Dry-run mode to preview changes

ENVIRONMENT VARIABLES:
- SUPABASE_URL
- SUPABASE_ANON_KEY
- FIREBASE_SERVICE_ACCOUNT_PATH

Provide:
1. Complete migration.js script
2. package.json with dependencies
3. .env.example file
4. README with usage instructions
5. Validation script to compare counts

Make it production-ready with detailed console output showing:
- Current collection being migrated
- Progress bar or percentage
- Success/failure counts
- Any errors encountered
- Total time taken

The script should be safe to run multiple times (idempotent).
```

### **Step 4: Save and Run Generated Script**

Gemini will generate a complete migration toolkit. Save it to your local computer:

```bash
# Create migration folder
mkdir dpcg-migration
cd dpcg-migration

# Save the generated files
# migration.js, package.json, validate.js, etc.

# Install dependencies
npm install

# Create .env file
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_ANON_KEY=your_anon_key_here
FIREBASE_SERVICE_ACCOUNT_PATH=./firebase-service-account.json

# Run migration
node migration.js

# Validate
node validate.js
```

**Expected output:**
```
🔄 Starting migration...
📦 Exporting from Supabase...
  ✅ Members: 1248 records
  ✅ Billing: 419 records
  ✅ Bookings: 127 records
  ✅ Complaints: 43 records
  ✅ Facilities: 8 records
  ✅ Images: 15 records

💾 Creating backups...
  ✅ Saved to backups/members.json
  ✅ Saved to backups/billing.json
  ...

🔥 Importing to Firestore...
  [Members] ████████████████████ 100% (1248/1248)
  [Billing] ████████████████████ 100% (419/419)
  ...

✅ Migration complete!
⏱️  Total time: 3 minutes 42 seconds
```

---

## 📋 **OPTION 2: Manual Export/Import**

### **Step 1: Export from Supabase (CSV)**

1. Go to Supabase Dashboard
2. **Table Editor** → Select table (e.g., "members")
3. Click export icon (top right)
4. Download as CSV
5. Repeat for all tables

### **Step 2: Convert CSV to Firestore Format**

Use this Gemini prompt:

```
I have a CSV file with 1248 member records. Create a Node.js script that:
1. Reads the CSV file
2. Converts each row to Firestore document format
3. Handles date conversions (YYYY-MM-DD → Firestore Timestamp)
4. Batch uploads to Firestore using firebase-admin
5. Shows progress

CSV columns: id, mbr_code, mbr_email, mbr_first_name, mbr_last_name, mbr_full_name, mbr_mobile, role, account_status, auth_user_id, membership_type, created_at, updated_at

Collection name: members
```

### **Step 3: Run Import Script**

```bash
node import-csv.js members.csv members
node import-csv.js billing.csv billing
# ... repeat for each CSV
```

---

## ⚡ **OPTION 3: Quick Firebase Admin Script**

If you want to code it yourself:

### **migration.js:**

```javascript
const { createClient } = require('@supabase/supabase-js');
const admin = require('firebase-admin');

// Initialize Supabase
const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_ANON_KEY
);

// Initialize Firebase
const serviceAccount = require('./firebase-service-account.json');
admin.initializeApp({
  credential: admin.credential.cert(serviceAccount)
});
const db = admin.firestore();

async function migrateCollection(tableName, collectionName) {
  console.log(`\n🔄 Migrating ${tableName}...`);
  
  // Export from Supabase
  const { data, error } = await supabase
    .from(tableName)
    .select('*');
  
  if (error) {
    console.error(`❌ Error exporting ${tableName}:`, error);
    return;
  }
  
  console.log(`📦 Exported ${data.length} records`);
  
  // Import to Firestore in batches
  const batchSize = 500;
  let batch = db.batch();
  let count = 0;
  
  for (let i = 0; i < data.length; i++) {
    const doc = data[i];
    const docRef = db.collection(collectionName).doc(doc.id);
    
    // Convert dates
    if (doc.created_at) {
      doc.created_at = admin.firestore.Timestamp.fromDate(new Date(doc.created_at));
    }
    if (doc.updated_at) {
      doc.updated_at = admin.firestore.Timestamp.fromDate(new Date(doc.updated_at));
    }
    
    batch.set(docRef, doc);
    count++;
    
    // Commit batch every 500 docs
    if (count === batchSize) {
      await batch.commit();
      console.log(`  ✅ Imported ${i + 1}/${data.length}`);
      batch = db.batch();
      count = 0;
    }
  }
  
  // Commit remaining
  if (count > 0) {
    await batch.commit();
  }
  
  console.log(`✅ ${tableName} migration complete!`);
}

async function main() {
  console.log('🚀 Starting DPCG Migration...\n');
  
  await migrateCollection('members', 'members');
  await migrateCollection('billing', 'billing');
  await migrateCollection('bookings', 'bookings');
  await migrateCollection('complaints', 'complaints');
  await migrateCollection('facilities', 'facilities');
  await migrateCollection('images', 'images');
  
  console.log('\n🎉 Migration complete!');
  process.exit(0);
}

main();
```

### **package.json:**

```json
{
  "name": "dpcg-migration",
  "version": "1.0.0",
  "scripts": {
    "migrate": "node migration.js",
    "validate": "node validate.js"
  },
  "dependencies": {
    "@supabase/supabase-js": "^2.39.0",
    "firebase-admin": "^12.0.0",
    "dotenv": "^16.3.1"
  }
}
```

### **Run it:**

```bash
npm install
npm run migrate
```

---

## ✅ **Validation Script**

After migration, verify data integrity:

### **validate.js:**

```javascript
const { createClient } = require('@supabase/supabase-js');
const admin = require('firebase-admin');

const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_ANON_KEY
);

const serviceAccount = require('./firebase-service-account.json');
admin.initializeApp({
  credential: admin.credential.cert(serviceAccount)
});
const db = admin.firestore();

async function validateCollection(tableName, collectionName) {
  // Get Supabase count
  const { count: supabaseCount } = await supabase
    .from(tableName)
    .select('*', { count: 'exact', head: true });
  
  // Get Firestore count
  const snapshot = await db.collection(collectionName).get();
  const firestoreCount = snapshot.size;
  
  const match = supabaseCount === firestoreCount;
  const icon = match ? '✅' : '❌';
  
  console.log(`${icon} ${collectionName}: Supabase=${supabaseCount}, Firestore=${firestoreCount}`);
  
  return match;
}

async function main() {
  console.log('🔍 Validating migration...\n');
  
  const results = await Promise.all([
    validateCollection('members', 'members'),
    validateCollection('billing', 'billing'),
    validateCollection('bookings', 'bookings'),
    validateCollection('complaints', 'complaints'),
    validateCollection('facilities', 'facilities'),
    validateCollection('images', 'images')
  ]);
  
  const allMatch = results.every(r => r);
  
  if (allMatch) {
    console.log('\n🎉 All collections validated successfully!');
  } else {
    console.log('\n⚠️  Some collections have mismatches. Please review.');
  }
  
  process.exit(allMatch ? 0 : 1);
}

main();
```

---

## 🎯 **Recommended Migration Strategy**

### **Phase 1: Preparation** (30 min)
1. ✅ Create Firebase project (done!)
2. ✅ Configure app with credentials (done!)
3. ✅ Create admin account (done!)
4. ⬜ Backup Supabase data (CSV exports)
5. ⬜ Get Firebase service account key

### **Phase 2: Test Migration** (1 hour)
1. ⬜ Use Gemini to generate migration script
2. ⬜ Create test subset (first 10 members)
3. ⬜ Run migration on test data
4. ⬜ Validate test results
5. ⬜ Fix any issues

### **Phase 3: Full Migration** (30 min)
1. ⬜ Announce maintenance window to members
2. ⬜ Run full migration script
3. ⬜ Validate all data
4. ⬜ Test login and features
5. ⬜ Go live!

### **Phase 4: Verification** (1 day)
1. ⬜ Monitor for errors
2. ⬜ Test on Jio network
3. ⬜ Get member feedback
4. ⬜ Keep Supabase as backup (1 week)

---

## 📋 **Pre-Migration Checklist**

- [ ] Firebase project created
- [ ] Firestore database created (Mumbai region)
- [ ] Security rules published
- [ ] Admin account created and tested
- [ ] Firebase service account key downloaded
- [ ] Supabase credentials ready
- [ ] Backup of all Supabase data (CSV exports)
- [ ] Migration script tested on small dataset
- [ ] Validation script ready

---

## 🆘 **Common Issues**

### **"Timestamp conversion error"**
**Solution:**
```javascript
// Convert Postgres timestamp to Firestore
if (doc.created_at) {
  doc.created_at = admin.firestore.Timestamp.fromDate(
    new Date(doc.created_at)
  );
}
```

### **"Batch write limit exceeded"**
**Solution:** Limit to 500 docs per batch (already in script)

### **"Document already exists"**
**Solution:** Use `batch.set()` with merge option:
```javascript
batch.set(docRef, doc, { merge: true });
```

### **"Permission denied"**
**Solution:** Check security rules allow admin to write

### **"Count mismatch"**
**Solution:** 
- Check for duplicates
- Verify all batches committed
- Look for null IDs

---

## ⏱️ **Expected Timeline**

| Task | Time |
|------|------|
| Get credentials | 10 min |
| Generate script with Gemini | 5 min |
| Setup and test | 15 min |
| Run migration (1248 members) | 5-10 min |
| Validate | 2 min |
| Test features | 10 min |
| **Total** | **~45-60 min** |

---

## 💡 **Pro Tips**

1. **Always backup first** - Export CSVs from Supabase
2. **Test on small dataset** - Migrate 10 records first
3. **Use Gemini** - Save 8 hours of coding
4. **Validate everything** - Don't trust, verify
5. **Keep Supabase live** - Backup for 1 week
6. **Monitor closely** - Watch for errors first 24 hours

---

## 🎉 **After Migration**

Once data is migrated:
- [ ] Test all features (login, bookings, payments)
- [ ] Verify member can see their data
- [ ] Check admin panel shows all members
- [ ] Test on Jio network (critical!)
- [ ] Announce to members
- [ ] Monitor for 1 week
- [ ] Decommission Supabase (after 1 month)

---

**Ready to migrate? Use Option 1 (Gemini) for fastest, most reliable migration!** 🚀
