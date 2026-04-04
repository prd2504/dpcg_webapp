# Deployment Checklist

Use this checklist to deploy your DPCG Club website to Firebase Hosting.

## 🔑 GitHub Secrets Setup (Required)

Before deployment, add these secrets to GitHub:

1. Navigate to: **Your GitHub Repo → Settings → Secrets and variables → Actions**

2. Click "**New repository secret**" for each:

### Essential Secrets

- [ ] **FIREBASE_SERVICE_ACCOUNT**
  - Get from: Firebase Console → Project Settings → Service Accounts → Generate new private key
  - Value: Entire JSON file content

- [ ] **VITE_FIREBASE_API_KEY**
  - Get from: Firebase Console → Project Settings → Your apps → SDK setup
  - Example: `AIzaSyC...`

- [ ] **VITE_FIREBASE_AUTH_DOMAIN**
  - Value: `dpcg-club.firebaseapp.com`

- [ ] **VITE_FIREBASE_PROJECT_ID**
  - Value: `dpcg-club`

- [ ] **VITE_FIREBASE_STORAGE_BUCKET**
  - Value: `dpcg-club.appspot.com`

- [ ] **VITE_FIREBASE_MESSAGING_SENDER_ID**
  - Get from: Firebase Console (same location as API key)
  - Example: `123456789012`

- [ ] **VITE_FIREBASE_APP_ID**
  - Get from: Firebase Console (same location as API key)
  - Example: `1:123456789012:web:abc123def456`

### Optional Secrets

- [ ] **VITE_FIREBASE_MEASUREMENT_ID**
  - Only if using Google Analytics
  - Example: `G-XXXXXXXXXX`

## 🚀 Deployment Steps

### 1. Verify Files
- [ ] `.github/workflows/firebase-deploy.yml` exists
- [ ] `.firebaserc` has project: `dpcg-club`
- [ ] `firebase.json` configured correctly
- [ ] All secrets added to GitHub

### 2. Push to GitHub
```bash
git add .
git commit -m "Setup automated deployment with image optimization"
git push origin main
```

### 3. Monitor Deployment
- [ ] Go to: **Your Repo → Actions tab**
- [ ] Watch the workflow run (should turn green ✅)
- [ ] Check for any errors in logs

### 4. Verify Website
- [ ] Visit: https://dpcg-club.web.app/
- [ ] Test hero image loads with blur effect
- [ ] Test navigation and core features
- [ ] Check browser console for errors

### 5. Custom Domain Setup (if not done)
- [ ] Firebase Console → Hosting → Custom Domain
- [ ] Add `dpcg.club` (should already be verified)
- [ ] Configure DNS records at domain registrar
- [ ] Wait 24-48 hours for DNS propagation
- [ ] Verify: https://dpcg.club/

## 📋 Post-Deployment Verification

### Performance
- [ ] Hero image loads in < 1s
- [ ] Blur-up effect working
- [ ] Images cached properly
- [ ] No console errors

### Functionality
- [ ] Home page loads
- [ ] Navigation works
- [ ] Member login works
- [ ] Admin panel accessible
- [ ] Images display correctly

### Monitoring
- [ ] Set up Firebase monitoring
- [ ] Check Analytics (if configured)
- [ ] Review Firebase Console regularly

## 🔄 Future Deployments

Every time you push to `main`, GitHub Actions will automatically:
1. ✅ Install dependencies
2. ✅ Build the project
3. ✅ Deploy to Firebase Hosting
4. ✅ Update live site

No manual deployment needed! 🎉

## 🐛 Troubleshooting

### If deployment fails:
1. Check GitHub Actions logs
2. Verify all secrets are set correctly
3. Check `docs/DEPLOYMENT_GUIDE.md` for detailed troubleshooting

### If images don't load:
1. Check Firebase Storage rules
2. Verify image URLs in Firebase Console
3. Check browser console for errors

### If custom domain doesn't work:
1. Verify DNS records
2. Wait 24-48 hours for propagation
3. Clear browser cache
4. Check Firebase Hosting dashboard

## 📞 Quick Links

- Firebase Console: https://console.firebase.google.com/project/dpcg-club
- Live Site: https://dpcg-club.web.app/
- Custom Domain: https://dpcg.club/
- GitHub Actions: Your Repo → Actions tab

---

## ✨ You're All Set!

Once all secrets are added and you push to GitHub, your site will be live automatically!
