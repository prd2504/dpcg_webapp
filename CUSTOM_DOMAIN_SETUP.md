# 🌐 Custom Domain Setup - dpcg.club

> **Connect your custom domain dpcg.club to Firebase**

---

## 🎯 **What You'll Achieve**

**Before:** `dpcg-club.firebaseapp.com` or `dpcg-club.web.app`  
**After:** `dpcg.club` ✨

---

## 📋 **Two Things to Configure**

### **1. Firebase Hosting** (Website Domain)
- Your website will be accessible at `dpcg.club`
- Members visit `dpcg.club` instead of Firebase URLs

### **2. Firebase Auth Domain** (Authentication)
- Auth redirects work with `dpcg.club`
- Login works on your custom domain

---

## 🚀 **Step 1: Deploy to Firebase Hosting**

### **1.1: Install Firebase CLI**

```bash
# Install Firebase Tools globally
npm install -g firebase-tools

# Login to Firebase
firebase login
```

This will open a browser - sign in with your Google account (same one you used for Firebase Console).

### **1.2: Initialize Firebase in Your Project**

Since you're in **Figma Make environment**, we need to create the Firebase config files:

**Create `firebase.json`:**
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
    ],
    "headers": [
      {
        "source": "**/*.@(jpg|jpeg|gif|png|svg|webp)",
        "headers": [
          {
            "key": "Cache-Control",
            "value": "max-age=31536000"
          }
        ]
      }
    ]
  }
}
```

**Create `.firebaserc`:**
```json
{
  "projects": {
    "default": "dpcg-club"
  }
}
```

### **1.3: Build and Deploy**

```bash
# Build the production app
npm run build

# Deploy to Firebase Hosting
firebase deploy --only hosting
```

Your site will be live at `dpcg-club.web.app` and `dpcg-club.firebaseapp.com`

---

## 🌐 **Step 2: Connect Custom Domain (dpcg.club)**

### **2.1: Add Custom Domain in Firebase Console**

1. Go to Firebase Console: https://console.firebase.google.com/
2. Select project: **dpcg-club**
3. Click **"Hosting"** in left sidebar
4. Click **"Add custom domain"**
5. Enter: `dpcg.club`
6. Click **"Continue"**

### **2.2: Verify Domain Ownership**

Firebase will show you a **TXT record** to add to your DNS. It looks like:

```
Type: TXT
Name: @
Value: google-site-verification=ABC123XYZ...
```

**Go to your domain registrar** (where you bought dpcg.club - GoDaddy, Namecheap, Google Domains, etc.) and add this TXT record.

### **2.3: Wait for Verification** (~5-30 minutes)

Firebase will automatically check for the TXT record. Once verified, it will show DNS records to configure.

### **2.4: Configure DNS A Records**

Firebase will provide **A records** like:

```
Type: A
Name: @
Value: 199.36.158.100

Type: A
Name: @
Value: 199.36.158.101
```

**Add these A records in your domain registrar's DNS settings.**

**⚠️ IMPORTANT:** Remove any existing A records for `@` or `dpcg.club` before adding Firebase's A records.

### **2.5: Wait for SSL Certificate** (~15 minutes to 24 hours)

Firebase automatically provisions a free SSL certificate. Once done, your site will be live at:
- ✅ `https://dpcg.club`
- ✅ Auto-redirects from `www.dpcg.club`

---

## 🔧 **Step 3: Update Firebase Auth Domain**

Once your custom domain is live, update the auth configuration:

### **3.1: Add Authorized Domain**

1. Firebase Console → **Authentication** → **Settings** tab
2. Scroll to **"Authorized domains"**
3. Click **"Add domain"**
4. Enter: `dpcg.club`
5. Click **"Add"**

### **3.2: Update Firebase Config** (Optional - Not Required)

Your current config uses `authDomain: "dpcg-club.firebaseapp.com"` - this will continue to work even with custom domain! 

But if you want, you can change it to your custom domain later.

---

## 📱 **Step 4: Add www Subdomain** (Optional)

To support `www.dpcg.club`:

1. Firebase Console → **Hosting** → **Add custom domain**
2. Enter: `www.dpcg.club`
3. Firebase will provide a **CNAME record**:

```
Type: CNAME
Name: www
Value: dpcg-club.web.app
```

Add this to your DNS settings.

---

## ✅ **Verification Checklist**

After setup, verify:

- [ ] `dpcg.club` loads your site
- [ ] HTTPS works (green padlock)
- [ ] `www.dpcg.club` redirects to `dpcg.club`
- [ ] Login works on `dpcg.club`
- [ ] All pages load correctly

---

## 🆘 **Troubleshooting**

### **"Domain not verified"**
- Check TXT record is added correctly
- Wait 30 minutes and try again
- Use Google's DNS checker: https://toolbox.googleapps.com/apps/dig/

### **"DNS resolution error"**
- Make sure A records are correct
- Remove conflicting A records
- DNS changes take 1-48 hours to propagate

### **"SSL provisioning failed"**
- Make sure A records point to Firebase
- Wait 24 hours for retry
- Check no CAA records blocking Google

### **Login doesn't work on custom domain**
- Add `dpcg.club` to Authorized domains
- Clear browser cache
- Check Firebase config

---

## 📋 **Quick DNS Settings Summary**

**At your domain registrar (GoDaddy, Namecheap, etc.):**

```
# Domain Verification (temporary - can remove after verification)
Type: TXT
Name: @
Value: [provided by Firebase]

# Main domain
Type: A
Name: @
Value: 199.36.158.100

Type: A
Name: @
Value: 199.36.158.101

# WWW subdomain (optional)
Type: CNAME
Name: www
Value: dpcg-club.web.app
```

**Note:** The exact A record IP addresses will be provided by Firebase. Use those, not the examples above.

---

## ⏱️ **Timeline**

- **Initial setup:** 15 minutes
- **Domain verification:** 5-30 minutes
- **DNS propagation:** 1-48 hours (usually < 6 hours)
- **SSL certificate:** 15 minutes to 24 hours
- **Total:** Usually live within 2-6 hours

---

## 💡 **Pro Tips**

1. **Keep firebaseapp.com working** - Don't remove it, useful for testing
2. **Use www redirect** - Better for SEO and user convenience
3. **Wait for SSL** - Don't announce until HTTPS is working
4. **Test thoroughly** - Check all pages and login before announcing

---

## 🎉 **After Setup**

Once `dpcg.club` is live:
- Update all marketing materials
- Update Google search results (Google Search Console)
- Announce to members
- Update any bookmarks/links

---

**Your professional domain will be live soon!** 🌐✨
