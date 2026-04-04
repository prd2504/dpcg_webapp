import React, { useState, useEffect } from 'react';
import { Card } from '../../components/Card';
import { Button } from '../../components/Button';
import { 
  UserPlus, 
  CheckCircle, 
  AlertCircle, 
  Download, 
  Search,
  Filter,
  Users,
  Mail,
  Key,
  RefreshCw,
} from 'lucide-react';
import { supabase } from '../../../../utils/supabase/client';
import { createUserWithEmailAndPassword } from 'firebase/auth';
import { auth } from '../../../../utils/firebase/config';

interface Member {
  id: string;
  mbr_code: string;
  mbr_firstname: string;
  mbr_midname?: string;
  mbr_lastname: string;
  mbr_email: string;
  mbr_mobile: string;
  auth_user_id: string | null;
  account_status: string;
}

interface CreationResult {
  memberId: string;
  memberCode: string;
  email: string;
  password?: string;
  status: 'success' | 'error' | 'partial';
  error?: string;
  warning?: string;
}

export function MemberOnboardingPage() {
  const [members, setMembers] = useState<Member[]>([]);
  const [selectedMembers, setSelectedMembers] = useState<string[]>([]);
  const [passwordStrategy, setPasswordStrategy] = useState<'member_code' | 'random' | 'mobile'>('member_code');
  const [searchQuery, setSearchQuery] = useState('');
  const [filterStatus, setFilterStatus] = useState<'all' | 'pending' | 'active'>('pending');
  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState(false);
  const [progress, setProgress] = useState(0);
  const [results, setResults] = useState<CreationResult[]>([]);
  const [showResults, setShowResults] = useState(false);

  useEffect(() => {
    fetchMembers();
  }, [filterStatus]);

  const fetchMembers = async () => {
    setLoading(true);
    try {
      // Fetch all members and filter client-side since Firestore compat layer
      // doesn't support .is() null checks
      const { data, error } = await supabase.from('members').select('*');

      if (error) throw error;
      
      let filtered = data || [];
      if (filterStatus === 'pending') {
        filtered = filtered.filter((m: any) => !m.auth_user_id);
      } else if (filterStatus === 'active') {
        filtered = filtered.filter((m: any) => !!m.auth_user_id);
      }
      
      // Sort by mbr_code
      filtered.sort((a: any, b: any) => (a.mbr_code || '').localeCompare(b.mbr_code || ''));
      
      setMembers(filtered);
    } catch (err) {
      console.error('Error fetching members:', err);
    } finally {
      setLoading(false);
    }
  };

  const filteredMembers = members.filter(m => {
    const search = searchQuery.toLowerCase();
    return (
      m.mbr_code.toLowerCase().includes(search) ||
      m.mbr_firstname.toLowerCase().includes(search) ||
      m.mbr_lastname.toLowerCase().includes(search) ||
      m.mbr_email.toLowerCase().includes(search)
    );
  });

  const pendingMembers = members.filter(m => !m.auth_user_id);
  const activeMembers = members.filter(m => m.auth_user_id);

  const handleSelectAll = () => {
    if (selectedMembers.length === filteredMembers.filter(m => !m.auth_user_id).length) {
      setSelectedMembers([]);
    } else {
      setSelectedMembers(filteredMembers.filter(m => !m.auth_user_id).map(m => m.id));
    }
  };

  const handleSelectMember = (memberId: string) => {
    setSelectedMembers(prev => 
      prev.includes(memberId) 
        ? prev.filter(id => id !== memberId)
        : [...prev, memberId]
    );
  };

  const handleBulkCreate = async () => {
    setProcessing(true);
    setProgress(0);
    setResults([]);
    setShowResults(true);

    const creationResults: CreationResult[] = [];

    try {
      // Get selected member details
      const selectedMemberData = members.filter(m => selectedMembers.includes(m.id));
      
      for (let i = 0; i < selectedMemberData.length; i++) {
        const member = selectedMemberData[i];
        let password = `DPCG@${member.mbr_code}`;
        
        if (passwordStrategy === 'mobile' && member.mbr_mobile) {
          password = `${member.mbr_mobile.slice(-4)}@DPCG`;
        } else if (passwordStrategy === 'random') {
          password = Math.random().toString(36).slice(-10);
        }

        try {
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
            memberId: member.id,
            memberCode: member.mbr_code,
            email: member.mbr_email,
            password,
            status: 'success',
          });
        } catch (err: any) {
          creationResults.push({
            memberId: member.id,
            memberCode: member.mbr_code,
            email: member.mbr_email,
            status: 'error',
            error: err.code === 'auth/email-already-in-use' ? 'Account already exists' : err.message,
          });
        }

        setProgress(Math.round(((i + 1) / selectedMemberData.length) * 100));
        setResults([...creationResults]);
      }

      // Refresh member list
      await fetchMembers();
      setSelectedMembers([]);
    } catch (err: any) {
      console.error('Bulk creation error:', err);
      alert('Error creating accounts: ' + err.message);
    } finally {
      setProcessing(false);
    }
  };

  const downloadCredentials = () => {
    const csv = [
      'Member Code,Email,Password,Status,Error',
      ...results.map(r => 
        `${r.memberCode},${r.email},${r.password || 'N/A'},${r.status},${r.error || r.warning || ''}`
      ),
    ].join('\n');

    const blob = new Blob([csv], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `member-credentials-${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
  };

  const passwordStrategies = [
    {
      value: 'member_code',
      label: 'Member Code',
      description: 'DPCG@{CODE}',
      example: 'DPCG@OM001',
      recommended: true,
    },
    {
      value: 'mobile',
      label: 'Mobile Based',
      description: '{Last 4}@DPCG',
      example: '3210@DPCG',
      recommended: false,
    },
    {
      value: 'random',
      label: 'Random Secure',
      description: '10 characters',
      example: 'aB3$xY9zP2',
      recommended: false,
    },
  ];

  return (
    <div className="min-h-screen bg-[var(--color-background-alt)] p-8">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <h1 className="mb-2">Member Onboarding</h1>
          <p className="text-[var(--color-text-secondary)]">
            Create login accounts for members and manage access
          </p>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <Card className="bg-gradient-to-br from-blue-50 to-blue-100">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-blue-700 mb-1">Total Members</p>
                <p className="text-3xl font-bold text-blue-900">{members.length}</p>
              </div>
              <div className="w-16 h-16 bg-blue-500 rounded-full flex items-center justify-center">
                <Users className="w-8 h-8 text-white" />
              </div>
            </div>
          </Card>

          <Card className="bg-gradient-to-br from-yellow-50 to-yellow-100">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-yellow-700 mb-1">Pending Setup</p>
                <p className="text-3xl font-bold text-yellow-900">{pendingMembers.length}</p>
              </div>
              <div className="w-16 h-16 bg-yellow-500 rounded-full flex items-center justify-center">
                <AlertCircle className="w-8 h-8 text-white" />
              </div>
            </div>
          </Card>

          <Card className="bg-gradient-to-br from-green-50 to-green-100">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-green-700 mb-1">Active Accounts</p>
                <p className="text-3xl font-bold text-green-900">{activeMembers.length}</p>
              </div>
              <div className="w-16 h-16 bg-green-500 rounded-full flex items-center justify-center">
                <CheckCircle className="w-8 h-8 text-white" />
              </div>
            </div>
          </Card>
        </div>

        {/* Bulk Creation Section */}
        {!showResults && (
          <Card className="mb-8">
            <div className="flex items-center space-x-3 mb-6">
              <div className="w-12 h-12 bg-gradient-to-br from-[var(--color-primary)] to-[var(--color-accent)] rounded-lg flex items-center justify-center text-white">
                <UserPlus className="w-6 h-6" />
              </div>
              <div>
                <h3>Bulk Account Creation</h3>
                <p className="text-sm text-[var(--color-text-secondary)]">
                  Select members and create accounts in bulk
                </p>
              </div>
            </div>

            {/* Password Strategy */}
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
                    <div className="flex items-center justify-between mb-2">
                      <span className="font-medium text-sm">{strategy.label}</span>
                      {strategy.recommended && (
                        <span className="text-xs bg-green-100 text-green-800 px-2 py-1 rounded">
                          Recommended
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-[var(--color-text-secondary)] mb-2">
                      {strategy.description}
                    </p>
                    <div className="px-2 py-1 bg-gray-100 rounded text-xs font-mono">
                      {strategy.example}
                    </div>
                  </button>
                ))}
              </div>
            </div>

            {/* Selection Info */}
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-6">
              <div className="flex items-start space-x-3">
                <AlertCircle className="w-5 h-5 text-blue-600 flex-shrink-0 mt-0.5" />
                <div className="flex-1">
                  <p className="text-sm text-blue-900 mb-2">
                    <strong>{selectedMembers.length} members selected</strong>
                  </p>
                  <p className="text-xs text-blue-700">
                    This will create Firebase authentication accounts for selected members.
                    Make sure to download the credentials CSV after creation.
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
                size="lg"
              >
                {processing ? (
                  <>
                    <RefreshCw className="w-5 h-5 mr-2 animate-spin" />
                    Creating {selectedMembers.length} Account{selectedMembers.length !== 1 ? 's' : ''}...
                  </>
                ) : (
                  <>
                    <UserPlus className="w-5 h-5 mr-2" />
                    Create {selectedMembers.length} Account{selectedMembers.length !== 1 ? 's' : ''}
                  </>
                )}
              </Button>
              <Button onClick={fetchMembers} variant="outline">
                <RefreshCw className="w-5 h-5 mr-2" />
                Refresh
              </Button>
            </div>
          </Card>
        )}

        {/* Results Section */}
        {showResults && results.length > 0 && (
          <Card className="mb-8">
            <div className="flex items-center justify-between mb-6">
              <div>
                <h3>Creation Results</h3>
                <p className="text-sm text-[var(--color-text-secondary)]">
                  ✅ {results.filter(r => r.status === 'success').length} successful • 
                  ❌ {results.filter(r => r.status === 'error').length} failed • 
                  ⚠️ {results.filter(r => r.status === 'partial').length} partial
                </p>
              </div>
              <div className="flex space-x-3">
                <Button onClick={downloadCredentials} variant="outline">
                  <Download className="w-4 h-4 mr-2" />
                  Download CSV
                </Button>
                <Button onClick={() => setShowResults(false)}>
                  Create More
                </Button>
              </div>
            </div>

            <div className="space-y-2 max-h-[500px] overflow-y-auto">
              {results.map((result, index) => (
                <div
                  key={index}
                  className={`p-4 rounded-lg flex items-center justify-between ${
                    result.status === 'success'
                      ? 'bg-green-50 border border-green-200'
                      : result.status === 'error'
                      ? 'bg-red-50 border border-red-200'
                      : 'bg-yellow-50 border border-yellow-200'
                  }`}
                >
                  <div className="flex items-center space-x-3 flex-1">
                    {result.status === 'success' ? (
                      <CheckCircle className="w-5 h-5 text-green-600 flex-shrink-0" />
                    ) : result.status === 'error' ? (
                      <AlertCircle className="w-5 h-5 text-red-600 flex-shrink-0" />
                    ) : (
                      <AlertCircle className="w-5 h-5 text-yellow-600 flex-shrink-0" />
                    )}
                    <div className="flex-1">
                      <div className="text-sm font-medium">
                        {result.memberCode} - {result.email}
                      </div>
                      {(result.error || result.warning) && (
                        <div className={`text-xs ${result.status === 'error' ? 'text-red-600' : 'text-yellow-600'}`}>
                          {result.error || result.warning}
                        </div>
                      )}
                    </div>
                  </div>
                  {result.password && (
                    <div className="flex items-center space-x-2">
                      <Key className="w-4 h-4 text-gray-500" />
                      <div className="text-sm font-mono bg-white px-3 py-1 rounded border">
                        {result.password}
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </Card>
        )}

        {/* Member List */}
        <Card>
          <div className="flex items-center justify-between mb-6">
            <h3>Member List</h3>
            <div className="flex items-center space-x-3">
              {/* Filter */}
              <select
                value={filterStatus}
                onChange={(e) => setFilterStatus(e.target.value as any)}
                className="px-4 py-2 border border-[var(--color-border)] rounded-lg focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)]"
              >
                <option value="all">All Members</option>
                <option value="pending">Pending Setup</option>
                <option value="active">Active Accounts</option>
              </select>

              {/* Search */}
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-[var(--color-text-secondary)]" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search members..."
                  className="pl-10 pr-4 py-2 border border-[var(--color-border)] rounded-lg focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)] w-64"
                />
              </div>
            </div>
          </div>

          {/* Select All */}
          {filterStatus !== 'active' && (
            <div className="mb-4 pb-4 border-b border-[var(--color-border)]">
              <label className="flex items-center cursor-pointer group">
                <input
                  type="checkbox"
                  checked={selectedMembers.length === filteredMembers.filter(m => !m.auth_user_id).length && filteredMembers.filter(m => !m.auth_user_id).length > 0}
                  onChange={handleSelectAll}
                  className="w-5 h-5 mr-3 cursor-pointer"
                />
                <span className="group-hover:text-[var(--color-primary)] transition-colors">
                  Select All ({filteredMembers.filter(m => !m.auth_user_id).length} pending)
                </span>
              </label>
            </div>
          )}

          {/* Member List Table */}
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Select
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Member Code
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Name
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Email
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Mobile
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Status
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {loading ? (
                  <tr>
                    <td colSpan={6} className="px-4 py-8 text-center text-[var(--color-text-secondary)]">
                      Loading members...
                    </td>
                  </tr>
                ) : filteredMembers.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-4 py-8 text-center text-[var(--color-text-secondary)]">
                      No members found
                    </td>
                  </tr>
                ) : (
                  filteredMembers.map((member) => (
                    <tr key={member.id} className="hover:bg-gray-50">
                      <td className="px-4 py-4">
                        {!member.auth_user_id && (
                          <input
                            type="checkbox"
                            checked={selectedMembers.includes(member.id)}
                            onChange={() => handleSelectMember(member.id)}
                            className="w-5 h-5 cursor-pointer"
                          />
                        )}
                      </td>
                      <td className="px-4 py-4 text-sm font-medium">
                        {member.mbr_code}
                      </td>
                      <td className="px-4 py-4 text-sm">
                        {[member.mbr_firstname, member.mbr_midname, member.mbr_lastname]
                          .filter(Boolean)
                          .join(' ')}
                      </td>
                      <td className="px-4 py-4 text-sm">
                        {member.mbr_email}
                      </td>
                      <td className="px-4 py-4 text-sm">
                        {member.mbr_mobile}
                      </td>
                      <td className="px-4 py-4 text-sm">
                        {member.auth_user_id ? (
                          <span className="px-3 py-1 bg-green-100 text-green-800 rounded-full text-xs">
                            Active
                          </span>
                        ) : (
                          <span className="px-3 py-1 bg-yellow-100 text-yellow-800 rounded-full text-xs">
                            Pending
                          </span>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </Card>
      </div>
    </div>
  );
}