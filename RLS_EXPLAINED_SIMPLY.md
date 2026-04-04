# 🔒 Row Level Security (RLS) - Explained Simply

## 🤔 What Does "Unrestricted" Mean?

When you see **"Unrestricted"** next to your tables in Supabase, it means:

```
🚨 DANGER ZONE 🚨

Anyone with your database URL can:
❌ Read ALL member data
❌ See ALL payments
❌ Modify ANY subscription
❌ Delete EVERYTHING

NO PROTECTION AT ALL!
```

**Think of it like:** Your house with no doors, no locks, windows wide open! 😱

---

## ✅ What is RLS (Row Level Security)?

RLS = **Database-level security** that automatically filters data based on WHO is asking

**Think of it like:** A smart vault that shows you only YOUR stuff, not everyone else's!

---

## 🎯 Real-World Example

### **Without RLS (Unrestricted):**

```sql
-- Member JOSHWAN logs in and queries:
SELECT * FROM member_subscriptions;

-- Returns:
| mbr_code | subscription_name          | amount  |
|----------|----------------------------|---------|
| G01204   | Gymnasium                  | 3009.00 |  ← His subscription
| G01205   | Billiards                  | 1947.00 |  ← Someone else's!
| G01206   | IDOD Games                 | 486.75  |  ← Someone else's!
| G01207   | Locker Rental              | 735.00  |  ← Someone else's!
... 5000 more rows ...

❌ JOSHWAN can see EVERYONE'S subscriptions!
❌ JOSHWAN can see EVERYONE'S payments!
❌ JOSHWAN could even modify them!
```

### **With RLS (Restricted):**

```sql
-- Same query from JOSHWAN:
SELECT * FROM member_subscriptions;

-- Returns:
| mbr_code | subscription_name          | amount  |
|----------|----------------------------|---------|
| G01204   | Gymnasium                  | 3009.00 |  ← ONLY his subscription

✅ JOSHWAN sees ONLY his own data!
✅ Database automatically filtered it!
✅ Can't see anyone else's data!
✅ Can't modify anyone else's data!
```

---

## 🏗️ How RLS Works - Step by Step

### **Step 1: Enable RLS**

```sql
ALTER TABLE member_subscriptions ENABLE ROW LEVEL SECURITY;
```

**Result:** Table is now **LOCKED DOWN**. Nobody can access it (not even logged-in users!)

---

### **Step 2: Create Policies**

Policies = Rules that define WHO can see WHAT

```sql
-- Policy: "Members can view their own subscriptions"
CREATE POLICY "Members can view own subscriptions"
ON member_subscriptions
FOR SELECT                          -- For reading data
TO authenticated                    -- For logged-in users
USING (                            -- The filter condition
  mbr_code IN (
    SELECT mbr_code FROM members
    WHERE auth_user_id = auth.uid()  -- Current user's ID
  )
);
```

**Translation:**
```
When someone tries to SELECT from member_subscriptions:
1. Database checks: Are they logged in? (authenticated)
2. Database checks: What's their user ID? (auth.uid())
3. Database finds: What's their member code?
4. Database filters: Show ONLY rows where mbr_code matches theirs
```

---

### **Step 3: Database Automatically Filters**

```sql
-- JOSHWAN (member code G01204) queries:
SELECT * FROM member_subscriptions;

-- Database thinks:
-- 1. Who is asking? → auth.uid() = 'abc-123-def'
-- 2. What's their member code? → G01204
-- 3. Filter: WHERE mbr_code = 'G01204'
-- 4. Return only G01204's rows

-- RESULT: JOSHWAN sees only his data! ✅
```

---

## 🎭 Different Roles, Different Access

### **Member Role:**

```sql
CREATE POLICY "Members can view own data"
ON members
FOR SELECT
TO authenticated
USING (auth.uid() = auth_user_id);
```

**Result:** Members see ONLY their own row

---

### **Staff Role:**

```sql
CREATE POLICY "Staff can view all members"
ON members
FOR SELECT
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM members
    WHERE auth_user_id = auth.uid()
    AND role IN ('staff', 'admin')
  )
);
```

