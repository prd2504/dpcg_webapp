import React, { createContext, useContext, useState, useEffect, useRef } from 'react';
import {
  signInWithEmailAndPassword,
  signOut as firebaseSignOut,
  onAuthStateChanged,
  signInWithPhoneNumber,
  RecaptchaVerifier,
  type User as FirebaseUser,
  type ConfirmationResult,
  type ApplicationVerifier,
} from 'firebase/auth';
import {
  collection,
  query,
  where,
  getDocs,
  updateDoc,
} from 'firebase/firestore';
import { auth, db } from '../../../utils/firebase/config';

// Member interface matches the Supabase field names used throughout the UI
interface Member {
  id: string;
  mbr_code: string;
  mbr_firstname: string;
  mbr_midname?: string;
  mbr_lastname: string;
  mbr_full_name?: string;
  mbr_email: string;
  mbr_mobile: string;
  title?: string;
  role: 'admin' | 'member';
  account_status: 'active' | 'pending' | 'suspended' | 'Active' | 'Inactive';
  auth_user_id?: string;
  mbr_category?: string;
  mbr_dob?: string;
  joining_date?: string;
  valid_until?: string;
  status?: string;
  membership_type?: string;
  primary_member_id?: string;
  relationship_type?: string;
  address?: string;
  [key: string]: any; // Allow additional fields from Firestore
}

// Compatibility wrapper to make Firebase User look like Supabase User
interface CompatUser {
  id: string;
  email: string | null;
  uid: string;
  phoneNumber: string | null;
  _firebaseUser: FirebaseUser;
}

interface AuthContextType {
  user: CompatUser | null;
  member: Member | null;
  session: any | null;
  loading: boolean;
  signIn: (email: string, password: string) => Promise<{ error?: any }>;
  signInWithMemberCode: (memberCode: string, password: string) => Promise<{ error?: any }>;
  signInWithPhone: (phoneNumber: string, recaptchaContainerId: string) => Promise<{ error?: any }>;
  verifyOtp: (otp: string) => Promise<{ error?: any }>;
  signOut: () => Promise<void>;
  isAdmin: boolean;
  refreshMember: () => Promise<void>;
}

// Utility: generate synthetic email from member code
export function memberCodeToEmail(code: string): string {
  return `${code.toLowerCase()}@members.dpcg.club`;
}

// Default context value for resilience during HMR / module reload
const defaultAuthContext: AuthContextType = {
  user: null,
  member: null,
  session: null,
  loading: true,
  signIn: async () => ({ error: { message: 'Auth not initialized' } }),
  signInWithMemberCode: async () => ({ error: { message: 'Auth not initialized' } }),
  signInWithPhone: async () => ({ error: { message: 'Auth not initialized' } }),
  verifyOtp: async () => ({ error: { message: 'Auth not initialized' } }),
  signOut: async () => {},
  isAdmin: false,
  refreshMember: async () => {},
};

const AuthContext = createContext<AuthContextType>(defaultAuthContext);

