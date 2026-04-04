# 🎯 Quick Test Guide - Access Member Dashboard

## How to See the Member Dashboard RIGHT NOW

### Method 1: Change Default Page (Easiest!)

Edit `/src/app/App.tsx` line 19:

**Current:**
```typescript
const [currentPage, setCurrentPage] = useState<Page>('home');
```

**Change to:**
```typescript
const [currentPage, setCurrentPage] = useState<Page>('dashboard');
```

**And change line 21:**
```typescript
const [isLoggedIn, setIsLoggedIn] = useState(true); // Changed from false
```

**And change line 22:**
```typescript
const [userName, setUserName] = useState('Test Member'); // Add a name
```

Now when you refresh, you'll see the **Member Dashboard directly**!

---

### Method 2: Use the Login Page (Production-like)

1. Keep the app as is
2. Click the white **"Member Login"** button on the home page
3. Enter ANY email and password
4. Click "Sign In"
5. You'll be redirected to the dashboard!

**Test Credentials:**
- Email: `member@dpcg.com`
- Password: `password123`

---

### Method 3: Access Admin Panel

Want to see the admin view?

1. Use login with email containing "admin"
2. Email: `admin@dpcg.com`
3. Password: `password123`
4. You'll see the **Admin Panel** instead!

---

## What You'll See in Member Dashboard

### Top Section:
- Welcome message: "Welcome back, [Your Name]!"
- Announcements (yellow/blue banners)

### Quick Stats (4 cards):
1. **Active Bookings:** 3 bookings
2. **Payment Due:** ₹2,500
3. **Completed:** 12 bookings
4. **Membership:** 345 days remaining

### Quick Actions (4 buttons):
- 📅 Book Facility
- 💳 View Payments  
- 📝 File Complaint
- 🏋️ Browse Facilities

### Recent Bookings Table:
- Shows last 3 bookings with facility, date, time, status
- Color-coded status badges

### Recent Payments Table:
- Shows last 3 payments with amount, date, status
- Pending payments highlighted

### Important Documents:
- Download links for newsletters, reports, rules

---

## All Member Pages You Can Access

Once logged in, try these pages:

### 1. Dashboard (Current)
- `/src/app/pages/DashboardPage.tsx`

### 2. Booking Page
- Click "Book Facility" button
- Calendar-based booking system
- Select facility, date, time

### 3. Payments Page
- Click "View Payments"
- Payment history
- Make new payments
- Download receipts

### 4. Complaints Page
- Click "File Complaint"
- Submit complaints with attachments
- Track complaint status

### 5. Facilities Page
- Click "Browse Facilities"
- See all 9 facilities (including new Cards Room!)

---

## Admin Pages

If you login with admin email:

### Admin Dashboard
- Member management
- Booking approvals
- Payment tracking
- Complaint management
- Reports and analytics

---

## Color Scheme Reference

The dashboard uses these DPCG brand colors:

- **Navy Blue:** `#1e3a8a` (Primary buttons, headings)
- **Gold:** `#d4af37` (Accents, highlights)
- **Red:** `#c41e3a` (Alerts, warnings)
- **White:** `#ffffff` (Backgrounds, cards)
- **Gray:** Various shades for text and borders

---

## Testing Checklist

- [ ] Member Login button is now clearly visible (white with navy text)
- [ ] Can access dashboard after login
- [ ] All 4 quick stat cards are showing
- [ ] Recent bookings table displays
- [ ] Recent payments table displays
- [ ] Documents section shows 3 items
- [ ] All 4 quick action buttons work
- [ ] Can navigate to booking page
- [ ] Can navigate to payments page
- [ ] Can navigate to complaints page
- [ ] Facilities page shows 9 facilities (including Cards Room)
- [ ] Events section shows Snooker Tournament (not Badminton)
- [ ] Home page stats show "9+ Facilities"

---

## Troubleshooting

### "I clicked login but nothing happens"
- Make sure you entered ANY email (format doesn't matter in demo)
- Any password works
- Check browser console for errors

### "Dashboard looks empty"
- This is demo data - all working normally
- Real data will come from Supabase later

### "Member Login button still not visible"
- Check if using `!text-[#1e3a8a]` class
- Should have white background `bg-white`
- Try force refresh: Ctrl+Shift+R (Windows) or Cmd+Shift+R (Mac)

### "Can't see Cards Room"
- Go to Facilities page (not just home)
- Should be the 9th facility
- Has a Spade (♠) icon

---

**Quick Access:** Just change the default page to 'dashboard' and set isLoggedIn to true in App.tsx to jump straight to the member view!
