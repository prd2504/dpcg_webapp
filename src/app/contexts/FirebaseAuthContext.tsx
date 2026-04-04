import React, { createContext, useContext, useState, useEffect } from 'react';
import {
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut as firebaseSignOut,
  onAuthStateChanged,
  User as FirebaseUser,
  updateProfile,
} from 'firebase/auth';
import { 
  doc, 
  getDoc, 
  setDoc, 
  collection,
  query,
  where,
  getDocs,
} from 'firebase/firestore';
import { auth, db } from '../../../utils/firebase/config';

export interface Member {
  id: string;
  mbr_code: string;
  mbr_email: string;
  mbr_first_name: string;
  mbr_last_name: string;
  mbr_full_name?: string;
  mbr_mobile?: string;
  role?: 'admin' | 'member';
  account_status?: 'active' | 'inactive' | 'suspended';
  auth_user_id?: string;
  membership_type?: string;
  membership_start_date?: string;
  membership_end_date?: string;
  address?: string;
  city?: string;
  state?: string;
  pincode?: string;
  created_at?: string;
  updated_at?: string;
}

interface AuthContextType {
  user: FirebaseUser | null;
  member: Member | null;
  loading: boolean;
  isAdmin: boolean;
  signIn: (email: string, password: string) => Promise<{ error: any }>;
  signUp: (email: string, password: string, userData?: any) => Promise<{ error: any }>;
  signOut: () => Promise<void>;
  refreshMember: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function FirebaseAuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<FirebaseUser | null>(null);
  const [member, setMember] = useState<Member | null>(null);
  const [loading, setLoading] = useState(true);

  // Fetch member data from Firestore
  const fetchMemberData = async (userId: string, userEmail?: string | null): Promise<Member | null> => {
    try {
      // Skip member data fetch for admin - they don't need a member record
      if (userEmail === 'admin@dpcg.club') {
        console.log('✅ Admin user logged in (no member record needed)');
        return null;
      }

      console.log('📊 Fetching member data for user:', userId);

      // First try to get by auth_user_id from members collection
      const membersRef = collection(db, 'members');
      const q = query(membersRef, where('auth_user_id', '==', userId));
      const querySnapshot = await getDocs(q);

      if (!querySnapshot.empty) {
        const memberDoc = querySnapshot.docs[0];
        const memberData = { id: memberDoc.id, ...memberDoc.data() } as Member;
        console.log('✅ Member data fetched successfully');
        return memberData;
      }

      // No member record found for non-admin users
      // This is expected during initial setup before data import
      return null;
    } catch (error) {
      console.error('❌ Error fetching member data:', error);
      return null;
    }
  };

  // Refresh member data
  const refreshMember = async () => {
    if (user) {
      const memberData = await fetchMemberData(user.uid, user.email);
      setMember(memberData);
    }
  };

