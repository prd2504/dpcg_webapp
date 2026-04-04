# Firebase Deployment Guide for DPCG Club

This guide explains how to deploy your DPCG Sports Club Management System to Firebase Hosting with automated GitHub Actions.

## Prerequisites

✅ Firebase project created: `dpcg-club`
✅ Custom domain verified: `dpcg.club`
✅ GitHub repository with code
✅ GitHub Actions workflow configured

## Step 1: Generate Firebase Service Account Key

1. **Go to Firebase Console**
   - Visit: https://console.firebase.google.com/project/dpcg-club/settings/serviceaccounts/adminsdk

2. **Generate New Private Key**
   - Click on "Service accounts" tab
   - Click "Generate new private key"
   - Download the JSON file (keep it secure!)

3. **Copy the JSON content**
   - Open the downloaded JSON file
   - Copy the entire content

## Step 2: Add GitHub Secrets

1. **Go to your GitHub repository**
   - Navigate to: `Settings` → `Secrets and variables` → `Actions`

2. **Add FIREBASE_SERVICE_ACCOUNT secret**
   - Click "New repository secret"
   - Name: `FIREBASE_SERVICE_ACCOUNT`
   - Value: Paste the entire JSON content from Step 1
   - Click "Add secret"

3. **Add Firebase Environment Variables** (from your `.env` file)

   Add each of these as separate secrets:

   - `VITE_FIREBASE_API_KEY`
   - `VITE_FIREBASE_AUTH_DOMAIN`
   - `VITE_FIREBASE_PROJECT_ID` → `dpcg-club`
   - `VITE_FIREBASE_STORAGE_BUCKET`
   - `VITE_FIREBASE_MESSAGING_SENDER_ID`
   - `VITE_FIREBASE_APP_ID`
   - `VITE_FIREBASE_MEASUREMENT_ID` (optional)

   You can find these values in:
   - Firebase Console → Project Settings → Your apps → SDK setup and configuration

## Step 3: Verify GitHub Actions Workflow

The workflow file is already configured at `.github/workflows/firebase-deploy.yml`.

### What it does:
- ✅ Triggers on push to `main` branch (live deployment)
- ✅ Triggers on pull requests (preview deployment)
- ✅ Uses pnpm for package management
- ✅ Builds the Vite project
- ✅ Deploys to Firebase Hosting

## Step 4: Deploy

### Option A: Automatic Deployment (Recommended)

Simply push to your `main` branch:

```bash
git add .
git commit -m "Deploy with optimized images"
git push origin main
```

GitHub Actions will automatically:
1. Build your project
2. Deploy to Firebase Hosting
3. Your site will be live at https://dpcg-club.web.app/

### Option B: Manual Deployment (If needed)

If you need to deploy manually:

```bash
# Install Firebase CLI (if not already installed)
npm install -g firebase-tools

# Login to Firebase
firebase login

# Build the project
pnpm run build

# Deploy to Firebase
firebase deploy --only hosting
```

## Step 5: Connect Custom Domain (dpcg.club)

Since your domain is already verified, you just need to configure it:

1. **Go to Firebase Console**
   - Navigate to: Hosting → Add custom domain
   - Or if already added: https://console.firebase.google.com/project/dpcg-club/hosting/sites

2. **Verify Domain is Connected**
   - Your domain `dpcg.club` should already be verified
   - If not, follow Firebase's DNS verification steps

3. **DNS Configuration**

   In your domain registrar (where you bought dpcg.club), add these DNS records:

   **For root domain (dpcg.club):**
   ```
   Type: A
   Name: @
   Value: (Firebase will provide the IP addresses)
   ```

   **For www subdomain (www.dpcg.club):**
   ```
   Type: CNAME
   Name: www
   Value: dpcg-club.web.app
   ```

4. **SSL Certificate**
   - Firebase automatically provisions SSL certificates
   - May take 24-48 hours for full propagation
   - Once complete, your site will be available at:
     - https://dpcg.club
     - https://www.dpcg.club
     - https://dpcg-club.web.app

