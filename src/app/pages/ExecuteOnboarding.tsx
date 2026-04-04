import React, { useState } from 'react';
import { Card } from '../components/Card';
import { Button } from '../components/Button';
import { Loader, CheckCircle, XCircle, AlertCircle, Users, ArrowLeft } from 'lucide-react';
import { createUserWithEmailAndPassword } from 'firebase/auth';
import { auth } from '../../../utils/firebase/config';
import { supabase } from '../../../utils/supabase/client';

interface ExecuteOnboardingProps {
  onNavigate?: (page: string) => void;
}

interface CreationResult {
  memberCode: string;
  email: string;
  status: 'success' | 'error' | 'skipped';
  message?: string;
}

export function ExecuteOnboarding({ onNavigate }: ExecuteOnboardingProps) {
  const [status, setStatus] = useState<'idle' | 'running' | 'success' | 'error'>('idle');
  const [results, setResults] = useState<CreationResult[]>([]);
  const [progress, setProgress] = useState({ current: 0, total: 0 });
  const [error, setError] = useState<string>('');

  const createAllAccounts = async () => {
    setStatus('running');
    setError('');
    setResults([]);

    try {
      console.log('Starting Firebase account creation for all members...');

      // Fetch all members from Firestore
      const { data: members, error: fetchError } = await supabase
        .from('members')
        .select('*');

      if (fetchError || !members) {
        throw new Error(fetchError?.message || 'Failed to fetch members from Firestore');
      }

      // Filter members who need accounts (have email, no auth_user_id)
      const membersNeedingAccounts = members.filter(
        (m: any) => m.mbr_email && !m.auth_user_id
      );

      setProgress({ current: 0, total: membersNeedingAccounts.length });
      const creationResults: CreationResult[] = [];

      // Save current user to re-authenticate after
      const currentUser = auth.currentUser;
      const currentEmail = currentUser?.email;

      for (let i = 0; i < membersNeedingAccounts.length; i++) {
        const member = membersNeedingAccounts[i];
        const password = `DPCG@${member.mbr_code}`;

        try {
          // Create Firebase Auth account
          const userCredential = await createUserWithEmailAndPassword(
            auth,
            member.mbr_email,
            password
          );

          // Update member record with auth_user_id
          await supabase
            .from('members')
            .update({ auth_user_id: userCredential.user.uid, account_status: 'Active' })
            .eq('id', member.id);

          creationResults.push({
            memberCode: member.mbr_code,
            email: member.mbr_email,
            status: 'success',
          });
        } catch (err: any) {
          if (err.code === 'auth/email-already-in-use') {
            creationResults.push({
              memberCode: member.mbr_code,
              email: member.mbr_email,
              status: 'skipped',
              message: 'Account already exists',
            });
          } else {
            creationResults.push({
              memberCode: member.mbr_code,
              email: member.mbr_email,
              status: 'error',
              message: err.message,
            });
          }
        }

        setProgress({ current: i + 1, total: membersNeedingAccounts.length });
        setResults([...creationResults]);
      }

      setStatus('success');
      console.log('Account creation complete:', {
        total: membersNeedingAccounts.length,
        success: creationResults.filter(r => r.status === 'success').length,
        skipped: creationResults.filter(r => r.status === 'skipped').length,
        errors: creationResults.filter(r => r.status === 'error').length,
      });
    } catch (err: any) {
      console.error('Error creating accounts:', err);
      setError(err.message);
      setStatus('error');
    }
  };

  const successCount = results.filter(r => r.status === 'success').length;
  const skippedCount = results.filter(r => r.status === 'skipped').length;
  const errorCount = results.filter(r => r.status === 'error').length;

  return (
    <div className="min-h-screen bg-[var(--color-background-alt)] flex items-center justify-center p-4">
      <Card className="max-w-2xl w-full">
        <div className="text-center mb-6">
          <div className="w-16 h-16 bg-gradient-to-r from-[var(--color-primary)] to-[var(--color-accent)] rounded-full flex items-center justify-center mx-auto mb-4">
            <Users className="w-8 h-8 text-white" />
          </div>
          <h1 className="mb-2">Create Member Accounts</h1>
          <p className="text-[var(--color-text-secondary)]">
            Bulk account creation for all DPCG members via Firebase Auth
          </p>
        </div>

        {status === 'idle' && (
          <div className="space-y-4">
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
              <h3 className="text-blue-900 mb-2">Password Format</h3>
              <p className="text-sm text-blue-800 mb-2">
                All members will receive accounts with the password format:
              </p>
              <code className="block bg-blue-100 text-blue-900 px-3 py-2 rounded text-sm">
                DPCG@MemberCode
              </code>
              <p className="text-xs text-blue-700 mt-2">
                Example: Member O001 &rarr; <strong>DPCG@O001</strong>
              </p>
            </div>

            <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
              <h3 className="text-yellow-900 mb-2">Important Notes</h3>
              <ul className="text-sm text-yellow-800 space-y-1">
                <li>This creates Firebase Auth accounts for all members without existing auth accounts</li>
                <li>Members can immediately log in using their email and generated password</li>
                <li>Note: Creating accounts this way signs you out each time. For bulk imports, use the Firebase Console's import feature instead.</li>
                <li>Members who already have accounts will be skipped</li>
              </ul>
            </div>

            <Button 
              onClick={createAllAccounts}
              className="w-full py-6 text-lg bg-gradient-to-r from-[var(--color-primary)] to-[var(--color-accent)]"
            >
              <Users className="w-6 h-6 mr-3" />
              Create All Member Accounts Now
            </Button>
          </div>
        )}

        {status === 'running' && (
          <div className="text-center py-12">
            <Loader className="w-16 h-16 text-[var(--color-primary)] animate-spin mx-auto mb-4" />
            <h3 className="mb-2">Creating Member Accounts...</h3>
            <p className="text-[var(--color-text-secondary)]">
              Processing {progress.current} of {progress.total} members
            </p>
            <div className="mt-4 w-full bg-gray-200 rounded-full h-2.5">
              <div 
                className="bg-[var(--color-primary)] h-2.5 rounded-full transition-all duration-300" 
                style={{ width: `${progress.total ? (progress.current / progress.total * 100) : 0}%` }}
              />
            </div>
            <div className="mt-4 text-sm text-[var(--color-text-secondary)]">
              {successCount} created, {skippedCount} skipped, {errorCount} errors
            </div>
          </div>
        )}

        {status === 'success' && (
          <div className="space-y-4">
            <div className="text-center py-6">
              <CheckCircle className="w-16 h-16 text-green-600 mx-auto mb-4" />
              <h3 className="text-green-900 mb-2">Account Creation Complete!</h3>
            </div>

            <div className="grid grid-cols-3 gap-4">
              <div className="bg-green-50 border border-green-200 rounded-lg p-4 text-center">
                <div className="text-3xl text-green-900 mb-1">{successCount}</div>
                <div className="text-sm text-green-800">Created</div>
              </div>
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 text-center">
                <div className="text-3xl text-blue-900 mb-1">{skippedCount}</div>
                <div className="text-sm text-blue-800">Already Exist</div>
              </div>
              <div className="bg-red-50 border border-red-200 rounded-lg p-4 text-center">
                <div className="text-3xl text-red-900 mb-1">{errorCount}</div>
                <div className="text-sm text-red-800">Errors</div>
              </div>
            </div>

            <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
              <h4 className="text-yellow-900 mb-2">Next Steps</h4>
              <ul className="text-sm text-yellow-800 space-y-1">
                <li>All members can now log in with their email and password</li>
                <li>Share the password format with members: DPCG@MemberCode</li>
                <li>Members should change their password after first login</li>
              </ul>
            </div>

            {results.length > 0 && (
              <details className="bg-gray-50 border border-gray-200 rounded-lg p-4">
                <summary className="cursor-pointer font-medium">
                  View Detailed Results ({results.length} records)
                </summary>
                <div className="mt-4 max-h-96 overflow-y-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-gray-300">
                        <th className="text-left py-2">Member Code</th>
                        <th className="text-left py-2">Email</th>
                        <th className="text-left py-2">Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {results.map((r, idx) => (
                        <tr key={idx} className="border-b border-gray-200">
                          <td className="py-2">{r.memberCode}</td>
                          <td className="py-2 text-xs">{r.email}</td>
                          <td className="py-2">
                            {r.status === 'success' && (
                              <span className="text-green-600 flex items-center gap-1">
                                <CheckCircle className="w-3 h-3" /> Created
                              </span>
                            )}
                            {r.status === 'skipped' && (
                              <span className="text-blue-600 flex items-center gap-1">
                                <AlertCircle className="w-3 h-3" /> {r.message}
                              </span>
                            )}
                            {r.status === 'error' && (
                              <span className="text-red-600 flex items-center gap-1">
                                <XCircle className="w-3 h-3" /> {r.message}
                              </span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </details>
            )}
          </div>
        )}

        {status === 'error' && (
          <div className="space-y-4">
            <div className="text-center py-6">
              <XCircle className="w-16 h-16 text-red-600 mx-auto mb-4" />
              <h3 className="text-red-900 mb-2">Error Creating Accounts</h3>
              <p className="text-red-700">{error}</p>
            </div>
            <Button onClick={() => setStatus('idle')} variant="outline" className="w-full">
              Try Again
            </Button>
          </div>
        )}

        {onNavigate && (
          <div className="mt-6 pt-4 border-t border-[var(--color-border)]">
            <Button onClick={() => onNavigate('admin')} variant="outline" className="flex items-center gap-2">
              <ArrowLeft className="w-4 h-4" />
              Back to Admin
            </Button>
          </div>
        )}
      </Card>
    </div>
  );
}
