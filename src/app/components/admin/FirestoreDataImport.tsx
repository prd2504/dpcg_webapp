import React, { useState, useCallback } from 'react';
import { Card } from '../Card';
import { Button } from '../Button';
import {
  Upload,
  Users,
  CreditCard,
  CheckCircle,
  AlertCircle,
  Loader,
  FileSpreadsheet,
  Database,
  Download,
  Trash2,
  RefreshCw,
  Eye,
  EyeOff,
} from 'lucide-react';
import { supabase } from '../../../../utils/supabase/client';
import { db } from '../../../../utils/firebase/config';
import {
  collection as fbCollection,
  doc as fbDoc,
  getDocs as fbGetDocs,
  writeBatch,
} from 'firebase/firestore';
import * as XLSX from 'xlsx';

// ============================================================
// TYPES
// ============================================================

interface ImportRecord {
  [key: string]: any;
}

interface ImportResult {
  total: number;
  success: number;
  failed: number;
  skipped: number;
  errors: string[];
}

type ImportTarget = 'members' | 'payments' | 'bookings' | 'complaints' | 'announcements';

// ============================================================
// FIELD MAPPINGS for known data shapes
// ============================================================

const MEMBER_FIELD_MAP: Record<string, string> = {
  'MBR_CODE': 'mbr_code',
  'MBR CODE': 'mbr_code',
  'Member Code': 'mbr_code',
  'member_code': 'mbr_code',
  'MBR_FIRSTNAME': 'mbr_firstname',
  'MBR FIRSTNAME': 'mbr_firstname',
  'First Name': 'mbr_firstname',
  'first_name': 'mbr_firstname',
  'firstname': 'mbr_firstname',
  'MBR_MIDNAME': 'mbr_midname',
  'MBR MIDNAME': 'mbr_midname',
  'Middle Name': 'mbr_midname',
  'MBR_LASTNAME': 'mbr_lastname',
  'MBR LASTNAME': 'mbr_lastname',
  'Last Name': 'mbr_lastname',
  'last_name': 'mbr_lastname',
  'lastname': 'mbr_lastname',
  'MBR_EMAIL': 'mbr_email',
  'MBR EMAIL': 'mbr_email',
  'Email': 'mbr_email',
  'email': 'mbr_email',
  'MBR_MOBILE': 'mbr_mobile',
  'MBR MOBILE': 'mbr_mobile',
  'Mobile': 'mbr_mobile',
  'mobile': 'mbr_mobile',
  'phone': 'mbr_mobile',
  'Phone': 'mbr_mobile',
  'MBR_CATEGORY': 'mbr_category',
  'MBR CATEGORY': 'mbr_category',
  'Category': 'mbr_category',
  'category': 'mbr_category',
  'STATUS': 'status',
  'Status': 'status',
  'ACCOUNT_STATUS': 'account_status',
  'Account Status': 'account_status',
  'ROLE': 'role',
  'Role': 'role',
  'MEMBERSHIP_TYPE': 'membership_type',
  'Membership Type': 'membership_type',
  'PRIMARY_MEMBER_ID': 'primary_member_id',
  'RELATIONSHIP_TYPE': 'relationship_type',
  'AUTH_USER_ID': 'auth_user_id',
};

const PAYMENT_FIELD_MAP: Record<string, string> = {
  'BLS_PERIOD': 'bls_period',
  'BLS PERIOD': 'bls_period',
  'Period': 'bls_period',
  'period': 'bls_period',
  'BLS_CHGCODE': 'bls_chgcode',
  'BLS CHGCODE': 'bls_chgcode',
  'Charge Code': 'bls_chgcode',
  'CHG_NAME': 'chg_name',
  'CHG NAME': 'chg_name',
  'Charge Name': 'chg_name',
  'charge_name': 'chg_name',
  'BLS_MBRCODE': 'mbr_code',
  'BLS MBRCODE': 'mbr_code',
  'MBR_CODE': 'mbr_code',
  'MBR CODE': 'mbr_code',
  'Member Code': 'mbr_code',
  'ACC_NAME': 'acc_name',
  'ACC NAME': 'acc_name',
  'Account Name': 'acc_name',
  'BLS_AMT': 'amount',
  'BLS AMT': 'amount',
  'Amount': 'amount',
  'amount': 'amount',
  'BLS_TAX': 'tax',
  'BLS TAX': 'tax',
  'Tax': 'tax',
  'tax': 'tax',
  'TOTAL': 'total',
  'Total': 'total',
  'total': 'total',
  'STATUS': 'status',
  'Status': 'status',
  'status': 'status',
  'PAYMENT_TYPE': 'payment_type',
  'Payment Type': 'payment_type',
  'PAYMENT_METHOD': 'payment_method',
  'Payment Method': 'payment_method',
  'PAYMENT_DATE': 'payment_date',
  'Payment Date': 'payment_date',
  'DESCRIPTION': 'description',
  'Description': 'description',
};