  // Check active session on mount
  useEffect(() => {
    console.log('🔄 Initializing Firebase auth...');

    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      console.log('🔐 Auth state changed:', firebaseUser ? 'User logged in' : 'No active session');
      
      setUser(firebaseUser);

      if (firebaseUser) {
        const memberData = await fetchMemberData(firebaseUser.uid, firebaseUser.email);
        setMember(memberData);
      } else {
        setMember(null);
      }

      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const signIn = async (email: string, password: string) => {
    try {
      // Normalize email - trim whitespace, lowercase
      const normalizedEmail = email.trim().toLowerCase();
      console.log('🔐 Attempting sign in for:', normalizedEmail);

      // Pre-check: Query Firestore for member status before hitting Firebase Auth
      const isAdminEmail = normalizedEmail === 'admin@dpcg.club';
      if (!isAdminEmail) {
        try {
          const membersRef = collection(db, 'members');
          const emailQuery = query(membersRef, where('mbr_email', '==', normalizedEmail));
          const emailSnap = await getDocs(emailQuery);

          if (emailSnap.empty) {
            // Try original casing
            const emailQuery2 = query(membersRef, where('mbr_email', '==', email.trim()));
            const emailSnap2 = await getDocs(emailQuery2);
            if (emailSnap2.empty) {
              return {
                error: {
                  message: `No member found with email "${normalizedEmail}". Please check your email address.`,
                  code: 'member-not-found',
                },
              };
            }
            const mr = { id: emailSnap2.docs[0].id, ...emailSnap2.docs[0].data() } as any;
            if (!mr.auth_user_id) {
              return {
                error: {
                  message: `Member ${mr.mbr_code || ''} found but login account not yet created. Contact the administrator.`,
                  code: 'account-not-created',
                },
              };
            }
          } else {
            const mr = { id: emailSnap.docs[0].id, ...emailSnap.docs[0].data() } as any;
            if (!mr.auth_user_id) {
              return {
                error: {
                  message: `Member ${mr.mbr_code || ''} found but login account not yet created. Contact the administrator.`,
                  code: 'account-not-created',
                },
              };
            }
          }
        } catch (firestoreErr) {
          console.warn('⚠️ Firestore pre-check failed:', firestoreErr);
        }
      }

      const userCredential = await signInWithEmailAndPassword(auth, normalizedEmail, password);
      console.log('✅ Sign in successful for:', normalizedEmail);

      // Fetch member data after successful sign in
      if (userCredential.user) {
        try {
          const memberData = await fetchMemberData(userCredential.user.uid, userCredential.user.email);
          setMember(memberData);
        } catch (memberErr) {
          console.warn('⚠️ Could not fetch member data after sign in:', memberErr);
        }
      }

      return { error: null };
    } catch (error: any) {
      console.error('❌ Sign in error:', error);
      console.error('   Error code:', error.code);

      let message = error.message || 'Sign in failed';

      if (error.code === 'auth/invalid-credential' || error.code === 'auth/wrong-password') {
        message = 'Incorrect password. Your default password is DPCG@ followed by your member code (e.g., DPCG@OM001). Use "Forgot password?" to reset it.';
      } else if (error.code === 'auth/user-not-found') {
        message = 'No login account found for this email. Please contact the administrator.';
      } else if (error.code === 'auth/too-many-requests') {
        message = 'Too many login attempts. Please try again after a few minutes.';
      } else if (error.code === 'auth/network-request-failed') {
        message = 'Network error. Please check your internet connection.';
      } else if (error.code === 'auth/invalid-email') {
        message = 'Invalid email address format.';
      } else if (error.code === 'auth/user-disabled') {
        message = 'This account has been disabled. Please contact the administrator.';
      }

      return { error: { message, code: error.code } };
    }
  };

  const signUp = async (email: string, password: string, userData?: any) => {
    try {
      console.log('📝 Creating new user:', email);

      const userCredential = await createUserWithEmailAndPassword(auth, email, password);
      const user = userCredential.user;

      // Update user profile if name provided
      if (userData?.name) {
        await updateProfile(user, {
          displayName: userData.name,
        });
      }

      console.log('✅ User created successfully:', email);
      return { error: null };
    } catch (error: any) {
      console.error('❌ Sign up error:', error);
      
      // Handle "email already in use" error
      if (error.code === 'auth/email-already-in-use') {
        return { error: { message: 'This email is already registered. You can log in instead.' } };
      }
      
      return { error: { message: error.message || 'Sign up failed' } };
    }
  };

  const signOut = async () => {
    try {
      console.log('🚪 Signing out...');
      await firebaseSignOut(auth);
      setUser(null);
      setMember(null);
      console.log('✅ Signed out successfully');
    } catch (error) {
      console.error('❌ Sign out error:', error);
      throw error;
    }
  };

  // Check if user is admin - either by role in members table OR by special admin email
  const isAdmin = member?.role === 'admin' || user?.email === 'admin@dpcg.club';

  const value: AuthContextType = {
    user,
    member,
    loading,
    isAdmin,
    signIn,
    signUp,
    signOut,
    refreshMember,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useFirebaseAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useFirebaseAuth must be used within a FirebaseAuthProvider');
  }
  return context;
}