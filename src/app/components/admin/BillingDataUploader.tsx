import React, { useState } from 'react';
import { Card } from '../Card';
import { Button } from '../Button';
import { Upload, CheckCircle, XCircle, AlertCircle, Loader } from 'lucide-react';
import { supabase } from '../../../../utils/supabase/client';
import * as XLSX from 'xlsx';

interface BillingRecord {
  bls_period: string;
  bls_chgcode: string;
  chg_name: string;
  bls_mbrcode: string;
  acc_name: string;
  bls_amt: number;
  bls_tax: number;
  total: number;
}

interface UploadResult {
  success: number;
  failed: number;
  errors: string[];
}

export function BillingDataUploader() {
  const [uploading, setUploading] = useState(false);
  const [result, setResult] = useState<UploadResult | null>(null);
  const [previewData, setPreviewData] = useState<BillingRecord[]>([]);
  const [showPreview, setShowPreview] = useState(false);
  const [schemaInfo, setSchemaInfo] = useState<string>('');
  const [inspecting, setInspecting] = useState(false);

  // Inspect the actual database schema
  const inspectSchema = async () => {
    setInspecting(true);
    setSchemaInfo('Inspecting database schema...\n');
    
    try {
      // Step 1: Try to fetch one existing payment to see the structure
      setSchemaInfo(prev => prev + '\n📋 Step 1: Checking for existing payments...');
      const { data: existingPayments, error: fetchError } = await supabase
        .from('payments')
        .select('*')
        .limit(1);

      if (fetchError) {
        setSchemaInfo(`❌ Error fetching from payments table: ${fetchError.message}\n\nThe payments table might not exist yet.`);
        setInspecting(false);
        return;
      }

      if (existingPayments && existingPayments.length > 0) {
        const columns = Object.keys(existingPayments[0]);
        setSchemaInfo(`✅ SUCCESS! Found ${existingPayments.length} existing payment(s)\n\n` +
          `📊 Table has ${columns.length} columns:\n${columns.map(c => `  • ${c}`).join('\n')}\n\n` +
          `📝 Sample payment record:\n${JSON.stringify(existingPayments[0], null, 2)}`);
        setInspecting(false);
        return;
      }

      // Step 2: Table is empty, need to test with real member data
      setSchemaInfo(prev => prev + '\n✅ Payments table exists but is empty\n\n📋 Step 2: Fetching real member from database...');
      
      // Fetch ALL columns without specifying - let's see what actually exists
      const { data: members, error: memberError } = await supabase
        .from('members')
        .select('*')
        .limit(1);

      if (memberError || !members || members.length === 0) {
        setSchemaInfo(prev => prev + `\n\n❌ Could not fetch members: ${memberError?.message || 'No members found'}\n\n` +
          `Please ensure members are imported first before uploading billing data.`);
        setInspecting(false);
        return;
      }

      const testMember = members[0];
      const memberColumns = Object.keys(testMember);
      
      setSchemaInfo(prev => prev + `\n✅ Found member: ${testMember.mbr_code}\n\n` +
        `📊 Members table has ${memberColumns.length} columns:\n${memberColumns.map(c => `  • ${c}`).join('\n')}\n\n` +
        `📝 Sample member data:\n${JSON.stringify(testMember, null, 2)}\n\n` +
        `📋 Step 3: Testing payment insert with real member data...`);
      
      // Build member name from whatever columns exist
      let memberFullName = testMember.mbr_code; // fallback to code
      if (testMember.mbr_firstname && testMember.mbr_lastname) {
        memberFullName = `${testMember.mbr_firstname} ${testMember.mbr_middlename || ''} ${testMember.mbr_lastname}`.replace(/\s+/g, ' ').trim();
      } else if (testMember.acc_name) {
        memberFullName = testMember.acc_name;
      } else if (testMember.name) {
        memberFullName = testMember.name;
      }
      
      // Step 3: Try different payment_type values with REAL member data
      // The check constraint is failing, which means the allowed values are different
      // Let's try common variations systematically
      
      const paymentTypeVariations = [
        'subscription',  // Maybe it's subscription instead of membership?
        'charge',        // Generic charge?
        'fee',           // Fee?
        'dues',          // Membership dues?
        'billing',       // Billing charge?
        'monthly',       // Monthly charge?
        'quarterly',     // Quarterly?
        'annual',        // Annual?
        'payment',       // Just payment?
        'deposit',       // Deposit?
      ];
      
      const testCombinations = paymentTypeVariations.map(type => ({
        mbr_code: testMember.mbr_code,
        payment_type: type,
        payment_method: 'cash',
        amount: 100,
        total: 100,
        status: 'pending',
      }));
        
      let successfulTest = null;
      let allErrors: string[] = [];
        
      for (let i = 0; i < testCombinations.length; i++) {
        const testData = testCombinations[i];
        const { data: insertTest, error: insertError } = await supabase
          .from('payments')
          .insert([testData])
          .select();
          
        if (!insertError && insertTest && insertTest.length > 0) {
          const columns = Object.keys(insertTest[0]);
          successfulTest = insertTest[0];
          setSchemaInfo(prev => prev + `\n\n✅ SUCCESS! Test insert worked with payment_type="${testData.payment_type}"\n\n` +
            `📊 Table has ${columns.length} columns:\n${columns.map(c => `  • ${c}`).join('\n')}\n\n` +
            `📝 Test record created:\n${JSON.stringify(insertTest[0], null, 2)}`);
            
          // Clean up test record
          await supabase.from('payments').delete().eq('id', insertTest[0].id);
          setSchemaInfo(prev => prev + `\n\n🧹 Test record cleaned up successfully`);
          break;
        } else if (insertError) {
          allErrors.push(`payment_type="${testData.payment_type}": ${insertError.message}`);
          console.error(`Test ${i + 1} failed:`, insertError);
        }
      }
        
      if (!successfulTest) {
        setSchemaInfo(prev => prev + `\n\n❌ All test inserts failed. Errors:\n\n` +
          allErrors.map((err, i) => `${i + 1}. ${err}`).join('\n\n') +
          `\n\nThis suggests the payments table has additional required fields or constraints.\n` +
          `Please check your Supabase dashboard's Table Editor for the payments table structure.`);
      }
    } catch (error: any) {
      setSchemaInfo(prev => prev + `\n\n❌ Unexpected error: ${error.message}`);
      console.error('Schema inspection error:', error);
    }
    
    setInspecting(false);
  };

  const handleFileSelect = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    try {
      const data = await file.arrayBuffer();
      const workbook = XLSX.read(data, { type: 'array' });
      const sheetName = workbook.SheetNames[0];
      const worksheet = workbook.Sheets[sheetName];
      const jsonData = XLSX.utils.sheet_to_json(worksheet, { header: 1 });

      // Skip header row and convert to BillingRecord objects
      const records: BillingRecord[] = [];
      for (let i = 1; i < jsonData.length; i++) {
        const row = jsonData[i] as any[];
        if (row[3]) { // Check if member code exists
          records.push({
            bls_period: String(row[0] || ''),
            bls_chgcode: String(row[1] || ''),
            chg_name: String(row[2] || ''),
            bls_mbrcode: String(row[3] || '').trim().toUpperCase(),
            acc_name: String(row[4] || ''),
            bls_amt: Number(row[5] || 0),
            bls_tax: Number(row[6] || 0),
            total: Number(row[7] || 0),
          });
        }
      }

      setPreviewData(records);
      setShowPreview(true);
      console.log(`📊 Parsed ${records.length} billing records from Excel`);
    } catch (error) {
      console.error('Error parsing Excel file:', error);
      alert('Error parsing Excel file. Please check the file format.');
    }
  };

  const uploadBillingData = async () => {
    if (previewData.length === 0) {
      alert('No data to upload');
      return;
    }

    setUploading(true);
    setResult(null);

    const uploadResult: UploadResult = {
      success: 0,
      failed: 0,
      errors: [],
    };

    console.log(`🚀 Starting upload of ${previewData.length} billing records...`);

    // Based on schema inspection, we know the correct structure:
    // Required: mbr_code, payment_type="subscription", payment_method, amount, total
    // Optional: tax, notes, status
    
    const batchSize = 50;
    for (let i = 0; i < previewData.length; i += batchSize) {
      const batch = previewData.slice(i, i + batchSize);
      
      const paymentsToInsert = batch.map((record) => ({
        mbr_code: record.bls_mbrcode,
        payment_type: 'subscription', // Must be "subscription" not "membership"!
        payment_method: 'cash',        // Default to cash
        amount: record.bls_amt || 0,
        tax: record.bls_tax || 0,
        total: record.total,
        status: 'pending',
        notes: `${record.chg_name} (Period: ${record.bls_period}, Code: ${record.bls_chgcode})`,
      }));

      try {
        const { data, error } = await supabase
          .from('payments')
          .insert(paymentsToInsert);

        if (error) {
          console.error(`❌ Batch ${i / batchSize + 1} failed:`, error);
          uploadResult.failed += batch.length;
          uploadResult.errors.push(`Batch ${i / batchSize + 1}: ${error.message}`);
        } else {
          uploadResult.success += batch.length;
          console.log(`✅ Batch ${i / batchSize + 1} uploaded successfully (${batch.length} records)`);
        }
      } catch (error: any) {
        console.error(`❌ Batch ${i / batchSize + 1} exception:`, error);
        uploadResult.failed += batch.length;
        uploadResult.errors.push(`Batch ${i / batchSize + 1}: ${error.message}`);
      }
    }

    console.log(`📊 Upload complete: ${uploadResult.success} success, ${uploadResult.failed} failed`);
    setResult(uploadResult);
    setUploading(false);
  };

  return (
    <div className="space-y-6">
      <Card>
        <div className="mb-4">
          <h3 className="mb-2">Upload Billing Data</h3>
          <p className="text-sm text-[var(--color-text-secondary)]">
            Upload Excel file with billing data for all members. The file should contain columns:
            Bls_Period, Bls_ChgCode, Chg_name, Bls_MbrCode, Acc_name, Bls_amt, Bls_tax, Total
          </p>
        </div>

        <div className="space-y-4">
          {/* File Upload */}
          <div>
            <label className="block mb-2 text-sm">Select Excel File (.xlsx)</label>
            <input
              type="file"
              accept=".xlsx,.xls"
              onChange={handleFileSelect}
              disabled={uploading}
              className="block w-full text-sm text-[var(--color-text-secondary)]
                file:mr-4 file:py-2 file:px-4
                file:rounded-lg file:border-0
                file:text-sm file:font-medium
                file:bg-[var(--color-primary)] file:text-white
                hover:file:bg-[var(--color-primary)]/90
                file:cursor-pointer
                disabled:opacity-50"
            />
          </div>

          {/* Preview */}
          {showPreview && previewData.length > 0 && (
            <div>
              <div className="mb-2 p-3 bg-blue-50 border border-blue-200 rounded-lg">
                <div className="flex items-start space-x-2">
                  <AlertCircle className="w-5 h-5 text-blue-600 mt-0.5" />
                  <div>
                    <p className="text-sm text-blue-800">
                      <strong>{previewData.length} records</strong> ready to upload
                    </p>
                    <p className="text-xs text-blue-600 mt-1">
                      Preview of first 5 records:
                    </p>
                  </div>
                </div>
              </div>

              <div className="overflow-x-auto border border-[var(--color-border)] rounded-lg">
                <table className="w-full text-sm">
                  <thead className="bg-[var(--color-background-alt)]">
                    <tr>
                      <th className="px-3 py-2 text-left">Period</th>
                      <th className="px-3 py-2 text-left">Charge</th>
                      <th className="px-3 py-2 text-left">Member</th>
                      <th className="px-3 py-2 text-left">Name</th>
                      <th className="px-3 py-2 text-right">Amount</th>
                      <th className="px-3 py-2 text-right">Tax</th>
                      <th className="px-3 py-2 text-right">Total</th>
                    </tr>
                  </thead>
                  <tbody>
                    {previewData.slice(0, 5).map((record, index) => (
                      <tr key={index} className="border-t border-[var(--color-border)]">
                        <td className="px-3 py-2">{record.bls_period}</td>
                        <td className="px-3 py-2 text-xs">{record.chg_name}</td>
                        <td className="px-3 py-2 font-mono text-xs">{record.bls_mbrcode}</td>
                        <td className="px-3 py-2 text-xs">{record.acc_name}</td>
                        <td className="px-3 py-2 text-right">₹{record.bls_amt.toFixed(2)}</td>
                        <td className="px-3 py-2 text-right">₹{record.bls_tax.toFixed(2)}</td>
                        <td className="px-3 py-2 text-right font-medium">₹{record.total.toFixed(2)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {previewData.length > 5 && (
                <p className="text-xs text-[var(--color-text-secondary)] mt-2">
                  ...and {previewData.length - 5} more records
                </p>
              )}
            </div>
          )}

          {/* Upload Button */}
          {showPreview && (
            <Button
              onClick={uploadBillingData}
              disabled={uploading || previewData.length === 0}
              className="w-full"
            >
              {uploading ? (
                <>
                  <Loader className="w-4 h-4 mr-2 animate-spin" />
                  Uploading... Please wait
                </>
              ) : (
                <>
                  <Upload className="w-4 h-4 mr-2" />
                  Upload {previewData.length} Billing Records
                </>
              )}
            </Button>
          )}

          {/* Results */}
          {result && (
            <div className={`p-4 rounded-lg border ${
              result.failed === 0 
                ? 'bg-green-50 border-green-200' 
                : result.success === 0
                ? 'bg-red-50 border-red-200'
                : 'bg-yellow-50 border-yellow-200'
            }`}>
              <div className="flex items-start space-x-2 mb-2">
                {result.failed === 0 ? (
                  <CheckCircle className="w-5 h-5 text-green-600" />
                ) : result.success === 0 ? (
                  <XCircle className="w-5 h-5 text-red-600" />
                ) : (
                  <AlertCircle className="w-5 h-5 text-yellow-600" />
                )}
                <div className="flex-1">
                  <p className={`font-medium ${
                    result.failed === 0 
                      ? 'text-green-800' 
                      : result.success === 0
                      ? 'text-red-800'
                      : 'text-yellow-800'
                  }`}>
                    Upload Complete
                  </p>
                  <div className="text-sm mt-1">
                    <p className="text-green-700">✅ {result.success} records uploaded successfully</p>
                    {result.failed > 0 && (
                      <p className="text-red-700">❌ {result.failed} records failed</p>
                    )}
                  </div>

                  {result.errors.length > 0 && (
                    <div className="mt-3">
                      <p className="text-xs font-medium mb-1">Errors:</p>
                      <ul className="text-xs space-y-1">
                        {result.errors.slice(0, 5).map((error, index) => (
                          <li key={index} className="text-red-700">• {error}</li>
                        ))}
                        {result.errors.length > 5 && (
                          <li className="text-red-600">...and {result.errors.length - 5} more errors</li>
                        )}
                      </ul>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      </Card>

      {/* Instructions */}
      <Card className="bg-blue-50 border border-blue-200">
        <div className="flex items-start space-x-3">
          <AlertCircle className="w-5 h-5 text-blue-600 mt-0.5" />
          <div className="text-sm text-blue-800">
            <p className="font-medium mb-2">Important Notes:</p>
            <ul className="list-disc list-inside space-y-1 text-blue-700">
              <li>Ensure member codes match exactly with your database</li>
              <li>All amounts should be in INR (₹)</li>
              <li>Data will be imported as pending payments</li>
              <li>Members can view these charges in their Payments page</li>
              <li>Large files are processed in batches for reliability</li>
            </ul>
          </div>
        </div>
      </Card>

      {/* Schema Inspection */}
      <Card className="bg-gray-50 border border-gray-200">
        <h4 className="mb-3">🔍 Database Schema Inspection</h4>
        <p className="text-sm text-[var(--color-text-secondary)] mb-3">
          Click the button below to inspect your payments table and see what columns are available:
        </p>
        <Button
          onClick={inspectSchema}
          disabled={inspecting}
          variant="outline"
          className="w-full mb-3"
        >
          {inspecting ? (
            <>
              <Loader className="w-4 h-4 mr-2 animate-spin" />
              Inspecting...
            </>
          ) : (
            <>
              <AlertCircle className="w-4 h-4 mr-2" />
              Inspect Payments Table Schema
            </>
          )}
        </Button>
        {schemaInfo && (
          <div className="p-3 bg-white border border-gray-300 rounded-lg">
            <pre className="text-xs whitespace-pre-wrap text-gray-800">{schemaInfo}</pre>
          </div>
        )}
      </Card>
    </div>
  );
}