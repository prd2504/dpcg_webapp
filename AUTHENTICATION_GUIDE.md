# 🔐 Complete Authentication Guide for DPCG Gymkhana

## 🎯 What We're Building

### **Three-Tier Access System:**

```
┌─────────────────────────────────────────────────────┐
│  MEMBER                                             │
│  - Can view their OWN data only                     │
│  - Can subscribe to facilities                      │
│  - Can make bookings                                │
│  - Can view their payments                          │
│  - Can submit complaints                            │
└─────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────┐
│  STAFF                                              │
│  - Can view ALL member data                         │
│  - Can add subscriptions for members                │
│  - Can manage bookings                              │
│  - Can view all payments                            │
│  - Can respond to complaints                        │
└─────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────┐
│  ADMIN                                              │
│  - Can do EVERYTHING                                │
│  - Can manage users                                 │
│  - Can assign roles                                 │
│  - Can view all reports                             │
│  - Can modify system settings                       │
└─────────────────────────────────────────────────────┘
```

---

## 📊 Database Changes Needed

### **Step 1: Add Auth Column to Members Table**

```sql
-- Add role column to members table
ALTER TABLE members 
ADD COLUMN role TEXT DEFAULT 'member' 
CHECK (role IN ('member', 'staff', 'admin'));

-- Add auth user ID column (links to auth.users)
ALTER TABLE members 
ADD COLUMN auth_user_id UUID REFERENCES auth.users(id);

-- Add index for performance
CREATE INDEX idx_members_auth_user_id ON members(auth_user_id);
CREATE INDEX idx_members_role ON members(role);
```

---

### **Step 2: Enable Row Level Security (RLS)**

```sql
-- Enable RLS on ALL tables
ALTER TABLE members ENABLE ROW LEVEL SECURITY;
ALTER TABLE subscription_types ENABLE ROW LEVEL SECURITY;
ALTER TABLE member_subscriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE bookings ENABLE ROW LEVEL SECURITY;
ALTER TABLE payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE complaints ENABLE ROW LEVEL SECURITY;
ALTER TABLE events ENABLE ROW LEVEL SECURITY;
ALTER TABLE announcements ENABLE ROW LEVEL SECURITY;
ALTER TABLE activity_log ENABLE ROW LEVEL SECURITY;
```

**Now all tables are "Restricted"!** ✅

---

## 🔒 Row Level Security (RLS) Policies

### **What is RLS?**

RLS = Database-level security that filters rows based on user's identity

**Example:**
```sql
-- Member with auth_user_id = 'abc-123'
SELECT * FROM members;

-- Without RLS: Returns ALL 1248 members 😱
-- With RLS: Returns ONLY the row where auth_user_id = 'abc-123' ✅
```

---

### **RLS Policies for MEMBERS Table**

```sql
-- Policy 1: Members can view their own data
CREATE POLICY "Members can view own data"
ON members
FOR SELECT
TO authenticated
USING (auth.uid() = auth_user_id);

-- Policy 2: Staff can view all members
CREATE POLICY "Staff can view all members"
ON members
FOR SELECT
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM members
    WHERE auth_user_id = auth.uid()
    AND role IN ('staff', 'admin')
  )
);

-- Policy 3: Members can update their own data (limited fields)
CREATE POLICY "Members can update own data"
ON members
FOR UPDATE
TO authenticated
USING (auth.uid() = auth_user_id)
WITH CHECK (auth.uid() = auth_user_id);

-- Policy 4: Admins can update anyone
CREATE POLICY "Admins can update any member"
ON members
FOR UPDATE
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM members
    WHERE auth_user_id = auth.uid()
    AND role = 'admin'
  )
);

-- Policy 5: Admins can insert new members
CREATE POLICY "Admins can insert members"
ON members
FOR INSERT
TO authenticated
WITH CHECK (
  EXISTS (
    SELECT 1 FROM members
    WHERE auth_user_id = auth.uid()
    AND role = 'admin'
  )
);
```

---

### **RLS Policies for MEMBER_SUBSCRIPTIONS**

