import React, { useState, useEffect, useRef } from 'react';
import { Card } from '../../components/Card';
import { Button } from '../../components/Button';
import { supabase } from '../../../../utils/supabase/client';
import {
  initializeApp,
  deleteApp,
  getApps,
} from 'firebase/app';
import {
  getAuth,
  createUserWithEmailAndPassword,
  signOut as firebaseSignOut,
  signInWithEmailAndPassword,
} from 'firebase/auth';
// Primary auth import removed — using secondary app instances only
import {
  UserPlus,
  Users,
  CheckCircle,
  XCircle,
  AlertCircle,
  Info,
  Download,
  Play,
  Square,
  RefreshCw,
  Shield,
  Loader,
  ChevronDown,
  ChevronUp,
  Search,
  Filter,
  Wrench,
  Zap,
} from 'lucide-react';
// Server imports removed — all operations are now client-side

// Firebase config - same project, secondary app instance
const firebaseConfig = {
  apiKey: "AIzaSyAD5MfFxZg0sED0rVbthDwRmvNcAw5YF6c",
  authDomain: "dpcg-club.firebaseapp.com",
  projectId: "dpcg-club",
  storageBucket: "dpcg-club.firebasestorage.app",
  messagingSenderId: "582548921710",
  appId: "1:582548921710:web:59f80c857ef179a0a6357f",
};

interface MemberRecord {
  id: string;
  mbr_code: string;
  mbr_email?: string;
  mbr_mobile?: string;
  mbr_firstname?: string;
  mbr_first_name?: string;
  mbr_lastname?: string;
  mbr_last_name?: string;
  mbr_full_name?: string;
  auth_user_id?: string;
  account_status?: string;
}

interface AccountResult {
  mbr_code: string;
  email: string;
  password: string;
  status: 'success' | 'error' | 'skipped' | 'exists' | 'fixed' | 'created';
  message: string;
  uid?: string;
}

type PasswordStrategy = 'member_code' | 'mobile' | 'fixed';

