import React, { useState } from 'react';
import { Card } from '../Card';
import { Button } from '../Button';
import { UserPlus, Mail, Key, CheckCircle, AlertCircle, Download } from 'lucide-react';
import { supabase } from '../../../../utils/supabase/client';

interface MemberAccount {
  member_id: string;
  mbr_code: string;
  email: string;
  password: string;
  status: 'pending' | 'success' | 'error';
  error?: string;
}

export function BulkAccountCreator() {
  const [passwordStrategy, setPasswordStrategy] = useState<'member_code' | 'random' | 'mobile'>('member_code');
  const [selectedMembers, setSelectedMembers] = useState<string[]>([]);
  const [processing, setProcessing] = useState(false);
  const [results, setResults] = useState<MemberAccount[]>([]);
  const [progress, setProgress] = useState(0);

  const passwordStrategies = [
    {
      value: 'member_code',
      label: 'Member Code Based',
      description: 'DPCG@{MEMBER_CODE} - Easy to remember for elderly members',
      example: 'DPCG@OM001',
    },
    {
      value: 'random',
      label: 'Secure Random',
      description: '8 character random password - Most secure',
      example: 'aB3$xY9z',
    },
    {
      value: 'mobile',
      label: 'Mobile Based',
      description: 'Last 4 digits + @DPCG - Easy to remember',
      example: '3210@DPCG',
    },
  ];

  const generatePassword = (member: any, strategy: string): string => {
    switch (strategy) {
      case 'member_code':
        return `DPCG@${member.mbr_code}`;
      case 'mobile':
        const mobile = String(member.mbr_mobile || '');
        const last4 = mobile.slice(-4);
        return `${last4}@DPCG`;
      case 'random':
        const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789!@#$';
        let password = '';
        for (let i = 0; i < 8; i++) {
          password += chars.charAt(Math.floor(Math.random() * chars.length));
        }
        return password;
      default:
        return `DPCG@${member.mbr_code}`;
    }
  };

  const handleBulkCreate = async () => {
    setProcessing(true);
    setResults([]);
    setProgress(0);

    try {
      // Fetch selected members from database
      const { data: members, error } = await supabase
        .from('members')
        .select('*')
        .in('id', selectedMembers);

      if (error) throw error;

      const accountsToCreate: MemberAccount[] = [];

      // Create accounts for each member
      for (let i = 0; i < (members?.length || 0); i++) {
        const member = members![i];
        const password = generatePassword(member, passwordStrategy);

        try {
          // Call admin API to create user account
          const response = await fetch('/api/admin/create-member-account', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              memberId: member.id,
              email: member.mbr_email,
              password,
              memberCode: member.mbr_code,
              sendWelcomeEmail: true,
            }),
          });

          if (response.ok) {
            accountsToCreate.push({
              member_id: member.id,
              mbr_code: member.mbr_code,
              email: member.mbr_email,
              password,
              status: 'success',
            });
          } else {
            const errorData = await response.json();
            accountsToCreate.push({
              member_id: member.id,
              mbr_code: member.mbr_code,
              email: member.mbr_email,
              password,
              status: 'error',
              error: errorData.message || 'Failed to create account',
            });
          }
        } catch (err: any) {
          accountsToCreate.push({
            member_id: member.id,
            mbr_code: member.mbr_code,
            email: member.mbr_email,
            password,
            status: 'error',
            error: err.message,
          });
        }

        // Update progress
        setProgress(Math.round(((i + 1) / members!.length) * 100));
        setResults([...accountsToCreate]);
      }
    } catch (err: any) {
      console.error('Bulk creation error:', err);
    } finally {
      setProcessing(false);
    }
  };

  const downloadCredentials = () => {
    const csv = [
      'Member Code,Email,Password,Status',
      ...results.map(r => `${r.mbr_code},${r.email},${r.password},${r.status}`),
    ].join('\n');

    const blob = new Blob([csv], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `member-credentials-${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
  };

  return (
    <div className="space-y-6">
      <Card>
        <div className="flex items-center space-x-3 mb-6">
          <div className="w-12 h-12 bg-gradient-to-br from-[var(--color-primary)] to-[var(--color-accent)] rounded-lg flex items-center justify-center text-white">
            <UserPlus className="w-6 h-6" />
          </div>
          <div>
            <h3>Bulk Account Creator</h3>
            <p className="text-sm text-[var(--color-text-secondary)]">
              Create login accounts for multiple members at once
            </p>
          </div>
        </div>

        {/* Password Strategy Selection */}
        <div className="mb-6">
          <h4 className="text-sm font-medium mb-3">Password Generation Strategy</h4>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {passwordStrategies.map((strategy) => (
              <button
                key={strategy.value}
                onClick={() => setPasswordStrategy(strategy.value as any)}
                className={`p-4 rounded-lg border-2 transition-all text-left ${
                  passwordStrategy === strategy.value
                    ? 'border-[var(--color-primary)] bg-blue-50'
                    : 'border-[var(--color-border)] hover:border-[var(--color-primary)]'
                }`}
              >
                <div className="flex items-center space-x-2 mb-2">
                  {passwordStrategy === strategy.value && (
                    <CheckCircle className="w-5 h-5 text-[var(--color-primary)]" />
                  )}
                  <span className="font-medium text-sm">{strategy.label}</span>
                </div>
                <p className="text-xs text-[var(--color-text-secondary)] mb-2">
                  {strategy.description}
                </p>
                <div className="px-2 py-1 bg-gray-100 rounded text-xs font-mono">
                  Example: {strategy.example}
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* Member Selection Info */}
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-6">
          <div className="flex items-start space-x-3">
            <AlertCircle className="w-5 h-5 text-blue-600 flex-shrink-0 mt-0.5" />
            <div>
              <p className="text-sm text-blue-900 mb-2">
                <strong>Selected Members:</strong> {selectedMembers.length}
              </p>
              <p className="text-xs text-blue-700">
                This will create Supabase authentication accounts for the selected members and send welcome emails with login credentials.
              </p>
            </div>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center space-x-4">
          <Button
            onClick={handleBulkCreate}
            disabled={selectedMembers.length === 0 || processing}
            className="flex-1"
          >
            {processing ? (
              <>
                <span className="animate-spin mr-2">⏳</span>
                Creating Accounts ({progress}%)
              </>
            ) : (
              <>
                <UserPlus className="w-4 h-4 mr-2" />
                Create {selectedMembers.length} Account{selectedMembers.length !== 1 ? 's' : ''}
              </>
            )}
          </Button>
          {results.length > 0 && (
            <Button onClick={downloadCredentials} variant="outline">
              <Download className="w-4 h-4 mr-2" />
              Download CSV
            </Button>
          )}
        </div>
      </Card>

      {/* Results */}
      {results.length > 0 && (
        <Card>
          <h3 className="mb-4">Creation Results</h3>
          <div className="space-y-2">
            {results.map((result, index) => (
              <div
                key={index}
                className={`p-3 rounded-lg flex items-center justify-between ${
                  result.status === 'success'
                    ? 'bg-green-50 border border-green-200'
                    : result.status === 'error'
                    ? 'bg-red-50 border border-red-200'
                    : 'bg-gray-50 border border-gray-200'
                }`}
              >
                <div className="flex items-center space-x-3">
                  {result.status === 'success' ? (
                    <CheckCircle className="w-5 h-5 text-green-600" />
                  ) : result.status === 'error' ? (
                    <AlertCircle className="w-5 h-5 text-red-600" />
                  ) : (
                    <div className="w-5 h-5 border-2 border-gray-400 rounded-full animate-spin border-t-transparent"></div>
                  )}
                  <div>
                    <div className="text-sm font-medium">
                      {result.mbr_code} - {result.email}
                    </div>
                    {result.error && (
                      <div className="text-xs text-red-600">{result.error}</div>
                    )}
                  </div>
                </div>
                <div className="text-xs font-mono bg-white px-3 py-1 rounded">
                  {result.password}
                </div>
              </div>
            ))}
          </div>

          {/* Summary */}
          <div className="mt-4 pt-4 border-t border-[var(--color-border)] flex items-center justify-between">
            <div className="text-sm text-[var(--color-text-secondary)]">
              ✅ {results.filter(r => r.status === 'success').length} successful • 
              ❌ {results.filter(r => r.status === 'error').length} failed
            </div>
          </div>
        </Card>
      )}
    </div>
  );
}