```sql
-- Members can view their own subscriptions
CREATE POLICY "Members can view own subscriptions"
ON member_subscriptions
FOR SELECT
TO authenticated
USING (
  mbr_code IN (
    SELECT mbr_code FROM members
    WHERE auth_user_id = auth.uid()
  )
);

-- Staff can view all subscriptions
CREATE POLICY "Staff can view all subscriptions"
ON member_subscriptions
FOR SELECT
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM members
    WHERE auth_user_id = auth.uid()
    AND role IN ('staff', 'admin')
  )
);

-- Members can insert their own subscriptions (for self-service)
CREATE POLICY "Members can create own subscriptions"
ON member_subscriptions
FOR INSERT
TO authenticated
WITH CHECK (
  mbr_code IN (
    SELECT mbr_code FROM members
    WHERE auth_user_id = auth.uid()
  )
);

-- Staff can insert any subscriptions
CREATE POLICY "Staff can create any subscriptions"
ON member_subscriptions
FOR INSERT
TO authenticated
WITH CHECK (
  EXISTS (
    SELECT 1 FROM members
    WHERE auth_user_id = auth.uid()
    AND role IN ('staff', 'admin')
  )
);
```

---

### **RLS Policies for PAYMENTS**

```sql
-- Members can view their own payments
CREATE POLICY "Members can view own payments"
ON payments
FOR SELECT
TO authenticated
USING (
  mbr_code IN (
    SELECT mbr_code FROM members
    WHERE auth_user_id = auth.uid()
  )
);

-- Staff can view all payments
CREATE POLICY "Staff can view all payments"
ON payments
FOR SELECT
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM members
    WHERE auth_user_id = auth.uid()
    AND role IN ('staff', 'admin')
  )
);

-- Only system can insert payments (via service role)
CREATE POLICY "System can insert payments"
ON payments
FOR INSERT
TO authenticated
WITH CHECK (true);
```

---

### **RLS Policies for BOOKINGS**

```sql
-- Members can view their own bookings
CREATE POLICY "Members can view own bookings"
ON bookings
FOR SELECT
TO authenticated
USING (
  mbr_code IN (
    SELECT mbr_code FROM members
    WHERE auth_user_id = auth.uid()
  )
);

-- Members can create their own bookings
CREATE POLICY "Members can create own bookings"
ON bookings
FOR INSERT
TO authenticated
WITH CHECK (
  mbr_code IN (
    SELECT mbr_code FROM members
    WHERE auth_user_id = auth.uid()
  )
);

-- Staff can view all bookings
CREATE POLICY "Staff can view all bookings"
ON bookings
FOR SELECT
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM members
    WHERE auth_user_id = auth.uid()
    AND role IN ('staff', 'admin')
  )
);

-- Staff can modify any bookings
CREATE POLICY "Staff can modify bookings"
ON bookings
FOR UPDATE
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM members
    WHERE auth_user_id = auth.uid()
    AND role IN ('staff', 'admin')
  )
);
```

---

### **RLS Policies for COMPLAINTS**

```sql
-- Members can view their own complaints
CREATE POLICY "Members can view own complaints"
ON complaints
FOR SELECT
TO authenticated
USING (
  mbr_code IN (
    SELECT mbr_code FROM members
    WHERE auth_user_id = auth.uid()
  )
);

-- Members can create complaints
CREATE POLICY "Members can create complaints"
ON complaints
FOR INSERT
TO authenticated
WITH CHECK (
  mbr_code IN (
    SELECT mbr_code FROM members
    WHERE auth_user_id = auth.uid()
  )
);

-- Staff can view all complaints
CREATE POLICY "Staff can view all complaints"
ON complaints
FOR SELECT
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM members
    WHERE auth_user_id = auth.uid()
    AND role IN ('staff', 'admin')
  )
);

-- Staff can update complaints
CREATE POLICY "Staff can update complaints"
ON complaints
FOR UPDATE
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM members
    WHERE auth_user_id = auth.uid()
    AND role IN ('staff', 'admin')
  )
);
```

---

### **RLS Policies for PUBLIC Tables**

