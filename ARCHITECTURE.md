# 🏗️ DPCG Club - Technical Architecture

## 📌 Overview

DPCG Club Management System is a full-stack web application built with:
- **Frontend:** React 18 + TypeScript + Vite
- **Backend:** Firebase (Firestore, Auth, Hosting)
- **Styling:** Tailwind CSS v4 + Custom theme
- **Hosting:** Firebase Hosting (https://dpcg-club.web.app)

**Key Feature:** Supabase-compatible API wrapper over Firebase/Firestore for seamless migration.

---

## 🔄 Why Supabase Compatibility Layer?

### The Problem
The app was originally built for Supabase, but **Jio networks block Supabase in India**. With 1200+ members (many on Jio), this was a critical issue.

### The Solution
Instead of rewriting 20+ components, we built a **compatibility layer** (`/utils/firebase/firestore.ts`) that:
- Accepts Supabase-style queries: `supabase.from('members').select('*').eq('id', 123)`
- Translates them to Firestore queries behind the scenes
- Returns data in the same format as Supabase

### Benefits
✅ **No component rewrites** - All existing code works as-is  
✅ **Works on Jio** - Firebase is not blocked  
✅ **Faster migration** - Completed in days, not weeks  
✅ **Future-proof** - Easy to swap backends again if needed

---

## 📁 Project Structure

```
dpcg-club/
├── src/
│   ├── app/
│   │   ├── App.tsx                 # Main entry point
│   │   ├── routes.ts               # React Router config
│   │   ├── pages/                  # Page components
│   │   │   ├── HomePage.tsx
│   │   │   ├── LoginPage.tsx
│   │   │   ├── MemberDashboard.tsx
│   │   │   ├── AdminPage.tsx
│   │   │   └── admin/              # Admin sub-pages
│   │   ├── components/             # Reusable components
│   │   │   ├── admin/              # Admin-specific components
│   │   │   │   ├── FirestoreDataImport.tsx
│   │   │   │   ├── MemberManagement.tsx
│   │   │   │   ├── BookingManagement.tsx
│   │   │   │   └── PaymentManagement.tsx
│   │   │   ├── Card.tsx
│   │   │   ├── Button.tsx
│   │   │   └── ...
│   │   └── contexts/
│   │       ├── FirebaseAuthContext.tsx  # Auth state management
│   │       └── AuthContext.tsx          # (Supabase legacy)
│   ├── styles/
│   │   ├── theme.css               # DPCG brand colors + Inter font
│   │   └── fonts.css               # Font imports
│   └── utils/
│       ├── firebase/
│       │   ├── config.ts           # Firebase config
│       │   └── firestore.ts        # 🔥 SUPABASE COMPATIBILITY LAYER
│       └── supabase/
│           └── client.ts           # Re-exports Firebase wrapper
├── firestore.rules                 # Firestore security rules
├── firebase.json                   # Firebase deployment config
├── package.json
└── vite.config.ts
```

---

## 🔑 Key Files Explained

### 1. `/utils/firebase/config.ts`
Firebase initialization:
```typescript
import { initializeApp } from 'firebase/app';
import { getFirestore } from 'firebase/firestore';
import { getAuth } from 'firebase/auth';

const firebaseConfig = {
  apiKey: "AIza...",
  authDomain: "dpcg-club.firebaseapp.com",
  projectId: "dpcg-club",
  // ...
};

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app);
export const auth = getAuth(app);
```

### 2. `/utils/firebase/firestore.ts` ⭐ MOST IMPORTANT
The Supabase compatibility layer. Provides a `supabase` object that mimics Supabase API:

```typescript
// Components use this syntax (looks like Supabase):
const { data, error } = await supabase
  .from('members')
  .select('*')
  .eq('mbr_code', 'M001')
  .limit(1);

// But under the hood, it runs Firestore queries:
const q = query(
  collection(db, 'members'),
  where('mbr_code', '==', 'M001'),
  limit(1)
);
const snapshot = await getDocs(q);
```

**Key classes:**
- `SelectBuilder` - Handles SELECT queries
- `InsertBuilder` - Handles INSERT operations
- `UpdateBuilder` - Handles UPDATE operations
- `DeleteBuilder` - Handles DELETE operations
- `AuthWrapper` - Wraps Firebase Auth with Supabase-style API

### 3. `/utils/supabase/client.ts`
Just re-exports the Firebase wrapper:
```typescript
export { supabase } from '../firebase/firestore';
```

This allows all existing imports to work:
```typescript
import { supabase } from '../../utils/supabase/client';
```

### 4. `/src/app/contexts/FirebaseAuthContext.tsx`
Auth state management using React Context:
- Listens to Firebase Auth state changes
- Fetches member data from Firestore
- Provides `user`, `member`, `isAdmin`, `signIn`, `signOut` to all components
- Detects `admin@dpcg.club` and grants admin access

### 5. `/firestore.rules`
Security rules enforcing:
- Only `admin@dpcg.club` can write to most collections
- Members can only read their own billing/booking data
- Public data (facilities, events) readable by all

---

## 🗄️ Firestore Database Schema

### Collections

#### `members`
```typescript
{
  mbr_code: "M001",              // Unique member code
  mbr_email: "john@example.com",
  mbr_first_name: "John",
  mbr_last_name: "Doe",
  mbr_mobile: "+919876543210",
  auth_user_id: "firebase-uid",  // Links to Firebase Auth
  role: "member" | "admin",
  account_status: "active" | "inactive" | "suspended",
  membership_type: "Gold",
  membership_start_date: "2024-01-01",
  membership_end_date: "2024-12-31",
  address: "...",
  city: "Mumbai",
  state: "Maharashtra",
  pincode: "400014",
  created_at: "2024-03-03T10:30:00Z",
  updated_at: "2024-03-03T10:30:00Z"
}
```

#### `payments`
```typescript
{
  mbr_code: "M001",
  amount: 5000,
  status: "pending" | "paid" | "overdue",
  billing_month: "March 2024",
  due_date: "2024-03-31",
  payment_date: "2024-03-15",      // If paid
  payment_method: "Cash" | "Online",
  notes: "Annual membership fee",
  created_at: "2024-03-01T00:00:00Z"
}
```

#### `bookings`
```typescript
{
  mbr_code: "M001",
  facility_id: "badminton",
  facility_name: "Badminton Court",
  booking_date: "2024-03-10",
  time_slot: "6:00 PM - 7:00 PM",
  status: "pending" | "confirmed" | "cancelled",
  created_at: "2024-03-03T10:30:00Z"
}
```

#### `complaints`
```typescript
{
  mbr_code: "M001",
  category: "Facility" | "Billing" | "Staff" | "Other",
  subject: "AC not working in gym",
  description: "The air conditioning in...",
  status: "pending" | "in_progress" | "resolved",
  priority: "low" | "medium" | "high",
  created_at: "2024-03-03T10:30:00Z",
  resolved_at: "2024-03-05T14:20:00Z",
  admin_notes: "Technician called..."
}
```

#### `facilities`
```typescript
{
  facility_id: "badminton",
  name: "Badminton Court",
  description: "Professional court with LED lighting",
  timing: "6:00 AM - 10:00 PM",
  capacity: "4 players",
  booking_enabled: true,
  hourly_rate: 500
}
```

#### `events`
```typescript
{
  event_name: "Annual Sports Day",
  event_date: "2024-04-15",
  description: "...",
  venue: "Sports Ground",
  registration_required: true,
  max_participants: 100
}
```

#### `announcements`
```typescript
{
  title: "Gym Maintenance",
  message: "Gym will be closed on...",
  type: "info" | "warning" | "success",
  expires_at: "2024-03-10T00:00:00Z",
  created_at: "2024-03-03T10:30:00Z"
}
```

---

## 🔐 Authentication Flow

### 1. User Login
```
User enters email/password
    ↓
FirebaseAuthContext.signIn()
    ↓
Firebase Auth validates credentials
    ↓
Fetch member data from Firestore (by auth_user_id)
    ↓
Set user + member in React Context
    ↓
Redirect to dashboard (member or admin)
```

### 2. Admin Detection
```typescript
const isAdmin = member?.role === 'admin' || user?.email === 'admin@dpcg.club';
```
- Primary admin: `admin@dpcg.club` (always admin, even without member record)
- Other admins: Must have `role: 'admin'` in members collection

### 3. Member Data Lookup
```typescript
// Find member by auth_user_id
const q = query(
  collection(db, 'members'),
  where('auth_user_id', '==', userId)
);
```

---

## 🎨 Styling System

### Tailwind CSS v4
- No `tailwind.config.js` needed
- All config in `/src/styles/theme.css`

### DPCG Brand Colors
```css
:root {
  --color-primary: #1e3a8a;        /* Navy blue */
  --color-primary-light: #3b82f6;
  --color-primary-dark: #1e40af;
  --color-accent: #d4af37;          /* Gold */
  --color-secondary: #c41e3a;       /* Red */
  --color-background: #ffffff;
  --color-background-alt: #f8fafc;
  --color-text: #1e293b;
  --color-text-secondary: #64748b;
}
```

### Typography
- Font: **Inter** (Google Fonts)
- Loaded in `/src/styles/fonts.css`

---

## 📱 Responsive Design

All pages are mobile-first:
- Breakpoints: `sm` (640px), `md` (768px), `lg` (1024px), `xl` (1280px)
- Admin dashboard has mobile tab navigation
- Member dashboard optimized for phones
- Booking system works on all screen sizes

---

## 🔄 Data Import System

### Component: `FirestoreDataImport.tsx`

**Features:**
- Parse Excel/CSV files
- Batch upload to Firestore
- Progress tracking
- Error handling

**Usage:**
```typescript
// Admin Dashboard → Data Import tab
<FirestoreDataImport />
```

**Process:**
1. User uploads CSV/Excel
2. Parse file using PapaParse or XLSX library
3. Validate data format
4. Batch write to Firestore (500 docs per batch)
5. Show progress bar
6. Display success/error messages

---

## 🔐 Bulk Account Creation

### Component: `BulkAccountCreation.tsx`

**Purpose:** Create Firebase Auth accounts for all members

**Process:**
1. Fetch all members from Firestore
2. Filter members without `auth_user_id`
3. For each member:
   - Email: `mbr_email`
   - Password: `DPCG@{mbr_code}` (e.g., `DPCG@M001`)
4. Create Firebase Auth account
5. Link account to member (update `auth_user_id` in Firestore)
6. Show progress bar

**Rate limiting:**
- Firebase Auth allows ~100 user creations/minute
- For 1248 members, takes ~12-15 minutes

---

## 🚀 Deployment Process

### Build
```bash
npm run build
```
Creates optimized production build in `/dist`

### Deploy to Firebase Hosting
```bash
firebase deploy --only hosting
```
Deploys to https://dpcg-club.web.app

### Deploy Security Rules
```bash
firebase deploy --only firestore:rules
```

---

## 🔍 Common Queries (Examples)

### Fetch member by code
```typescript
const { data } = await supabase
  .from('members')
  .select('*')
  .eq('mbr_code', 'M001')
  .limit(1);
```

### Fetch all pending payments
```typescript
const { data } = await supabase
  .from('payments')
  .select('*')
  .eq('status', 'pending')
  .order('due_date', { ascending: true });
```

### Fetch bookings for a member
```typescript
const { data } = await supabase
  .from('bookings')
  .select('*')
  .eq('mbr_code', 'M001')
  .order('booking_date', { ascending: false });
```

### Create a new booking
```typescript
const { error } = await supabase
  .from('bookings')
  .insert({
    mbr_code: 'M001',
    facility_id: 'badminton',
    facility_name: 'Badminton Court',
    booking_date: '2024-03-10',
    time_slot: '6:00 PM - 7:00 PM',
    status: 'pending',
    created_at: new Date().toISOString()
  });
```

---

## 🐛 Debugging Tips

### Check Firestore Rules
If you get "permission-denied" errors:
1. Go to Firebase Console → Firestore → Rules
2. Verify rules are published
3. Check if user email matches `admin@dpcg.club`

### Check Auth State
```typescript
console.log('User:', user);
console.log('Member:', member);
console.log('Is Admin:', isAdmin);
```

### Check Firestore Data
```typescript
const { data, error } = await supabase.from('members').select('*');
console.log('Members:', data);
console.log('Error:', error);
```

### Enable Firestore Debug Logging
```typescript
import { enableIndexedDbPersistence } from 'firebase/firestore';
enableIndexedDbPersistence(db, { forceOwnership: true });
```

---

## 🔮 Future Enhancements

### 1. Real-time Updates
Add Firestore listeners for live data:
```typescript
import { onSnapshot } from 'firebase/firestore';

onSnapshot(collection(db, 'bookings'), (snapshot) => {
  const bookings = snapshot.docs.map(doc => ({
    id: doc.id,
    ...doc.data()
  }));
  setBookings(bookings);
});
```

### 2. Cloud Functions (Optional)
For complex server-side logic:
- Automated billing reminders
- Email notifications on booking
- Payment gateway webhooks

### 3. Firebase Storage
For file uploads:
- Member profile photos
- Document uploads (ID proof, etc.)
- Event photos/gallery

### 4. Analytics
- Firebase Analytics for user behavior
- Custom dashboards for admin insights
- Member engagement tracking

---

## 📚 Tech Stack Reference

### Core Dependencies
- `react@18` - UI library
- `react-router@7` - Routing (Data mode)
- `firebase@10` - Backend (Firestore, Auth, Hosting)
- `vite@5` - Build tool
- `tailwindcss@4` - Styling

### Utility Libraries
- `lucide-react` - Icons
- `papaparse` - CSV parsing (for data import)
- `xlsx` - Excel parsing (for data import)

### Dev Dependencies
- `typescript@5`
- `@vitejs/plugin-react`
- `postcss`
- `autoprefixer`

---

## 🆘 Troubleshooting Guide

### Issue: Build fails
```bash
# Clear cache and reinstall
rm -rf node_modules package-lock.json
npm install
npm run build
```

### Issue: Firebase config not found
Check `/utils/firebase/config.ts` has correct Firebase project config

### Issue: Supabase syntax not working
Verify `/utils/supabase/client.ts` exports the Firebase wrapper:
```typescript
export { supabase } from '../firebase/firestore';
```

### Issue: Members can't log in
1. Check Firebase Auth console - user exists?
2. Check `auth_user_id` in Firestore members collection
3. Verify password format: `DPCG@{mbr_code}`

---

## 📖 Developer Onboarding

For new developers joining the project:

1. **Read this document first**
2. **Understand the Supabase compatibility layer** (`/utils/firebase/firestore.ts`)
3. **Review Firestore schema** (above)
4. **Test locally:** `npm install && npm run dev`
5. **Make a small change** (e.g., update a button label)
6. **Deploy to staging** (create a separate Firebase project for testing)
7. **Review security rules** (`/firestore.rules`)

---

## ✅ Best Practices

### When Adding New Features
1. ✅ Use existing `supabase.from()` syntax for database queries
2. ✅ Follow mobile-first responsive design
3. ✅ Update Firestore security rules if adding new collections
4. ✅ Test with both admin and member accounts
5. ✅ Add loading states and error handling
6. ✅ Use DPCG brand colors from theme.css
7. ✅ Deploy Firestore rules after schema changes

### Code Organization
- ✅ Admin components → `/src/app/components/admin/`
- ✅ Member components → `/src/app/components/`
- ✅ Pages → `/src/app/pages/`
- ✅ Utilities → `/src/utils/`

### Performance
- ✅ Use Firestore indexes for complex queries
- ✅ Limit query results (`.limit(100)`)
- ✅ Cache frequently accessed data
- ✅ Lazy load images

---

This architecture is designed to be **scalable**, **maintainable**, and **easy to understand** for future developers. The Supabase compatibility layer makes it trivial to add features without learning Firestore's native API.
