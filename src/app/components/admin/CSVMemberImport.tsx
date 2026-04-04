/**
 * CSVMemberImport.tsx  —  Step 1 of the Member Onboarding Hub
 *
 * • Auto-loads the bundled 1,159-member CSV
 * • Shows Firestore count vs CSV count (with diff / orphan warning)
 * • "Purge Orphan Records" — always visible, calls server to delete
 *   Firestore docs NOT in the 1,159-code CSV set
 * • "Import to Firestore" — batch-writes all 1,159 members
 */

import React, { useState, useCallback, useEffect } from 'react';
import { Card } from '../Card';
import { Button } from '../Button';
import {
  Upload, CheckCircle, AlertCircle, Database, FileText,
  Eye, EyeOff, RefreshCw, ChevronDown, ChevronUp,
  Search, Loader, Trash2, AlertTriangle, Info,
} from 'lucide-react';
import { db } from '../../../../utils/firebase/config';
import {
  writeBatch,
  doc,
  collection,
  getDocs,
} from 'firebase/firestore';
import { projectId, publicAnonKey } from '/utils/supabase/info';

// Bundled CSV — loaded via Vite ?raw import
// eslint-disable-next-line @typescript-eslint/ban-ts-comment
// @ts-ignore
import bundledCSV from '../../../imports/DPCG_Members_Import.csv?raw';

// ── Constants ────────────────────────────────────────────────────────────────

const SERVER = `https://${projectId}.supabase.co/functions/v1/make-server-34703121`;

// ── Types ────────────────────────────────────────────────────────────────────

interface ParsedMember {
  id: string;
  data: Record<string, any>;
  validationErrors: string[];
}

interface ImportResult {
  total: number;
  success: number;
  skipped: number;
  errors: number;
  errorDetails: Array<{ code: string; message: string }>;
}

// ── Helpers ──────────────────────────────────────────────────────────────────

function parseFullName(fullName: string) {
  const parts = fullName.trim().split(/\s+/).filter(Boolean);
  if (parts.length >= 3) return { firstName: parts[0], midName: parts.slice(1, -1).join(' '), lastName: parts[parts.length - 1] };
  if (parts.length === 2) return { firstName: parts[0], midName: '', lastName: parts[1] };
  return { firstName: parts[0] || '', midName: '', lastName: '' };
}

function parseCSV(text: string): Array<Record<string, string>> {
  const lines = text.replace(/\r\n/g, '\n').replace(/\r/g, '\n').split('\n');
  const nonEmpty = lines.filter(l => l.trim());
  if (nonEmpty.length < 2) return [];
  const headers = nonEmpty[0].split(',').map(h => h.trim());
  const records: Array<Record<string, string>> = [];
  for (let i = 1; i < nonEmpty.length; i++) {
    const line = nonEmpty[i].trim();
    if (!line) continue;
    const values = line.split(',');
    const rec: Record<string, string> = {};
    headers.forEach((h, idx) => { rec[h] = (values[idx] ?? '').trim(); });
    records.push(rec);
  }
  return records;
}

function csvRowToMember(row: Record<string, string>): ParsedMember {
  const errors: string[] = [];
  const memberCode = (row.memberCode ?? '').trim().toUpperCase();
  if (!memberCode) errors.push('Missing memberCode');
  const fullName = (row.fullName ?? '').trim();
  if (!fullName) errors.push('Missing fullName');
  const { firstName, midName, lastName } = parseFullName(fullName);
  const rawEmail = (row.email ?? '').trim().toLowerCase();
  const syntheticEmail = memberCode ? `${memberCode.toLowerCase()}@members.dpcg.club` : '';
  const mbr_email = (rawEmail && rawEmail.includes('@')) ? rawEmail : syntheticEmail;
  return {
    id: memberCode,
    validationErrors: errors,
    data: {
      mbr_code: memberCode,
      title: (row.title ?? '').trim(),
      mbr_firstname: firstName,
      mbr_midname: midName,
      mbr_lastname: lastName,
      mbr_full_name: fullName,
      mbr_category: (row.category ?? '').trim(),
      mbr_dob: (row.dateOfBirth ?? '').trim(),
      joining_date: (row.joiningDate ?? '').trim(),
      valid_until: (row.validUntil ?? '').trim(),
      status: (row.status ?? 'Active').trim(),
      mbr_mobile: (row.mobileNumber ?? '').trim(),
      mbr_email,
      address: (row.address ?? '').trim(),
      auth_user_id: null,
      account_status: 'pending',
      role: 'member',
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    },
  };
}

