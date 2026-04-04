# 🚀 Quick Deploy - 3 Steps

## Step 1: Add GitHub Secrets (2 minutes)

1. Go to your GitHub repo → **Settings** → **Secrets and variables** → **Actions**
2. Click **"New repository secret"** 8 times to add:

```
Secret Name                        | Where to Find
-----------------------------------|----------------------------------
FIREBASE_SERVICE_ACCOUNT           | Firebase Console → Project Settings
                                   | → Service Accounts → Generate Key
-----------------------------------|----------------------------------
VITE_FIREBASE_API_KEY              | Firebase Console → Project Settings
VITE_FIREBASE_AUTH_DOMAIN          | → Your apps → SDK setup
VITE_FIREBASE_PROJECT_ID           | Copy from Firebase config
VITE_FIREBASE_STORAGE_BUCKET       |
VITE_FIREBASE_MESSAGING_SENDER_ID  |
VITE_FIREBASE_APP_ID               |
VITE_FIREBASE_MEASUREMENT_ID       | (optional - for Analytics)
```

**To get Firebase Service Account:**
- Visit: https://console.firebase.google.com/project/dpcg-club/settings/serviceaccounts/adminsdk
- Click "Generate new private key"
- Copy the **entire JSON file content**
- Paste as the value for `FIREBASE_SERVICE_ACCOUNT`

**To get other Firebase values:**
- Visit: https://console.firebase.google.com/project/dpcg-club/settings/general
- Scroll to "Your apps" → "SDK setup and configuration"
- Copy each value (without quotes)

## Step 2: Push to GitHub (30 seconds)

```bash
git add .
git commit -m "Deploy DPCG Club with optimized images"
git push origin main
```

## Step 3: Watch it Deploy (2-3 minutes)

1. Go to your GitHub repo → **Actions** tab
2. You'll see "Deploy to Firebase Hosting" running
3. Wait for green checkmark ✅
4. Visit **https://dpcg-club.web.app/** → Your site is LIVE! 🎉

---

## That's It!

Your website is now deployed with:
- ✅ Automated deployments on every push to `main`
- ✅ Optimized image loading with blur effect
- ✅ Firebase Storage caching (5 min)
- ✅ Responsive images for all screen sizes
- ✅ SSL certificate (HTTPS)
- ✅ Custom domain ready (dpcg.club)

### Custom Domain (dpcg.club)

Since your domain is already verified:
1. Firebase Console → Hosting → Custom domains
2. Your domain should already be there
3. If DNS not configured, update your domain registrar
4. Wait 24-48 hours for DNS propagation

### Future Deploys

Just push to GitHub - it deploys automatically:
```bash
git add .
git commit -m "Your changes"
git push
```

No manual builds or Firebase commands needed!

---

## 📖 Need More Help?

- **Full Guide:** `docs/DEPLOYMENT_GUIDE.md`
- **Checklist:** `DEPLOYMENT_CHECKLIST.md`
- **Image Optimization:** `docs/IMAGE_OPTIMIZATION.md`
