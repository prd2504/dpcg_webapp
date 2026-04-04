import React, { useState } from 'react';
import { Card } from './Card';
import { Button } from './Button';
import { Users, CheckCircle, XCircle, AlertCircle, Loader, Download, Info } from 'lucide-react';

interface CreationResult {
  memberCode: string;
  email: string;
  status: 'success' | 'error' | 'skipped' | 'partial';
  error?: string;
  reason?: string;
  warning?: string;
}

export function BulkAccountCreation() {
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState<CreationResult[]>([]);
  const [summary, setSummary] = useState<{
    total: number;
    successCount: number;
    skippedCount: number;
    errorCount: number;
    passwordFormat: string;
  } | null>(null);

  const createAllAccounts = async () => {
    if (!confirm('Bulk account creation requires Firebase Admin SDK. This feature needs to be set up via Firebase Cloud Functions. For now, please use the Firebase Console to import users, or create accounts one at a time from the Account Setup page.')) {
      return;
    }
    // Show instructions instead of calling dead Supabase endpoint
    setSummary({
      total: 0,
      successCount: 0,
      skippedCount: 0,
      errorCount: 0,
      passwordFormat: 'DPCG@MemberCode',
    });
  };

  const downloadResults = () => {
    if (!results.length) return;

    const successResults = results.filter(r => r.status === 'success');
    
    const csvContent = [
      'Member Code,Email,Password,Status',
      ...successResults.map(r => 
        `${r.memberCode},${r.email},DPCG@${r.memberCode},${r.status}`
      )
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `member_accounts_${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    window.URL.revokeObjectURL(url);
  };

  return (
    <Card>
      <div className="mb-6">
        <h2 className="mb-2">Bulk Account Creation</h2>
        <p className="text-sm text-[var(--color-text-secondary)]">
          Create authentication accounts for all members who don't have one yet
        </p>
      </div>

      {/* Info Box */}
      <div className="mb-6 p-4 bg-blue-50 border border-blue-200 rounded-lg">
        <div className="flex items-start gap-3">
          <AlertCircle className="w-5 h-5 text-blue-600 flex-shrink-0 mt-0.5" />
          <div className="text-sm text-blue-800">
            <strong className="block mb-1">Password Format:</strong>
            <code className="bg-blue-100 px-2 py-1 rounded">DPCG@{'{'}MemberCode{'}'}</code>
            <ul className="list-disc list-inside mt-2 space-y-1 text-blue-700">
              <li>Example: For member M001, password will be <code>DPCG@M001</code></li>
              <li>Members can login with their email and this password</li>
              <li>Only members with valid email addresses will get accounts</li>
              <li>Members who already have accounts will be skipped</li>
            </ul>
          </div>
        </div>
      </div>

      {/* Create Button */}
      <div className="mb-6">
        <Button
          onClick={createAllAccounts}
          disabled={loading}
          className="w-full flex items-center justify-center gap-2"
        >
          {loading ? (
            <>
              <Loader className="w-5 h-5 animate-spin" />
              Creating accounts... This may take a few minutes
            </>
          ) : (
            <>
              <Users className="w-5 h-5" />
              Create All Member Accounts
            </>
          )}
        </Button>
      </div>

      {/* Summary */}
      {summary && (
        <div className="mb-6 p-4 bg-green-50 border border-green-200 rounded-lg">
          <h3 className="mb-3 flex items-center gap-2">
            <CheckCircle className="w-5 h-5 text-green-600" />
            Summary
          </h3>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
            <div>
              <div className="text-[var(--color-text-secondary)]">Total Processed</div>
              <div className="text-xl font-semibold">{summary.total}</div>
            </div>
            <div>
              <div className="text-green-600">Successfully Created</div>
              <div className="text-xl font-semibold text-green-600">{summary.successCount}</div>
            </div>
            <div>
              <div className="text-yellow-600">Skipped</div>
              <div className="text-xl font-semibold text-yellow-600">{summary.skippedCount}</div>
            </div>
            <div>
              <div className="text-red-600">Errors</div>
              <div className="text-xl font-semibold text-red-600">{summary.errorCount}</div>
            </div>
          </div>
          <div className="mt-3 pt-3 border-t border-green-300">
            <div className="text-sm text-green-700">
              Password Format: <code className="bg-green-100 px-2 py-0.5 rounded">{summary.passwordFormat}</code>
            </div>
          </div>
          
          {summary.successCount > 0 && (
            <Button
              onClick={downloadResults}
              variant="secondary"
              size="sm"
              className="mt-3 flex items-center gap-2"
            >
              <Download className="w-4 h-4" />
              Download Success Report (CSV)
            </Button>
          )}
        </div>
      )}

      {/* Results Table */}
      {results.length > 0 && (
        <div className="overflow-hidden border border-[var(--color-border)] rounded-lg">
          <div className="overflow-x-auto max-h-96">
            <table className="min-w-full divide-y divide-[var(--color-border)]">
              <thead className="bg-gray-50 sticky top-0">
                <tr>
                  <th className="px-4 py-3 text-left text-xs font-medium text-[var(--color-text-secondary)] uppercase tracking-wider">
                    Member Code
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-[var(--color-text-secondary)] uppercase tracking-wider">
                    Email
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-[var(--color-text-secondary)] uppercase tracking-wider">
                    Status
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-[var(--color-text-secondary)] uppercase tracking-wider">
                    Details
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-[var(--color-border)]">
                {results.map((result, index) => (
                  <tr key={index} className="hover:bg-gray-50">
                    <td className="px-4 py-3 whitespace-nowrap font-medium">
                      {result.memberCode}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap text-sm text-[var(--color-text-secondary)]">
                      {result.email}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      {result.status === 'success' && (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">
                          <CheckCircle className="w-3 h-3" />
                          Success
                        </span>
                      )}
                      {result.status === 'error' && (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-red-100 text-red-800">
                          <XCircle className="w-3 h-3" />
                          Error
                        </span>
                      )}
                      {result.status === 'skipped' && (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-yellow-100 text-yellow-800">
                          <AlertCircle className="w-3 h-3" />
                          Skipped
                        </span>
                      )}
                      {result.status === 'partial' && (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-orange-100 text-orange-800">
                          <AlertCircle className="w-3 h-3" />
                          Partial
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-sm text-[var(--color-text-secondary)]">
                      {result.error || result.reason || result.warning || '-'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Loading State */}
      {loading && (
        <div className="text-center py-8 text-[var(--color-text-secondary)]">
          <Loader className="w-8 h-8 animate-spin mx-auto mb-3 text-[var(--color-primary)]" />
          <p className="mb-1">Creating accounts...</p>
          <p className="text-xs">This may take several minutes for 1200+ members</p>
        </div>
      )}
    </Card>
  );
}