// ── Component ────────────────────────────────────────────────────────────────

export function CSVMemberImport() {
  // CSV state
  const [parsedMembers,  setParsedMembers]  = useState<ParsedMember[]>([]);
  const [fileName,       setFileName]       = useState('');
  const [loadingCSV,     setLoadingCSV]     = useState(false);

  // Firestore count state
  const [fsCount,        setFsCount]        = useState<number | null>(null);
  const [fsCountError,   setFsCountError]   = useState('');
  const [checkingCount,  setCheckingCount]  = useState(false);

  // Purge state
  const [purging,        setPurging]        = useState(false);
  const [purgeLog,       setPurgeLog]       = useState<string[]>([]);
  const [purgeError,     setPurgeError]     = useState('');
  const [purgeSuccess,   setPurgeSuccess]   = useState('');
  const [confirmPurge,   setConfirmPurge]   = useState(false);

  // Import state
  const [importing,      setImporting]      = useState(false);
  const [progress,       setProgress]       = useState({ current: 0, total: 0 });
  const [importResult,   setImportResult]   = useState<ImportResult | null>(null);
  const [showErrors,     setShowErrors]     = useState(false);

  // Preview state
  const [showPreview,    setShowPreview]    = useState(false);
  const [previewSearch,  setPreviewSearch]  = useState('');

  // ── Load bundled CSV ────────────────────────────────────────────────────────
  useEffect(() => { loadBundledCSV(); }, []);

  const loadBundledCSV = async () => {
    setLoadingCSV(true);
    try {
      if (typeof bundledCSV === 'string' && bundledCSV.trim().length > 0) {
        const parsed = parseCSV(bundledCSV).map(csvRowToMember);
        setParsedMembers(parsed);
        setFileName(`DPCG_Members_Import.csv — ${parsed.length} members loaded`);
      } else {
        throw new Error('bundled CSV empty');
      }
    } catch {
      try {
        const r = await fetch('/src/imports/DPCG_Members_Import.csv');
        if (r.ok) {
          const parsed = parseCSV(await r.text()).map(csvRowToMember);
          setParsedMembers(parsed);
          setFileName(`DPCG_Members_Import.csv (fetched) — ${parsed.length} members`);
        }
      } catch (e2) { console.error('CSV load failed', e2); }
    } finally {
      setLoadingCSV(false);
    }
  };

  // Once CSV is loaded, auto-check Firestore
  useEffect(() => {
    if (parsedMembers.length > 0) refreshFsCount();
  }, [parsedMembers.length]);

  // ── Check Firestore count ───────────────────────────────────────────────────
  const refreshFsCount = async () => {
    setCheckingCount(true);
    setFsCountError('');
    try {
      // Try server endpoint first (uses service account, more reliable)
      const resp = await fetch(`${SERVER}/admin/firestore-members-count`, {
        headers: { 'Authorization': `Bearer ${publicAnonKey}` },
      });
      if (resp.ok) {
        const data = await resp.json();
        if (typeof data.count === 'number') {
          setFsCount(data.count);
          setCheckingCount(false);
          return;
        }
      }
      throw new Error('Server count failed, falling back to client SDK');
    } catch (serverErr) {
      // Fallback: Firebase client SDK
      try {
        const snap = await getDocs(collection(db, 'members'));
        setFsCount(snap.size);
      } catch (sdkErr: any) {
        setFsCountError(`Could not read Firestore: ${sdkErr.message}`);
        setFsCount(null);
      }
    } finally {
      setCheckingCount(false);
    }
  };

  // ── File upload ─────────────────────────────────────────────────────────────
  const handleFileUpload = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImportResult(null);
    const reader = new FileReader();
    reader.onload = evt => {
      const parsed = parseCSV(evt.target?.result as string).map(csvRowToMember);
      setParsedMembers(parsed);
      setFileName(file.name);
      setFsCount(null);
    };
    reader.readAsText(file);
  }, []);

  // ── Purge orphan documents ──────────────────────────────────────────────────
  const handlePurge = async () => {
    if (parsedMembers.length === 0 || purging) return;
    setPurging(true);
    setPurgeError('');
    setPurgeSuccess('');
    setPurgeLog([]);
    setConfirmPurge(false);

    const validCodes = parsedMembers
      .filter(m => m.validationErrors.length === 0)
      .map(m => m.id);

    setPurgeLog(prev => [...prev, `Sending ${validCodes.length} valid codes to server…`]);

    try {
      const resp = await fetch(`${SERVER}/admin/purge-orphan-members`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${publicAnonKey}`,
        },
        body: JSON.stringify({ validCodes }),
      });
      const data = await resp.json();

      if (!resp.ok) {
        setPurgeError(data.error || `Server error ${resp.status}`);
        setPurgeLog(prev => [...prev, `❌ Error: ${data.error || resp.status}`]);
      } else {
        setPurgeLog(prev => [
          ...prev,
          `📊 Firestore had ${data.totalFound} documents`,
          `✅ Valid member codes: ${data.validCount}`,
          `🗑️  Orphan IDs deleted: ${data.deletedCount}`,
          ...(data.errorCount > 0 ? [`⚠️ ${data.errorCount} deletions failed`] : []),
          ...(data.orphanIdsSample?.length ? [`Sample orphan IDs: ${data.orphanIdsSample.slice(0, 5).join(', ')}…`] : []),
        ]);
        setPurgeSuccess(data.message || `Deleted ${data.deletedCount} orphan records.`);
        await refreshFsCount();
      }
    } catch (err: any) {
      setPurgeError(`Network error: ${err.message}`);
    } finally {
      setPurging(false);
    }
  };

  // ── Import to Firestore ─────────────────────────────────────────────────────
  const handleImport = async () => {
    if (parsedMembers.length === 0 || importing) return;
    setImporting(true);
    setImportResult(null);
    setProgress({ current: 0, total: parsedMembers.length });

    const result: ImportResult = { total: parsedMembers.length, success: 0, skipped: 0, errors: 0, errorDetails: [] };
    const CHUNK = 400;
    let processed = 0;

    for (let i = 0; i < parsedMembers.length; i += CHUNK) {
      const chunk = parsedMembers.slice(i, i + CHUNK);
      const batch = writeBatch(db);
      let ops = 0;

      for (const member of chunk) {
        if (member.validationErrors.length > 0) {
          result.errors++;
          result.errorDetails.push({ code: member.id || '?', message: member.validationErrors.join('; ') });
          processed++;
          continue;
        }
        // merge:true preserves auth_user_id for members already created
        batch.set(doc(db, 'members', member.id), { ...member.data, updated_at: new Date().toISOString() }, { merge: true });
        ops++;
        processed++;
      }

      if (ops > 0) {
        try {
          await batch.commit();
          result.success += ops;
        } catch (err: any) {
          result.errors += ops;
          result.errorDetails.push({ code: 'BATCH_ERROR', message: err.message });
        }
      }
      setProgress({ current: Math.min(processed, parsedMembers.length), total: parsedMembers.length });
    }

    setImportResult(result);
    setImporting(false);
    await refreshFsCount();
  };

  // ── Derived ─────────────────────────────────────────────────────────────────
  const valid   = parsedMembers.filter(m => m.validationErrors.length === 0).length;
  const invalid = parsedMembers.filter(m => m.validationErrors.length  > 0).length;
  const orphans = fsCount !== null ? Math.max(0, fsCount - parsedMembers.length) : null;

  const categories = parsedMembers.reduce<Record<string, number>>((acc, m) => {
    const cat = (m.data.mbr_category || 'Unknown').replace(' MEMBERS', '');
    acc[cat] = (acc[cat] || 0) + 1;
    return acc;
  }, {});

  const filteredPreview = parsedMembers
    .filter(m => !previewSearch
      || m.id.includes(previewSearch.toUpperCase())
      || (m.data.mbr_full_name || '').toLowerCase().includes(previewSearch.toLowerCase()))
    .slice(0, 50);

  // ── Render ───────────────────────────────────────────────────────────────────
  return (
    <div className="space-y-5">

      {/* ══ CARD 1 — Header + CSV info ══════════════════════════════════════════ */}
      <Card>
        <div className="flex items-start justify-between mb-3">
          <div>
            <h2 className="text-xl font-bold text-[var(--color-primary)] mb-1">
              Step 1: Import Member Data into Firestore
            </h2>
            <p className="text-sm text-[var(--color-text-secondary)]">
              Import all 1,159 DPCG members from the bundled CSV.
              Each document ID = member code (e.g. <code className="bg-gray-100 px-1 rounded text-xs">G01270</code>).
            </p>
          </div>
          <Database className="w-10 h-10 text-[var(--color-primary)] opacity-50 flex-shrink-0 ml-4" />
        </div>

        <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 mb-4 text-sm text-blue-800">
          <strong>🔐 Login after onboarding:</strong>{' '}
          Code <code className="bg-white px-1 rounded text-xs">O00667</code> →
          password <code className="bg-white px-1 rounded text-xs">DPCG@O00667</code> →
          email <code className="bg-white px-1 rounded text-xs">o00667@members.dpcg.club</code>
        </div>

        {loadingCSV ? (
          <div className="flex items-center gap-2 text-sm text-gray-500"><Loader className="w-4 h-4 animate-spin" /> Loading CSV…</div>
        ) : parsedMembers.length > 0 ? (
          <>
            <div className="flex flex-wrap items-center gap-3 mb-3">
              <div className="flex items-center gap-2 bg-green-50 border border-green-200 rounded-lg px-3 py-2">
                <FileText className="w-4 h-4 text-green-600" />
                <span className="text-sm font-medium text-green-800">{fileName}</span>
              </div>
              {invalid > 0 && <span className="text-sm text-red-600">({invalid} invalid rows)</span>}
            </div>

            {/* Category breakdown */}
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2 mb-4">
              {Object.entries(categories).sort((a, b) => b[1] - a[1]).map(([cat, count]) => (
                <div key={cat} className="bg-gray-50 rounded-lg p-2 text-center border border-gray-200">
                  <div className="text-xl font-bold text-[var(--color-primary)]">{count}</div>
                  <div className="text-xs text-gray-600 mt-0.5 leading-tight">{cat}</div>
                </div>
              ))}
            </div>
          </>
        ) : null}

        <div className="flex flex-wrap items-center gap-3">
          <label className="flex items-center gap-2 px-3 py-2 border-2 border-dashed border-gray-300 rounded-lg cursor-pointer hover:border-[var(--color-primary)] text-sm text-gray-600 transition-colors">
            <Upload className="w-4 h-4" /> Upload different CSV
            <input type="file" accept=".csv,.txt" className="hidden" onChange={handleFileUpload} />
          </label>
          {parsedMembers.length > 0 && (
            <Button variant="outline" size="sm" onClick={() => setShowPreview(v => !v)}>
              {showPreview ? <EyeOff className="w-4 h-4 mr-1" /> : <Eye className="w-4 h-4 mr-1" />}
              {showPreview ? 'Hide' : 'Preview'} Data
            </Button>
          )}
        </div>
      </Card>

      {/* ══ CARD 2 — Firestore Status & Purge (ALWAYS VISIBLE) ═════════════════ */}
      <Card>
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-bold text-gray-800 flex items-center gap-2">
            <Database className="w-5 h-5 text-[var(--color-primary)]" />
            Firestore Status &amp; Cleanup
          </h3>
          <Button
            variant="outline"
            size="sm"
            onClick={refreshFsCount}
            disabled={checkingCount}
          >
            <RefreshCw className={`w-4 h-4 mr-1 ${checkingCount ? 'animate-spin' : ''}`} />
            {checkingCount ? 'Checking…' : 'Refresh Count'}
          </Button>
        </div>

        {/* Count comparison */}
        <div className="grid grid-cols-3 gap-3 mb-4">
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 text-center">
            <div className="text-2xl font-bold text-blue-700">{parsedMembers.length}</div>
            <div className="text-xs text-blue-600 mt-1">CSV members</div>
          </div>
          <div className={`border rounded-lg p-3 text-center ${
            fsCount === null
              ? 'bg-gray-50 border-gray-200'
              : fsCount === parsedMembers.length
              ? 'bg-green-50 border-green-200'
              : 'bg-amber-50 border-amber-300'
          }`}>
            {checkingCount
              ? <Loader className="w-6 h-6 animate-spin text-gray-400 mx-auto" />
              : <div className={`text-2xl font-bold ${
                  fsCount === null ? 'text-gray-400' : fsCount === parsedMembers.length ? 'text-green-700' : 'text-amber-700'
                }`}>{fsCount ?? '—'}</div>
            }
            <div className="text-xs text-gray-600 mt-1">Firestore docs</div>
          </div>
          <div className={`border rounded-lg p-3 text-center ${
            orphans === null
              ? 'bg-gray-50 border-gray-200'
              : orphans === 0
              ? 'bg-green-50 border-green-200'
              : 'bg-red-50 border-red-200'
          }`}>
            <div className={`text-2xl font-bold ${
              orphans === null ? 'text-gray-400' : orphans === 0 ? 'text-green-700' : 'text-red-700'
            }`}>{orphans ?? '—'}</div>
            <div className="text-xs text-gray-600 mt-1">Orphan docs</div>
          </div>
        </div>

        {fsCountError && (
          <div className="bg-red-50 border border-red-200 rounded-lg p-3 text-sm text-red-700 mb-4 flex items-start gap-2">
            <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
            {fsCountError}
          </div>
        )}

        {fsCount !== null && fsCount === parsedMembers.length && (
          <div className="bg-green-50 border border-green-200 rounded-lg p-3 flex items-center gap-2 text-sm text-green-800 mb-4">
            <CheckCircle className="w-4 h-4 text-green-600 flex-shrink-0" />
            Firestore is clean — exactly {fsCount} records, matching the CSV.
          </div>
        )}

        {fsCount !== null && fsCount !== parsedMembers.length && (
          <div className="bg-amber-50 border border-amber-300 rounded-lg p-3 text-sm text-amber-800 mb-4">
            <div className="flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 text-amber-600 flex-shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold">
                  Firestore has {fsCount} records but CSV has {parsedMembers.length} —
                  that's <strong>{Math.abs(fsCount - parsedMembers.length)}</strong> extra
                  {fsCount > parsedMembers.length ? ' orphan' : ' missing'} documents.
                </p>
                <p className="mt-1 text-xs">
                  Orphan docs are left over from a previous import that used auto-generated IDs
                  instead of member codes. Click <strong>"Purge Orphan Records"</strong> below
                  to clean them up.
                </p>
              </div>
            </div>
          </div>
        )}

        {/* ── Purge section — ALWAYS RENDERED ─────────────────────────── */}
        <div className="border-t border-gray-200 pt-4">
          <div className="flex items-center gap-2 mb-2">
            <Trash2 className="w-4 h-4 text-red-500" />
            <h4 className="font-semibold text-gray-800">Purge Orphan Records</h4>
          </div>
          <p className="text-xs text-gray-600 mb-3">
            Permanently deletes every Firestore <code className="bg-gray-100 px-1 rounded">/members</code> document
            whose ID is <em>not</em> one of the {valid} valid member codes in the CSV.
            Documents that <em>are</em> valid keep their <code className="bg-gray-100 px-1 rounded">auth_user_id</code> intact.
          </p>

          {/* Success / error feedback */}
          {purgeSuccess && (
            <div className="bg-green-50 border border-green-300 rounded-lg p-3 text-sm text-green-800 mb-3 flex items-start gap-2">
              <CheckCircle className="w-4 h-4 text-green-600 flex-shrink-0 mt-0.5" />
              {purgeSuccess}
            </div>
          )}
          {purgeError && (
            <div className="bg-red-50 border border-red-300 rounded-lg p-3 text-sm text-red-800 mb-3 font-mono break-all flex items-start gap-2">
              <AlertCircle className="w-4 h-4 text-red-600 flex-shrink-0 mt-0.5" />
              {purgeError}
            </div>
          )}
          {purgeLog.length > 0 && (
            <div className="bg-gray-900 text-green-300 font-mono text-xs rounded-lg p-3 mb-3 space-y-1">
              {purgeLog.map((line, i) => <div key={i}>{line}</div>)}
            </div>
          )}

          {!confirmPurge ? (
            <Button
              size="sm"
              onClick={() => setConfirmPurge(true)}
              disabled={purging || parsedMembers.length === 0}
              className="bg-red-600 hover:bg-red-700 text-white border-0 font-semibold"
            >
              {purging
                ? <><Loader className="w-4 h-4 mr-1 animate-spin" />Purging…</>
                : <><Trash2 className="w-4 h-4 mr-1" />
                    Purge Orphan Records
                    {orphans !== null && orphans > 0 ? ` (${orphans} docs)` : ''}
                  </>
              }
            </Button>
          ) : (
            <div className="flex flex-wrap items-center gap-3 bg-red-50 border border-red-300 rounded-lg p-3">
              <AlertTriangle className="w-5 h-5 text-red-600 flex-shrink-0" />
              <span className="text-sm font-semibold text-red-800 flex-1">
                This will permanently delete all orphan Firestore docs. Cannot be undone.
              </span>
              <Button
                size="sm"
                onClick={handlePurge}
                disabled={purging}
                className="bg-red-700 hover:bg-red-800 text-white border-0"
              >
                {purging ? <><Loader className="w-4 h-4 mr-1 animate-spin" />Purging…</> : '✓ Yes, Purge Now'}
              </Button>
              <Button size="sm" variant="outline" onClick={() => setConfirmPurge(false)}>
                Cancel
              </Button>
            </div>
          )}
        </div>
      </Card>

      {/* ══ CARD 3 — Import button ══════════════════════════════════════════════ */}
      <Card>
        <h3 className="font-bold text-gray-800 mb-3 flex items-center gap-2">
          <Database className="w-5 h-5 text-[var(--color-primary)]" />
          Import / Re-import Members to Firestore
        </h3>

        <div className="flex items-center gap-2 text-xs text-gray-500 mb-4 bg-gray-50 border border-gray-200 rounded-lg p-3">
          <Info className="w-4 h-4 flex-shrink-0 text-gray-400" />
          Uses <strong>merge mode</strong> — existing <code>auth_user_id</code> values are preserved.
          Safe to run multiple times. Always imports exactly {valid} valid records from the CSV.
        </div>

        {!importResult ? (
          <div>
            <Button
              onClick={handleImport}
              disabled={importing || valid === 0}
              size="lg"
              className="w-full sm:w-auto text-base py-3 px-8 bg-gradient-to-r from-[var(--color-primary)] to-blue-700"
            >
              {importing ? (
                <><Loader className="w-5 h-5 mr-2 animate-spin" />Importing… {progress.current}/{progress.total}</>
              ) : (
                <><Database className="w-5 h-5 mr-2" />
                  {fsCount === parsedMembers.length
                    ? `Re-import ${valid} Members (refresh Firestore)`
                    : `Import ${valid} Members to Firestore`}
                </>
              )}
            </Button>

            {importing && (
              <div className="mt-3">
                <div className="h-2 bg-gray-200 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-[var(--color-primary)] to-blue-500 transition-all duration-300"
                    style={{ width: `${progress.total ? (progress.current / progress.total) * 100 : 0}%` }}
                  />
                </div>
                <p className="text-xs text-gray-500 mt-1 text-right">
                  {progress.total ? Math.round((progress.current / progress.total) * 100) : 0}%
                </p>
              </div>
            )}
          </div>
        ) : (
          <div className="space-y-3">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {[
                { label: 'Imported', val: importResult.success, color: 'green' },
                { label: 'Skipped', val: importResult.skipped,  color: 'yellow' },
                { label: 'Errors',  val: importResult.errors,   color: 'red' },
                { label: 'Total',   val: importResult.total,    color: 'blue' },
              ].map(({ label, val, color }) => (
                <div key={label} className={`bg-${color}-50 border border-${color}-200 rounded-lg p-3 text-center`}>
                  <div className={`text-2xl font-bold text-${color}-700`}>{val}</div>
                  <div className={`text-xs text-${color}-600`}>{label}</div>
                </div>
              ))}
            </div>

            {importResult.success > 0 && (
              <div className="bg-green-50 border border-green-200 rounded-lg p-3 flex items-start gap-3">
                <CheckCircle className="w-5 h-5 text-green-600 flex-shrink-0 mt-0.5" />
                <div>
                  <p className="text-sm font-semibold text-green-800">
                    ✅ {importResult.success} members imported successfully!
                  </p>
                  <p className="text-xs text-green-700 mt-0.5">
                    Proceed to <strong>Step 2</strong> to create Firebase Auth login accounts.
                  </p>
                </div>
              </div>
            )}

            {importResult.errorDetails.length > 0 && (
              <div>
                <button
                  onClick={() => setShowErrors(v => !v)}
                  className="flex items-center gap-1 text-sm text-red-600 hover:text-red-800"
                >
                  {showErrors ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                  {showErrors ? 'Hide' : 'Show'} {importResult.errorDetails.length} errors
                </button>
                {showErrors && (
                  <div className="mt-2 max-h-40 overflow-y-auto bg-red-50 rounded-lg p-3 space-y-1">
                    {importResult.errorDetails.map((e, i) => (
                      <div key={i} className="text-xs text-red-800 font-mono">{e.code}: {e.message}</div>
                    ))}
                  </div>
                )}
              </div>
            )}

            <Button variant="outline" size="sm" onClick={() => setImportResult(null)}>
              <RefreshCw className="w-4 h-4 mr-1" /> Reset
            </Button>
          </div>
        )}
      </Card>

      {/* ══ CARD 4 — Data Preview ═══════════════════════════════════════════════ */}
      {showPreview && parsedMembers.length > 0 && (
        <Card>
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-semibold">Data Preview (first 50 of {parsedMembers.length})</h3>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
              <input
                type="text"
                value={previewSearch}
                onChange={e => setPreviewSearch(e.target.value)}
                placeholder="Filter by code or name…"
                className="pl-9 pr-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-[var(--color-primary)] w-52"
              />
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-gray-50 border-b border-gray-200">
                  {['Code', 'Name', 'Category', 'Email', 'Mobile', 'Status'].map(h => (
                    <th key={h} className="text-left p-2 text-xs font-semibold text-gray-600 whitespace-nowrap">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {filteredPreview.map(m => (
                  <tr key={m.id} className={`border-b border-gray-100 hover:bg-gray-50 ${m.validationErrors.length ? 'bg-red-50' : ''}`}>
                    <td className="p-2 font-mono text-xs font-semibold text-[var(--color-primary)]">{m.id}</td>
                    <td className="p-2 text-xs">{m.data.mbr_full_name}</td>
                    <td className="p-2 text-xs text-gray-600">{(m.data.mbr_category || '').replace(' MEMBERS', '')}</td>
                    <td className="p-2 text-xs text-gray-600 max-w-[160px] truncate">{m.data.mbr_email}</td>
                    <td className="p-2 text-xs text-gray-600">{m.data.mbr_mobile || '—'}</td>
                    <td className="p-2">
                      {m.validationErrors.length > 0
                        ? <span className="text-xs bg-red-100 text-red-700 px-2 py-0.5 rounded-full">❌ {m.validationErrors[0]}</span>
                        : <span className="text-xs bg-green-100 text-green-700 px-2 py-0.5 rounded-full">✓ Valid</span>
                      }
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {filteredPreview.length === 0 && (
              <p className="text-sm text-gray-500 text-center py-6">No records match your filter.</p>
            )}
          </div>
          <p className="text-xs text-gray-400 mt-2">Showing {filteredPreview.length} of {parsedMembers.length} total.</p>
        </Card>
      )}
    </div>
  );
}
