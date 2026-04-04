/**
 * Supabase Client - Now backed by Firebase/Firestore
 * 
 * This file re-exports the Firebase compatibility layer as 'supabase'
 * so all existing imports continue to work without changes.
 * 
 * Migration: Supabase -> Firebase (Jio ISP blocks Supabase in India)
 */

import firebaseClient from '../firebase/firestore';

// Export the Firebase-backed client as 'supabase' for backward compatibility
export const supabase = firebaseClient;