**Result:** Staff see ALL members (because they have role='staff')

---

### **Admin Role:**

```sql
CREATE POLICY "Admins can do anything"
ON members
FOR ALL                    -- SELECT, INSERT, UPDATE, DELETE
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM members
    WHERE auth_user_id = auth.uid()
    AND role = 'admin'
  )
);
```

**Result:** Admins can do EVERYTHING

---

## 📊 Visual Comparison

### **Before RLS:**

```
Database
┌──────────────────────────────────────────┐
│  ALL DATA (1248 members)                 │
│  ├─ G01204 (JOSHWAN)                     │
│  ├─ G01205 (ROHINTON)                    │
│  ├─ G01206 (HOMI)                        │
│  └─ ... 1245 more                        │
└──────────────────────────────────────────┘
         │
         │ Anyone can access everything!
         ▼
    [Any User]
    Gets ALL DATA ❌
```

### **After RLS:**

```
Database
┌──────────────────────────────────────────┐
│  ALL DATA (1248 members)                 │
│  ├─ G01204 (JOSHWAN)    ← His data       │
│  ├─ G01205 (ROHINTON)   ← Hidden         │
│  ├─ G01206 (HOMI)       ← Hidden         │
│  └─ ... 1245 more       ← Hidden         │
└──────────────────────────────────────────┘
         │
         │ RLS Policy Filters
         ▼
┌──────────────────────────────────────────┐
│  What [JOSHWAN] sees:                    │
│  ├─ G01204 (JOSHWAN)    ← ONLY his data  │
└──────────────────────────────────────────┘
         ▼
    [JOSHWAN]
    Gets ONLY HIS DATA ✅

┌──────────────────────────────────────────┐
│  What [STAFF] sees:                      │
│  ├─ G01204 (JOSHWAN)    ← All data       │
│  ├─ G01205 (ROHINTON)   ← All data       │
│  ├─ G01206 (HOMI)       ← All data       │
│  └─ ... 1245 more       ← All data       │
└──────────────────────────────────────────┘
         ▼
    [STAFF]
    Gets ALL DATA ✅
```

---

## 🎯 Policy Types Explained

### **1. SELECT Policy (Reading Data)**

```sql
CREATE POLICY "name"
ON table_name
FOR SELECT                 -- For reading
TO authenticated          -- Who can use this policy
USING (condition);        -- Filter condition
```

**Example:**
```sql
-- Members can view their own subscriptions
USING (mbr_code = current_member_code())
```

---

### **2. INSERT Policy (Creating Data)**

```sql
CREATE POLICY "name"
ON table_name
FOR INSERT                -- For creating new rows
TO authenticated
WITH CHECK (condition);   -- Validation condition
```

**Example:**
```sql
-- Members can only create subscriptions for themselves
WITH CHECK (mbr_code = current_member_code())
```

---

### **3. UPDATE Policy (Modifying Data)**

```sql
CREATE POLICY "name"
ON table_name
FOR UPDATE                -- For modifying existing rows
TO authenticated
USING (condition)         -- Which rows can be updated
WITH CHECK (condition);   -- What they can change it to
```

**Example:**
```sql
-- Members can update their own data (but not change member code)
USING (auth.uid() = auth_user_id)
WITH CHECK (mbr_code = old_mbr_code)  -- Can't change member code
```

---

### **4. DELETE Policy (Removing Data)**

```sql
CREATE POLICY "name"
ON table_name
FOR DELETE                -- For deleting rows
TO authenticated
USING (condition);        -- Which rows can be deleted
```

**Example:**
```sql
-- Only admins can delete
USING (is_admin())
```

---

## 🔍 How to Check if RLS is Working

### **Query 1: Check RLS Status**

```sql
SELECT 
  tablename, 
  rowsecurity as rls_enabled
FROM pg_tables 
WHERE schemaname = 'public';
```

**Expected:**
```
| tablename               | rls_enabled |
|------------------------|-------------|
| members                | true ✅     |
| member_subscriptions   | true ✅     |
| payments               | true ✅     |
| bookings               | true ✅     |
```

