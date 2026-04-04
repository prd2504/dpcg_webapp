# 🚨 QUICK FIX - GitHub Actions Deployment Failing

## The One Thing You Need to Do RIGHT NOW:

### Add Firebase Service Account to GitHub Secrets

1. **Get the key**:
   - Firebase Console → Project settings → Service accounts → Generate new private key
   - Download the JSON file

2. **Add to GitHub**:
   - Your repo → Settings → Secrets and variables → Actions → New repository secret
   - Name: `FIREBASE_SERVICE_ACCOUNT`
   - Value: Paste the **ENTIRE JSON file contents**
   - Click "Add secret"

3. **Re-run the workflow**:
   - Go to Actions tab
   - Click on the failed workflow
   - Click "Re-run all jobs"

**That's it!** Your deployment will succeed this time.

---

## Files You Need in Your Repo:

### `.github/workflows/firebase-deploy.yml`
```yaml
name: Deploy to Firebase Hosting

on:
  push:
    branches:
      - main

jobs:
  build-and-deploy:
    runs-on: ubuntu-latest

    steps:
      - name: Checkout code
        uses: actions/checkout@v4

      - name: Setup Node.js
        uses: actions/setup-node@v4
        with:
          node-version: '20'

      - name: Setup pnpm
        uses: pnpm/action-setup@v2
        with:
          version: 8

      - name: Install dependencies
        run: pnpm install --frozen-lockfile

      - name: Build project
        run: pnpm run build
        env:
          NODE_ENV: production

      - name: Deploy to Firebase Hosting
        uses: FirebaseExtended/action-hosting-deploy@v0
        with:
          repoToken: '${{ secrets.GITHUB_TOKEN }}'
          firebaseServiceAccount: '${{ secrets.FIREBASE_SERVICE_ACCOUNT }}'
          channelId: live
          projectId: dpcg-club
```

### `firebase.json`
```json
{
  "hosting": {
    "public": "dist",
    "ignore": [
      "firebase.json",
      "**/.*",
      "**/node_modules/**"
    ],
    "rewrites": [
      {
        "source": "**",
        "destination": "/index.html"
      }
    ]
  }
}
```

### `.firebaserc`
```json
{
  "projects": {
    "default": "dpcg-club"
  }
}
```

---

## What Happens After You Fix It:

1. ✅ Push code to `main` branch
2. ✅ GitHub Actions automatically builds
3. ✅ Deploys to Firebase Hosting
4. ✅ Live at `https://dpcg-club.web.app`
5. ⏳ Set up custom domain (optional, takes 1-24 hours)

---

## Alternative: Deploy Manually (Right Now)

If you want to deploy immediately without waiting for GitHub Actions:

```bash
# Install Firebase CLI
npm install -g firebase-tools

# Login
firebase login

# Build
pnpm install
pnpm run build

# Deploy
firebase deploy --only hosting
```

**Your site will be live in 2 minutes!**

---

## Need Help?

Check the full guide: `DEPLOYMENT_GUIDE.md`

Common issues:
- ❌ Secret not added → Add `FIREBASE_SERVICE_ACCOUNT` to GitHub
- ❌ JSON incomplete → Copy the ENTIRE file including `{ }`
- ❌ Build fails → Run `pnpm run build` locally first
- ❌ Permission denied → Regenerate Firebase service account key

---

You've got this! 💪
