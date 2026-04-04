import React, { useState } from 'react';
import { Card } from '../Card';
import { Button } from '../Button';
import { Upload, FileSpreadsheet, Download, CheckCircle, AlertCircle, Loader } from 'lucide-react';

interface ParsedTransaction {
  memberCode: string;
  memberName: string;
  date: string;
  chargeCode: string;
  description: string;
  amount: number;
  tax: number;
  total: number;
  quantity: number;
}

export function ExcelParser() {
  const [file, setFile] = useState<File | null>(null);
  const [parsing, setParsing] = useState(false);
  const [parsed, setParsed] = useState<ParsedTransaction[]>([]);
  const [error, setError] = useState<string>('');

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const uploadedFile = e.target.files?.[0];
    if (!uploadedFile) return;

    setFile(uploadedFile);
    setError('');
    setParsed([]);
  };

  const parseComplexExcel = async () => {
    if (!file) return;

    setParsing(true);
    setError('');

    try {
      // Read file as text
      const text = await file.text();
      const lines = text.split('\n');
      const transactions: ParsedTransaction[] = [];
      
      let currentMemberCode = '';
      let currentMemberName = '';
      
      for (let i = 0; i < lines.length; i++) {
        const line = lines[i].trim();
        const cells = line.split(',').map(c => c.trim());

        // Skip empty lines
        if (!line || cells.length < 5) continue;

        // Check if this is a member header row (has member code like MFG01270)
        if (cells[0] && cells[0].match(/^[A-Z]{2,3}[GE]\d+$/)) {
          currentMemberCode = cells[0];
          // Member name might be in next cells
          currentMemberName = cells.slice(1).join(' ').trim();
        }
        
        // Check if this is a transaction row (has date in format DD/MM/YYYY)
        if (cells[1] && cells[1].match(/^\d{2}\/\d{2}\/\d{4}$/)) {
          const transaction: ParsedTransaction = {
            memberCode: currentMemberCode || cells[0],
            memberName: currentMemberName,
            date: cells[1],
            chargeCode: cells[2] || '',
            description: cells[5] || cells[4] || '',
            amount: parseFloat(cells[7] || '0'),
            tax: parseFloat(cells[8] || '0'),
            total: parseFloat(cells[9] || '0'),
            quantity: parseInt(cells[6] || '1'),
          };
          
          if (transaction.memberCode && transaction.total > 0) {
            transactions.push(transaction);
          }
        }
      }

      setParsed(transactions);
      
      if (transactions.length === 0) {
        setError('No valid transactions found. Please check file format.');
      }
    } catch (err: any) {
      setError(`Error parsing file: ${err.message}`);
    } finally {
      setParsing(false);
    }
  };

  const downloadCSV = () => {
    if (parsed.length === 0) return;

    const headers = [
      'member_code',
      'member_name',
      'date',
      'charge_code',
      'description',
      'amount',
      'tax',
      'total',
      'quantity',
    ];

    const csvContent = [
      headers.join(','),
      ...parsed.map(t => [
        t.memberCode,
        `"${t.memberName}"`,
        t.date,
        t.chargeCode,
        `"${t.description}"`,
        t.amount,
        t.tax,
        t.total,
        t.quantity,
      ].join(','))
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `subscription_data_${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    window.URL.revokeObjectURL(url);
  };

  return (
    <Card>
      <div className="mb-6">
        <h3 className="mb-2">Excel Parser - Complex Format Support</h3>
        <p className="text-sm text-[var(--color-text-secondary)]">
          Upload your Excel export and we'll convert it to the correct format for import
        </p>
      </div>

      {/* Instructions */}
      <div className="mb-6 p-4 bg-blue-50 border border-blue-200 rounded-lg">
        <div className="flex items-start gap-3">
          <FileSpreadsheet className="w-5 h-5 text-blue-600 flex-shrink-0 mt-0.5" />
          <div className="text-sm text-blue-800">
            <strong className="block mb-2">How to use:</strong>
            <ol className="list-decimal list-inside space-y-1">
              <li>Save your Excel file as CSV (File → Save As → CSV)</li>
              <li>Upload the CSV file here</li>
              <li>Click "Parse File" to extract the data</li>
              <li>Review the parsed data</li>
              <li>Download the cleaned CSV for import</li>
            </ol>
          </div>
        </div>
      </div>

      {/* File Upload */}
      <div className="mb-6">
        <label className="block mb-2 text-sm font-medium">
          Upload CSV File
        </label>
        <div className="flex gap-3">
          <input
            type="file"
            accept=".csv,.txt"
            onChange={handleFileUpload}
            className="flex-1 px-4 py-2 border border-[var(--color-border)] rounded-lg focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)]"
          />
          <Button
            onClick={parseComplexExcel}
            disabled={!file || parsing}
          >
            {parsing ? (
              <>
                <Loader className="w-4 h-4 mr-2 animate-spin" />
                Parsing...
              </>
            ) : (
              <>
                <Upload className="w-4 h-4 mr-2" />
                Parse File
              </>
            )}
          </Button>
        </div>
      </div>

      {/* Error Message */}
      {error && (
        <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg">
          <div className="flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5" />
            <div className="text-sm text-red-800">{error}</div>
          </div>
        </div>
      )}

      {/* Success + Preview */}
      {parsed.length > 0 && (
        <>
          <div className="mb-6 p-4 bg-green-50 border border-green-200 rounded-lg">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <CheckCircle className="w-5 h-5 text-green-600" />
                <div className="text-sm text-green-800">
                  <strong>Successfully parsed {parsed.length} transactions</strong>
                </div>
              </div>
              <Button
                size="sm"
                onClick={downloadCSV}
                className="flex items-center gap-2"
              >
                <Download className="w-4 h-4" />
                Download Clean CSV
              </Button>
            </div>
          </div>

          {/* Preview Table */}
          <div className="overflow-x-auto border border-[var(--color-border)] rounded-lg">
            <table className="min-w-full divide-y divide-[var(--color-border)]">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-4 py-3 text-left text-xs font-medium text-[var(--color-text-secondary)] uppercase">
                    Member Code
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-[var(--color-text-secondary)] uppercase">
                    Member Name
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-[var(--color-text-secondary)] uppercase">
                    Date
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-[var(--color-text-secondary)] uppercase">
                    Description
                  </th>
                  <th className="px-4 py-3 text-right text-xs font-medium text-[var(--color-text-secondary)] uppercase">
                    Total
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-[var(--color-border)]">
                {parsed.slice(0, 10).map((transaction, index) => (
                  <tr key={index} className="hover:bg-gray-50">
                    <td className="px-4 py-3 whitespace-nowrap font-mono text-sm">
                      {transaction.memberCode}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap text-sm">
                      {transaction.memberName}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap text-sm">
                      {transaction.date}
                    </td>
                    <td className="px-4 py-3 text-sm">
                      {transaction.description}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap text-right text-sm">
                      ₹{transaction.total.toFixed(2)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {parsed.length > 10 && (
              <div className="px-4 py-3 bg-gray-50 text-sm text-center text-[var(--color-text-secondary)]">
                Showing 10 of {parsed.length} transactions
              </div>
            )}
          </div>
        </>
      )}
    </Card>
  );
}
