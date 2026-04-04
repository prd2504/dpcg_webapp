/**
 * FirebaseAccountBulkCreator.tsx
 *
 * Step 2 of the member onboarding flow.
 *
 * Reads members from Firestore who don't yet have Firebase Auth accounts
 * (auth_user_id == null or account_status == 'pending'), then calls the
 * server endpoint /admin/onboard-create-accounts in batches of 50.
 *
 * The server endpoint:
 *   1. Creates a Firebase Auth account with synthetic email + default password
 *   2. Writes the UID back to the Firestore member document
 *
 * After this step every member can log in with:
 *   Member Code  : e.g. O00667
 *   Password     : DPCG@O00667
 */

import React, { useState, useEffect, useCallback } from 'react';
import { Card } from '../Card';
import { Button } from '../Button';
import {
  UserPlus, CheckCircle, AlertCircle, RefreshCw, Loader,
  ChevronDown, ChevronUp, Users, Key, Shield, Search,
  Download, Eye, EyeOff,
} from 'lucide-react';
import { db } from '../../../../utils/firebase/config';
import { collection, getDocs } from 'firebase/firestore';
import { projectId, publicAnonKey } from '/utils/supabase/info';

// ── Types ─────────────────────────────────────────────────────────────────────

interface FirestoreMember {
  id: string;          // Firestore document ID (= memberCode)
  mbr_code: string;
  mbr_full_name?: string;
  mbr_firstname?: string;
  mbr_lastname?: string;
  mbr_category?: string;
  auth_user_id: string | null;
  account_status?: string;
}

interface OnboardResult {
  mbrCode:        string;
  firestoreDocId: string;
  uid?:           string;
  status:         'created' | 'fixed' | 'partial' | 'error';
  message:        string;
}

interface BatchSummary {
  total:        number;
  created:      number;
  fixed:        number;
  partial:      number;
  errors:       number;
  results:      OnboardResult[];
}

// ── Helpers ───────────────────────────────────────────────────────────────────

const SERVER = `https://${projectId}.supabase.co/functions/v1/make-server-34703121`;

async function callOnboardEndpoint(
  members: Array<{ mbrCode: string; firestoreDocId: string; displayName?: string }>
): Promise<{ success: boolean; data?: any; error?: string }> {
  try {
    const resp = await fetch(`${SERVER}/admin/onboard-create-accounts`, {
      method:  'POST',
      headers: {
        'Content-Type':  'application/json',
        'Authorization': `Bearer ${publicAnonKey}`,
      },
      body: JSON.stringify({ members }),
    });

    const data = await resp.json();
    if (!resp.ok) {
      return { success: false, error: data.error || `HTTP ${resp.status}` };
    }
    return { success: true, data };
  } catch (err: any) {
    return { success: false, error: err.message };
  }
}

// ── Component ─────────────────────────────────────────────────────────────────

