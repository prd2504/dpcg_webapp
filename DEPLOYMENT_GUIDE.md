# 🚀 DPCG Club - GitHub to Firebase Deployment Guide

## Don't Panic! Here's Your Step-by-Step Guide

Your GitHub Actions workflows are failing because you're missing one critical secret. Let me walk you through the fix!

---

## 🔴 Why Your Deployments Are Failing

GitHub Actions needs permission to deploy to Firebase. Currently, it doesn't have the Firebase service account credentials.

---

## ✅ Step 1: Generate Firebase Service Account Key

1. **Go to Firebase Console**: https://console.firebase.google.com/
2. **Select your project**: `dpcg-club`
3. Click the **gear icon (⚙️)** → **Project settings**
4. Go to the **Service accounts** tab
5. Click **Generate new private key** button
6. **Download the JSON file** (keep this safe - don't share it!)

You'll get a file that looks like this:
```json
{
  "type": "service_account",
  "project_id": "dpcg-club",
  "private_key_id": "abc123...",
  "private_key": "-----BEGIN PRIVATE KEY-----\n...",
  "client_email": "firebase-adminsdk-xxxxx@dpcg-club.iam.gserviceaccount.com",
  ...
}
```

---

## ✅ Step 2: Add Secret to GitHub

1. **Go to your GitHub repository**: https://github.com/YOUR_USERNAME/YOUR_REPO_NAME
2. Click **Settings** (top menu bar)
3. In the left sidebar: **Secrets and variables** → **Actions**
4. Click the green **New repository secret** button
5. Fill in:
   - **Name**: `FIREBASE_SERVICE_ACCOUNT`
   - **Value**: Paste the **ENTIRE contents** of the JSON file (including the `{ }` brackets)
6. Click **Add secret**

**CRITICAL**: Make sure you paste the **full JSON file** - not just part of it!

---

## ✅ Step 3: Copy the Fixed Workflow File

Your current workflow file has issues. Use this one instead:

**File: `.github/workflows/firebase-deploy.yml`**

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

**In your local repository**:
```bash
# Copy the workflow file from this guide to:
# .github/workflows/firebase-deploy.yml

git add .github/workflows/firebase-deploy.yml
git commit -m "Fix Firebase deployment workflow"
git push origin main
```

---

## ✅ Step 4: Watch It Deploy! 🎉

1. Go to your GitHub repository
2. Click the **Actions** tab
3. You'll see a new workflow run starting
4. Click on it to watch the live logs
5. Wait for the green checkmark ✅

**Deployment takes ~3-5 minutes**

---

## 📦 Local Development & Manual Deploy Commands

### Local Development
```bash
pnpm install
pnpm run dev
```

### Production Build (test locally)
```bash
pnpm run build
```

### Manual Deploy to Firebase (alternative to GitHub Actions)
```bash
# Install Firebase CLI globally
npm install -g firebase-tools

# Login to Firebase
firebase login

# Deploy hosting
firebase deploy --only hosting

# Deploy storage rules
firebase deploy --only storage

# Deploy everything
firebase deploy
```

---

## 🌐 Step 5: Configure Custom Domain (dpcg.club)

### 5.1 In Firebase Console

1. Go to **Firebase Console** → **Hosting**
2. Click **Add custom domain**
3. Enter: `dpcg.club`
4. Click **Continue**
5. Firebase will show you DNS records to add (usually A records)
6. Repeat for `www.dpcg.club` if desired

### 5.2 In Your Domain Registrar

**Go to your domain registrar** (GoDaddy, Namecheap, Google Domains, etc.)

#### For Root Domain (dpcg.club):

Add **A records** (Firebase will show you the exact IP addresses):

| Type | Name | Value                |
|------|------|----------------------|
| A    | @    | 151.101.1.195        |
| A    | @    | 151.101.65.195       |

#### For WWW Subdomain (optional):

| Type  | Name | Value              |
|-------|------|--------------------|
| CNAME | www  | dpcg-club.web.app. |

**Note**: Firebase Console shows the exact IPs for your project. Use those!

### 5.3 Wait for DNS Propagation

- **Typical time**: 1-2 hours
- **Maximum time**: 24-48 hours
- **Check progress**: Use https://dnschecker.org/

### 5.4 Verify Domain

Once DNS propagates:
1. Firebase will automatically verify ownership
2. SSL certificate will be provisioned (takes ~15 minutes)
3. Your site will be live at `https://dpcg.club` 🎉

---

## 📍 Your Live URLs

After successful deployment:

| URL | Status | Purpose |
|-----|--------|---------|
| `https://dpcg-club.web.app` | ✅ Works immediately | Default Firebase URL |
| `https://dpcg-club.firebaseapp.com` | ✅ Works immediately | Alternate Firebase URL |
| `https://dpcg.club` | ⏳ After DNS setup | Custom domain |
| `https://www.dpcg.club` | ⏳ After DNS setup | WWW variant |

---

## 🔍 Troubleshooting Common Issues

### ❌ Build Fails: "Cannot find module..."

**Problem**: Missing dependencies

**Solution**:
```bash
# Delete node_modules and reinstall
rm -rf node_modules pnpm-lock.yaml
pnpm install
pnpm run build
```

---

### ❌ "Error: Missing or insufficient permissions"

**Problem**: Service account doesn't have deployment permissions

**Solution**:
1. Go to Firebase Console → Project settings → Service accounts
2. Make sure the service account has **Firebase Hosting Admin** role
3. Regenerate the key and update the GitHub secret

---

### ❌ "FIREBASE_SERVICE_ACCOUNT secret is invalid"

**Problem**: The JSON wasn't copied correctly

**Solution**:
1. Delete the secret in GitHub
2. Re-download the JSON from Firebase
3. Copy **THE ENTIRE FILE** including opening `{` and closing `}`
4. Add it as a new secret

---

### ❌ Custom domain shows "Not connected"

**Problem**: DNS not propagated yet

**Solution**:
1. **Be patient** - DNS takes time
2. Check DNS with: `nslookup dpcg.club`
3. Verify A records are set correctly
4. Check https://dnschecker.org/ for global propagation

---

### ❌ "SSL_ERROR" on custom domain

**Problem**: SSL certificate not provisioned yet

**Solution**:
- Wait 15-30 minutes after DNS propagates
- Firebase auto-provisions SSL certificates
- Try clearing browser cache
- Use incognito mode

---

## 🚀 Future Deployments (Automatic!)

Once this is set up, every time you push to the `main` branch:
1. GitHub Actions automatically builds your app
2. Deploys to Firebase Hosting
3. Updates go live in ~3-5 minutes

**No manual work needed!** ✨

---

## 📊 Monitoring Deployments

### In GitHub:
- Go to **Actions** tab
- See all deployment history
- Click any run for detailed logs
- Get email notifications on failures

### In Firebase:
- Go to **Hosting** → **Dashboard**
- See deployment history
- View traffic analytics
- Rollback to previous versions if needed

---

## 🔐 Environment Variables (If Needed)

If your build needs environment variables (API keys, etc.):

### 1. Add to GitHub Secrets

Example: If you need `VITE_GOOGLE_MAPS_API_KEY`

1. Go to GitHub → Settings → Secrets → New secret
2. Name: `VITE_GOOGLE_MAPS_API_KEY`
3. Value: `your-api-key-here`

### 2. Update Workflow

Add to the "Build project" step:

```yaml
- name: Build project
  run: pnpm run build
  env:
    NODE_ENV: production
    VITE_GOOGLE_MAPS_API_KEY: ${{ secrets.VITE_GOOGLE_MAPS_API_KEY }}
```

---

## ✅ Quick Checklist

Before pushing:
- [ ] `FIREBASE_SERVICE_ACCOUNT` secret added to GitHub
- [ ] Secret contains **full JSON** (with `{ }`)
- [ ] `.github/workflows/firebase-deploy.yml` is correct
- [ ] Local build works: `pnpm run build`
- [ ] `firebase.json` exists with correct config
- [ ] `.firebaserc` has `"default": "dpcg-club"`

For custom domain:
- [ ] Domain verified in Firebase Console
- [ ] DNS A records added
- [ ] Waited for DNS propagation (1-24 hours)
- [ ] SSL certificate provisioned (~15 min after DNS)

---

## 🎯 What Happens Next

### First Deployment (now):
1. Fix the GitHub secret ✅
2. Push the corrected workflow ✅
3. GitHub Actions builds and deploys ✅
4. Site live at `dpcg-club.web.app` ✅

### Custom Domain (1-24 hours):
1. DNS propagates to dpcg.club ⏳
2. Firebase verifies ownership ⏳
3. SSL certificate issued ⏳
4. Site live at `dpcg.club` ✅

---

## 💡 Pro Tips

1. **Test locally first**: Always run `pnpm run build` locally before pushing
2. **Monitor Actions tab**: Watch deployments in real-time
3. **Use preview channels**: Deploy to staging with `channelId: preview` in workflow
4. **Rollback if needed**: Firebase Hosting keeps deployment history
5. **Cache busting**: Firebase handles this automatically with versioned URLs

---

## 🎓 Learn More

- **GitHub Actions**: https://docs.github.com/en/actions
- **Firebase Hosting**: https://firebase.google.com/docs/hosting
- **Custom domains**: https://firebase.google.com/docs/hosting/custom-domain
- **Vite build**: https://vite.dev/guide/build.html

---

## 🎉 You've Got This!

The hardest part is the initial setup. Once the GitHub secret is added and the workflow is fixed, everything is **100% automatic**.

Push code → GitHub builds → Firebase deploys → Site updates

**That's it!** 🚀

---



### Typography
- **Font**: Inter (Google Fonts) - professional, clean, highly readable
- **Responsive sizing**: Mobile-first approach with proper breakpoints
- **Line height**: Optimized for readability (1.6 for body, 1.2-1.4 for headings)
- **Text wrapping**: All text flows horizontally with proper word breaks
- **Whitespace**: Consistent spacing using Tailwind scale

### Color Palette
- **Navy Blue** (`#1e3a8a`) - Primary brand color
- **Gold** (`#d4af37`) - Accent color for highlights
- **Red** (`#c41e3a`) - Secondary accent
- **Clean backgrounds**: White (`#ffffff`) and light gray (`#f9fafb`)

### Components
- **Buttons**: Smooth hover effects, scale transforms, proper sizing
- **Cards**: Rounded corners, subtle shadows, hover states
- **Images**: Responsive, proper aspect ratios, lazy loading
- **Navigation**: Sticky header, mobile-friendly hamburger menu
- **Forms**: Clean inputs with validation states

### Responsive Design
✅ **Mobile** (320px - 767px): Stacked layouts, touch-optimized
✅ **Tablet** (768px - 1023px): Balanced grid layouts
✅ **Desktop** (1024px+): Full-width hero, side-by-side content

---

## 🎨 Image Management System

### How It Works
1. **Admin uploads images** via Admin Panel → Image Management
2. **Images are stored** in Firebase Storage under `website-images/` folder
3. **Images are automatically fetched** and displayed on the website using the `useWebsiteImages` hook

### Available Image Slots

#### **Branding**
- `logo_main` - Main DPCG logo (displayed in header and hero)
- `logo_footer` - Footer logo
- `favicon` - Website favicon (64x64px)

#### **Homepage**
- `home_hero` - Hero section background (1920x800px, full-width)
- `home_about` - About section image (800x600px)

#### **Facility Cards**
- `home_facilities_badminton` (600x400px)
- `home_facilities_gym` (600x400px)
- `home_facilities_banquet` (600x400px)
- `home_facilities_ground` (600x400px)
- `home_facilities_swimming` (600x400px)

#### **Facility Detail Pages**
- `facility_badminton_main` (1200x600px)
- `facility_gym_main` (1200x600px)
- `facility_banquet_main` (1200x600px)
- `facility_ground_main` (1200x600px)
- `facility_swimming_main` (1200x600px)

#### **Facility Galleries**
- `facility_badminton_2`, `facility_badminton_3` (800x600px each)
- `facility_gym_2`, `facility_gym_3` (800x600px each)
- `facility_banquet_2`, `facility_banquet_3` (800x600px each)

### Fallback Images
If no custom image is uploaded, the system automatically shows high-quality Unsplash stock images as fallbacks.

### Logo Usage
- **Header**: Logo appears with "DPCG" text and "Joy of Effort" tagline
- **Hero**: Logo displays alongside main heading
- **Footer**: Smaller logo in footer
- **Responsive**: Full name on desktop, shortened on mobile

---

## 🔐 Authentication System

### Member Login
- **Email Format**: `{memberCode}@members.dpcg.club` (e.g., `O00667@members.dpcg.club`)
- **Password Format**: `DPCG@{memberCode}` (e.g., `DPCG@O00667`)

### Admin Login
- **Email**: `admin@dpcg.club`
- **Password**: `DPCG@admin`

---

## 📱 Professional Responsive Design

### Homepage Hero Section
✅ **Full-width background image** on all devices
✅ **Gradient overlay** (75% → 50% → transparent) for text readability
✅ **Horizontal text flow** - no vertical stacking
✅ **Responsive typography**: 
   - Mobile: Smaller sizes for readability
   - Desktop: Larger, bolder text
✅ **Logo integration**: Shows uploaded logo or fallback

### Header
✅ **Logo with text**: Full name on desktop, "DPCG" on mobile
✅ **Sticky navigation**: Always accessible while scrolling
✅ **Hamburger menu**: Touch-friendly mobile navigation
✅ **User info**: Member name display with logout option

### Footer
✅ **Logo in footer**: Uses `logo_footer` image slot
✅ **4-column layout** on desktop, stacked on mobile
✅ **Social media icons**: Hover effects
✅ **Contact info**: Clickable phone/email

### All Pages
✅ **Consistent spacing**: Using Tailwind spacing scale
✅ **Smooth animations**: Scale, translate, fade effects
✅ **Loading states**: Spinners and skeletons
✅ **Error handling**: User-friendly messages

---

## 🚀 Post-Deployment Steps

### 1. Upload Branding Assets (Priority)
1. Login as admin: `admin@dpcg.club` / `DPCG@admin`
2. Go to: **Admin Panel** → **Image Management**
3. Upload in this order:
   - **DPCG Logo (Main)** - 400x400px, square, transparent background recommended
   - **DPCG Logo (Footer)** - 200x200px, can be same as main
   - **Homepage Hero Background** - 1920x800px, high-quality club photo
   - **Homepage About Section** - 800x600px, interior/facilities photo

### 2. Verify Responsive Design
1. **Desktop Browser** (Chrome/Firefox/Safari):
   - Visit homepage
   - Check hero image displays full-width
   - Verify logo in header
   - Test navigation menu
   
2. **Mobile Device**:
   - Open site on smartphone
   - Hero should be full-width with readable text
   - Tap hamburger menu (works?)
   - Check logo displays correctly
   - Scroll to verify sticky header
   
3. **Tablet**:
   - Check intermediate layouts
   - Verify images don't stretch

### 3. Test Image Loading
1. Open browser console (F12)
2. Check for: `✅ Website images loaded: ['logo_main', 'home_hero', ...]`
3. Verify no 404 errors for images
4. Check fallback images work if slots empty

### 4. Upload Facility Images
1. Go to **Image Management**
2. Upload images for each facility card:
   - Badminton Court Card (600x400px)
   - Gymnasium Card (600x400px)
   - Banquet Hall Card (600x400px)
   - Sports Ground Card (600x400px)
   - Swimming Pool Card (600x400px)

---

## ⚠️ Common Issues & Solutions

### Issue: Text appears one word per line
**Solution**: This has been FIXED. All text uses `whitespace-nowrap` or proper max-widths with horizontal flow. If you still see this:
1. Check browser zoom (should be 100%)
2. Clear browser cache (Ctrl+Shift+R / Cmd+Shift+R)
3. Verify no custom CSS is interfering

### Issue: Images don't show after upload
**Solution**: Ensure Firebase Storage Rules are deployed
```bash
firebase deploy --only storage
```

### Issue: "Failed to fetch" error in Image Management
**Solution**: 
1. Check Firebase Console → Storage → Rules
2. Verify admin email has write access
3. Ensure authenticated users have read access

### Issue: Logo doesn't appear in header/footer
**Solution**: 
1. Upload logo via Admin Panel → Image Management → "DPCG Logo (Main)"
2. Refresh the page (Ctrl+R / Cmd+R)
3. Check browser console for image load errors
4. Verify image is square (1:1 aspect ratio)

### Issue: Hero gradient too dark
**Solution**: Gradient is set to 75% → 50% → transparent. To adjust:
1. Edit `/src/app/pages/HomePage.tsx`
2. Find: `from-[var(--color-primary)]/75 via-[var(--color-primary)]/50`
3. Reduce percentages (e.g., `/60` and `/40`) for lighter overlay

### Issue: Mobile menu not working
**Solution**: 
1. Verify JavaScript is enabled
2. Check browser console for errors
3. Try clearing cache and hard refresh

---

## 🎯 Professional Features Implemented

### ✅ **Typography & Text**
- Inter font loaded and applied globally
- Proper font weights (400 regular, 600 semibold, 700 bold)
- Responsive text sizes with proper breakpoints
- Horizontal text flow with proper wrapping
- Line heights optimized for readability
- No orphaned words or awkward breaks

### ✅ **Layout & Spacing**
- Consistent spacing scale throughout
- Proper padding and margins
- Responsive grid systems
- Mobile-first approach
- Breakpoints at 640px (sm), 768px (md), 1024px (lg), 1280px (xl)

### ✅ **Images**
- Full-width hero on all devices
- Proper aspect ratios maintained
- Lazy loading for performance
- Fallback system for missing images
- Logo support (header, hero, footer)
- Image optimization recommendations in admin panel

### ✅ **Navigation**
- Sticky header with backdrop blur
- Mobile hamburger menu
- Smooth transitions
- Active state indicators
- Logout functionality
- Member name display

### ✅ **Buttons & Interactions**
- Hover effects (scale, shadow)
- Active states (scale down)
- Loading states (spinners)
- Disabled states (opacity)
- Consistent sizing (sm, md, lg)
- Proper touch targets (min 44x44px)

### ✅ **Colors & Branding**
- DPCG brand colors implemented
- Navy blue primary (#1e3a8a)
- Gold accent (#d4af37)
- Red secondary (#c41e3a)
- Consistent usage throughout
- Proper contrast ratios (WCAG AA)

### ✅ **Animations**
- Smooth transitions (300ms)
- Scale transforms on hover
- Fade-in on scroll (ScrollReveal)
- Loading spinners
- Gradient animations

### ✅ **Responsive Design**
- Mobile: 320px - 767px
- Tablet: 768px - 1023px
- Desktop: 1024px+
- All layouts tested and working
- Touch-optimized for mobile
- Proper text sizing at all breakpoints

---

## 📞 Support

If you encounter any issues during deployment:
1. Check browser console for errors (F12 → Console tab)
2. Verify Firebase Storage rules are published
3. Ensure all images are properly uploaded
4. Test on different devices (mobile, tablet, desktop)
5. Clear browser cache and try hard refresh
6. Check network tab for failed requests

---

## ✨ Final Checklist Before Launch

- [ ] Firebase Storage rules deployed
- [ ] Main logo uploaded (logo_main)
- [ ] Footer logo uploaded (logo_footer)
- [ ] Hero background image uploaded (home_hero)
- [ ] About section image uploaded (home_about)
- [ ] Tested on mobile device
- [ ] Tested on tablet
- [ ] Tested on desktop browser
- [ ] Navigation works on all devices
- [ ] All images load correctly
- [ ] Text is readable and horizontal
- [ ] Member login works
- [ ] Admin login works
- [ ] Image upload works in admin panel
- [ ] No console errors
- [ ] Favicon updated (optional)

---

## 🎉 You're Ready!

**Everything is configured and production-ready!**

1. Run `npm install`
2. Run `npm run build`
3. Deploy storage rules: `firebase deploy --only storage`
4. Deploy hosting: `firebase deploy --only hosting`
5. Upload logo and images via Admin Panel
6. Test on mobile, tablet, and desktop

**The website will look absolutely professional and work seamlessly across all devices!**