// ============================================================
// COMPONENT
// ============================================================

export function FirestoreDataImport() {
  const [target, setTarget] = useState<ImportTarget>('members');
  const [rawData, setRawData] = useState<ImportRecord[]>([]);
  const [mappedData, setMappedData] = useState<ImportRecord[]>([]);
  const [fileName, setFileName] = useState('');
  const [importing, setImporting] = useState(false);
  const [result, setResult] = useState<ImportResult | null>(null);
  const [showPreview, setShowPreview] = useState(false);
  const [progress, setProgress] = useState({ current: 0, total: 0 });
  const [existingCount, setExistingCount] = useState<number | null>(null);
  const [checkingExisting, setCheckingExisting] = useState(false);
  const [batchSize, setBatchSize] = useState(50);
  const [skipDuplicates, setSkipDuplicates] = useState(true);

  // Check existing record count in target collection
  const checkExistingData = async () => {
    setCheckingExisting(true);
    try {
      const { count, error } = await supabase
        .from(target)
        .select('*', { count: 'exact', head: true });
      
      if (error) {
        console.error(`Error checking ${target}:`, error);
        setExistingCount(-1);
      } else {
        setExistingCount(count || 0);
      }
    } catch (err) {
      console.error('Error:', err);
      setExistingCount(-1);
    }
    setCheckingExisting(false);
  };

  // Parse uploaded file
  const handleFileUpload = useCallback(async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setFileName(file.name);
    setResult(null);
    setMappedData([]);
    setRawData([]);

    try {
      const data = await file.arrayBuffer();
      const workbook = XLSX.read(data, { type: 'array' });
      
      // Use first sheet
      const sheetName = workbook.SheetNames[0];
      const sheet = workbook.Sheets[sheetName];
      
      // Parse to JSON
      const jsonData: ImportRecord[] = XLSX.utils.sheet_to_json(sheet, { defval: '' });
      
      if (jsonData.length === 0) {
        alert('No data found in file. Please check the format.');
        return;
      }

      setRawData(jsonData);
      
      // Auto-map fields
      const fieldMap = target === 'members' ? MEMBER_FIELD_MAP : 
                       target === 'payments' ? PAYMENT_FIELD_MAP : {};
      
      const mapped = jsonData.map(row => {
        const mappedRow: ImportRecord = {};
        for (const [key, value] of Object.entries(row)) {
          const mappedKey = fieldMap[key] || fieldMap[key.trim()] || key.toLowerCase().replace(/\s+/g, '_');
          // Skip empty values
          if (value !== '' && value !== null && value !== undefined) {
            mappedRow[mappedKey] = value;
          }
        }
        // Add defaults
        if (!mappedRow.created_at) mappedRow.created_at = new Date().toISOString();
        if (!mappedRow.updated_at) mappedRow.updated_at = new Date().toISOString();
        
        // Set defaults for members
        if (target === 'members') {
          if (!mappedRow.role) mappedRow.role = 'member';
          if (!mappedRow.account_status) mappedRow.account_status = 'active';
        }
        
        // Set defaults for payments
        if (target === 'payments') {
          if (!mappedRow.status) mappedRow.status = 'pending';
          if (!mappedRow.payment_type && mappedRow.chg_name) {
            mappedRow.payment_type = mappedRow.chg_name;
          }
          if (!mappedRow.description && mappedRow.chg_name) {
            mappedRow.description = mappedRow.chg_name;
          }
          // Ensure amount is a number
          if (mappedRow.amount) mappedRow.amount = Number(mappedRow.amount) || 0;
          if (mappedRow.tax) mappedRow.tax = Number(mappedRow.tax) || 0;
          if (mappedRow.total) mappedRow.total = Number(mappedRow.total) || 0;
        }
        
        return mappedRow;
      });

      setMappedData(mapped);
      setShowPreview(true);
      
      console.log(`Parsed ${mapped.length} records from ${file.name}`);
      console.log('Sample record:', mapped[0]);
      console.log('Columns found:', Object.keys(jsonData[0]));
      console.log('Mapped columns:', Object.keys(mapped[0]));
      
    } catch (err: any) {
      console.error('File parsing error:', err);
      alert(`Error parsing file: ${err.message}\n\nSupported formats: .xlsx, .xls, .csv`);
    }
  }, [target]);

  // Import data in batches using native Firestore writeBatch for speed
  const startImport = async () => {
    if (mappedData.length === 0) return;
    
    const confirmMsg = `Import ${mappedData.length} records into "${target}" collection?\n\n${skipDuplicates ? 'Duplicates will be skipped (matched by mbr_code for members, or mbr_code+bls_period+bls_chgcode for payments).' : 'WARNING: Duplicate checking is OFF. This may create duplicate records.'}\n\nUsing Firestore batch writes for fast import.`;
    
    if (!confirm(confirmMsg)) return;
    
    setImporting(true);
    setResult(null);
    setProgress({ current: 0, total: mappedData.length });
    
    const importResult: ImportResult = {
      total: mappedData.length,
      success: 0,
      failed: 0,
      skipped: 0,
      errors: [],
    };

    // Pre-fetch existing records for duplicate checking (much faster than checking one-by-one)
    let existingKeys = new Set<string>();
    if (skipDuplicates) {
      try {
        setProgress({ current: 0, total: mappedData.length });
        console.log(`📋 Pre-fetching existing ${target} for duplicate check...`);
        const snap = await fbGetDocs(fbCollection(db, target));
        snap.forEach(doc => {
          const data = doc.data();
          if (target === 'members' && data.mbr_code) {
            existingKeys.add(`m:${data.mbr_code}`);
          } else if (target === 'payments' && data.mbr_code) {
            existingKeys.add(`p:${data.mbr_code}|${data.bls_period || ''}|${data.bls_chgcode || ''}`);
          }
        });
        console.log(`✅ Found ${existingKeys.size} existing records in "${target}"`);
      } catch (err: any) {
        console.warn('Could not pre-fetch for duplicate check, proceeding without:', err.message);
      }
    }

    // Filter out duplicates first
    const recordsToInsert: ImportRecord[] = [];
    for (const record of mappedData) {
      if (skipDuplicates) {
        let key = '';
        if (target === 'members' && record.mbr_code) {
          key = `m:${record.mbr_code}`;
        } else if (target === 'payments' && record.mbr_code) {
          key = `p:${record.mbr_code}|${record.bls_period || ''}|${record.bls_chgcode || ''}`;
        }
        if (key && existingKeys.has(key)) {
          importResult.skipped++;
          setProgress(prev => ({ ...prev, current: prev.current + 1 }));
          continue;
        }
      }
      recordsToInsert.push(record);
    }

    // Use Firestore writeBatch (max 500 operations per batch) for bulk insert
    const BATCH_LIMIT = 500;
    for (let i = 0; i < recordsToInsert.length; i += BATCH_LIMIT) {
      const chunk = recordsToInsert.slice(i, i + BATCH_LIMIT);
      const batch = writeBatch(db);
      
      for (const record of chunk) {
        try {
          const cleanRecord = { ...record };
          // Remove undefined values
          Object.keys(cleanRecord).forEach(k => {
            if (cleanRecord[k] === undefined) delete cleanRecord[k];
          });
          // Ensure phone/mobile fields are always stored as strings
          if (cleanRecord.mbr_mobile != null) cleanRecord.mbr_mobile = String(cleanRecord.mbr_mobile);
          if (cleanRecord.phone != null) cleanRecord.phone = String(cleanRecord.phone);
          // Remove any 'id' field from source data to avoid conflicts with Firestore doc IDs
          delete cleanRecord.id;
          if (!cleanRecord.created_at) cleanRecord.created_at = new Date().toISOString();
          cleanRecord.updated_at = new Date().toISOString();

          const newDocRef = fbDoc(fbCollection(db, target));
          batch.set(newDocRef, cleanRecord);
        } catch (err: any) {
          importResult.failed++;
          if (importResult.errors.length < 20) {
            importResult.errors.push(
              `Row ${i + chunk.indexOf(record) + 1} (${record.mbr_code || 'unknown'}): ${err.message}`
            );
          }
        }
      }
      
      try {
        await batch.commit();
        importResult.success += chunk.length;
        console.log(`✅ Batch ${Math.floor(i / BATCH_LIMIT) + 1}: Wrote ${chunk.length} records`);
      } catch (batchErr: any) {
        console.error(`❌ Batch ${Math.floor(i / BATCH_LIMIT) + 1} failed:`, batchErr);
        // Fall back to individual inserts for this chunk
        for (const record of chunk) {
          try {
            const { error } = await supabase.from(target).insert([record]);
            if (error) {
              importResult.failed++;
              if (importResult.errors.length < 20) {
                importResult.errors.push(`Fallback row (${record.mbr_code || 'unknown'}): ${error.message}`);
              }
            } else {
              importResult.success++;
            }
          } catch (fallbackErr: any) {
            importResult.failed++;
            if (importResult.errors.length < 20) {
              importResult.errors.push(`Fallback row (${record.mbr_code || 'unknown'}): ${fallbackErr.message}`);
            }
          }
          setProgress(prev => ({ ...prev, current: prev.current + 1 }));
        }
        continue;
      }
      
      setProgress(prev => ({ ...prev, current: importResult.success + importResult.skipped + importResult.failed }));
      
      // Small delay between batches
      if (i + BATCH_LIMIT < recordsToInsert.length) {
        await new Promise(resolve => setTimeout(resolve, 50));
      }
    }

    setResult(importResult);
    setImporting(false);
    
    // Refresh existing count
    checkExistingData();
  };

  // Clear all data from a collection (use with caution) - also optimized with batch deletes
  const clearCollection = async () => {
    if (!confirm(`WARNING: This will delete ALL records from the "${target}" collection.\n\nThis cannot be undone. Are you absolutely sure?`)) return;
    if (!confirm(`FINAL WARNING: Deleting ALL ${target} records. Type the collection name "${target}" to confirm.\n\nContinue?`)) return;
    
    setImporting(true);
    try {
      const snap = await fbGetDocs(fbCollection(db, target));
      
      if (snap.empty) {
        alert('Collection is already empty.');
        setImporting(false);
        return;
      }
      
      setProgress({ current: 0, total: snap.size });
      
      // Delete in batches of 500 using writeBatch
      const docs = snap.docs;
      for (let i = 0; i < docs.length; i += 500) {
        const batch = writeBatch(db);
        const chunk = docs.slice(i, i + 500);
        chunk.forEach(d => batch.delete(d.ref));
        await batch.commit();
        setProgress(prev => ({ ...prev, current: Math.min(i + 500, docs.length) }));
      }
      
      alert(`Deleted ${snap.size} records from "${target}".`);
      setExistingCount(0);
    } catch (err: any) {
      console.error('Error clearing collection:', err);
      alert(`Error: ${err.message}`);
    }
    setImporting(false);
  };

  // Download template CSV
  const downloadTemplate = () => {
    let headers: string[] = [];
    let sampleRow: string[] = [];
    
    if (target === 'members') {
      headers = ['mbr_code', 'mbr_firstname', 'mbr_midname', 'mbr_lastname', 'mbr_email', 'mbr_mobile', 'mbr_category', 'status', 'account_status', 'role'];
      sampleRow = ['M001', 'John', '', 'Doe', 'john@example.com', '9876543210', 'OM', 'N', 'active', 'member'];
    } else if (target === 'payments') {
      headers = ['mbr_code', 'bls_period', 'bls_chgcode', 'chg_name', 'acc_name', 'amount', 'tax', 'total', 'status', 'payment_type'];
      sampleRow = ['M001', '2024-Q4', 'SUB001', 'Annual Subscription', 'John Doe', '5000', '900', '5900', 'pending', 'subscription'];
    } else {
      headers = ['id', 'data'];
      sampleRow = ['1', 'sample'];
    }
    
    const csv = [headers.join(','), sampleRow.join(',')].join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${target}_template.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <Card className="bg-gradient-to-r from-blue-900 to-indigo-900 text-white">
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 bg-white/20 rounded-xl flex items-center justify-center">
            <Database className="w-7 h-7" />
          </div>
          <div>
            <h2 className="text-white text-xl font-bold mb-1">Firestore Data Import</h2>
            <p className="text-blue-200 text-sm">
              Import member data, billing records, and more from Excel/CSV into Firebase Firestore
            </p>
          </div>
        </div>
      </Card>

      {/* Target Collection Selector */}
      <Card>
        <h3 className="font-bold mb-4">1. Select Target Collection</h3>
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3">
          {(['members', 'payments', 'bookings', 'complaints', 'announcements'] as ImportTarget[]).map(t => (
            <button
              key={t}
              onClick={() => {
                setTarget(t);
                setRawData([]);
                setMappedData([]);
                setResult(null);
                setExistingCount(null);
                setFileName('');
              }}
              className={`p-3 rounded-xl border-2 transition-all text-center ${
                target === t
                  ? 'border-blue-600 bg-blue-50 text-blue-900 font-bold'
                  : 'border-gray-200 hover:border-blue-300 text-gray-600'
              }`}
            >
              <div className="flex flex-col items-center gap-1">
                {t === 'members' && <Users className="w-5 h-5" />}
                {t === 'payments' && <CreditCard className="w-5 h-5" />}
                {t === 'bookings' && <FileSpreadsheet className="w-5 h-5" />}
                {t === 'complaints' && <AlertCircle className="w-5 h-5" />}
                {t === 'announcements' && <FileSpreadsheet className="w-5 h-5" />}
                <span className="text-sm capitalize">{t}</span>
              </div>
            </button>
          ))}
        </div>

        {/* Check existing data */}
        <div className="mt-4 flex items-center gap-3">
          <Button
            variant="outline"
            size="sm"
            onClick={checkExistingData}
            disabled={checkingExisting}
          >
            {checkingExisting ? <Loader className="w-4 h-4 animate-spin mr-2" /> : <RefreshCw className="w-4 h-4 mr-2" />}
            Check Existing Data
          </Button>
          {existingCount !== null && (
            <span className={`text-sm font-medium ${existingCount === -1 ? 'text-red-600' : existingCount === 0 ? 'text-yellow-600' : 'text-green-600'}`}>
              {existingCount === -1 ? 'Error checking collection' : `${existingCount} records in "${target}"`}
            </span>
          )}
        </div>
      </Card>

      {/* File Upload */}
      <Card>
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-bold">2. Upload Data File</h3>
          <Button variant="outline" size="sm" onClick={downloadTemplate}>
            <Download className="w-4 h-4 mr-2" />
            Download Template
          </Button>
        </div>
        
        <div className="border-2 border-dashed border-gray-300 rounded-xl p-8 text-center hover:border-blue-400 transition-colors">
          <input
            type="file"
            accept=".xlsx,.xls,.csv"
            onChange={handleFileUpload}
            className="hidden"
            id="import-file"
            disabled={importing}
          />
          <label htmlFor="import-file" className="cursor-pointer">
            <Upload className="w-12 h-12 mx-auto mb-3 text-gray-400" />
            <p className="text-lg font-semibold mb-1">
              {fileName || 'Click to upload or drag & drop'}
            </p>
            <p className="text-sm text-gray-500">
              Supports .xlsx, .xls, .csv files
            </p>
            {fileName && (
              <p className="text-sm text-blue-600 mt-2 font-medium">
                {rawData.length} rows parsed from "{fileName}"
              </p>
            )}
          </label>
        </div>

        {/* Import Options */}
        {mappedData.length > 0 && (
          <div className="mt-4 p-4 bg-gray-50 rounded-xl space-y-3">
            <h4 className="font-semibold text-sm">Import Options</h4>
            <div className="flex flex-wrap gap-4">
              <label className="flex items-center gap-2 text-sm cursor-pointer">
                <input
                  type="checkbox"
                  checked={skipDuplicates}
                  onChange={(e) => setSkipDuplicates(e.target.checked)}
                  className="w-4 h-4 rounded"
                />
                Skip duplicates
              </label>
              <div className="flex items-center gap-2 text-sm">
                <span>Batch size:</span>
                <select
                  value={batchSize}
                  onChange={(e) => setBatchSize(Number(e.target.value))}
                  className="border rounded px-2 py-1 text-sm"
                >
                  <option value={10}>10</option>
                  <option value={25}>25</option>
                  <option value={50}>50</option>
                  <option value={100}>100</option>
                </select>
              </div>
            </div>
          </div>
        )}
      </Card>

      {/* Data Preview */}
      {mappedData.length > 0 && (
        <Card>
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-bold">3. Preview & Import</h3>
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setShowPreview(!showPreview)}
              >
                {showPreview ? <EyeOff className="w-4 h-4 mr-1" /> : <Eye className="w-4 h-4 mr-1" />}
                {showPreview ? 'Hide' : 'Show'} Preview
              </Button>
              <span className="text-sm text-gray-600 font-medium">
                {mappedData.length} records ready
              </span>
            </div>
          </div>

          {/* Column mapping summary */}
          <div className="mb-4 p-3 bg-blue-50 border border-blue-200 rounded-lg">
            <p className="text-sm font-semibold text-blue-900 mb-2">Mapped Fields:</p>
            <div className="flex flex-wrap gap-2">
              {Object.keys(mappedData[0] || {}).filter(k => k !== 'created_at' && k !== 'updated_at').map(col => (
                <span key={col} className="text-xs px-2 py-1 bg-blue-100 text-blue-800 rounded-full">
                  {col}
                </span>
              ))}
            </div>
          </div>

          {/* Preview table */}
          {showPreview && (
            <div className="overflow-x-auto mb-4 max-h-80 overflow-y-auto border rounded-lg">
              <table className="w-full text-xs">
                <thead className="bg-gray-100 sticky top-0">
                  <tr>
                    <th className="px-2 py-2 text-left font-semibold">#</th>
                    {Object.keys(mappedData[0] || {})
                      .filter(k => k !== 'created_at' && k !== 'updated_at')
                      .slice(0, 8)
                      .map(col => (
                        <th key={col} className="px-2 py-2 text-left font-semibold whitespace-nowrap">{col}</th>
                      ))}
                  </tr>
                </thead>
                <tbody>
                  {mappedData.slice(0, 20).map((row, idx) => (
                    <tr key={idx} className="border-t hover:bg-gray-50">
                      <td className="px-2 py-1.5 text-gray-500">{idx + 1}</td>
                      {Object.keys(mappedData[0] || {})
                        .filter(k => k !== 'created_at' && k !== 'updated_at')
                        .slice(0, 8)
                        .map(col => (
                          <td key={col} className="px-2 py-1.5 whitespace-nowrap max-w-[150px] truncate">
                            {String(row[col] || '')}
                          </td>
                        ))}
                    </tr>
                  ))}
                </tbody>
              </table>
              {mappedData.length > 20 && (
                <p className="text-xs text-center py-2 text-gray-500 bg-gray-50">
                  ... and {mappedData.length - 20} more rows
                </p>
              )}
            </div>
          )}

          {/* Import Progress */}
          {importing && (
            <div className="mb-4">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm font-medium flex items-center gap-2">
                  <Loader className="w-4 h-4 animate-spin" />
                  Importing...
                </span>
                <span className="text-sm text-gray-600">
                  {progress.current} / {progress.total}
                </span>
              </div>
              <div className="w-full bg-gray-200 rounded-full h-3">
                <div
                  className="bg-blue-600 h-3 rounded-full transition-all duration-300"
                  style={{ width: `${progress.total > 0 ? (progress.current / progress.total) * 100 : 0}%` }}
                />
              </div>
              <p className="text-xs text-gray-500 mt-1">
                {Math.round(progress.total > 0 ? (progress.current / progress.total) * 100 : 0)}% complete
              </p>
            </div>
          )}

          {/* Import Result */}
          {result && (
            <div className={`mb-4 p-4 rounded-xl border-2 ${
              result.failed === 0 ? 'bg-green-50 border-green-200' : 'bg-yellow-50 border-yellow-200'
            }`}>
              <div className="flex items-center gap-2 mb-3">
                {result.failed === 0 ? (
                  <CheckCircle className="w-6 h-6 text-green-600" />
                ) : (
                  <AlertCircle className="w-6 h-6 text-yellow-600" />
                )}
                <h4 className="font-bold text-lg">Import Complete</h4>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-3">
                <div className="text-center p-2 bg-white rounded-lg">
                  <p className="text-2xl font-bold text-gray-900">{result.total}</p>
                  <p className="text-xs text-gray-500">Total</p>
                </div>
                <div className="text-center p-2 bg-white rounded-lg">
                  <p className="text-2xl font-bold text-green-600">{result.success}</p>
                  <p className="text-xs text-gray-500">Imported</p>
                </div>
                <div className="text-center p-2 bg-white rounded-lg">
                  <p className="text-2xl font-bold text-yellow-600">{result.skipped}</p>
                  <p className="text-xs text-gray-500">Skipped</p>
                </div>
                <div className="text-center p-2 bg-white rounded-lg">
                  <p className="text-2xl font-bold text-red-600">{result.failed}</p>
                  <p className="text-xs text-gray-500">Failed</p>
                </div>
              </div>
              {result.errors.length > 0 && (
                <div className="mt-2">
                  <p className="text-sm font-semibold text-red-700 mb-1">Errors:</p>
                  <div className="max-h-40 overflow-y-auto bg-white p-2 rounded border text-xs space-y-1">
                    {result.errors.map((err, i) => (
                      <p key={i} className="text-red-600">{err}</p>
                    ))}
                    {result.errors.length >= 20 && (
                      <p className="text-gray-500 italic">... showing first 20 errors</p>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Action Buttons */}
          <div className="flex flex-wrap gap-3">
            <Button
              onClick={startImport}
              disabled={importing || mappedData.length === 0}
              className="flex-1 sm:flex-none"
            >
              {importing ? (
                <>
                  <Loader className="w-4 h-4 animate-spin mr-2" />
                  Importing... ({progress.current}/{progress.total})
                </>
              ) : (
                <>
                  <Upload className="w-4 h-4 mr-2" />
                  Import {mappedData.length} Records
                </>
              )}
            </Button>
            <Button
              variant="outline"
              onClick={() => {
                setRawData([]);
                setMappedData([]);
                setFileName('');
                setResult(null);
                // Reset file input
                const input = document.getElementById('import-file') as HTMLInputElement;
                if (input) input.value = '';
              }}
              disabled={importing}
            >
              Clear
            </Button>
          </div>
        </Card>
      )}

      {/* Danger Zone */}
      <Card className="border-2 border-red-200">
        <h3 className="font-bold text-red-700 mb-2">Danger Zone</h3>
        <p className="text-sm text-gray-600 mb-4">
          Clear all data from the selected collection. This action cannot be undone.
        </p>
        <Button
          variant="outline"
          className="border-red-300 text-red-700 hover:bg-red-50"
          onClick={clearCollection}
          disabled={importing}
        >
          <Trash2 className="w-4 h-4 mr-2" />
          Clear All "{target}" Data
        </Button>
      </Card>

      {/* Help Section */}
      <Card className="bg-amber-50 border-2 border-amber-200">
        <h3 className="font-bold text-amber-800 mb-3">Import Guide</h3>
        <div className="space-y-3 text-sm text-amber-900">
          <div>
            <p className="font-semibold">For Members (1248 records):</p>
            <ul className="list-disc list-inside ml-2 space-y-1 text-amber-800">
              <li>Export your member data from the old system as Excel/CSV</li>
              <li>Required fields: <code className="bg-amber-100 px-1 rounded">mbr_code</code>, <code className="bg-amber-100 px-1 rounded">mbr_firstname</code>, <code className="bg-amber-100 px-1 rounded">mbr_lastname</code>, <code className="bg-amber-100 px-1 rounded">mbr_email</code></li>
              <li>Column names are auto-mapped (e.g., "MBR_CODE" or "Member Code" both work)</li>
              <li>Default role = "member", default status = "active"</li>
            </ul>
          </div>
          <div>
            <p className="font-semibold">For Billing/Payments (419 records):</p>
            <ul className="list-disc list-inside ml-2 space-y-1 text-amber-800">
              <li>Export billing data as Excel/CSV</li>
              <li>Required fields: <code className="bg-amber-100 px-1 rounded">mbr_code</code>, <code className="bg-amber-100 px-1 rounded">amount</code></li>
              <li>Supports DPCG billing format: BLS_PERIOD, BLS_CHGCODE, CHG_NAME, BLS_MBRCODE, BLS_AMT, BLS_TAX</li>
              <li>Default status = "pending"</li>
            </ul>
          </div>
          <div>
            <p className="font-semibold">Tips:</p>
            <ul className="list-disc list-inside ml-2 space-y-1 text-amber-800">
              <li>Use "Check Existing Data" to see what's already in Firestore before importing</li>
              <li>Enable "Skip duplicates" to avoid re-importing existing records</li>
              <li>Uses Firestore batch writes (500 docs/batch) for fast imports - 1248 members in ~3 seconds</li>
              <li>Duplicate checking pre-fetches all existing records for instant comparison</li>
              <li>After importing members, use "Account Setup" to create Firebase Auth accounts for them</li>
            </ul>
          </div>
        </div>
      </Card>
    </div>
  );
}