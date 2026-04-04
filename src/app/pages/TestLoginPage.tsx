import React, { useState, useEffect } from 'react';
import { Card } from '../components/Card';
import { Button } from '../components/Button';
import {
  ArrowLeft, CheckCircle, XCircle, LogIn, RefreshCw,
  User, Mail, Lock, Key, AlertTriangle, Bug, Zap,
} from 'lucide-react';
import {
  initializeApp,
  deleteApp,
  getApps,
} from 'firebase/app';
import {
  getAuth,
  signInWithEmailAndPassword,
  signOut as firebaseSignOut,
} from 'firebase/auth';
import { supabase } from '../../../utils/supabase/client';

// Same Firebase config — secondary app instance so admin stays logged in
const firebaseConfig = {
  apiKey: "AIzaSyAD5MfFxZg0sED0rVbthDwRmvNcAw5YF6c",
  authDomain: "dpcg-club.firebaseapp.com",
  projectId: "dpcg-club",
  storageBucket: "dpcg-club.firebasestorage.app",
  messagingSenderId: "582548921710",
  appId: "1:582548921710:web:59f80c857ef179a0a6357f",
};

interface TestLoginPageProps {
  onNavigate: (page: string) => void;
}

interface TestMember {
  id: string;
  mbr_code: string;
  mbr_firstname?: string;
  mbr_first_name?: string;
  mbr_lastname?: string;
  mbr_last_name?: string;
  mbr_email: string;
  mbr_mobile?: string;
  auth_user_id: string | null;
  account_status: string | null;
}

interface PasswordAttempt {
  label: string;
  password: string;
  result: 'pending' | 'success' | 'failed';
  error?: string;
  uid?: string;
}

interface DiagnosticResult {
  member: TestMember;
  emailRaw: string;
  emailNormalized: string;
  mbrCodeRaw: string;
  mbrCodeLength: number;
  mbrCodeTrimmedLength: number;
  mbrCodeHasWhitespace: boolean;
  mbrCodeChars: string;
  passwordAttempts: PasswordAttempt[];
  overallResult: 'success' | 'all-failed' | 'pending' | 'testing';
}