// Fetch member data from Firestore
async function fetchMemberData(userId: string, userEmail?: string | null, userPhone?: string | null): Promise<Member | null> {
  try {
    // ── Admin shortcut: admin@dpcg.club never has a member record — skip silently ──
    if (userEmail === 'admin@dpcg.club') {
      console.log('✅ Admin user — skipping member record lookup');
      return null;
    }

    console.log('📊 Fetching member data for user:', userId);

    const membersRef = collection(db, 'members');

    // 1. Try to find by auth_user_id
    const q1 = query(membersRef, where('auth_user_id', '==', userId));
    const snap1 = await getDocs(q1);

    if (!snap1.empty) {
      const memberDoc = snap1.docs[0];
      console.log('✅ Member found by auth_user_id');
      return { id: memberDoc.id, ...memberDoc.data() } as Member;
    }

    // 2. Fallback: try to find by email
    if (userEmail) {
      const q2 = query(membersRef, where('mbr_email', '==', userEmail));
      const snap2 = await getDocs(q2);

      if (!snap2.empty) {
        const memberDoc = snap2.docs[0];
        console.log('✅ Member found by email, linking auth_user_id...');
        // Auto-link the auth_user_id for future logins
        try {
          await updateDoc(memberDoc.ref, { auth_user_id: userId, updated_at: new Date().toISOString() });
        } catch (linkErr) {
          console.warn('Could not auto-link auth_user_id:', linkErr);
        }
        return { id: memberDoc.id, ...memberDoc.data(), auth_user_id: userId } as Member;
      }

      // 2b. If email is a synthetic @members.dpcg.club email, extract member code and search by mbr_code
      if (userEmail.endsWith('@members.dpcg.club')) {
        const codeFromEmail = userEmail.split('@')[0].toUpperCase();
        console.log('🔍 Synthetic email detected, searching by mbr_code:', codeFromEmail);
        const q2b = query(membersRef, where('mbr_code', '==', codeFromEmail));
        const snap2b = await getDocs(q2b);

        if (!snap2b.empty) {
          const memberDoc = snap2b.docs[0];
          console.log('✅ Member found by mbr_code (via synthetic email), linking auth_user_id...');
          try {
            await updateDoc(memberDoc.ref, { auth_user_id: userId, updated_at: new Date().toISOString() });
          } catch (linkErr) {
            console.warn('Could not auto-link auth_user_id:', linkErr);
          }
          return { id: memberDoc.id, ...memberDoc.data(), auth_user_id: userId } as Member;
        }
      }
    }

    // 3. Fallback: try to find by phone number
    if (userPhone) {
      // Normalize phone: try with and without +91
      const phoneVariants = [userPhone];
      if (userPhone.startsWith('+91')) {
        phoneVariants.push(userPhone.slice(3)); // Without +91
      } else if (userPhone.length === 10) {
        phoneVariants.push(`+91${userPhone}`); // With +91
      }

      for (const phone of phoneVariants) {
        // Try string match first
        const q3 = query(membersRef, where('mbr_mobile', '==', phone));
        const snap3 = await getDocs(q3);

        if (!snap3.empty) {
          const memberDoc = snap3.docs[0];
          console.log('✅ Member found by phone number (string match), linking auth_user_id...');
          try {
            await updateDoc(memberDoc.ref, { auth_user_id: userId, updated_at: new Date().toISOString() });
          } catch (linkErr) {
            console.warn('Could not auto-link auth_user_id:', linkErr);
          }
          return { id: memberDoc.id, ...memberDoc.data(), auth_user_id: userId } as Member;
        }

        // Also try numeric match (imported Excel data may store phone as number)
        const phoneAsNum = Number(phone);
        if (!isNaN(phoneAsNum)) {
          const q3n = query(membersRef, where('mbr_mobile', '==', phoneAsNum));
          const snap3n = await getDocs(q3n);

          if (!snap3n.empty) {
            const memberDoc = snap3n.docs[0];
            console.log('✅ Member found by phone number (numeric match), linking auth_user_id...');
            try {
              // Also fix the mbr_mobile to be a string for future lookups
              await updateDoc(memberDoc.ref, { 
                auth_user_id: userId, 
                mbr_mobile: phone, 
                updated_at: new Date().toISOString() 
              });
            } catch (linkErr) {
              console.warn('Could not auto-link auth_user_id:', linkErr);
            }
            return { id: memberDoc.id, ...memberDoc.data(), auth_user_id: userId, mbr_mobile: phone } as Member;
          }
        }
      }
    }

    console.warn('⚠️ No member record found for user:', userId);
    return null;
  } catch (error) {
    console.error('❌ Error fetching member data:', error);
    return null;
  }
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<CompatUser | null>(null);
  const [member, setMember] = useState<Member | null>(null);
  const [session, setSession] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);
  const confirmationResultRef = useRef<ConfirmationResult | null>(null);
  const recaptchaVerifierRef = useRef<RecaptchaVerifier | null>(null);
  const recaptchaWidgetIdRef = useRef<number | null>(null);

  // Cleanup reCAPTCHA on unmount
  useEffect(() => {
    return () => {
      if (recaptchaVerifierRef.current) {
        try {
          recaptchaVerifierRef.current.clear();
        } catch {
          // ignore cleanup errors
        }
        recaptchaVerifierRef.current = null;
      }
    };
  }, []);

  // Convert Firebase User to compat user
  const toCompatUser = (firebaseUser: FirebaseUser): CompatUser => ({
    id: firebaseUser.uid,
    email: firebaseUser.email,
    uid: firebaseUser.uid,
    phoneNumber: firebaseUser.phoneNumber,
    _firebaseUser: firebaseUser,
  });

  // Refresh member data
  const refreshMember = async () => {
    if (user) {
      const memberData = await fetchMemberData(user.id, user.email, user.phoneNumber);
      setMember(memberData);
    }
  };

  // Listen for auth state changes
  useEffect(() => {
    let isMounted = true;

    console.log('🔄 Initializing Firebase auth...');

    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      if (!isMounted) return;

      console.log('🔐 Auth state changed:', firebaseUser ? `User: ${firebaseUser.email || firebaseUser.phoneNumber}` : 'No active session');

      if (firebaseUser) {
        const compatUser = toCompatUser(firebaseUser);
        setUser(compatUser);

        try {
          const token = await firebaseUser.getIdToken();
          setSession({ access_token: token, user: compatUser });
        } catch {
          setSession({ access_token: null, user: compatUser });
        }

        const memberData = await fetchMemberData(firebaseUser.uid, firebaseUser.email, firebaseUser.phoneNumber);
        if (isMounted) {
          setMember(memberData);
        }
      } else {
        setUser(null);
        setMember(null);
        setSession(null);
      }

      if (isMounted) {
        setLoading(false);
      }
    });

    return () => {
      isMounted = false;
      unsubscribe();
    };
  }, []);

  // Email sign in
  const signIn = async (email: string, password: string) => {
    // Normalize email at the top so it's available in both try and catch
    const normalizedEmail = email.trim().toLowerCase();

    try {
      console.log('🔐 Attempting sign in for:', normalizedEmail);

      // ─── STEP 1: ALWAYS try Firebase Auth sign-in FIRST ───
      // This is the source of truth. If Firebase Auth accepts the credentials,
      // the user IS valid. We self-heal Firestore afterwards.
      const userCredential = await signInWithEmailAndPassword(auth, normalizedEmail, password);
      console.log('✅ Firebase Auth sign in successful for:', normalizedEmail, '| UID:', userCredential.user.uid);

      // ─── STEP 2: Self-heal — fetch member data and auto-link UID ───
      // fetchMemberData searches by auth_user_id, then email, then phone,
      // and auto-links the real Firebase UID to the Firestore record.
      try {
        const memberData = await fetchMemberData(userCredential.user.uid, normalizedEmail, null);
        setMember(memberData);
        if (memberData) {
          console.log('✅ Member linked:', memberData.mbr_code, '| auth_user_id synced to:', userCredential.user.uid);
        } else if (normalizedEmail !== 'admin@dpcg.club') {
          // Only warn for non-admin users — admin intentionally has no member record
          console.warn('⚠️ Firebase Auth login succeeded but no member record found in Firestore for:', normalizedEmail);
        }
      } catch (memberErr) {
        console.warn('⚠️ Could not fetch member data after sign in:', memberErr);
      }

      return { error: null };
    } catch (error: any) {
      console.error('❌ Firebase Auth sign in failed:', error.code, error.message);

      // ─── STEP 3: Firebase Auth failed — now check Firestore for context ───
      // We do the Firestore lookup AFTER failure (not before) to give precise errors.
      let memberRecord: any = null;
      const isAdminEmail = normalizedEmail === 'admin@dpcg.club';

      if (!isAdminEmail) {
        try {
          const membersRef = collection(db, 'members');
          const emailQuery = query(membersRef, where('mbr_email', '==', normalizedEmail));
          const emailSnap = await getDocs(emailQuery);

          if (!emailSnap.empty) {
            memberRecord = { id: emailSnap.docs[0].id, ...emailSnap.docs[0].data() };
          } else {
            // Try original case
            const emailQuery2 = query(membersRef, where('mbr_email', '==', email.trim()));
            const emailSnap2 = await getDocs(emailQuery2);
            if (!emailSnap2.empty) {
              memberRecord = { id: emailSnap2.docs[0].id, ...emailSnap2.docs[0].data() };
            }
          }
        } catch (firestoreErr) {
          console.warn('⚠️ Firestore lookup for error context failed:', firestoreErr);
        }
      }

      // ─── STEP 4: Build a helpful error message ───
      let message = error.message || 'Sign in failed';

      if (error.code === 'auth/invalid-credential' || error.code === 'auth/wrong-password') {
        if (memberRecord) {
          const hasAuthId = !!memberRecord.auth_user_id;
          const isStaleUUID = hasAuthId && /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/.test(memberRecord.auth_user_id);
          const acctStatus = (memberRecord.account_status || '').toLowerCase();

          if (!hasAuthId || isStaleUUID) {
            // Member exists in Firestore but has no real Firebase Auth account
            message = `Member ${memberRecord.mbr_code} (${memberRecord.mbr_firstname || memberRecord.mbr_first_name || ''} ${memberRecord.mbr_lastname || memberRecord.mbr_last_name || ''}) found in records, but a Firebase login account may not exist yet. Please ask the administrator to create your account from Admin Panel → Account Setup, or try your default password: DPCG@${memberRecord.mbr_code}`;
          } else if (acctStatus === 'active') {
            message = 'Incorrect password. Your default password is DPCG@ followed by your member code (e.g., DPCG@OM001). If your password was reset, check your email for a reset link.';
          } else {
            message = `Member ${memberRecord.mbr_code} found but login failed. The account may need to be set up. Please contact the administrator.`;
          }
        } else if (!isAdminEmail) {
          message = `No member found with email "${normalizedEmail}". Please check your email address or contact the DPCG office.`;
        } else {
          message = 'Incorrect email or password. Please check your credentials and try again.';
        }
      } else if (error.code === 'auth/user-not-found') {
        if (memberRecord) {
          message = `Member ${memberRecord.mbr_code} found in records, but no Firebase login account exists. Please ask the administrator to create your account from Admin Panel → Account Setup.`;
        } else {
          message = 'No login account found for this email. Please contact the administrator.';
        }
      } else if (error.code === 'auth/too-many-requests') {
        message = 'Too many failed attempts. Your account is temporarily locked. Please wait a few minutes and try again.';
      } else if (error.code === 'auth/network-request-failed') {
        message = 'Network error. Please check your internet connection and try again.';
      } else if (error.code === 'auth/invalid-email') {
        message = 'Invalid email address format. Please check and try again.';
      } else if (error.code === 'auth/user-disabled') {
        message = 'This account has been disabled. Please contact the administrator.';
      }

      return { error: { message, code: error.code } };
    }
  };

  // Sign in with member code
  const signInWithMemberCode = async (memberCode: string, password: string) => {
    const code = memberCode.trim().toUpperCase();
    const syntheticEmail = memberCodeToEmail(code);

    try {
      console.log('🔐 Member code sign in for:', code, '→', syntheticEmail);

      // Go straight to Firebase Auth — do NOT query Firestore before auth,
      // because Firestore rules require isSignedIn() → permission-denied otherwise.
      const userCredential = await signInWithEmailAndPassword(auth, syntheticEmail, password);
      console.log('✅ Member code sign in successful:', code, '| UID:', userCredential.user.uid);

      // Now authenticated → fetch member data (Firestore allows isSignedIn() reads)
      try {
        const memberData = await fetchMemberData(userCredential.user.uid, syntheticEmail, null);
        setMember(memberData);
        if (memberData) {
          console.log('✅ Member linked:', memberData.mbr_code);
        } else {
          console.warn('⚠️ Logged in as', code, 'but Firestore member record not found — run Step 1 & 2 in Onboarding Hub');
        }
      } catch (memberErr) {
        console.warn('⚠️ Could not fetch member data after member code sign in:', memberErr);
      }

      return { error: null };
    } catch (error: any) {
      console.error('❌ Member code sign in failed:', error.code, error.message);

      let message = error.message || 'Sign in failed';

      if (error.code === 'auth/invalid-credential' || error.code === 'auth/user-not-found') {
        message = `Login account for member ${code} has not been created yet. Ask the administrator to run Step 2 (Create Firebase Auth Accounts) in the Admin Panel → Member Onboarding Hub.`;
      } else if (error.code === 'auth/wrong-password') {
        message = `Wrong password for ${code}. Default password is DPCG@${code}. If changed, use the reset option or contact the administrator.`;
      } else if (error.code === 'auth/invalid-email') {
        message = `Member code "${code}" is not valid. Please check and try again.`;
      } else if (error.code === 'auth/too-many-requests') {
        message = 'Too many login attempts. Please wait a few minutes and try again.';
      } else if (error.code === 'auth/network-request-failed') {
        message = 'Network error. Please check your internet connection and try again.';
      }

      return { error: { message, code: error.code } };
    }
  };

  // Phone sign in - Step 1: Send OTP
  const signInWithPhone = async (phoneNumber: string, recaptchaContainerId: string) => {
    try {
      console.log('📱 Attempting phone sign in for:', phoneNumber);

      // Clean up existing reCAPTCHA
      if (recaptchaVerifierRef.current) {
        try {
          recaptchaVerifierRef.current.clear();
        } catch {
          // ignore
        }
        recaptchaVerifierRef.current = null;
      }

      // Clear the container to prevent duplicate widgets
      const container = document.getElementById(recaptchaContainerId);
      if (container) {
        container.innerHTML = '';
      }

      // Create new reCAPTCHA verifier
      const verifier = new RecaptchaVerifier(auth, recaptchaContainerId, {
        size: 'invisible',
        callback: () => {
          console.log('✅ reCAPTCHA verified');
        },
        'expired-callback': () => {
          console.warn('⚠️ reCAPTCHA expired');
        },
      });

      recaptchaVerifierRef.current = verifier;

      // Render the reCAPTCHA widget first
      try {
        const widgetId = await verifier.render();
        recaptchaWidgetIdRef.current = widgetId;
        console.log('✅ reCAPTCHA widget rendered, id:', widgetId);
      } catch (renderErr: any) {
        console.error('❌ reCAPTCHA render error:', renderErr);
        return { error: { message: 'Could not initialize security verification. Please refresh the page and try again.' } };
      }

      const confirmationResult = await signInWithPhoneNumber(auth, phoneNumber, verifier as ApplicationVerifier);
      confirmationResultRef.current = confirmationResult;
      console.log('✅ OTP sent successfully to:', phoneNumber);

      return { error: null };
    } catch (error: any) {
      console.error('❌ Phone sign in error:', error);
      console.error('   Error code:', error.code);
      console.error('   Error message:', error.message);

      let message = error.message || 'Failed to send OTP';

      if (error.code === 'auth/invalid-phone-number') {
        message = 'Invalid phone number format. Please enter a valid 10-digit number.';
      } else if (error.code === 'auth/too-many-requests') {
        message = 'Too many OTP requests. Please wait a few minutes before trying again.';
      } else if (error.code === 'auth/captcha-check-failed') {
        message = 'Security verification failed. Please refresh the page and try again.';
      } else if (error.code === 'auth/quota-exceeded') {
        message = 'SMS quota exceeded. Please try again later or use email login.';
      } else if (error.code === 'auth/operation-not-allowed') {
        message = 'Phone authentication is not enabled. Please contact the administrator to enable it in Firebase Console → Authentication → Sign-in method → Phone.';
      } else if (error.code === 'auth/missing-phone-number') {
        message = 'Please enter a valid phone number.';
      } else if (error.code === 'auth/internal-error') {
        message = 'Phone authentication may not be enabled. Please ask the administrator to enable it in Firebase Console → Authentication → Sign-in method → Phone.';
      }

      return { error: { message } };
    }
  };

  // Phone sign in - Step 2: Verify OTP
  const verifyOtp = async (otp: string) => {
    try {
      if (!confirmationResultRef.current) {
        return { error: { message: 'No OTP was sent. Please request a new OTP.' } };
      }

      console.log('🔐 Verifying OTP...');
      const userCredential = await confirmationResultRef.current.confirm(otp);
      console.log('✅ OTP verified, user signed in:', userCredential.user.phoneNumber);

      // Fetch member data by phone number
      try {
        const memberData = await fetchMemberData(
          userCredential.user.uid,
          userCredential.user.email,
          userCredential.user.phoneNumber
        );
        setMember(memberData);

        if (!memberData) {
          console.warn('⚠️ No member record found for this phone number. The user can still access the app but some features may be limited.');
        }
      } catch (memberErr) {
        console.warn('⚠️ Could not fetch member data after phone sign in:', memberErr);
      }

      confirmationResultRef.current = null;
      return { error: null };
    } catch (error: any) {
      console.error('❌ OTP verification error:', error);

      let message = error.message || 'OTP verification failed';

      if (error.code === 'auth/invalid-verification-code') {
        message = 'Invalid OTP. Please check and try again.';
      } else if (error.code === 'auth/code-expired') {
        message = 'OTP has expired. Please request a new one.';
      }

      return { error: { message } };
    }
  };

  const signOut = async () => {
    try {
      console.log('🚪 Signing out...');
      await firebaseSignOut(auth);
      setUser(null);
      setMember(null);
      setSession(null);
      confirmationResultRef.current = null;
      console.log('✅ Signed out successfully');
    } catch (error) {
      console.error('❌ Sign out error:', error);
    }
  };

  // Check if user is admin - by role OR by admin email
  const isAdmin = member?.role === 'admin' || user?.email === 'admin@dpcg.club';

  // Debug logging
  useEffect(() => {
    if (user && user.email === 'admin@dpcg.club') {
      console.log('🔐 Admin user detected:', {
        email: user.email,
        isAdmin,
        hasMemberRecord: !!member,
        memberRole: member?.role,
      });
    }
  }, [user, member, isAdmin]);

  const value: AuthContextType = {
    user,
    member,
    session,
    loading,
    signIn,
    signInWithMemberCode,
    signInWithPhone,
    verifyOtp,
    signOut,
    isAdmin,
    refreshMember,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  return context;
}

export { AuthContext };