# 🔥 Firebase Setup - Simple Guide

> **Why?** Supabase is blocked by Jio. Firebase works everywhere + Mumbai servers = faster!

---

## Step 1: Create Firebase Project (5 minutes)

1. Open https://console.firebase.google.com/
2. Click **"Add project"**
3. Project name: `dpcg-management`
4. **Uncheck** "Enable Google Analytics" (faster setup)
5. Click **"Create project"**
6. Wait 30 seconds... Done!

---

## Step 2: Register Your Web App (3 minutes)

1. In Firebase Console, click the **`</>`** icon (Web app)
2. App nickname: `DPCG Web App`
3. Click **"Register app"**

4. **IMPORTANT:** Copy this config that appears:

```javascript
const firebaseConfig = {
  apiKey: "AIzaSyXXXXXXXXXXXXXXXXXXXXXXXXXXXXXX",
  authDomain: "dpcg-management.firebaseapp.com",
  projectId: "dpcg-management",
  storageBucket: "dpcg-management.appspot.com",
  messagingSenderId: "123456789012",
  appId: "1:123456789012:web:abcdef1234567890"
};
```

**Save this! You'll need it in Step 5.**

5. Click **"Continue to console"**

---

## Step 3: Enable Email/Password Login (2 minutes)

1. In sidebar, click **"Authentication"**
2. Click **"Get started"**
3. Click **"Email/Password"**
4. Toggle the switch to **ON**
5. Click **"Save"**

---

## Step 4: Create Database (3 minutes)

1. In sidebar, click **"Firestore Database"**
2. Click **"Create database"**
3. Select **"Start in production mode"**
4. Choose location: **`asia-south1 (Mumbai)`** ← IMPORTANT for India!
5. Click **"Enable"**
6. Wait ~1 minute... Done!

### Add Security Rules:

1. Click **"Rules"** tab
2. Delete everything and paste this:

```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    function isAdmin() {
      return request.auth != null && request.auth.token.email == 'admin@dpcg.club';
    }
    
    function isAuthenticated() {
      return request.auth != null;
    }
    
    match /members/{memberId} {
      allow read: if true;
      allow write: if isAdmin();
    }
    
    match /billing/{billId} {
      allow read: if isAuthenticated();
      allow write: if isAdmin();
    }
    
    match /bookings/{bookingId} {
      allow read: if isAuthenticated();
      allow create: if isAuthenticated();
      allow update, delete: if isAdmin();
    }
    
    match /complaints/{complaintId} {
      allow read: if isAuthenticated();
      allow create: if isAuthenticated();
      allow update, delete: if isAdmin();
    }
    
    match /images/{imageId} {
      allow read: if true;
      allow write: if isAdmin();
    }
    
    match /facilities/{facilityId} {
      allow read: if true;
      allow write: if isAdmin();
    }
  }
}
```

3. Click **"Publish"**

---

## Step 5: Configure Your App (2 minutes)

Create a file named `.env` in your project root folder:

```env
VITE_FIREBASE_API_KEY=AIzaSyXXXXXXXXXXXXXXXXXXXXXXXXXXXXXX
VITE_FIREBASE_AUTH_DOMAIN=dpcg-management.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=dpcg-management
VITE_FIREBASE_STORAGE_BUCKET=dpcg-management.appspot.com
VITE_FIREBASE_MESSAGING_SENDER_ID=123456789012
VITE_FIREBASE_APP_ID=1:123456789012:web:abcdef1234567890
```

**REPLACE** the values with YOUR config from Step 2!

---

## Step 6: Restart Your Dev Server

```bash
# Press Ctrl+C to stop the server
# Then start it again:
npm run dev
```

---

## Step 7: Create Admin Account (2 minutes)

### Option A: Via Firebase Console (Recommended)

1. In Firebase Console, go to **Authentication**
2. Click **"Users"** tab
3. Click **"Add user"**
4. Fill in:
   - **Email:** `admin@dpcg.club`
   - **Password:** `admin@123`
5. Click **"Add user"**

### Option B: Via Your App

1. Navigate to: `http://localhost:5173/firebase-setup`
2. Click **"Create Admin Account"**
3. Wait 5 seconds
4. Done!

---

## Step 8: Login! (1 minute)

1. Go to: `http://localhost:5173/login`
2. Email: `admin@dpcg.club`
3. Password: `admin@123`
4. Click **"Sign In"**

🎉 **SUCCESS! You're in the Admin Panel!**

---

## ✅ Quick Verification Checklist

- [ ] Firebase project created
- [ ] Web app registered (got the config)
- [ ] Email/Password authentication enabled
- [ ] Firestore database created in `asia-south1`
- [ ] Security rules published
- [ ] `.env` file created with YOUR Firebase config
- [ ] Dev server restarted
- [ ] Admin account created
- [ ] Successfully logged in

---

## 🆘 Troubleshooting

### "Firebase: Error (auth/configuration-not-found)"
- Check `.env` file exists in project root
- Check all values are filled in correctly
- Restart dev server

### "Missing or insufficient permissions"
- Make sure security rules are published
- Check you're using `admin@dpcg.club` email

### "Network request failed"
- Check internet connection
- Try clearing browser cache (Ctrl+Shift+R)

### Can't create admin account
- Use Option A (Firebase Console) instead
- Check Authentication is enabled

---

## 📊 Why Firebase is Better for DPCG

| Feature | Supabase | Firebase |
|---------|----------|----------|
| Jio Network | ❌ BLOCKED | ✅ WORKS |
| Data Center | Singapore | Mumbai |
| Latency | ~200ms | ~20ms |
| Uptime | 99.9% | 99.95% |
| Maturity | 3 years | 10+ years |
| Backing | Startup | Google |

---

## 💰 Cost: FREE!

Firebase Free Tier includes:
- 50,000 database reads/day
- 20,000 database writes/day
- 1 GB database storage
- 10 GB bandwidth/month

**For 1200 members:** More than enough! 🎉

---

## 📞 Need Help?

- **Firebase Console:** https://console.firebase.google.com/
- **Full Guide:** See `FIREBASE_SETUP_GUIDE.md`
- **Troubleshooting:** See `LOGIN_TROUBLESHOOTING.md`

---

## 🚀 Total Time: ~20 Minutes

You're upgrading to a better, faster, more reliable system!

**Questions? Just follow the steps above. It's easier than it looks!** 💪