export function TestLoginPage({ onNavigate }: TestLoginPageProps) {
  const [members, setMembers] = useState<TestMember[]>([]);
  const [loading, setLoading] = useState(true);
  const [diagnostics, setDiagnostics] = useState<Record<string, DiagnosticResult>>({});
  const [runningAll, setRunningAll] = useState(false);
  const [globalLog, setGlobalLog] = useState<string[]>([]);

  const log = (msg: string) => {
    console.log(msg);
    setGlobalLog(prev => [...prev.slice(-100), `${new Date().toLocaleTimeString()} ${msg}`]);
  };

  // Fetch members with auth accounts
  useEffect(() => {
    fetchTestMembers();
  }, []);

  const fetchTestMembers = async () => {
    try {
      setLoading(true);
      log('Fetching members with auth accounts...');

      const { data, error } = await supabase
        .from('members')
        .select('*')
        .limit(500);

      if (error) {
        log(`ERROR fetching members: ${error.message}`);
        return;
      }

      // Filter to only those with auth_user_id, take first 20
      const withAuth = (data || [])
        .filter((m: any) => m.auth_user_id && m.mbr_email)
        .slice(0, 20) as TestMember[];

      const withoutAuth = (data || [])
        .filter((m: any) => !m.auth_user_id && m.mbr_email)
        .slice(0, 5) as TestMember[];

      const allSample = [...withAuth, ...withoutAuth];
      setMembers(allSample);
      log(`Loaded ${allSample.length} members (${withAuth.length} with auth, ${withoutAuth.length} without)`);
    } catch (err: any) {
      log(`EXCEPTION: ${err.message}`);
    } finally {
      setLoading(false);
    }
  };

  // Initialize secondary app for testing (doesn't affect admin session)
  const getSecondaryAuth = async () => {
    const existingApps = getApps();
    const existing = existingApps.find(a => a.name === 'loginTester');
    if (existing) {
      try { await deleteApp(existing); } catch (_) {}
    }
    const secondaryApp = initializeApp(firebaseConfig, 'loginTester');
    return { app: secondaryApp, auth: getAuth(secondaryApp) };
  };

  // Test a single member with multiple password variants
  const testMember = async (member: TestMember) => {
    const emailRaw = member.mbr_email || '';
    const emailNormalized = emailRaw.trim().toLowerCase();
    const mbrCodeRaw = member.mbr_code || '';
    const mbrCodeTrimmed = mbrCodeRaw.trim();

    // Analyze the mbr_code for hidden characters
    const charCodes = Array.from(mbrCodeRaw).map(c => `${c}(${c.charCodeAt(0)})`).join(' ');

    // Build password variants to test
    const passwordVariants: PasswordAttempt[] = [
      { label: `DPCG@{code} exact`, password: `DPCG@${mbrCodeRaw}`, result: 'pending' },
    ];

    // Only add trimmed variant if different
    if (mbrCodeRaw !== mbrCodeTrimmed) {
      passwordVariants.push(
        { label: `DPCG@{code.trim()}`, password: `DPCG@${mbrCodeTrimmed}`, result: 'pending' },
      );
    }

    // Try uppercase/lowercase variants
    if (mbrCodeTrimmed !== mbrCodeTrimmed.toUpperCase()) {
      passwordVariants.push(
        { label: `DPCG@{CODE} uppercase`, password: `DPCG@${mbrCodeTrimmed.toUpperCase()}`, result: 'pending' },
      );
    }
    if (mbrCodeTrimmed !== mbrCodeTrimmed.toLowerCase()) {
      passwordVariants.push(
        { label: `DPCG@{code} lowercase`, password: `DPCG@${mbrCodeTrimmed.toLowerCase()}`, result: 'pending' },
      );
    }

    // Try fixed password
    passwordVariants.push(
      { label: 'Fixed: DPCG@2025', password: 'DPCG@2025', result: 'pending' },
    );

    // Try mobile-based password
    if (member.mbr_mobile) {
      const mobile = String(member.mbr_mobile).replace(/\D/g, '');
      const last4 = mobile.slice(-4);
      if (last4.length === 4) {
        passwordVariants.push(
          { label: `Mobile: {last4}@DPCG`, password: `${last4}@DPCG`, result: 'pending' },
        );
      }
    }

    const diagnostic: DiagnosticResult = {
      member,
      emailRaw,
      emailNormalized,
      mbrCodeRaw,
      mbrCodeLength: mbrCodeRaw.length,
      mbrCodeTrimmedLength: mbrCodeTrimmed.length,
      mbrCodeHasWhitespace: mbrCodeRaw !== mbrCodeTrimmed,
      mbrCodeChars: charCodes,
      passwordAttempts: passwordVariants,
      overallResult: 'testing',
    };

    setDiagnostics(prev => ({ ...prev, [member.id]: diagnostic }));

    log(`--- Testing ${member.mbr_code} (${emailNormalized}) ---`);
    log(`  mbr_code raw: "${mbrCodeRaw}" (len=${mbrCodeRaw.length})`);
    log(`  mbr_code chars: ${charCodes}`);
    log(`  auth_user_id: ${member.auth_user_id}`);
    log(`  account_status: ${member.account_status}`);

    // Get secondary auth to avoid logging out admin
    let secondaryApp, secondaryAuth;
    try {
      const result = await getSecondaryAuth();
      secondaryApp = result.app;
      secondaryAuth = result.auth;
    } catch (err: any) {
      log(`  FAILED to init secondary auth: ${err.message}`);
      diagnostic.overallResult = 'all-failed';
      setDiagnostics(prev => ({ ...prev, [member.id]: { ...diagnostic } }));
      return;
    }

    let anySuccess = false;

    for (let i = 0; i < passwordVariants.length; i++) {
      const variant = passwordVariants[i];
      log(`  Trying "${variant.label}": password="${variant.password}" (len=${variant.password.length})`);

      try {
        const userCredential = await signInWithEmailAndPassword(secondaryAuth, emailNormalized, variant.password);
        variant.result = 'success';
        variant.uid = userCredential.user.uid;
        anySuccess = true;
        log(`  SUCCESS! UID: ${userCredential.user.uid}`);

        // Sign out from secondary
        try { await firebaseSignOut(secondaryAuth); } catch (_) {}

        // Update state
        diagnostic.passwordAttempts = [...passwordVariants];
        diagnostic.overallResult = 'success';
        setDiagnostics(prev => ({ ...prev, [member.id]: { ...diagnostic } }));

        // No need to try more variants
        break;
      } catch (err: any) {
        variant.result = 'failed';
        variant.error = err.code || err.message;
        log(`  FAILED: ${err.code} - ${err.message}`);

        // Sign out from secondary just in case
        try { await firebaseSignOut(secondaryAuth); } catch (_) {}

        // Update state
        diagnostic.passwordAttempts = [...passwordVariants];
        setDiagnostics(prev => ({ ...prev, [member.id]: { ...diagnostic } }));
      }
    }

    if (!anySuccess) {
      diagnostic.overallResult = 'all-failed';
      setDiagnostics(prev => ({ ...prev, [member.id]: { ...diagnostic } }));
      log(`  ALL PASSWORDS FAILED for ${member.mbr_code}`);
    }

    // Clean up secondary app
    try {
      if (secondaryApp) await deleteApp(secondaryApp);
    } catch (_) {}
  };

  // Run diagnostics on first 5 members with auth
  const runQuickDiagnostic = async () => {
    setRunningAll(true);
    setGlobalLog([]);
    const withAuth = members.filter(m => m.auth_user_id).slice(0, 5);
    log(`Running quick diagnostic on ${withAuth.length} members...`);

    for (const member of withAuth) {
      await testMember(member);
      // Small delay between tests
      await new Promise(r => setTimeout(r, 500));
    }

    setRunningAll(false);
    log('--- Quick diagnostic complete ---');
  };

  const getName = (m: TestMember) => {
    const first = m.mbr_firstname || m.mbr_first_name || '';
    const last = m.mbr_lastname || m.mbr_last_name || '';
    return `${first} ${last}`.trim() || m.mbr_code;
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-900 via-blue-800 to-blue-950 flex items-center justify-center">
        <div className="text-white text-xl">Loading members...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-900 via-blue-800 to-blue-950 py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-6">
          <button
            onClick={() => onNavigate('admin')}
            className="flex items-center space-x-2 text-blue-200 hover:text-white mb-4 transition-all"
          >
            <ArrowLeft className="w-5 h-5" />
            <span>Back to Admin</span>
          </button>

          <div className="bg-white/10 backdrop-blur-lg rounded-2xl p-6 border border-white/20">
            <div className="flex items-center gap-3 mb-3">
              <div className="w-12 h-12 bg-gradient-to-br from-red-500 to-orange-500 rounded-lg flex items-center justify-center text-white">
                <Bug className="w-6 h-6" />
              </div>
              <div>
                <h1 className="text-white text-2xl font-bold">Login Diagnostics</h1>
                <p className="text-blue-200 text-sm">
                  Deep diagnostic tool — uses secondary Firebase app (your admin session stays safe)
                </p>
              </div>
            </div>

            <div className="mt-4 grid grid-cols-2 md:grid-cols-4 gap-3">
              <div className="bg-white/5 rounded-lg p-3 text-center">
                <div className="text-white text-xl font-bold">{members.length}</div>
                <div className="text-blue-300 text-xs">Sample Members</div>
              </div>
              <div className="bg-white/5 rounded-lg p-3 text-center">
                <div className="text-green-400 text-xl font-bold">
                  {members.filter(m => m.auth_user_id).length}
                </div>
                <div className="text-blue-300 text-xs">With Auth ID</div>
              </div>
              <div className="bg-white/5 rounded-lg p-3 text-center">
                <div className="text-green-400 text-xl font-bold">
                  {Object.values(diagnostics).filter(d => d.overallResult === 'success').length}
                </div>
                <div className="text-blue-300 text-xs">Login OK</div>
              </div>
              <div className="bg-white/5 rounded-lg p-3 text-center">
                <div className="text-red-400 text-xl font-bold">
                  {Object.values(diagnostics).filter(d => d.overallResult === 'all-failed').length}
                </div>
                <div className="text-blue-300 text-xs">Login Failed</div>
              </div>
            </div>

            <div className="mt-4 flex flex-wrap gap-3">
              <Button
                onClick={runQuickDiagnostic}
                disabled={runningAll}
                className="flex items-center gap-2 bg-gradient-to-r from-red-600 to-orange-600 hover:from-red-700 hover:to-orange-700 text-white"
              >
                <Zap className="w-4 h-4" />
                {runningAll ? 'Running Diagnostics...' : 'Run Quick Diagnostic (First 5)'}
              </Button>
              <Button
                onClick={fetchTestMembers}
                variant="secondary"
                size="sm"
                className="flex items-center gap-2"
              >
                <RefreshCw className="w-4 h-4" />
                Reload Members
              </Button>
            </div>
          </div>
        </div>

        {/* Diagnostic Info Card */}
        <Card className="mb-6 bg-amber-50 border-2 border-amber-200">
          <div className="flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 text-amber-600 flex-shrink-0 mt-0.5" />
            <div className="text-sm text-amber-800">
              <strong>What this tests:</strong> For each member, it tries to sign in directly via Firebase Auth
              (bypassing the Firestore pre-check) using multiple password formats:
              <code className="mx-1 px-1.5 py-0.5 bg-amber-100 rounded text-xs">DPCG@{'{'}<span>code</span>{'}'}</code>,
              <code className="mx-1 px-1.5 py-0.5 bg-amber-100 rounded text-xs">DPCG@{'{'}<span>CODE</span>{'}'}</code>,
              <code className="mx-1 px-1.5 py-0.5 bg-amber-100 rounded text-xs">DPCG@{'{'}<span>code trimmed</span>{'}'}</code>,
              <code className="mx-1 px-1.5 py-0.5 bg-amber-100 rounded text-xs">DPCG@2025</code>,
              <code className="mx-1 px-1.5 py-0.5 bg-amber-100 rounded text-xs">{'{'}<span>last4mobile</span>{'}'}@DPCG</code>.
              This helps identify if the issue is password format, whitespace, casing, or missing auth accounts.
            </div>
          </div>
        </Card>

        {/* Members List */}
        <div className="grid grid-cols-1 gap-4">
          {members.filter(m => m.auth_user_id).map((member) => {
            const diag = diagnostics[member.id];

            return (
              <Card key={member.id} className="bg-white/95 backdrop-blur-lg border-0">
                <div className="space-y-3">
                  {/* Member Header */}
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div className="flex items-center gap-3">
                      <div className={`w-10 h-10 rounded-lg flex items-center justify-center text-white text-sm font-bold ${
                        diag?.overallResult === 'success' ? 'bg-green-600' :
                        diag?.overallResult === 'all-failed' ? 'bg-red-600' :
                        diag?.overallResult === 'testing' ? 'bg-yellow-500' :
                        'bg-gray-400'
                      }`}>
                        {diag?.overallResult === 'success' ? <CheckCircle className="w-5 h-5" /> :
                         diag?.overallResult === 'all-failed' ? <XCircle className="w-5 h-5" /> :
                         diag?.overallResult === 'testing' ? <RefreshCw className="w-5 h-5 animate-spin" /> :
                         <User className="w-5 h-5" />}
                      </div>
                      <div>
                        <div className="font-bold text-lg">{member.mbr_code}</div>
                        <div className="text-sm text-gray-500">{getName(member)}</div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium ${
                        member.account_status?.toLowerCase() === 'active'
                          ? 'bg-green-100 text-green-800'
                          : 'bg-yellow-100 text-yellow-800'
                      }`}>
                        Status: {member.account_status || 'not set'}
                      </span>
                      <Button
                        onClick={() => testMember(member)}
                        disabled={runningAll || diag?.overallResult === 'testing'}
                        size="sm"
                        className="flex items-center gap-1"
                      >
                        <LogIn className="w-3.5 h-3.5" />
                        Test
                      </Button>
                    </div>
                  </div>

                  {/* Raw Data */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-xs bg-gray-50 rounded-lg p-3">
                    <div>
                      <span className="text-gray-500">Email (raw):</span>{' '}
                      <code className="bg-white px-1.5 py-0.5 rounded border">{member.mbr_email}</code>
                    </div>
                    <div>
                      <span className="text-gray-500">Email (normalized):</span>{' '}
                      <code className="bg-white px-1.5 py-0.5 rounded border">{member.mbr_email?.trim().toLowerCase()}</code>
                    </div>
                    <div>
                      <span className="text-gray-500">mbr_code (raw):</span>{' '}
                      <code className="bg-white px-1.5 py-0.5 rounded border">"{member.mbr_code}"</code>
                      <span className="text-gray-400 ml-1">(len={member.mbr_code?.length})</span>
                    </div>
                    <div>
                      <span className="text-gray-500">auth_user_id:</span>{' '}
                      <code className="bg-white px-1.5 py-0.5 rounded border text-[10px]">{member.auth_user_id || 'none'}</code>
                    </div>
                    <div>
                      <span className="text-gray-500">Default password:</span>{' '}
                      <code className="bg-blue-50 px-1.5 py-0.5 rounded border border-blue-200 font-bold">DPCG@{member.mbr_code}</code>
                      <span className="text-gray-400 ml-1">(len={`DPCG@${member.mbr_code}`.length})</span>
                    </div>
                    <div>
                      <span className="text-gray-500">Mobile:</span>{' '}
                      <code className="bg-white px-1.5 py-0.5 rounded border">{String(member.mbr_mobile || 'N/A')}</code>
                    </div>
                  </div>

                  {/* Password Test Results */}
                  {diag && (
                    <div className="space-y-1.5">
                      <div className="text-xs font-semibold text-gray-600 uppercase tracking-wider">
                        Password Attempts:
                      </div>
                      {diag.passwordAttempts.map((attempt, idx) => (
                        <div
                          key={idx}
                          className={`flex items-center gap-2 text-xs p-2 rounded-lg ${
                            attempt.result === 'success' ? 'bg-green-50 border border-green-200' :
                            attempt.result === 'failed' ? 'bg-red-50 border border-red-200' :
                            'bg-gray-50 border border-gray-200'
                          }`}
                        >
                          <div className="w-5 h-5 flex items-center justify-center flex-shrink-0">
                            {attempt.result === 'success' ? <CheckCircle className="w-4 h-4 text-green-600" /> :
                             attempt.result === 'failed' ? <XCircle className="w-4 h-4 text-red-500" /> :
                             <div className="w-3 h-3 bg-gray-300 rounded-full" />}
                          </div>
                          <div className="flex-1 min-w-0">
                            <span className="font-medium">{attempt.label}:</span>{' '}
                            <code className="bg-white/60 px-1 rounded">{attempt.password}</code>
                          </div>
                          <div className="text-right flex-shrink-0">
                            {attempt.result === 'success' ? (
                              <span className="text-green-700 font-bold">SUCCESS (UID: {attempt.uid?.slice(0, 8)}...)</span>
                            ) : attempt.result === 'failed' ? (
                              <span className="text-red-600">{attempt.error}</span>
                            ) : (
                              <span className="text-gray-400">pending</span>
                            )}
                          </div>
                        </div>
                      ))}

                      {/* Character analysis for failed cases */}
                      {diag.overallResult === 'all-failed' && (
                        <div className="mt-2 p-3 bg-red-50 border border-red-200 rounded-lg text-xs">
                          <strong className="text-red-800">All passwords failed!</strong>
                          <div className="mt-1 text-red-700">
                            mbr_code character analysis:{' '}
                            <code className="bg-white/60 px-1 rounded break-all">{diag.mbrCodeChars}</code>
                          </div>
                          {diag.mbrCodeHasWhitespace && (
                            <div className="mt-1 text-red-800 font-bold">
                              WARNING: mbr_code has leading/trailing whitespace!
                              Raw length: {diag.mbrCodeLength}, Trimmed: {diag.mbrCodeTrimmedLength}
                            </div>
                          )}
                          <div className="mt-1 text-red-700">
                            If all attempts show <code>auth/invalid-credential</code>, the Firebase Auth
                            account may not actually exist (auth_user_id in Firestore could be stale).
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </Card>
            );
          })}

          {/* Members without auth */}
          {members.filter(m => !m.auth_user_id).length > 0 && (
            <div className="mt-4">
              <h3 className="text-white text-lg font-semibold mb-3">Members WITHOUT Auth Account (for comparison)</h3>
              {members.filter(m => !m.auth_user_id).map(member => (
                <Card key={member.id} className="bg-white/80 backdrop-blur-lg border-0 mb-2">
                  <div className="flex items-center gap-3 text-sm">
                    <XCircle className="w-5 h-5 text-yellow-500" />
                    <span className="font-bold">{member.mbr_code}</span>
                    <span className="text-gray-500">{getName(member)}</span>
                    <span className="text-gray-400">{member.mbr_email}</span>
                    <span className="px-2 py-0.5 bg-yellow-100 text-yellow-800 rounded-full text-xs">
                      No auth_user_id
                    </span>
                    <span className="px-2 py-0.5 bg-gray-100 text-gray-600 rounded-full text-xs">
                      Status: {member.account_status || 'not set'}
                    </span>
                  </div>
                </Card>
              ))}
            </div>
          )}
        </div>

        {/* Live Log */}
        {globalLog.length > 0 && (
          <Card className="mt-6 bg-gray-900 border-0">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-green-400 font-mono text-sm font-bold">Diagnostic Log</h3>
              <button
                onClick={() => setGlobalLog([])}
                className="text-gray-500 text-xs hover:text-gray-300"
              >
                Clear
              </button>
            </div>
            <div className="max-h-80 overflow-y-auto">
              <pre className="text-xs text-green-300 font-mono whitespace-pre-wrap leading-relaxed">
                {globalLog.join('\n')}
              </pre>
            </div>
          </Card>
        )}

        {/* Help Card */}
        <Card className="mt-6 bg-blue-50 border-2 border-blue-200">
          <h3 className="mb-3 text-[var(--color-primary)] font-bold">How to Interpret Results</h3>
          <div className="space-y-2 text-sm text-gray-700">
            <div className="flex items-start gap-2">
              <code className="bg-red-100 px-1.5 rounded text-xs mt-0.5 flex-shrink-0">auth/invalid-credential</code>
              <span>Password doesn't match OR the Firebase Auth account doesn't actually exist (auth_user_id in Firestore may be stale from data import)</span>
            </div>
            <div className="flex items-start gap-2">
              <code className="bg-red-100 px-1.5 rounded text-xs mt-0.5 flex-shrink-0">auth/user-not-found</code>
              <span>No Firebase Auth account exists for this email at all</span>
            </div>
            <div className="flex items-start gap-2">
              <code className="bg-red-100 px-1.5 rounded text-xs mt-0.5 flex-shrink-0">auth/too-many-requests</code>
              <span>Rate limited — wait a few minutes before testing again</span>
            </div>
            <div className="flex items-start gap-2">
              <code className="bg-green-100 px-1.5 rounded text-xs mt-0.5 flex-shrink-0">SUCCESS</code>
              <span>Password matched! The displayed password format is what members should use to log in</span>
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
}