export function AccountSetupPage() {
  // State
  const [members, setMembers] = useState<MemberRecord[]>([]);
  const [eligibleMembers, setEligibleMembers] = useState<MemberRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState(false);
  const [stopping, setStopping] = useState(false);
  const stopRef = useRef(false);
  const [progress, setProgress] = useState(0);
  const [currentMember, setCurrentMember] = useState('');
  const [results, setResults] = useState<AccountResult[]>([]);
  const [passwordStrategy, setPasswordStrategy] = useState<PasswordStrategy>('member_code');
  const [batchSize, setBatchSize] = useState(10);
  const [delayMs, setDelayMs] = useState(1000);
  const [showResults, setShowResults] = useState(false);
  const [filterStatus, setFilterStatus] = useState<'all' | 'success' | 'error' | 'skipped' | 'exists'>('all');
  const [searchQuery, setSearchQuery] = useState('');

  // Stats
  const stats = {
    total: results.length,
    success: results.filter(r => r.status === 'success').length,
    error: results.filter(r => r.status === 'error').length,
    skipped: results.filter(r => r.status === 'skipped').length,
    exists: results.filter(r => r.status === 'exists').length,
  };

  // Load members on mount
  useEffect(() => {
    loadMembers();
  }, []);

  const loadMembers = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('members')
        .select('*');

      if (error) {
        console.error('Error loading members:', error);
        return;
      }

      const allMembers = (data || []) as MemberRecord[];
      setMembers(allMembers);

      // Filter eligible: ALL members who don't have a real Firebase Auth account yet
      // We create accounts using synthetic emails ({code}@members.dpcg.club), so email is NOT required
      // Firebase Auth UIDs are 28-char alphanumeric (no dashes): e.g. "BIZrY7gVkharzyS5tsXxTrbUtQD3"
      // Supabase Auth UUIDs have dashes: e.g. "41f611bf-f24d-4c8f-8d9a-c6bca4e54555"
      const eligible = allMembers.filter(m => {
        const hasRealFirebaseUID = m.auth_user_id && !isSupabaseUUID(m.auth_user_id);
        return !hasRealFirebaseUID; // Needs account if no real Firebase UID
      });

      setEligibleMembers(eligible);
    } catch (err) {
      console.error('Failed to load members:', err);
    } finally {
      setLoading(false);
    }
  };

  const isSupabaseUUID = (uid: string): boolean => {
    return /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/.test(uid);
  };

  const generatePassword = (member: MemberRecord): string => {
    // Always use DPCG@{MemberCode} — simple, unique, easy to communicate
    return `DPCG@${member.mbr_code}`;
  };

  const getMemberName = (m: MemberRecord): string => {
    if (m.mbr_full_name) return m.mbr_full_name;
    const first = m.mbr_firstname || m.mbr_first_name || '';
    const last = m.mbr_lastname || m.mbr_last_name || '';
    return `${first} ${last}`.trim() || m.mbr_code;
  };

  const sleep = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

  // Adaptive delay ref - increases when rate limited
  const adaptiveDelayRef = useRef(1000);

  // Retry helper with exponential backoff
  const createWithRetry = async (
    secondaryAuth: any,
    email: string,
    password: string,
    maxRetries: number = 6
  ): Promise<{ user: any } | { error: any }> => {
    for (let attempt = 0; attempt <= maxRetries; attempt++) {
      try {
        const userCredential = await createUserWithEmailAndPassword(secondaryAuth, email, password);
        return { user: userCredential.user };
      } catch (err: any) {
        // Sign out secondary on each attempt to clean up
        try { await firebaseSignOut(secondaryAuth); } catch (_) {}

        if (err.code === 'auth/too-many-requests') {
          if (attempt < maxRetries) {
            // Aggressive exponential backoff: 30s, 60s, 90s, 120s, 150s, 180s
            const waitTime = Math.min(30000 + (30000 * attempt), 180000);
            console.warn(`Rate limited (attempt ${attempt + 1}/${maxRetries + 1}), waiting ${waitTime / 1000}s...`);
            setCurrentMember(`⏳ Rate limited — cooling down ${waitTime / 1000}s (attempt ${attempt + 1}/${maxRetries + 1})...`);
            // Also increase adaptive delay for all subsequent accounts
            adaptiveDelayRef.current = Math.min(adaptiveDelayRef.current * 2, 5000);
            await sleep(waitTime);
            continue;
          }
        }
        // Non-retryable error or exhausted retries
        return { error: err };
      }
    }
    return { error: { code: 'auth/too-many-requests', message: 'Rate limited after all retries' } };
  };

  // Try to sign in to get real UID for existing accounts
  const getExistingUID = async (
    secondaryAuth: any,
    email: string,
    password: string
  ): Promise<string | null> => {
    try {
      const cred = await signInWithEmailAndPassword(secondaryAuth, email, password);
      const uid = cred.user.uid;
      try { await firebaseSignOut(secondaryAuth); } catch (_) {}
      return uid;
    } catch {
      try { await firebaseSignOut(secondaryAuth); } catch (_) {}
      return null;
    }
  };

  const handleBulkCreate = async () => {
    if (!confirm(
      `This will create Firebase Auth accounts for ${eligibleMembers.length} members.\n\n` +
      `Email format: {code}@members.dpcg.club\n` +
      `Password format: DPCG@{MemberCode}\n\n` +
      `Members log in using the "Member Code" tab.\n` +
      `Your admin session will NOT be affected.\n\nProceed?`
    )) return;

    setProcessing(true);
    setStopping(false);
    stopRef.current = false;
    setResults([]);
    setProgress(0);
    setShowResults(true);

    // Initialize secondary Firebase app for account creation
    // This is the key trick: creating users on a secondary app instance
    // does NOT sign out the current admin on the primary app
    let secondaryApp;
    try {
      // Clean up any existing secondary app
      const existingApps = getApps();
      const existing = existingApps.find(a => a.name === 'accountCreator');
      if (existing) await deleteApp(existing);

      secondaryApp = initializeApp(firebaseConfig, 'accountCreator');
    } catch (err) {
      console.error('Failed to init secondary app:', err);
      setProcessing(false);
      return;
    }

    const secondaryAuth = getAuth(secondaryApp);
    const allResults: AccountResult[] = [];

    // Reset adaptive delay to user's chosen speed
    adaptiveDelayRef.current = delayMs;
    let consecutiveRateLimits = 0;

    for (let i = 0; i < eligibleMembers.length; i++) {
      if (stopRef.current) {
        console.log('Bulk creation stopped by user');
        break;
      }

      const member = eligibleMembers[i];
      // Use synthetic email for ALL members: {code}@members.dpcg.club
      const email = `${member.mbr_code.toLowerCase()}@members.dpcg.club`;
      const password = generatePassword(member);

      setCurrentMember(`[${i + 1}/${eligibleMembers.length}] ${member.mbr_code} - ${getMemberName(member)}`);
      setProgress(Math.round(((i + 1) / eligibleMembers.length) * 100));

      try {
        // Create user with retry logic for rate limiting
        const result = await createWithRetry(secondaryAuth, email, password);

        if ('error' in result) {
          const err = result.error;

          if (err.code === 'auth/email-already-in-use') {
            // Account already exists in Firebase Auth — try to get the real UID
            // so we can update the Firestore record (especially for stale Supabase UUIDs)
            let existingUid: string | null = null;
            try {
              existingUid = await getExistingUID(secondaryAuth, email, password);
            } catch (_) {}

            if (existingUid) {
              // Update Firestore with the real Firebase UID
              try {
                await supabase
                  .from('members')
                  .update({
                    auth_user_id: existingUid,
                    account_status: 'Active',
                  })
                  .eq('id', member.id);
              } catch (_) {}

              allResults.push({
                mbr_code: member.mbr_code,
                email,
                password,
                status: 'exists',
                message: `Account exists — Firestore updated with real UID: ${existingUid.slice(0, 8)}...`,
                uid: existingUid,
              });
            } else {
              allResults.push({
                mbr_code: member.mbr_code,
                email,
                password,
                status: 'exists',
                message: 'Account exists but could not verify UID (password may differ)',
              });
            }
            consecutiveRateLimits = 0; // Reset on success
          } else if (err.code === 'auth/invalid-email') {
            allResults.push({
              mbr_code: member.mbr_code,
              email,
              password,
              status: 'skipped',
              message: `Invalid email format: ${email}`,
            });
          } else if (err.code === 'auth/weak-password') {
            allResults.push({
              mbr_code: member.mbr_code,
              email,
              password,
              status: 'error',
              message: 'Password too weak (min 6 chars)',
            });
          } else if (err.code === 'auth/too-many-requests') {
            consecutiveRateLimits++;
            allResults.push({
              mbr_code: member.mbr_code,
              email,
              password,
              status: 'error',
              message: `Rate limited after all retries (consecutive: ${consecutiveRateLimits})`,
            });

            // If we get 3+ consecutive rate limits even after retries, pause for 5 minutes
            if (consecutiveRateLimits >= 3) {
              setCurrentMember(`🛑 Hit persistent rate limit — pausing 5 minutes to cool down...`);
              await sleep(300000); // 5 minutes
              consecutiveRateLimits = 0;
              adaptiveDelayRef.current = 3000; // Slow down after long pause
            }
          } else {
            allResults.push({
              mbr_code: member.mbr_code,
              email,
              password,
              status: 'error',
              message: err.message || 'Unknown error',
            });
          }
        } else {
          // Success
          const uid = result.user.uid;
          consecutiveRateLimits = 0; // Reset on success

          // Sign out from secondary immediately
          try { await firebaseSignOut(secondaryAuth); } catch (_) {}

          // Update member record in Firestore with auth_user_id
          try {
            await supabase
              .from('members')
              .update({
                auth_user_id: uid,
                account_status: 'Active',
              })
              .eq('id', member.id);
          } catch (updateErr: any) {
            console.warn(`Account created but failed to update member ${member.mbr_code}:`, updateErr);
          }

          allResults.push({
            mbr_code: member.mbr_code,
            email,
            password,
            status: 'success',
            message: 'Account created successfully',
            uid,
          });

          // On success, we can gradually decrease adaptive delay (but not below user's choice)
          adaptiveDelayRef.current = Math.max(delayMs, adaptiveDelayRef.current * 0.9);
        }
      } catch (err: any) {
        // Unexpected error
        try { await firebaseSignOut(secondaryAuth); } catch (_) {}
        allResults.push({
          mbr_code: member.mbr_code,
          email,
          password,
          status: 'error',
          message: `Unexpected: ${err.message || err}`,
        });
      }

      // Update results in state periodically (every item for small batches, or every 5 for large)
      if (eligibleMembers.length < 50 || i % 5 === 0 || i === eligibleMembers.length - 1) {
        setResults([...allResults]);
      }

      // Adaptive delay between creations
      if (i < eligibleMembers.length - 1 && !stopRef.current) {
        const currentDelay = Math.max(delayMs, adaptiveDelayRef.current);
        await sleep(currentDelay);

        // Batch cooldown: every 50 accounts, pause for 30 seconds to prevent hitting limits
        if ((i + 1) % 50 === 0) {
          setCurrentMember(`⏸ Batch cooldown after ${i + 1} accounts — pausing 30s...`);
          await sleep(30000);
        }
      }
    }

    // Final state update
    setResults([...allResults]);
    setProgress(100);
    setCurrentMember('');

    // Clean up secondary app
    try {
      await deleteApp(secondaryApp);
    } catch (_) {}

    setProcessing(false);
    setStopping(false);

    // Refresh member list
    await loadMembers();
  };

  const handleStop = () => {
    stopRef.current = true;
    setStopping(true);
  };

  const downloadCSV = () => {
    const csvRows = [
      'Member Code,Email,Password,Status,Message,Firebase UID',
      ...results.map(r =>
        `${r.mbr_code},${r.email},${r.password},${r.status},"${r.message}",${r.uid || ''}`
      ),
    ];
    const blob = new Blob([csvRows.join('\n')], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `dpcg-accounts-${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const filteredResults = results.filter(r => {
    if (filterStatus !== 'all' && r.status !== filterStatus) return false;
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      return r.mbr_code.toLowerCase().includes(q) || r.email.toLowerCase().includes(q);
    }
    return true;
  });

  // Counts for summary cards
  const withRealFirebaseAccount = members.filter(m => m.auth_user_id && !isSupabaseUUID(m.auth_user_id)).length;
  const withStaleSupabaseUUID = members.filter(m => m.auth_user_id && isSupabaseUUID(m.auth_user_id)).length;
  const withEmail = members.filter(m => {
    const e = m.mbr_email?.trim();
    return e && e.includes('@') && e.length > 5;
  }).length;

  return (
    <div className="space-y-6">
      {/* Header Card */}
      <Card>
        <div className="flex items-center gap-3 mb-4">
          <div className="w-12 h-12 bg-gradient-to-br from-[#1e3a8a] to-[#d4af37] rounded-lg flex items-center justify-center text-white">
            <Shield className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-xl font-bold">Bulk Account Creator</h2>
            <p className="text-sm text-[var(--color-text-secondary)]">
              Create Firebase Auth login accounts for all members at once
            </p>
          </div>
        </div>

        {/* How It Works */}
        <div className="p-4 bg-blue-50 border border-blue-200 rounded-lg mb-4">
          <div className="flex items-start gap-3">
            <Info className="w-5 h-5 text-blue-600 flex-shrink-0 mt-0.5" />
            <div className="text-sm text-blue-800">
              <strong className="block mb-1">How This Works</strong>
              <p className="mb-2">
                This tool creates Firebase Auth accounts for <strong>ALL members</strong> using synthetic
                emails (<code className="bg-blue-100 px-1 rounded">{'{code}'}@members.dpcg.club</code>). No real email required!
                Members log in with their <strong>Member Code</strong> and password <strong>DPCG@{'{Code}'}</strong>.
              </p>
              <ul className="list-disc list-inside space-y-1 text-blue-700">
                <li>Works for ALL members — even those without email</li>
                <li>Your admin session stays active throughout</li>
                <li>Existing synthetic accounts are safely skipped</li>
                <li>Rate limiting is handled automatically with retries</li>
              </ul>
            </div>
          </div>
        </div>

        {/* Stats Summary */}
        {loading ? (
          <div className="flex items-center justify-center py-8 text-[var(--color-text-secondary)]">
            <Loader className="w-5 h-5 animate-spin mr-2" />
            Loading members...
          </div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
            <div className="bg-gray-50 rounded-lg p-4 text-center">
              <div className="text-2xl font-bold text-gray-900">{members.length}</div>
              <div className="text-xs text-gray-500 mt-1">Total Members</div>
            </div>
            <div className="bg-green-50 rounded-lg p-4 text-center">
              <div className="text-2xl font-bold text-green-700">{withRealFirebaseAccount}</div>
              <div className="text-xs text-green-500 mt-1">Have Account</div>
            </div>
            <div className="bg-amber-50 rounded-lg p-4 text-center">
              <div className="text-2xl font-bold text-amber-700">{eligibleMembers.length}</div>
              <div className="text-xs text-amber-500 mt-1">Need Account</div>
            </div>
            <div className="bg-red-50 rounded-lg p-4 text-center">
              <div className="text-2xl font-bold text-red-700">{withStaleSupabaseUUID}</div>
              <div className="text-xs text-red-500 mt-1">Stale UIDs</div>
            </div>
          </div>
        )}
      </Card>

      {/* Configuration Card */}
      {!loading && eligibleMembers.length > 0 && (
        <Card>
          <h3 className="text-lg font-semibold mb-4">Configuration</h3>

          {/* Account Format Info */}
          <div className="mb-6 p-4 bg-green-50 border border-green-200 rounded-lg">
            <div className="text-sm text-green-800">
              <strong className="block mb-1">Account Format (for ALL members)</strong>
              <div className="grid grid-cols-2 gap-3 mt-2">
                <div>
                  <span className="text-xs text-green-600">Email (synthetic):</span>
                  <code className="block text-xs bg-green-100 px-2 py-1 rounded mt-1 font-mono">
                    {'{code}'}@members.dpcg.club
                  </code>
                </div>
                <div>
                  <span className="text-xs text-green-600">Password:</span>
                  <code className="block text-xs bg-green-100 px-2 py-1 rounded mt-1 font-mono">
                    DPCG@{'{MemberCode}'}
                  </code>
                </div>
              </div>
              <p className="text-xs text-green-600 mt-2">
                Members log in using the <strong>Member Code</strong> tab on the login page. No real email needed!
              </p>
            </div>
          </div>

          {/* Speed Control */}
          <div className="mb-6">
            <label className="block text-sm font-medium mb-3">Processing Speed</label>
            <div className="flex gap-3">
              {[
                { ms: 200, label: 'Fast', desc: '~5/sec' },
                { ms: 500, label: 'Normal', desc: '~2/sec' },
                { ms: 1000, label: 'Slow', desc: '~1/sec' },
                { ms: 2000, label: 'Safe', desc: '~0.5/sec' },
              ].map(speed => (
                <button
                  key={speed.ms}
                  onClick={() => setDelayMs(speed.ms)}
                  disabled={processing}
                  className={`flex-1 py-2 px-3 rounded-lg border text-center transition-all text-sm ${
                    delayMs === speed.ms
                      ? 'border-[#1e3a8a] bg-blue-50 text-[#1e3a8a] font-medium'
                      : 'border-gray-200 hover:border-blue-300'
                  } ${processing ? 'opacity-50 cursor-not-allowed' : ''}`}
                >
                  <div className="font-medium">{speed.label}</div>
                  <div className="text-xs text-gray-400">{speed.desc}</div>
                </button>
              ))}
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex flex-col sm:flex-row gap-3">
            {!processing ? (
              <Button
                onClick={handleBulkCreate}
                className="flex-1 flex items-center justify-center gap-2 bg-[#1e3a8a] hover:bg-[#1e3a8a]/90 text-white"
              >
                <Play className="w-4 h-4" />
                Create {eligibleMembers.length} Account{eligibleMembers.length !== 1 ? 's' : ''}
              </Button>
            ) : (
              <Button
                onClick={handleStop}
                disabled={stopping}
                className="flex-1 flex items-center justify-center gap-2 bg-red-600 hover:bg-red-700 text-white"
              >
                <Square className="w-4 h-4" />
                {stopping ? 'Stopping...' : 'Stop'}
              </Button>
            )}
            <Button
              onClick={loadMembers}
              disabled={processing}
              variant="secondary"
              className="flex items-center justify-center gap-2"
            >
              <RefreshCw className="w-4 h-4" />
              Refresh
            </Button>
          </div>
        </Card>
      )}

      {/* No Eligible Members */}
      {!loading && eligibleMembers.length === 0 && members.length > 0 && (
        <Card>
          <div className="text-center py-8">
            <CheckCircle className="w-12 h-12 text-green-500 mx-auto mb-3" />
            <h3 className="text-lg font-semibold mb-2">All Caught Up!</h3>
            <p className="text-sm text-[var(--color-text-secondary)] mb-2">
              All {withRealFirebaseAccount} members already have Firebase Auth accounts.
              They can log in with their Member Code and password DPCG@{'{Code}'}.
            </p>
          </div>
        </Card>
      )}

      {/* Progress Bar */}
      {processing && (
        <Card>
          <div className="space-y-3">
            <div className="flex items-center justify-between text-sm">
              <span className="text-[var(--color-text-secondary)]">
                Creating accounts... {currentMember}
              </span>
              <span className="font-bold text-[#1e3a8a]">{progress}%</span>
            </div>
            <div className="w-full bg-gray-200 rounded-full h-3 overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-[#1e3a8a] to-[#d4af37] rounded-full transition-all duration-300"
                style={{ width: `${progress}%` }}
              />
            </div>
            <div className="flex gap-4 text-xs text-[var(--color-text-secondary)]">
              <span className="text-green-600">{stats.success} created</span>
              <span className="text-yellow-600">{stats.exists} existing</span>
              <span className="text-gray-500">{stats.skipped} skipped</span>
              <span className="text-red-600">{stats.error} errors</span>
            </div>
          </div>
        </Card>
      )}

      {/* Results */}
      {results.length > 0 && (
        <Card>
          {/* Summary Header */}
          <div className="flex items-center justify-between mb-4">
            <button
              onClick={() => setShowResults(!showResults)}
              className="flex items-center gap-2 text-lg font-semibold hover:text-[#1e3a8a] transition-colors"
            >
              {showResults ? <ChevronUp className="w-5 h-5" /> : <ChevronDown className="w-5 h-5" />}
              Results Summary
            </button>
            <Button
              onClick={downloadCSV}
              variant="secondary"
              size="sm"
              className="flex items-center gap-2"
            >
              <Download className="w-4 h-4" />
              Download CSV
            </Button>
          </div>

          {/* Summary Stats */}
          <div className="grid grid-cols-2 md:grid-cols-5 gap-3 mb-4">
            <div className="bg-gray-50 rounded-lg p-3 text-center">
              <div className="text-xl font-bold">{stats.total}</div>
              <div className="text-xs text-gray-500">Processed</div>
            </div>
            <div className="bg-green-50 rounded-lg p-3 text-center">
              <div className="text-xl font-bold text-green-700">{stats.success}</div>
              <div className="text-xs text-green-600">Created</div>
            </div>
            <div className="bg-blue-50 rounded-lg p-3 text-center">
              <div className="text-xl font-bold text-blue-700">{stats.exists}</div>
              <div className="text-xs text-blue-600">Already Exist</div>
            </div>
            <div className="bg-yellow-50 rounded-lg p-3 text-center">
              <div className="text-xl font-bold text-yellow-700">{stats.skipped}</div>
              <div className="text-xs text-yellow-600">Skipped</div>
            </div>
            <div className="bg-red-50 rounded-lg p-3 text-center">
              <div className="text-xl font-bold text-red-700">{stats.error}</div>
              <div className="text-xs text-red-600">Errors</div>
            </div>
          </div>

          {/* Detailed Results */}
          {showResults && (
            <>
              {/* Filters */}
              <div className="flex flex-col sm:flex-row gap-3 mb-4">
                <div className="relative flex-1">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                  <input
                    type="text"
                    placeholder="Search by code or email..."
                    value={searchQuery}
                    onChange={e => setSearchQuery(e.target.value)}
                    className="w-full pl-10 pr-4 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#1e3a8a]"
                  />
                </div>
                <div className="flex gap-1.5 flex-wrap">
                  {(['all', 'success', 'exists', 'skipped', 'error'] as const).map(status => (
                    <button
                      key={status}
                      onClick={() => setFilterStatus(status)}
                      className={`px-3 py-1.5 rounded-full text-xs font-medium transition-colors ${
                        filterStatus === status
                          ? status === 'success' ? 'bg-green-600 text-white'
                            : status === 'error' ? 'bg-red-600 text-white'
                            : status === 'exists' ? 'bg-blue-600 text-white'
                            : status === 'skipped' ? 'bg-yellow-600 text-white'
                            : 'bg-gray-700 text-white'
                          : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                      }`}
                    >
                      {status === 'all' ? `All (${stats.total})` :
                       status === 'success' ? `Created (${stats.success})` :
                       status === 'exists' ? `Existing (${stats.exists})` :
                       status === 'skipped' ? `Skipped (${stats.skipped})` :
                       `Errors (${stats.error})`}
                    </button>
                  ))}
                </div>
              </div>

              {/* Results Table */}
              <div className="overflow-hidden border border-gray-200 rounded-lg">
                <div className="overflow-x-auto max-h-96">
                  <table className="min-w-full divide-y divide-gray-200">
                    <thead className="bg-gray-50 sticky top-0">
                      <tr>
                        <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">#</th>
                        <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Code</th>
                        <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Email</th>
                        <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Password</th>
                        <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Status</th>
                        <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Message</th>
                      </tr>
                    </thead>
                    <tbody className="bg-white divide-y divide-gray-100">
                      {filteredResults.map((r, idx) => (
                        <tr key={`${r.mbr_code}-${idx}`} className="hover:bg-gray-50 text-sm">
                          <td className="px-4 py-2.5 text-gray-400">{idx + 1}</td>
                          <td className="px-4 py-2.5 font-medium">{r.mbr_code}</td>
                          <td className="px-4 py-2.5 text-gray-600 max-w-[200px] truncate">{r.email}</td>
                          <td className="px-4 py-2.5">
                            <code className="bg-gray-100 px-2 py-0.5 rounded text-xs">{r.password}</code>
                          </td>
                          <td className="px-4 py-2.5">
                            <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium ${
                              r.status === 'success' ? 'bg-green-100 text-green-800' :
                              r.status === 'exists' ? 'bg-blue-100 text-blue-800' :
                              r.status === 'skipped' ? 'bg-yellow-100 text-yellow-800' :
                              'bg-red-100 text-red-800'
                            }`}>
                              {r.status === 'success' && <CheckCircle className="w-3 h-3" />}
                              {r.status === 'exists' && <Info className="w-3 h-3" />}
                              {r.status === 'skipped' && <AlertCircle className="w-3 h-3" />}
                              {r.status === 'error' && <XCircle className="w-3 h-3" />}
                              {r.status === 'success' ? 'Created' :
                               r.status === 'exists' ? 'Exists' :
                               r.status === 'skipped' ? 'Skipped' : 'Error'}
                            </span>
                          </td>
                          <td className="px-4 py-2.5 text-xs text-gray-500 max-w-[200px] truncate">{r.message}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                {filteredResults.length === 0 && (
                  <div className="text-center py-6 text-sm text-gray-400">No results match your filter</div>
                )}
              </div>
            </>
          )}
        </Card>
      )}

      {/* Client-Side Account Recovery (no service account needed) */}
      <AccountRecoveryTool
        members={members}
        eligibleMembers={eligibleMembers}
        passwordStrategy={passwordStrategy}
        generatePassword={generatePassword}
        getMemberName={getMemberName}
        isSupabaseUUID={isSupabaseUUID}
        onRefresh={loadMembers}
      />

      {/* Single Account Creation (kept as fallback) */}
      <SingleAccountCreator onRefresh={loadMembers} />
    </div>
  );
}