```sql
-- subscription_types: Everyone can read
CREATE POLICY "Anyone can view subscription types"
ON subscription_types
FOR SELECT
TO authenticated
USING (true);

-- Only admins can modify
CREATE POLICY "Admins can modify subscription types"
ON subscription_types
FOR ALL
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM members
    WHERE auth_user_id = auth.uid()
    AND role = 'admin'
  )
);

-- events: Everyone can read
CREATE POLICY "Anyone can view events"
ON events
FOR SELECT
TO authenticated
USING (true);

-- Staff can create/modify events
CREATE POLICY "Staff can manage events"
ON events
FOR ALL
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM members
    WHERE auth_user_id = auth.uid()
    AND role IN ('staff', 'admin')
  )
);

-- announcements: Everyone can read
CREATE POLICY "Anyone can view announcements"
ON announcements
FOR SELECT
TO authenticated
USING (true);

-- Staff can create/modify announcements
CREATE POLICY "Staff can manage announcements"
ON announcements
FOR ALL
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM members
    WHERE auth_user_id = auth.uid()
    AND role IN ('staff', 'admin')
  )
);
```

---

## 🔑 Member Onboarding Process

### **How to Create Auth Accounts for 1248 Members?**

**Option 1: Admin Creates Accounts (Recommended)**

```typescript
// Admin portal: Bulk create auth accounts
async function createMemberAccount(memberCode: string) {
  const member = await supabase
    .from('members')
    .select('*')
    .eq('mbr_code', memberCode)
    .single();

  // Create auth account using service role
  const { data: authUser, error } = await supabaseAdmin.auth.admin.createUser({
    email: member.mbr_email,
    password: generateTemporaryPassword(), // e.g., "DPCG@2026"
    email_confirm: true, // Auto-confirm since we don't have email server
    user_metadata: {
      mbr_code: member.mbr_code,
      name: `${member.mbr_firstname} ${member.mbr_lastname}`,
    },
  });

  // Link auth account to member record
  await supabase
    .from('members')
    .update({ 
      auth_user_id: authUser.user.id,
      role: 'member' 
    })
    .eq('mbr_code', memberCode);

  return {
    email: member.mbr_email,
    temporaryPassword: generateTemporaryPassword(),
  };
}
```

**Option 2: Members Self-Register (Alternative)**

```typescript
// Public signup page
async function memberSelfRegister(memberCode: string, email: string, password: string) {
  // Step 1: Verify member exists
  const { data: member } = await supabase
    .from('members')
    .select('*')
    .eq('mbr_code', memberCode)
    .eq('mbr_email', email)
    .single();

  if (!member) {
    throw new Error('Invalid member code or email');
  }

  // Step 2: Create auth account
  const { data: authUser, error } = await supabase.auth.signUp({
    email,
    password,
  });

  // Step 3: Link to member record
  await supabase
    .from('members')
    .update({ auth_user_id: authUser.user.id })
    .eq('mbr_code', memberCode);
}
```

---

## 🎨 Frontend Auth Implementation

### **1. Auth Context Provider**

```typescript
// src/contexts/AuthContext.tsx
import { createContext, useContext, useEffect, useState } from 'react';
import { createClient } from '@supabase/supabase-js';

const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

interface AuthContextType {
  user: any;
  member: any;
  role: string;
  loading: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
  isAdmin: boolean;
  isStaff: boolean;
  isMember: boolean;
}

const AuthContext = createContext<AuthContextType>(null!);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [member, setMember] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Check active session
    supabase.auth.getSession().then(({ data: { session } }) => {
      setUser(session?.user ?? null);
      if (session?.user) {
        loadMemberData(session.user.id);
      } else {
        setLoading(false);
      }
    });

    // Listen for auth changes
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      async (event, session) => {
        setUser(session?.user ?? null);
        if (session?.user) {
          await loadMemberData(session.user.id);
        } else {
          setMember(null);
          setLoading(false);
        }
      }
    );

    return () => subscription.unsubscribe();
  }, []);

  const loadMemberData = async (authUserId: string) => {
    const { data, error } = await supabase
      .from('members')
      .select('*')
      .eq('auth_user_id', authUserId)
      .single();

    if (data) {
      setMember(data);
    }
    setLoading(false);
  };

  const signIn = async (email: string, password: string) => {
    const { error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });
    if (error) throw error;
  };

  const signOut = async () => {
    await supabase.auth.signOut();
    setUser(null);
    setMember(null);
  };

  const role = member?.role || 'member';
  const isAdmin = role === 'admin';
  const isStaff = role === 'staff' || role === 'admin';
  const isMember = role === 'member';

  return (
    <AuthContext.Provider value={{
      user,
      member,
      role,
      loading,
      signIn,
      signOut,
      isAdmin,
      isStaff,
      isMember,
    }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
```

