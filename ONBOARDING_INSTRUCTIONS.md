# 🚀 Member Account Creation - One-Click Setup

## Quick Access

I've created a dedicated page to create all member accounts in one click.

### How to Access:

1. **Open your browser's developer console** (F12 or right-click → Inspect)
2. **Paste this code** in the console and press Enter:

```javascript
window.appNavigate('execute-onboarding')
```

OR

Simply type this in the browser console after the app loads:
```javascript
document.querySelector('body').dispatchEvent(new CustomEvent('navigate', { detail: 'execute-onboarding' }))
```

### Alternative Method (Direct URL):

Unfortunately, since this is a single-page app without routing, we need to trigger it programmatically.

---

## What Will Happen:

1. ✅ A clean, simple page will load
2. ✅ You'll see one big button: **"Create All Member Accounts Now"**
3. ✅ Click it once
4. ✅ All 1248 members will get login accounts automatically
5. ✅ Password format: `MemberCode@DDMMYYYY` (e.g., `O001@15031985`)

---

## After Creation:

- All members can immediately log in with their email and password
- They should change their password after first login
- You'll see detailed results showing success/error counts

---

## Password Format Examples:

| Member Code | Date of Birth | Password |
|-------------|---------------|----------|
| O001 | 15/03/1985 | O001@15031985 |
| O123 | 22/12/1978 | O123@22121978 |
| A456 | 05/08/1990 | A456@05081990 |

---

## 🎯 Ready to Execute?

Let me add a temporary button to the admin dashboard so you can access it easily!
