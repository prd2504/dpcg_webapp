# 🚀 Firebase Hosting Auto-Deployment Setup Guide

## Overview
This guide will help you set up automated deployment from GitHub to Firebase Hosting. Every time you push to the `main` branch, your app will automatically build and deploy to Firebase Hosting at `https://dpcg-club.web.app/` and your custom domain `dpcg.club`.

---

## ✅ Step 1: Get Firebase Service Account Key

1. **Open Firebase Console**: Go to https://console.firebase.google.com/
2. **Select Your Project**: Click on `dpcg-club`
3. **Project Settings**: Click the gear icon ⚙️ next to "Project Overview" → Select "Project Settings"
4. **Service Accounts Tab**: Click on the "Service Accounts" tab
5. **Generate New Key**:
   - Click "Generate new private key"
   - Click "Generate key" in the confirmation dialog
   - A JSON file will download automatically (e.g., `dpcg-club-firebase-adminsdk-xxxxx.json`)
6. **⚠️ Keep this file secure** - it contains sensitive credentials!

---

## ✅ Step 2: Add Secret to GitHub Repository

1. **Open Your GitHub Repository**: Go to https://github.com/YOUR_USERNAME/dpcg-club
2. **Settings Tab**: Click "Settings" at the top
3. **Secrets and Variables**:
   - In the left sidebar, click "Secrets and variables"
   - Click "Actions"
4. **Create New Secret**:
   - Click "New repository secret"
   - **Name**: `FIREBASE_SERVICE_ACCOUNT`
   - **Value**: Open the downloaded JSON file and copy its ENTIRE contents, paste it here
   - Click "Add secret"

---

## ✅ Step 3: Test the Deployment

1. **Commit and Push** any change to trigger the workflow:
   ```bash
   git add .
   git commit -m "Test automated deployment"
   git push origin main
   ```

2. **Monitor the Deployment**:
   - Go to your GitHub repository
   - Click the "Actions" tab
   - You'll see a workflow run titled "Deploy to Firebase Hosting"
   - Click on it to see the progress
   - The workflow includes:
     - ✓ Checkout code
     - ✓ Setup Node.js
     - ✓ Install dependencies
     - ✓ Build project
     - ✓ Deploy to Firebase Hosting

3. **Check the Live Site**:
   - Once complete, visit https://dpcg-club.web.app/ to see your changes live
   - Deployment typically takes 2-3 minutes

---

## ✅ Step 4: Configure Custom Domain (dpcg.club)

Since you've already verified `dpcg.club` in Firebase Console, you now need to update your DNS settings:

### Get DNS Records from Firebase:
1. **Firebase Console**: Go to https://console.firebase.google.com/
2. **Select Project**: Click `dpcg-club`
3. **Hosting**: Click "Hosting" in the left sidebar
4. **Custom Domains**: Click "Add custom domain" or view existing domains
5. **View DNS Records**: You'll see records like:
   ```
   Type: A
   Name: @ (or dpcg.club)
   Value: 199.36.158.100

   Type: TXT
   Name: @ (or dpcg.club)
   Value: firebase=...
   ```

### Update DNS at Your Domain Registrar:
1. **Log in to your domain registrar** (e.g., GoDaddy, Namecheap, Google Domains, etc.)
2. **Find DNS Settings**: Look for "DNS Management" or "DNS Settings"
3. **Add/Update Records**:
   - Add the `A` record(s) provided by Firebase
   - Add the `TXT` record for verification
   - If using `www.dpcg.club`, also add the required CNAME records
4. **Save Changes**

⚠️ **DNS Propagation**: It can take 24-48 hours for DNS changes to propagate worldwide, but often happens within 1-2 hours.

---

## 🎯 Workflow Details

**Trigger**: Automatically runs on every push to the `main` branch

**What it does**:
1. Checks out your code
2. Sets up Node.js 20 with npm caching
3. Installs dependencies using `npm ci` (clean install)
4. Builds the production bundle with `npm run build`
5. Deploys the `dist/` folder to Firebase Hosting

**Location**: `.github/workflows/firebase-deploy.yml`

---

## 📊 Monitoring Deployments

### View Deployment History:
- **GitHub**: Repository → Actions tab
- **Firebase Console**: Hosting → Release History

### Deployment URL:
- **Production**: https://dpcg-club.web.app/
- **Custom Domain** (after DNS setup): https://dpcg.club

---

## 🔧 Troubleshooting

### Build Fails:
- Check the Actions log for specific errors
- Ensure all dependencies are in `package.json`
- Verify the build works locally: `npm run build`

### Deployment Fails:
- Verify `FIREBASE_SERVICE_ACCOUNT` secret is set correctly
- Check Firebase project ID is `dpcg-club` (matches `.firebaserc`)
- Ensure the service account has proper permissions

### Custom Domain Not Working:
- Verify DNS records are correct in registrar settings
- Wait 24-48 hours for DNS propagation
- Check Firebase Console → Hosting → Custom domains for status
- Use https://dnschecker.org/ to check DNS propagation globally

---

## 🔐 Security Notes

- ✅ `GITHUB_TOKEN` is automatically provided by GitHub Actions
- ✅ Never commit the service account JSON file to your repository
- ✅ Never share the service account key publicly
- ✅ The secret is encrypted and only accessible to GitHub Actions

---

## 📝 Next Steps After Setup

Once deployment is working:
1. Update the homepage to show "dpcg.club" instead of "dpcg-club.web.app"
2. Set up a staging environment for testing (optional)
3. Add deployment notifications (Slack, Email, etc.)
4. Consider setting up preview deployments for pull requests

---

## 🎉 Success!

Once you complete these steps, every push to `main` will automatically:
- Build your app
- Run production optimizations
- Deploy to Firebase Hosting
- Be live within 2-3 minutes

No more manual `firebase deploy` commands needed!