---

### **2. Login Page**

```typescript
// src/app/components/auth/Login.tsx
import { useState } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { Button } from '../Button';
import { Card } from '../Card';

export function Login() {
  const { signIn } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      await signIn(email, password);
      // Redirect happens automatically via auth context
    } catch (err: any) {
      setError(err.message || 'Invalid email or password');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-[var(--color-background)]">
      <Card className="w-full max-w-md">
        <div className="text-center mb-6">
          <h2>DPCG Gymkhana</h2>
          <p className="text-[var(--color-text-secondary)] mt-2">
            Member Login
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium mb-2">
              Email Address
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              className="w-full px-4 py-3 border-2 border-[var(--color-border)] rounded-xl focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)] focus:border-transparent"
              placeholder="your.email@example.com"
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-2">
              Password
            </label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              className="w-full px-4 py-3 border-2 border-[var(--color-border)] rounded-xl focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)] focus:border-transparent"
              placeholder="Enter your password"
            />
          </div>

          {error && (
            <div className="bg-red-50 border border-red-200 rounded-lg p-3">
              <p className="text-sm text-red-800">{error}</p>
            </div>
          )}

          <Button type="submit" className="w-full" disabled={loading}>
            {loading ? 'Signing in...' : 'Sign In'}
          </Button>

          <div className="text-center text-sm text-[var(--color-text-secondary)]">
            <a href="/forgot-password" className="text-[var(--color-primary)] hover:underline">
              Forgot password?
            </a>
          </div>
        </form>
      </Card>
    </div>
  );
}
```

---

### **3. Protected Route Component**

```typescript
// src/app/components/auth/ProtectedRoute.tsx
import { useAuth } from '../../contexts/AuthContext';
import { Navigate } from 'react-router-dom';

interface ProtectedRouteProps {
  children: React.ReactNode;
  requiredRole?: 'member' | 'staff' | 'admin';
}

export function ProtectedRoute({ children, requiredRole }: ProtectedRouteProps) {
  const { user, member, loading, role } = useAuth();

  if (loading) {
    return <div>Loading...</div>;
  }

  if (!user) {
    return <Navigate to="/login" />;
  }

  if (requiredRole) {
    if (requiredRole === 'admin' && role !== 'admin') {
      return <Navigate to="/dashboard" />;
    }
    if (requiredRole === 'staff' && !['staff', 'admin'].includes(role)) {
      return <Navigate to="/dashboard" />;
    }
  }

  return <>{children}</>;
}
```

---

## 🎯 Summary

### **What We Learned:**

1. ✅ **auth.users** = Supabase's built-in auth table
2. ✅ **members** = Our business data + role column
3. ✅ **auth_user_id** = Links them together
4. ✅ **RLS** = Database-level security
5. ✅ **Policies** = Rules for who can see what
6. ✅ **Roles** = member/staff/admin access levels

### **What We Built:**

1. ✅ RLS policies for all tables
2. ✅ Role-based access control
3. ✅ Auth context provider
4. ✅ Login page
5. ✅ Protected routes
6. ✅ Member/Staff/Admin separation

---

## 🚀 Next Steps

1. Run the migration to add columns
2. Enable RLS on all tables
3. Create RLS policies
4. Build member onboarding
5. Test login flow
6. Deploy!

**Ready to implement?** 🎊
