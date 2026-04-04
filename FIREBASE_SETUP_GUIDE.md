# 🔥 Firebase Setup Guide for DPCG Management System

## 🚨 **Why Firebase?**

**Supabase is blocked by Jio** (confirmed issue in India) → This affects most Mumbai users!  
**Firebase (Google Cloud)** works perfectly with Jio and all Indian ISPs.

---

## ⚡ **Quick Setup** (15 minutes)

### **Step 1: Create Firebase Project**

1. Go to [Firebase Console](https://console.firebase.google.com/)
2. Click **"Add project"** or **"Create a project"**
3. Enter project name: `dpcg-management` (or any name you like)
4. **Disable Google Analytics** (optional, skip for faster setup)
5. Click **"Create project"**
6. Wait ~30 seconds for project to be ready

---

### **Step 2: Register Web App**

1. In Firebase Console, click **"Web"** icon (</> symbol)
2. Enter app nickname: `DPCG Web App`
3. **Check** "Also set up Firebase Hosting" (optional)
4. Click **"Register app"**
5. **Copy the configuration object** - you'll need this!

It looks like this:
```javascript
const firebaseConfig = {
  apiKey: "AIzaSyXXXXXXXXXXXXXXXXXXXXXXXXXXXXX",
  authDomain: "dpcg-management.firebaseapp.com",
  projectId: "dpcg-management",
  storageBucket: "dpcg-management.appspot.com",
  messagingSenderId: "123456789012",
  appId: "1:123456789012:web:abcdef1234567890"
};
```

---

### **Step 3: Enable Authentication**

1. In Firebase Console sidebar, click **"Authentication"**
2. Click **"Get started"**
3. Click **"Sign-in method"** tab
4. Click **"Email/Password"**
5. **Toggle ON** "Email/Password"
6. Click **"Save"**

---

### **Step 4: Create Firestore Database**

1. In Firebase Console sidebar, click **"Firestore Database"**
2. Click **"Create database"**
3. **Select**: "Start in **production mode**" (we'll add rules next)
4. **Choose location**: `asia-south1` (Mumbai) for best performance in India
5. Click **"Enable"**
6. Wait ~1 minute for database to be ready

---

### **Step 5: Set Up Security Rules**

1. In Firestore Database page, click **"Rules"** tab
2. **Replace** the default rules with:

```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    
    // Helper function to check if user is admin
    function isAdmin() {
      return request.auth != null && 
             (request.auth.token.email == 'admin@dpcg.club' ||
              get(/databases/$(database)/documents/members/$(request.auth.uid)).data.role == 'admin');
    }
    
    // Helper function to check if user is authenticated
    function isAuthenticated() {
      return request.auth != null;
    }
    
    // Helper function to check if user owns the document
    function isOwner(userId) {
      return request.auth != null && request.auth.uid == userId;
    }
    
    // Members collection
    match /members/{memberId} {
      // Anyone can read (needed for login and profile lookup)
      allow read: if true;
      
      // Only admins can create/update/delete members
      allow create, update, delete: if isAdmin();
    }
    
    // Billing collection
    match /billing/{billId} {
      // Users can read their own bills, admins can read all
      allow read: if isAuthenticated() && 
                     (isAdmin() || 
                      resource.data.auth_user_id == request.auth.uid);
      
      // Only admins can create/update/delete bills
      allow create, update, delete: if isAdmin();
    }
    
    // Bookings collection
    match /bookings/{bookingId} {
      // Users can read their own bookings, admins can read all
      allow read: if isAuthenticated() && 
                     (isAdmin() || 
                      resource.data.auth_user_id == request.auth.uid);
      
      // Users can create bookings for themselves, admins can do anything
      allow create: if isAuthenticated() && 
                       (isAdmin() || 
                        request.resource.data.auth_user_id == request.auth.uid);
      
      // Only admins can update/delete bookings
      allow update, delete: if isAdmin();
    }
    
    // Complaints collection
    match /complaints/{complaintId} {
      // Users can read their own complaints, admins can read all
      allow read: if isAuthenticated() && 
                     (isAdmin() || 
                      resource.data.auth_user_id == request.auth.uid);
      
      // Users can create complaints for themselves
      allow create: if isAuthenticated() && 
                       request.resource.data.auth_user_id == request.auth.uid;
      
      // Only admins can update/delete complaints
      allow update, delete: if isAdmin();
    }
    
    // Images collection
    match /images/{imageId} {
      // Everyone can read images
      allow read: if true;
      
      // Only admins can upload/delete images
      allow create, update, delete: if isAdmin();
    }
    
    // Facilities collection
    match /facilities/{facilityId} {
      // Everyone can read facilities
      allow read: if true;
      
      // Only admins can manage facilities
      allow create, update, delete: if isAdmin();
    }
  }
}
```

3. Click **"Publish"**

---

### **Step 6: Enable Storage** (For image uploads)

1. In Firebase Console sidebar, click **"Storage"**
2. Click **"Get started"**
3. Keep default security rules (we'll update later if needed)
4. **Choose location**: `asia-south1` (Mumbai)
5. Click **"Done"**

---

### **Step 7: Configure Your App**

Create a `.env` file in your project root:

```env
# Firebase Configuration
VITE_FIREBASE_API_KEY=AIzaSyXXXXXXXXXXXXXXXXXXXXXXXXXXXXXX
VITE_FIREBASE_AUTH_DOMAIN=dpcg-management.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=dpcg-management
VITE_FIREBASE_STORAGE_BUCKET=dpcg-management.appspot.com
VITE_FIREBASE_MESSAGING_SENDER_ID=123456789012
VITE_FIREBASE_APP_ID=1:123456789012:web:abcdef1234567890
```

**Replace the values** with YOUR actual Firebase config from Step 2!

---

### **Step 8: Create Admin Account**

1. In Firebase Console, go to **"Authentication"** → **"Users"** tab
2. Click **"Add user"**
3. Enter:
   - Email: `admin@dpcg.club`
   - Password: `admin@123`
4. Click **"Add user"**

✅ **Done!** You can now log in to your app!

---

## 📊 **Data Migration from Supabase** (Optional)

If you already have data in Supabase, you can export and import it:

### Export from Supabase:
```sql
-- In Supabase SQL Editor, run:
COPY (SELECT * FROM members) TO STDOUT WITH CSV HEADER;
COPY (SELECT * FROM billing) TO STDOUT WITH CSV HEADER;
COPY (SELECT * FROM bookings) TO STDOUT WITH CSV HEADER;
```

### Import to Firebase:
Use the Firebase Admin SDK or a migration script to import the CSV data into Firestore collections.

**OR** use the app's built-in import tools in the Admin Panel.

---

## 🔐 **Security Best Practices**

1. **Never commit `.env` file** to Git
2. **Enable App Check** in Firebase Console for production
3. **Set up billing alerts** to monitor usage
4. **Review security rules** regularly
5. **Enable 2FA** for Firebase Console access

---

## 💰 **Pricing** (Firebase Spark Plan - FREE)

✅ **Authentication**: 10k verifications/month (FREE)  
✅ **Firestore**: 50k reads, 20k writes, 20k deletes/day (FREE)  
✅ **Storage**: 5 GB storage, 1 GB downloads/day (FREE)  
✅ **Hosting**: 10 GB storage, 360 MB/day bandwidth (FREE)

**For 1200 members**: Free tier is MORE than enough!

Upgrade to **Blaze Plan** (pay-as-you-go) only if you exceed limits.

---

## 🚀 **Performance Benefits**

- **Mumbai data center**: `asia-south1` = 10-30ms latency in India
- **No Jio blocking**: Works on ALL Indian ISPs
- **Google CDN**: Fast worldwide
- **Offline support**: Built-in with Firestore SDK
- **Real-time updates**: Live data sync

---

## 📱 **Testing**

1. Restart your development server
2. Clear browser cache (Ctrl+Shift+R)
3. Go to login page
4. Login with: `admin@dpcg.club` / `admin@123`
5. You're in! 🎉

---

## 🆘 **Troubleshooting**

### ❌ "Firebase: Error (auth/configuration-not-found)"
**Fix**: Make sure `.env` file has correct values and restart dev server

### ❌ "Firebase: Error (auth/network-request-failed)"
**Fix**: Check internet connection, Firebase might be initializing

### ❌ "Missing or insufficient permissions"
**Fix**: Review Firestore security rules, make sure they're published

### ❌ Can't see data in Firestore
**Fix**: Check Firebase Console → Firestore Database → Data tab

---

## ✅ **Verification Checklist**

- [ ] Firebase project created
- [ ] Web app registered
- [ ] Email/Password authentication enabled
- [ ] Firestore database created (asia-south1)
- [ ] Security rules published
- [ ] Storage enabled
- [ ] `.env` file configured with your Firebase config
- [ ] Admin user created (admin@dpcg.club)
- [ ] Development server restarted
- [ ] Successfully logged in

---

## 🎯 **What's Different from Supabase?**

| Feature | Supabase | Firebase |
|---------|----------|----------|
| **Database** | PostgreSQL (SQL) | Firestore (NoSQL) |
| **Auth** | Similar API | Similar API |
| **Storage** | Similar | Similar |
| **Real-time** | Subscriptions | Snapshots |
| **Security** | RLS Policies | Security Rules |
| **Pricing** | Free tier generous | Free tier generous |
| **Jio Support** | ❌ Blocked | ✅ Works |
| **India Performance** | Good | Excellent (Mumbai DC) |

---

## 📞 **Support**

- **Firebase Docs**: https://firebase.google.com/docs
- **Firebase Console**: https://console.firebase.google.com/
- **Stack Overflow**: Tag `firebase` + `firestore`

---

**Ready to migrate! Your DPCG system will work perfectly on Firebase.** 🔥

The code is already set up to use Firebase - just follow the steps above!
