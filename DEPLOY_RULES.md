# 🔴 CRITICAL: Deploy Firestore Security Rules

## ⚠️ The permission errors you're seeing are because the Firestore rules aren't deployed yet!

### Quick Fix (Do This First):

1. **Open Firebase Console**: https://console.firebase.google.com/project/dpcg-club/firestore/rules

2. **Copy and paste these rules** into the Firebase Console:

```javascript
rules_version = '2';

service cloud.firestore {
  match /databases/{database}/documents {
    
    // Helper function to check if user is authenticated
    function isSignedIn() {
      return request.auth != null;
    }
    
    // Helper function to check if user is admin
    // Primary admin email (admin@dpcg.club) always has admin access
    function isAdmin() {
      return isSignedIn() && request.auth.token.email == 'admin@dpcg.club';
    }
    
    // Members collection
    match /members/{memberId} {
      allow read: if isSignedIn();
      allow create, update, delete: if isAdmin();
    }
    
    // Admins collection
    match /admins/{adminId} {
      allow read: if isSignedIn();
      allow write: if isAdmin();
    }
    
    // Payments/Billing collection
    match /payments/{paymentId} {
      allow read: if isAdmin() || isSignedIn();
      allow create, update, delete: if isAdmin();
    }
    
    // Bookings collection
    match /bookings/{bookingId} {
      allow read: if isAdmin() || isSignedIn();
      allow create: if isAdmin() || isSignedIn();
      allow update, delete: if isAdmin() || isSignedIn();
    }
    
    // Complaints collection
    match /complaints/{complaintId} {
      allow read: if isAdmin() || isSignedIn();
      allow create: if isSignedIn();
      allow update: if isAdmin() || isSignedIn();
      allow delete: if isAdmin();
    }
    
    // Facilities collection
    match /facilities/{facilityId} {
      allow read: if true;
      allow create, update, delete: if isAdmin();
    }
    
    // Events collection
    match /events/{eventId} {
      allow read: if true;
      allow create, update, delete: if isAdmin();
    }
    
    // Announcements collection
    match /announcements/{announcementId} {
      allow read: if true;
      allow create, update, delete: if isAdmin();
    }
    
    // Subscription types
    match /subscriptionTypes/{typeId} {
      allow read: if true;
      allow create, update, delete: if isAdmin();
    }
    
    // Images/Gallery collection
    match /images/{imageId} {
      allow read: if true;
      allow create, update, delete: if isAdmin();
    }
    
    // System settings
    match /settings/{settingId} {
      allow read: if true;
      allow write: if isAdmin();
    }
  }
}
```

3. **Click "Publish"** in the Firebase Console

4. **Refresh your app** - the permission errors should disappear!

---

## Alternative: Deploy via Firebase CLI

If you have Firebase CLI installed:

```bash
firebase deploy --only firestore:rules
```

---

## Why This Happened:

The `firestore.rules` file in your codebase is just source code - it doesn't automatically apply to your Firebase project. You need to manually deploy it to Firebase Console for it to take effect.

After deploying these rules, admin@dpcg.club will have full access to all collections, and the permission errors will be resolved.