export function FirebaseAccountBulkCreator() {
  const [allMembers,       setAllMembers]       = useState<FirestoreMember[]>([]);
  const [pendingMembers,   setPendingMembers]   = useState<FirestoreMember[]>([]);
  const [loading,          setLoading]          = useState(false);
  const [processing,       setProcessing]       = useState(false);
  const [progress,         setProgress]         = useState({ current: 0, total: 0 });
  const [summary,          setSummary]          = useState<BatchSummary | null>(null);
  const [showResults,      setShowResults]      = useState(false);
  const [showPreview,      setShowPreview]      = useState(false);
  const [previewSearch,    setPreviewSearch]    = useState('');
  const [serverConfigOk,   setServerConfigOk]  = useState<boolean | null>(null);
  const [configError,      setConfigError]      = useState<string>('');
  const [configDiag,       setConfigDiag]       = useState<any>(null);
  const [showDiag,         setShowDiag]         = useState(false);
  const [checkingConfig,   setCheckingConfig]  = useState(false);
  const [batchSize,        setBatchSize]        = useState(50);

  // ── Fetch members from Firestore ──────────────────────────────────────────
  const fetchMembers = useCallback(async () => {
    setLoading(true);
    try {
      const snap = await getDocs(collection(db, 'members'));
      const all: FirestoreMember[] = snap.docs.map(d => ({
        id:             d.id,
        mbr_code:       (d.data().mbr_code || d.id || '').toUpperCase(),
        mbr_full_name:  d.data().mbr_full_name || '',
        mbr_firstname:  d.data().mbr_firstname || '',
        mbr_lastname:   d.data().mbr_lastname  || '',
        mbr_category:   d.data().mbr_category  || '',
        auth_user_id:   d.data().auth_user_id  || null,
        account_status: d.data().account_status || 'pending',
      }));

      const pending = all.filter(m => !m.auth_user_id);
      setAllMembers(all);
      setPendingMembers(pending);
      console.log(`📊 Total members: ${all.length}, pending accounts: ${pending.length}`);
    } catch (err: any) {
      console.error('Error fetching members:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchMembers(); }, [fetchMembers]);

  // ── Check server / service account config ─────────────────────────────────
  const checkServerConfig = async () => {
    setCheckingConfig(true);
    setConfigError('');
    setConfigDiag(null);
    try {
      const resp = await fetch(`${SERVER}/admin/check-firebase-config`, {
        headers: { 'Authorization': `Bearer ${publicAnonKey}` },
      });
      const data = await resp.json();
      setServerConfigOk(data.parseSuccess === true);
      setConfigDiag(data);
      if (!data.parseSuccess) {
        setConfigError(data.parseError || data.message || 'Unknown parse error');
      }
    } catch (err: any) {
      setServerConfigOk(false);
      setConfigError(`Network error: ${err.message}`);
    } finally {
      setCheckingConfig(false);
    }
  };

  useEffect(() => { checkServerConfig(); }, []);

  // ── Run batch onboarding ──────────────────────────────────────────────────
  const handleCreateAccounts = async () => {
    if (pendingMembers.length === 0 || processing) return;
    setProcessing(true);
    setSummary(null);
    setProgress({ current: 0, total: pendingMembers.length });

    const batchSummary: BatchSummary = {
      total:   pendingMembers.length,
      created: 0,
      fixed:   0,
      partial: 0,
      errors:  0,
      results: [],
    };

    const BATCH = batchSize;

    for (let i = 0; i < pendingMembers.length; i += BATCH) {
      const chunk = pendingMembers.slice(i, i + BATCH);

      const payload = chunk.map(m => ({
        mbrCode:        m.mbr_code,
        firestoreDocId: m.id,
        displayName:    m.mbr_full_name || `${m.mbr_firstname || ''} ${m.mbr_lastname || ''}`.trim() || m.mbr_code,
      }));

      const { success, data, error } = await callOnboardEndpoint(payload);

      if (!success || !data) {
        // Mark whole chunk as error
        chunk.forEach(m => {
          batchSummary.errors++;
          batchSummary.results.push({
            mbrCode:        m.mbr_code,
            firestoreDocId: m.id,
            status:         'error',
            message:        error || 'Server request failed',
          });
        });
      } else {
        const results: OnboardResult[] = data.results || [];
        results.forEach((r: OnboardResult) => {
          batchSummary.results.push(r);
          if (r.status === 'created') batchSummary.created++;
          else if (r.status === 'fixed')   batchSummary.fixed++;
          else if (r.status === 'partial') batchSummary.partial++;
          else                             batchSummary.errors++;
        });
        // Catch any members the server didn't return results for
        const returnedCodes = new Set(results.map(r => r.mbrCode));
        chunk.forEach(m => {
          if (!returnedCodes.has(m.mbr_code)) {
            batchSummary.errors++;
            batchSummary.results.push({
              mbrCode:        m.mbr_code,
              firestoreDocId: m.id,
              status:         'error',
              message:        'No result returned from server',
            });
          }
        });
      }

      setProgress({ current: Math.min(i + BATCH, pendingMembers.length), total: pendingMembers.length });
    }

    setSummary(batchSummary);
    setProcessing(false);

    // Refresh member list to show updated statuses
    await fetchMembers();
    console.log('✅ Bulk account creation complete:', batchSummary);
  };

  // ── Export error log ──────────────────────────────────────────────────────
  const downloadErrors = () => {
    if (!summary) return;
    const errors = summary.results.filter(r => r.status === 'error' || r.status === 'partial');
    const csv = [
      'memberCode,firestoreDocId,status,message',
      ...errors.map(e =>
        `${e.mbrCode},${e.firestoreDocId},${e.status},"${(e.message || '').replace(/"/g, '""')}"`
      ),
    ].join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url  = URL.createObjectURL(blob);
    const a    = document.createElement('a');
    a.href     = url;
    a.download = 'onboarding_errors.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  // ── Filtered preview ──────────────────────────────────────────────────────
  const filteredPreview = pendingMembers
    .filter(m =>
      !previewSearch ||
      m.mbr_code.includes(previewSearch.toUpperCase()) ||
      (m.mbr_full_name || '').toLowerCase().includes(previewSearch.toLowerCase())
    )
    .slice(0, 50);

  const activeCount  = allMembers.filter(m => !!m.auth_user_id).length;
  const pendingCount = pendingMembers.length;

  return (
    <div className="space-y-6">
      {/* ── Header ─────────────────────────────────────────────── */}
      <Card>
        <div className="flex items-start justify-between mb-4">
          <div>
            <h2 className="text-xl font-bold text-[var(--color-primary)] mb-1">
              Step 2: Create Firebase Auth Login Accounts
            </h2>
            <p className="text-sm text-[var(--color-text-secondary)]">
              For every member in Firestore that doesn't yet have a login account, this step
              calls the server to create a Firebase Auth account with a synthetic email and
              writes the UID back to their Firestore record.
            </p>
          </div>
          <Shield className="w-10 h-10 text-[var(--color-primary)] opacity-60 flex-shrink-0 ml-4" />
        </div>

        {/* Credential format info */}
        <div className="bg-amber-50 border border-amber-200 rounded-lg p-3 mb-4">
          <p className="text-sm text-amber-800">
            <strong>🔑 Credentials that will be created:</strong>
          </p>
          <div className="mt-2 grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-amber-700 font-mono">
            <div className="bg-white rounded p-2 border border-amber-200">
              <span className="font-semibold">Email:</span> o00667@members.dpcg.club
            </div>
            <div className="bg-white rounded p-2 border border-amber-200">
              <span className="font-semibold">Password:</span> DPCG@O00667
            </div>
          </div>
          <p className="text-xs text-amber-600 mt-2">
            Members log in with just their <strong>Member Code</strong> — the synthetic email
            is generated automatically.
          </p>
        </div>

        {/* Server config status */}
        <div className={`rounded-lg px-3 py-2 mb-4 border text-sm ${
          serverConfigOk === true
            ? 'bg-green-50 text-green-800 border-green-200'
            : serverConfigOk === false
            ? 'bg-red-50 text-red-800 border-red-200'
            : 'bg-gray-50 text-gray-600 border-gray-200'
        }`}>
          <div className="flex items-center gap-2">
            {checkingConfig ? (
              <><Loader className="w-4 h-4 animate-spin" /> Checking server configuration…</>
            ) : serverConfigOk === true ? (
              <>
                <CheckCircle className="w-4 h-4" />
                <span>Firebase service account configured ✓</span>
                {configDiag?.projectId && (
                  <span className="text-xs opacity-70 ml-1">({configDiag.projectId})</span>
                )}
              </>
            ) : serverConfigOk === false ? (
              <div className="w-full">
                <div className="flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 mt-0.5 flex-shrink-0" />
                  <div className="flex-1">
                    <p className="font-semibold">Firebase service account not configured correctly.</p>
                    {configError && (
                      <p className="text-xs mt-1 font-mono bg-red-100 rounded px-2 py-1 break-all">{configError}</p>
                    )}
                    <div className="mt-2 p-3 bg-red-100 rounded-lg text-xs space-y-1">
                      <p className="font-semibold">How to fix:</p>
                      <ol className="list-decimal list-inside space-y-1 text-red-700">
                        <li>Go to <strong>Firebase Console → Project Settings → Service Accounts</strong></li>
                        <li>Click <strong>"Generate new private key"</strong> and download the JSON file</li>
                        <li>Open the JSON file, copy its <strong>entire contents</strong></li>
                        <li>In the Figma Make dashboard, update the <strong>FIREBASE_SERVICE_ACCOUNT_KEY</strong> secret with that JSON</li>
                        <li>Click <strong>Retry</strong> below once done</li>
                      </ol>
                      {configDiag && (
                        <div className="mt-2">
                          <button
                            onClick={() => setShowDiag(v => !v)}
                            className="underline text-red-600 text-xs"
                          >
                            {showDiag ? 'Hide' : 'Show'} raw diagnostics
                          </button>
                          {showDiag && (
                            <pre className="mt-1 text-xs bg-white border border-red-200 rounded p-2 overflow-x-auto max-h-32">
                              {JSON.stringify(configDiag, null, 2)}
                            </pre>
                          )}
                        </div>
                      )}
                    </div>
                    <button onClick={checkServerConfig} className="underline text-red-700 text-xs mt-2">
                      Retry configuration check
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              <><Loader className="w-4 h-4 animate-spin" /> Checking…</>
            )}
          </div>
        </div>

        {/* Stats */}
        {loading ? (
          <div className="flex items-center gap-2 text-sm text-gray-500 py-4">
            <Loader className="w-4 h-4 animate-spin" />
            Loading member data from Firestore…
          </div>
        ) : (
          <div className="grid grid-cols-3 gap-4 mb-4">
            <div className="bg-gray-50 rounded-lg p-4 text-center border border-gray-200">
              <div className="text-3xl font-bold text-[var(--color-primary)]">{allMembers.length}</div>
              <div className="text-xs text-gray-500 mt-1">Total members in Firestore</div>
            </div>
            <div className="bg-green-50 rounded-lg p-4 text-center border border-green-200">
              <div className="text-3xl font-bold text-green-700">{activeCount}</div>
              <div className="text-xs text-green-600 mt-1">Have login accounts</div>
            </div>
            <div className="bg-orange-50 rounded-lg p-4 text-center border border-orange-200">
              <div className="text-3xl font-bold text-orange-700">{pendingCount}</div>
              <div className="text-xs text-orange-600 mt-1">Need accounts created</div>
            </div>
          </div>
        )}

        {allMembers.length === 0 && !loading && (
          <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 text-sm text-yellow-800 mb-4">
            <AlertCircle className="w-5 h-5 inline mr-2" />
            No members found in Firestore. Complete <strong>Step 1</strong> (CSV Import) first.
          </div>
        )}

        {/* Batch size + preview controls */}
        {pendingCount > 0 && (
          <div className="flex flex-wrap items-center gap-4 mb-4">
            <div className="flex items-center gap-2 text-sm">
              <label className="text-gray-600">Batch size:</label>
              <select
                value={batchSize}
                onChange={e => setBatchSize(Number(e.target.value))}
                className="border border-gray-300 rounded px-2 py-1 text-sm"
              >
                <option value={25}>25 per request</option>
                <option value={50}>50 per request</option>
                <option value={100}>100 per request</option>
              </select>
            </div>
            <Button variant="outline" size="sm" onClick={() => setShowPreview(v => !v)}>
              {showPreview ? <EyeOff className="w-4 h-4 mr-1" /> : <Eye className="w-4 h-4 mr-1" />}
              {showPreview ? 'Hide' : 'Preview'} pending members
            </Button>
            <Button variant="outline" size="sm" onClick={fetchMembers}>
              <RefreshCw className="w-4 h-4 mr-1" />
              Refresh
            </Button>
          </div>
        )}

        {/* Main action button */}
        {pendingCount > 0 && !summary && (
          <div>
            <Button
              onClick={handleCreateAccounts}
              disabled={processing || serverConfigOk === false}
              className="w-full sm:w-auto text-base py-3 px-8 bg-gradient-to-r from-green-600 to-emerald-600"
              size="lg"
            >
              {processing ? (
                <>
                  <Loader className="w-5 h-5 mr-2 animate-spin" />
                  Creating accounts… {progress.current}/{progress.total}
                </>
              ) : (
                <>
                  <UserPlus className="w-5 h-5 mr-2" />
                  Create Accounts for {pendingCount} Members
                </>
              )}
            </Button>

            {processing && (
              <div className="mt-3">
                <div className="h-2 bg-gray-200 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-green-500 to-emerald-500 transition-all duration-300"
                    style={{ width: `${progress.total ? (progress.current / progress.total) * 100 : 0}%` }}
                  />
                </div>
                <p className="text-xs text-gray-500 mt-1 text-right">
                  {progress.total ? Math.round((progress.current / progress.total) * 100) : 0}% complete
                  &nbsp;·&nbsp; Estimated time: ~{Math.ceil((progress.total - progress.current) * 0.15 / 60)} min remaining
                </p>
              </div>
            )}

            <p className="text-xs text-gray-500 mt-2">
              ⚠️ This may take {Math.ceil(pendingCount * 0.15 / 60)}–{Math.ceil(pendingCount * 0.25 / 60)} minutes
              for {pendingCount} members. Do not close this tab.
            </p>
          </div>
        )}

        {/* Result summary */}
        {summary && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="bg-green-50 border border-green-200 rounded-lg p-3 text-center">
                <div className="text-2xl font-bold text-green-700">{summary.created}</div>
                <div className="text-xs text-green-600">Accounts created</div>
              </div>
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 text-center">
                <div className="text-2xl font-bold text-blue-700">{summary.fixed}</div>
                <div className="text-xs text-blue-600">Existing (reset)</div>
              </div>
              <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-3 text-center">
                <div className="text-2xl font-bold text-yellow-700">{summary.partial}</div>
                <div className="text-xs text-yellow-600">Partial (needs fix)</div>
              </div>
              <div className="bg-red-50 border border-red-200 rounded-lg p-3 text-center">
                <div className="text-2xl font-bold text-red-700">{summary.errors}</div>
                <div className="text-xs text-red-600">Errors</div>
              </div>
            </div>

            {summary.created + summary.fixed > 0 && (
              <div className="bg-green-50 border border-green-200 rounded-lg p-4">
                <div className="flex items-start gap-3">
                  <CheckCircle className="w-6 h-6 text-green-600 flex-shrink-0" />
                  <div>
                    <p className="font-semibold text-green-800">
                      🎉 {summary.created + summary.fixed} members can now log in!
                    </p>
                    <p className="text-sm text-green-700 mt-1">
                      Members use their <strong>Member Code</strong> and password{' '}
                      <code className="bg-white border border-green-300 px-1 rounded text-xs">DPCG@MemberCode</code>{' '}
                      (e.g. <code className="bg-white border border-green-300 px-1 rounded text-xs">DPCG@O00667</code>).
                    </p>
                  </div>
                </div>
              </div>
            )}

            <div className="flex flex-wrap gap-2">
              {summary.errors + summary.partial > 0 && (
                <Button variant="outline" size="sm" onClick={downloadErrors}>
                  <Download className="w-4 h-4 mr-1" />
                  Download Error Log ({summary.errors + summary.partial})
                </Button>
              )}
              <Button variant="outline" size="sm" onClick={() => setShowResults(v => !v)}>
                {showResults ? <ChevronUp className="w-4 h-4 mr-1" /> : <ChevronDown className="w-4 h-4 mr-1" />}
                {showResults ? 'Hide' : 'Show'} all results
              </Button>
              {pendingCount > 0 && (
                <Button
                  size="sm"
                  onClick={() => { setSummary(null); }}
                  className="bg-gradient-to-r from-green-600 to-emerald-600"
                >
                  <RefreshCw className="w-4 h-4 mr-1" />
                  Retry remaining ({pendingCount})
                </Button>
              )}
            </div>

            {showResults && (
              <div className="max-h-64 overflow-y-auto border border-gray-200 rounded-lg">
                <table className="w-full text-xs">
                  <thead className="bg-gray-50 sticky top-0">
                    <tr>
                      <th className="p-2 text-left text-gray-600">Code</th>
                      <th className="p-2 text-left text-gray-600">Status</th>
                      <th className="p-2 text-left text-gray-600">Message</th>
                    </tr>
                  </thead>
                  <tbody>
                    {summary.results.map((r, i) => (
                      <tr key={i} className={`border-b border-gray-100 ${
                        r.status === 'error' ? 'bg-red-50' :
                        r.status === 'partial' ? 'bg-yellow-50' :
                        'hover:bg-gray-50'
                      }`}>
                        <td className="p-2 font-mono font-semibold text-[var(--color-primary)]">{r.mbrCode}</td>
                        <td className="p-2">
                          <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${
                            r.status === 'created' ? 'bg-green-100 text-green-800' :
                            r.status === 'fixed'   ? 'bg-blue-100 text-blue-800' :
                            r.status === 'partial' ? 'bg-yellow-100 text-yellow-800' :
                            'bg-red-100 text-red-800'
                          }`}>
                            {r.status}
                          </span>
                        </td>
                        <td className="p-2 text-gray-600 text-xs">{r.message}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {pendingCount === 0 && allMembers.length > 0 && !loading && (
          <div className="bg-green-50 border border-green-200 rounded-lg p-4 text-center">
            <CheckCircle className="w-8 h-8 text-green-600 mx-auto mb-2" />
            <p className="font-semibold text-green-800">All {activeCount} members have login accounts!</p>
            <p className="text-sm text-green-700 mt-1">Onboarding is complete.</p>
          </div>
        )}
      </Card>

      {/* ── Pending members preview ─────────────────────────────── */}
      {showPreview && pendingCount > 0 && (
        <Card>
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-semibold">Pending Members — Need Accounts ({pendingCount})</h3>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
              <input
                type="text"
                value={previewSearch}
                onChange={e => setPreviewSearch(e.target.value)}
                placeholder="Filter…"
                className="pl-9 pr-3 py-2 border border-gray-300 rounded-lg text-sm w-48 focus:ring-2 focus:ring-[var(--color-primary)]"
              />
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-gray-50 border-b border-gray-200">
                  <th className="p-2 text-left text-xs font-semibold text-gray-600">Code</th>
                  <th className="p-2 text-left text-xs font-semibold text-gray-600">Name</th>
                  <th className="p-2 text-left text-xs font-semibold text-gray-600">Category</th>
                  <th className="p-2 text-left text-xs font-semibold text-gray-600">Synthetic Email</th>
                  <th className="p-2 text-left text-xs font-semibold text-gray-600">Password</th>
                </tr>
              </thead>
              <tbody>
                {filteredPreview.map(m => (
                  <tr key={m.id} className="border-b border-gray-100 hover:bg-gray-50">
                    <td className="p-2 font-mono font-semibold text-xs text-[var(--color-primary)]">{m.mbr_code}</td>
                    <td className="p-2 text-xs">{m.mbr_full_name || `${m.mbr_firstname} ${m.mbr_lastname}`}</td>
                    <td className="p-2 text-xs text-gray-600">{(m.mbr_category || '').replace(' MEMBERS', '')}</td>
                    <td className="p-2 text-xs text-gray-500 font-mono">{m.mbr_code.toLowerCase()}@members.dpcg.club</td>
                    <td className="p-2 text-xs text-gray-500 font-mono">DPCG@{m.mbr_code}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="text-xs text-gray-400 mt-2">
            Showing {filteredPreview.length} of {pendingCount} pending members.
          </p>
        </Card>
      )}
    </div>
  );
}