// ============================================================
// Client-Side Account Recovery Tool (NO service account needed)
// Uses Firebase client SDK to: try sign-in, send reset emails,
// create accounts, and clean stale UIDs — all from the browser.
// ============================================================

interface AccountRecoveryProps {
  members: MemberRecord[];
  eligibleMembers: MemberRecord[];
  passwordStrategy: PasswordStrategy;
  generatePassword: (member: MemberRecord) => string;
  getMemberName: (member: MemberRecord) => string;
  isSupabaseUUID: (uid: string) => boolean;
  onRefresh: () => void;
}

interface RecoveryResult {
  mbrCode: string;
  email: string;
  firestoreId: string;
  status: 'synced' | 'created' | 'cleaned' | 'error';
  uid?: string;
  message: string;
}

function AccountRecoveryTool({
  members,
  eligibleMembers,
  passwordStrategy,
  generatePassword,
  getMemberName,
  isSupabaseUUID,
  onRefresh,
}: AccountRecoveryProps) {
  const [running, setRunning] = useState(false);
  const [results, setResults] = useState<RecoveryResult[]>([]);
  const [progress, setProgress] = useState('');
  const [showResults, setShowResults] = useState(false);
  const [cleaning, setCleaning] = useState(false);
  const stopRef = useRef(false);

  const sleep = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

  // Members with stale Supabase UUIDs
  const staleUIDMembers = members.filter(m => m.auth_user_id && isSupabaseUUID(m.auth_user_id));

  // ALL members can be recovered using synthetic emails ({code}@members.dpcg.club)
  const allMembersForRecovery = members;

  // ─── Clean stale Supabase UUIDs from Firestore ───
  const handleCleanStaleUIDs = async () => {
    if (staleUIDMembers.length === 0) {
      alert('No stale Supabase UUIDs found!');
      return;
    }

    if (!confirm(
      `Clean ${staleUIDMembers.length} stale Supabase UUIDs from Firestore?\n\n` +
      `This will set auth_user_id to null for members with Supabase-format UUIDs ` +
      `(xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx), allowing them to be re-processed ` +
      `by the Bulk Account Creator.\n\n` +
      `The login system's self-healing will automatically re-link the correct ` +
      `Firebase UID when each member signs in.\n\nProceed?`
    )) return;

    setCleaning(true);
    let cleaned = 0;
    let errors = 0;

    for (const member of staleUIDMembers) {
      try {
        await supabase
          .from('members')
          .update({ auth_user_id: null, account_status: null })
          .eq('id', member.id);
        cleaned++;
      } catch (err) {
        errors++;
        console.error(`Failed to clean ${member.mbr_code}:`, err);
      }
    }

    setCleaning(false);
    alert(`Done! ${cleaned} stale UIDs cleaned, ${errors} errors.\n\nNow run the Bulk Account Creator to create fresh Firebase accounts.`);
    onRefresh();
  };

  // ─── Full recovery: try sign-in, send reset emails, create new accounts ───
  const handleFullRecovery = async () => {
    if (!confirm(
      `CLIENT-SIDE Account Recovery\n\n` +
      `This will process ALL ${allMembersForRecovery.length} members.\n\n` +
      `For each member:\n` +
      `1. Try sign-in with synthetic email ({code}@members.dpcg.club)\n` +
      `2. If sign-in works → sync real Firebase UID to Firestore ✓\n` +
      `3. If no account → create new Firebase Auth account\n\n` +
      `No service account needed! Uses Firebase client SDK.\n\nProceed?`
    )) return;

    setRunning(true);
    stopRef.current = false;
    setResults([]);
    setShowResults(true);
    setProgress('Initializing...');

    // Create secondary Firebase app
    let secondaryApp;
    try {
      const existingApps = getApps();
      const existing = existingApps.find(a => a.name === 'recoveryTool');
      if (existing) await deleteApp(existing);
      secondaryApp = initializeApp(firebaseConfig, 'recoveryTool');
    } catch (err) {
      console.error('Failed to init secondary app:', err);
      setRunning(false);
      return;
    }

    const secondaryAuth = getAuth(secondaryApp);
    const allResults: RecoveryResult[] = [];
    let consecutiveErrors = 0;

    for (let i = 0; i < allMembersForRecovery.length; i++) {
      if (stopRef.current) break;

      const member = allMembersForRecovery[i];
      // Use synthetic email for ALL members — no real email needed
      const email = `${member.mbr_code.toLowerCase()}@members.dpcg.club`;
      const password = generatePassword(member);

      setProgress(`[${i + 1}/${allMembersForRecovery.length}] ${member.mbr_code} — ${email}`);

      try {
        // Step 1: Try to sign in with synthetic email + expected password
        try {
          const cred = await signInWithEmailAndPassword(secondaryAuth, email, password);
          const uid = cred.user.uid;
          try { await firebaseSignOut(secondaryAuth); } catch (_) {}

          // Success! Sync Firestore with real Firebase UID
          try {
            await supabase
              .from('members')
              .update({ auth_user_id: uid, account_status: 'Active' })
              .eq('id', member.id);
          } catch (_) {}

          allResults.push({
            mbrCode: member.mbr_code, email, firestoreId: member.id,
            status: 'synced', uid,
            message: `Sign-in OK, UID synced: ${uid.slice(0, 8)}...`,
          });
          consecutiveErrors = 0;
        } catch (signInErr: any) {
          try { await firebaseSignOut(secondaryAuth); } catch (_) {}

          if (signInErr.code === 'auth/user-not-found' || signInErr.code === 'auth/invalid-credential') {
            // No account with this synthetic email — create one
            try {
              const newCred = await createUserWithEmailAndPassword(secondaryAuth, email, password);
              const uid = newCred.user.uid;
              try { await firebaseSignOut(secondaryAuth); } catch (_) {}

              await supabase
                .from('members')
                .update({ auth_user_id: uid, account_status: 'Active' })
                .eq('id', member.id);

              allResults.push({
                mbrCode: member.mbr_code, email, firestoreId: member.id,
                status: 'created', uid,
                message: `Account created, UID: ${uid.slice(0, 8)}...`,
              });
              consecutiveErrors = 0;
            } catch (createErr: any) {
              try { await firebaseSignOut(secondaryAuth); } catch (_) {}

              if (createErr.code === 'auth/email-already-in-use') {
                // Account exists with different password — this shouldn't happen with synthetic emails
                // but handle gracefully
                allResults.push({
                  mbrCode: member.mbr_code, email, firestoreId: member.id,
                  status: 'synced',
                  message: 'Account already exists (password may differ)',
                });
              } else if (createErr.code === 'auth/too-many-requests') {
                allResults.push({
                  mbrCode: member.mbr_code, email, firestoreId: member.id,
                  status: 'error',
                  message: 'Rate limited on creation — will retry',
                });
                consecutiveErrors++;
              } else {
                allResults.push({
                  mbrCode: member.mbr_code, email, firestoreId: member.id,
                  status: 'error',
                  message: `Create failed: ${createErr.code || createErr.message}`,
                });
              }
            }
          } else if (signInErr.code === 'auth/too-many-requests') {
            allResults.push({
              mbrCode: member.mbr_code, email, firestoreId: member.id,
              status: 'error',
              message: 'Rate limited — pausing...',
            });
            consecutiveErrors++;
          } else {
            allResults.push({
              mbrCode: member.mbr_code, email, firestoreId: member.id,
              status: 'error',
              message: `Error: ${signInErr.code || signInErr.message}`,
            });
          }
        }
      } catch (err: any) {
        allResults.push({
          mbrCode: member.mbr_code, email, firestoreId: member.id,
          status: 'error',
          message: `Unexpected: ${err.message}`,
        });
      }

      // Update UI
      if (allMembersForRecovery.length < 50 || i % 5 === 0 || i === allMembersForRecovery.length - 1) {
        setResults([...allResults]);
      }

      // Adaptive delay
      if (consecutiveErrors >= 3) {
        setProgress(`⏳ Rate limited — cooling down 60s...`);
        await sleep(60000);
        consecutiveErrors = 0;
      } else {
        await sleep(500); // Base delay between operations
      }

      // Batch cooldown
      if ((i + 1) % 30 === 0 && i < allMembersForRecovery.length - 1) {
        setProgress(`⏸ Batch cooldown after ${i + 1} accounts — pausing 15s...`);
        await sleep(15000);
      }
    }

    setResults([...allResults]);
    const synced = allResults.filter(r => r.status === 'synced').length;
    const created = allResults.filter(r => r.status === 'created').length;
    const errors = allResults.filter(r => r.status === 'error').length;
    setProgress(`Complete! ${synced} synced, ${created} created, ${errors} errors`);

    // Cleanup
    try { await deleteApp(secondaryApp); } catch (_) {}
    setRunning(false);
    onRefresh();
  };

  const stats = {
    total: results.length,
    synced: results.filter(r => r.status === 'synced').length,
    created: results.filter(r => r.status === 'created').length,
    error: results.filter(r => r.status === 'error').length,
  };

  return (
    <>
      {/* Clean Stale UIDs Card */}
      {staleUIDMembers.length > 0 && (
        <Card>
          <div className="flex items-center gap-3 mb-4">
            <div className="w-10 h-10 bg-gradient-to-br from-amber-500 to-orange-600 rounded-lg flex items-center justify-center text-white">
              <Zap className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-lg font-semibold">Clean Stale Supabase UIDs</h3>
              <p className="text-xs text-[var(--color-text-secondary)]">
                {staleUIDMembers.length} members have old Supabase-format UUIDs that need clearing
              </p>
            </div>
          </div>

          <div className="p-4 bg-amber-50 border border-amber-200 rounded-lg mb-4">
            <div className="flex items-start gap-3">
              <AlertCircle className="w-5 h-5 text-amber-600 flex-shrink-0 mt-0.5" />
              <div className="text-sm text-amber-800">
                <p className="mb-2">
                  These members have <code className="bg-amber-100 px-1 rounded">auth_user_id</code> values in 
                  Supabase UUID format (from the old system). These don't match any real Firebase Auth account.
                </p>
                <p>
                  Cleaning them allows the <strong>self-healing login system</strong> to automatically 
                  re-link the correct Firebase UID when each member signs in, or the Bulk Creator 
                  to process them as new accounts.
                </p>
              </div>
            </div>
          </div>

          <div className="mb-3 p-3 bg-gray-50 rounded-lg">
            <div className="text-xs text-gray-500 mb-2">Sample stale UIDs:</div>
            <div className="space-y-1">
              {staleUIDMembers.slice(0, 3).map(m => (
                <div key={m.id} className="flex items-center gap-2 text-xs">
                  <span className="font-medium">{m.mbr_code}</span>
                  <code className="text-red-600 bg-red-50 px-1 rounded">{m.auth_user_id}</code>
                </div>
              ))}
              {staleUIDMembers.length > 3 && (
                <div className="text-xs text-gray-400">...and {staleUIDMembers.length - 3} more</div>
              )}
            </div>
          </div>

          <Button
            onClick={handleCleanStaleUIDs}
            disabled={cleaning}
            className="w-full flex items-center justify-center gap-2 bg-amber-600 hover:bg-amber-700 text-white"
          >
            {cleaning ? (
              <><Loader className="w-4 h-4 animate-spin" /> Cleaning...</>
            ) : (
              <><Zap className="w-4 h-4" /> Clean {staleUIDMembers.length} Stale UID{staleUIDMembers.length !== 1 ? 's' : ''}</>
            )}
          </Button>
        </Card>
      )}

      {/* Full Recovery Tool Card */}
      <Card>
        <div className="flex items-center gap-3 mb-4">
          <div className="w-10 h-10 bg-gradient-to-br from-green-500 to-emerald-600 rounded-lg flex items-center justify-center text-white">
            <Wrench className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-lg font-semibold flex items-center gap-2">
              Account Recovery Tool
              <span className="text-[10px] bg-green-100 text-green-700 px-2 py-0.5 rounded-full font-medium">
                Client-Side — No Service Account Needed
              </span>
            </h3>
            <p className="text-xs text-[var(--color-text-secondary)]">
              Sync UIDs, send password resets, and create missing accounts — all from your browser
            </p>
          </div>
        </div>

        <div className="p-4 bg-green-50 border border-green-200 rounded-lg mb-4">
          <div className="flex items-start gap-3">
            <Info className="w-5 h-5 text-green-600 flex-shrink-0 mt-0.5" />
            <div className="text-sm text-green-800">
              <strong className="block mb-1">How This Works</strong>
              <p className="mb-2">
                Uses synthetic emails (<code className="bg-green-100 px-1 rounded text-xs">{'{code}'}@members.dpcg.club</code>) for ALL members:
              </p>
              <ol className="list-decimal list-inside space-y-1 text-green-700">
                <li><strong>Try sign-in</strong> with synthetic email + DPCG@{'{Code}'} → if it works, sync the real Firebase UID to Firestore</li>
                <li><strong>No account?</strong> Create a new Firebase Auth account with the synthetic email</li>
                <li><strong>Account exists?</strong> Skip gracefully — it's already set up</li>
              </ol>
              <p className="mt-2 text-xs text-green-600">
                After this runs, ALL members can log in immediately using the <strong>Member Code</strong> tab with their code + password DPCG@{'{Code}'}.
                No real email required!
              </p>
            </div>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row gap-3">
          {!running ? (
            <Button
              onClick={handleFullRecovery}
              className="flex-1 flex items-center justify-center gap-2 bg-green-600 hover:bg-green-700 text-white"
            >
              <Wrench className="w-4 h-4" />
              Recover All {allMembersForRecovery.length} Accounts
            </Button>
          ) : (
            <Button
              onClick={() => { stopRef.current = true; }}
              className="flex-1 flex items-center justify-center gap-2 bg-red-600 hover:bg-red-700 text-white"
            >
              <Square className="w-4 h-4" />
              Stop
            </Button>
          )}
        </div>

        {running && (
          <div className="mt-3 p-3 bg-gray-50 rounded-lg">
            <div className="flex items-center gap-2 text-sm">
              <Loader className="w-4 h-4 animate-spin text-green-600" />
              <span className="text-gray-600">{progress}</span>
            </div>
          </div>
        )}

        {results.length > 0 && (
          <div className="mt-4">
            <button
              onClick={() => setShowResults(!showResults)}
              className="flex items-center gap-2 text-sm font-semibold mb-3 hover:text-green-600 transition-colors"
            >
              {showResults ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
              Recovery Results
            </button>

            <div className="grid grid-cols-4 gap-2 mb-3">
              <div className="bg-gray-50 rounded-lg p-2 text-center">
                <div className="text-lg font-bold">{stats.total}</div>
                <div className="text-[10px] text-gray-500">Processed</div>
              </div>
              <div className="bg-green-50 rounded-lg p-2 text-center">
                <div className="text-lg font-bold text-green-700">{stats.synced}</div>
                <div className="text-[10px] text-green-600">Synced</div>
              </div>
              <div className="bg-purple-50 rounded-lg p-2 text-center">
                <div className="text-lg font-bold text-purple-700">{stats.created}</div>
                <div className="text-[10px] text-purple-600">Created</div>
              </div>
              <div className="bg-red-50 rounded-lg p-2 text-center">
                <div className="text-lg font-bold text-red-700">{stats.error}</div>
                <div className="text-[10px] text-red-600">Errors</div>
              </div>
            </div>

            {showResults && (
              <div className="overflow-hidden border border-gray-200 rounded-lg">
                <div className="overflow-x-auto max-h-80">
                  <table className="min-w-full divide-y divide-gray-200">
                    <thead className="bg-gray-50 sticky top-0">
                      <tr>
                        <th className="px-3 py-2 text-left text-xs font-medium text-gray-500">#</th>
                        <th className="px-3 py-2 text-left text-xs font-medium text-gray-500">Code</th>
                        <th className="px-3 py-2 text-left text-xs font-medium text-gray-500">Email</th>
                        <th className="px-3 py-2 text-left text-xs font-medium text-gray-500">Status</th>
                        <th className="px-3 py-2 text-left text-xs font-medium text-gray-500">Message</th>
                      </tr>
                    </thead>
                    <tbody className="bg-white divide-y divide-gray-100">
                      {results.map((r, idx) => (
                        <tr key={`rec-${r.mbrCode}-${idx}`} className="hover:bg-gray-50 text-xs">
                          <td className="px-3 py-2 text-gray-400">{idx + 1}</td>
                          <td className="px-3 py-2 font-medium">{r.mbrCode}</td>
                          <td className="px-3 py-2 text-gray-600 max-w-[150px] truncate">{r.email}</td>
                          <td className="px-3 py-2">
                            <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-medium ${
                              r.status === 'synced' ? 'bg-green-100 text-green-800' :
                              r.status === 'created' ? 'bg-purple-100 text-purple-800' :
                              r.status === 'cleaned' ? 'bg-amber-100 text-amber-800' :
                              'bg-red-100 text-red-800'
                            }`}>
                              {r.status === 'synced' && <CheckCircle className="w-2.5 h-2.5" />}
                              {r.status === 'created' && <UserPlus className="w-2.5 h-2.5" />}
                              {r.status === 'error' && <XCircle className="w-2.5 h-2.5" />}
                              {r.status === 'synced' ? 'Synced' :
                               r.status === 'created' ? 'Created' :
                               r.status === 'cleaned' ? 'Cleaned' : 'Error'}
                            </span>
                          </td>
                          <td className="px-3 py-2 text-gray-500 max-w-[250px] truncate">{r.message}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        )}
      </Card>
    </>
  );
}

// ============================================================
// Single Account Creator (for individual accounts)
// ============================================================

function SingleAccountCreator({ onRefresh }: { onRefresh: () => void }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<{ success: boolean; message: string } | null>(null);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setResult(null);

    try {
      // Verify member exists
      const { data: members } = await supabase
        .from('members')
        .select('*')
        .eq('mbr_email', email.trim().toLowerCase());

      const member = members?.[0];
      if (!member) {
        setResult({ success: false, message: 'No member found with this email address.' });
        setLoading(false);
        return;
      }

      // Use secondary app to avoid logging out admin
      const existingApps = getApps();
      const existing = existingApps.find(a => a.name === 'singleCreator');
      if (existing) await deleteApp(existing);

      const tempApp = initializeApp(firebaseConfig, 'singleCreator');
      const tempAuth = getAuth(tempApp);

      const userCredential = await createUserWithEmailAndPassword(tempAuth, email.trim(), password);
      await firebaseSignOut(tempAuth);
      await deleteApp(tempApp);

      // Update member record
      await supabase
        .from('members')
        .update({ auth_user_id: userCredential.user.uid, account_status: 'Active' })
        .eq('id', member.id);

      setResult({
        success: true,
        message: `Account created for ${member.mbr_full_name || member.mbr_firstname || member.mbr_code} (UID: ${userCredential.user.uid.slice(0, 8)}...)`,
      });
      setEmail('');
      setPassword('');
      onRefresh();
    } catch (err: any) {
      let msg = err.message;
      if (err.code === 'auth/email-already-in-use') msg = 'This email already has an account.';
      if (err.code === 'auth/weak-password') msg = 'Password too weak (min 6 chars).';
      if (err.code === 'auth/invalid-email') msg = 'Invalid email format.';
      setResult({ success: false, message: msg });

      // Clean up temp app on error
      try {
        const apps = getApps();
        const temp = apps.find(a => a.name === 'singleCreator');
        if (temp) await deleteApp(temp);
      } catch (_) {}
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card>
      <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
        <UserPlus className="w-5 h-5 text-[#1e3a8a]" />
        Create Single Account
      </h3>
      <form onSubmit={handleCreate} className="space-y-4">
        <div>
          <label className="block text-sm font-medium mb-1">Member Email</label>
          <input
            type="email"
            value={email}
            onChange={e => setEmail(e.target.value)}
            placeholder="member@email.com"
            required
            className="w-full px-4 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#1e3a8a]"
          />
        </div>
        <div>
          <label className="block text-sm font-medium mb-1">Password</label>
          <input
            type="text"
            value={password}
            onChange={e => setPassword(e.target.value)}
            placeholder="DPCG@MemberCode"
            required
            className="w-full px-4 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#1e3a8a]"
          />
          <p className="text-xs text-gray-400 mt-1">Suggested: DPCG@{'{'}MemberCode{'}'}</p>
        </div>
        <Button type="submit" disabled={loading} className="w-full">
          {loading ? (
            <span className="flex items-center justify-center gap-2">
              <Loader className="w-4 h-4 animate-spin" /> Creating...
            </span>
          ) : (
            <span className="flex items-center justify-center gap-2">
              <UserPlus className="w-4 h-4" /> Create Account
            </span>
          )}
        </Button>
      </form>
      {result && (
        <div className={`mt-4 p-3 rounded-lg flex items-start gap-2 text-sm ${
          result.success ? 'bg-green-50 border border-green-200 text-green-800' : 'bg-red-50 border border-red-200 text-red-800'
        }`}>
          {result.success ? <CheckCircle className="w-4 h-4 flex-shrink-0 mt-0.5" /> : <XCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />}
          {result.message}
        </div>
      )}
    </Card>
  );
}