---

### **Query 2: List All Policies**

```sql
SELECT 
  tablename,
  policyname,
  cmd as operation,
  permissive
FROM pg_policies
WHERE schemaname = 'public'
ORDER BY tablename, policyname;
```

**Expected:**
```
| tablename           | policyname                    | operation |
|--------------------|-------------------------------|-----------|
| members            | Members can view own data     | SELECT    |
| members            | Staff can view all members    | SELECT    |
| members            | Admins can update any member  | UPDATE    |
| member_subscriptions| Members can view own subs    | SELECT    |
```

---

## 🛡️ Security Benefits

### **1. Automatic Protection**

```
✅ No need to add WHERE clauses in every query
✅ Database filters automatically
✅ Can't accidentally expose data
✅ Works even if frontend is hacked
```

### **2. Defense in Depth**

```
✅ Frontend validation (first layer)
✅ API validation (second layer)
✅ Database RLS (third layer - UNBREAKABLE)
```

### **3. Audit Trail**

```
✅ Every access is logged
✅ Can't bypass the database
✅ Compliance-friendly
✅ GDPR-compatible
```

---

## 🚨 Common Mistakes to Avoid

### **Mistake 1: Forgetting to Enable RLS**

```sql
-- ❌ Created policy but RLS not enabled
CREATE POLICY "..." ON members ...;
-- Policy does nothing!

-- ✅ Enable RLS first
ALTER TABLE members ENABLE ROW LEVEL SECURITY;
CREATE POLICY "..." ON members ...;
```

---

### **Mistake 2: Overlapping Policies**

```sql
-- ❌ Two conflicting SELECT policies
CREATE POLICY "policy1" ON members FOR SELECT USING (mbr_code = 'G01204');
CREATE POLICY "policy2" ON members FOR SELECT USING (mbr_code = 'G01205');

-- Result: User can see BOTH (policies are OR'd together)

-- ✅ Use one comprehensive policy
CREATE POLICY "members_view" ON members FOR SELECT 
USING (mbr_code = current_member_code() OR is_staff_or_admin());
```

---

### **Mistake 3: Not Testing Each Role**

```sql
-- ✅ Test as member
SET request.jwt.claims.sub = 'member_user_id';
SELECT * FROM members;  -- Should see only 1 row

-- ✅ Test as staff
SET request.jwt.claims.sub = 'staff_user_id';
SELECT * FROM members;  -- Should see all rows

-- ✅ Test as admin
SET request.jwt.claims.sub = 'admin_user_id';
SELECT * FROM members;  -- Should see all rows
```

---

## 🎊 Summary

### **RLS in One Sentence:**

> **"RLS makes the database automatically show users only the data they're allowed to see, based on who they are."**

### **Key Points:**

1. ✅ **Unrestricted = Dangerous** - Anyone can access everything
2. ✅ **RLS = Database Security** - Automatic filtering based on user
3. ✅ **Policies = Rules** - Define who sees what
4. ✅ **Roles = Permissions** - Member < Staff < Admin
5. ✅ **Testing = Critical** - Always verify policies work

### **Before RLS:**
```
Members → Database → ALL DATA (1248 members) ❌
```

### **After RLS:**
```
Member JOSHWAN → Database → ONLY JOSHWAN's DATA ✅
Staff ROHINTON → Database → ALL DATA ✅
Admin → Database → ALL DATA + MODIFY ✅
```

---

## 💬 Still Confused?

**Think of RLS like a Smart Librarian:**

```
📚 Library has 10,000 books

Without RLS (Bad Librarian):
"Here are ALL 10,000 books!" ❌
(Even books you're not allowed to read)

With RLS (Smart Librarian):
👤 Kid asks: "Show me books"
📖 Librarian gives: Only kids' books ✅

👨‍💼 Adult asks: "Show me books"
📖 Librarian gives: All books except restricted ✅

👨‍💻 Librarian asks: "Show me books"
📖 System gives: ALL books including restricted ✅
```

**The database IS the smart librarian!** 🎉

---

**Ready to secure your database?** Let's do this! 🚀