## Step 6: Verify Deployment

1. **Check GitHub Actions**
   - Go to: Your repo → Actions tab
   - You should see the workflow running
   - Green checkmark = successful deployment

2. **Check your website**
   - Visit: https://dpcg-club.web.app/
   - Visit: https://dpcg.club/ (once DNS propagates)

3. **Check deployment logs**
   ```bash
   firebase hosting:channel:list
   ```

## Troubleshooting

### Build Fails in GitHub Actions

**Issue:** `pnpm: command not found`
- **Solution:** The workflow already includes pnpm setup. Make sure you committed the workflow file.

**Issue:** `Build failed with exit code 1`
- **Solution:** Check that all environment variables are set in GitHub Secrets
- Check the Actions tab for detailed error logs

### Environment Variables Not Working

**Issue:** Firebase config errors in production
- **Solution:** Verify all `VITE_FIREBASE_*` secrets are added to GitHub
- Make sure there are no quotes around the values
- Rebuild and redeploy

### Custom Domain Not Working

**Issue:** Domain shows "Site not found"
- **Solution:**
  1. Check DNS records are correct
  2. Wait 24-48 hours for DNS propagation
  3. Clear browser cache
  4. Try incognito mode

**Issue:** SSL certificate pending
- **Solution:** Firebase provisions SSL automatically, wait up to 24 hours

### Deploy Permissions Error

**Issue:** `Error: HTTP Error: 403, The caller does not have permission`
- **Solution:**
  1. Regenerate Firebase service account key
  2. Update GitHub secret with new key
  3. Ensure the service account has "Firebase Hosting Admin" role

## Monitoring

### Check Deployment Status

```bash
firebase hosting:channel:list
```

### View Recent Deploys

```bash
firebase hosting:releases:list
```

### Rollback to Previous Version

```bash
firebase hosting:rollback
```

## Workflow Triggers

### Automatic Deployments

- **Push to `main` branch** → Deploys to LIVE (dpcg-club.web.app)
- **Open Pull Request** → Deploys to PREVIEW channel (temporary URL)

### Preview Deployments

When you open a PR, GitHub Actions will:
1. Build the project
2. Deploy to a preview channel
3. Comment on the PR with the preview URL
4. Example: `https://dpcg-club--pr123-xyz.web.app`

This lets you test changes before merging to main!

## File Structure

```
.
├── .github/
│   └── workflows/
│       └── firebase-deploy.yml    # GitHub Actions workflow
├── .firebaserc                    # Firebase project config
├── firebase.json                  # Hosting config
├── firestore.rules                # Firestore security rules
├── firestore.indexes.json         # Firestore indexes
└── storage.rules                  # Storage security rules
```

## Best Practices

1. **Never commit secrets** to git
   - Keep `.env` in `.gitignore`
   - Use GitHub Secrets for sensitive data

2. **Test before merging**
   - Use PR preview deployments
   - Review changes in preview URL

3. **Monitor deployments**
   - Check GitHub Actions after each push
   - Monitor Firebase Console for errors

4. **Cache optimization**
   - The firebase.json already includes cache headers
   - Images: cached for 1 year
   - JS/CSS: cached for 1 year with versioned filenames

## Support

- **Firebase Console:** https://console.firebase.google.com/project/dpcg-club
- **GitHub Actions:** Check your repo's Actions tab
- **Firebase CLI Docs:** https://firebase.google.com/docs/cli

## Quick Commands Reference

```bash
# Build locally
pnpm run build

# Deploy manually
firebase deploy --only hosting

# Deploy specific hosting channel
firebase hosting:channel:deploy preview

# Check deploy status
firebase hosting:releases:list

# Rollback
firebase hosting:rollback

# View logs
firebase functions:log
```

---

## Summary

Your deployment is configured! Just push to `main` and GitHub Actions will automatically build and deploy your site to Firebase Hosting. Your custom domain `dpcg.club` will point to your site once DNS propagates (24-48 hours).

🚀 Ready to deploy!
