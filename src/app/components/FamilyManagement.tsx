import React, { useState, useEffect } from 'react';
import { Card } from './Card';
import { Button } from './Button';
import { Users, UserPlus, X, AlertCircle, CheckCircle, Loader } from 'lucide-react';
import { supabase } from '../../../utils/supabase/client';

interface Dependent {
  id: string;
  mbr_code: string;
  mbr_firstname: string;
  mbr_lastname: string;
  mbr_email: string | null;
  relationship_type: 'son' | 'daughter' | 'wife' | 'parent' | null;
}

interface FamilyManagementProps {
  memberId: string;
  memberCode: string;
}

export function FamilyManagement({ memberId, memberCode }: FamilyManagementProps) {
  const [dependents, setDependents] = useState<Dependent[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAddForm, setShowAddForm] = useState(false);
  const [searchCode, setSearchCode] = useState('');
  const [selectedRelationship, setSelectedRelationship] = useState<'son' | 'daughter' | 'wife' | 'parent'>('son');
  const [searchResult, setSearchResult] = useState<any>(null);
  const [searching, setSearching] = useState(false);
  const [adding, setAdding] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    fetchDependents();
  }, [memberId]);

  const fetchDependents = async () => {
    try {
      setLoading(true);
      const { data, error } = await supabase
        .from('members')
        .select('id, mbr_code, mbr_firstname, mbr_lastname, mbr_email, relationship_type')
        .eq('primary_member_id', memberId);

      if (error) throw error;
      setDependents(data || []);
    } catch (err: any) {
      console.error('Error fetching dependents:', err);
    } finally {
      setLoading(false);
    }
  };

  const searchMember = async () => {
    if (!searchCode.trim()) {
      setError('Please enter a member code');
      return;
    }

    try {
      setSearching(true);
      setError('');
      setSearchResult(null);

      // First, let's check if the columns exist by trying to fetch with minimal fields
      const { data, error } = await supabase
        .from('members')
        .select('id, mbr_code, mbr_firstname, mbr_lastname, mbr_email')
        .eq('mbr_code', searchCode.trim().toUpperCase())
        .maybeSingle();

      console.log('Search result:', data, 'Error:', error);

      if (error) {
        console.error('Search error details:', error);
        setError(`Database error: ${error.message}`);
        return;
      }

      if (!data) {
        setError('Member not found. Please check the member code.');
        return;
      }

      // Check if it's the same member
      if (data.id === memberId) {
        setError('You cannot add yourself as a dependent.');
        return;
      }

      // Check if already in dependents list
      if (dependents.some(d => d.id === data.id)) {
        setError('This member is already your dependent.');
        return;
      }

      setSearchResult(data);
    } catch (err: any) {
      console.error('Search error:', err);
      setError(`An error occurred: ${err.message}`);
    } finally {
      setSearching(false);
    }
  };

  const addDependent = async () => {
    if (!searchResult) return;

    try {
      setAdding(true);
      setError('');

      const { error } = await supabase
        .from('members')
        .update({
          primary_member_id: memberId,
          relationship_type: selectedRelationship,
        })
        .eq('id', searchResult.id);

      if (error) throw error;

      setSuccess(`${searchResult.mbr_firstname} ${searchResult.mbr_lastname} added successfully!`);
      setSearchCode('');
      setSearchResult(null);
      setShowAddForm(false);
      fetchDependents();

      setTimeout(() => setSuccess(''), 3000);
    } catch (err: any) {
      console.error('Add dependent error:', err);
      setError('Failed to add dependent. Please try again.');
    } finally {
      setAdding(false);
    }
  };

  const removeDependent = async (dependentId: string) => {
    if (!confirm('Are you sure you want to remove this dependent from your account?')) {
      return;
    }

    try {
      const { error } = await supabase
        .from('members')
        .update({
          primary_member_id: null,
          relationship_type: null,
        })
        .eq('id', dependentId);

      if (error) throw error;

      setSuccess('Dependent removed successfully!');
      fetchDependents();

      setTimeout(() => setSuccess(''), 3000);
    } catch (err: any) {
      console.error('Remove dependent error:', err);
      setError('Failed to remove dependent. Please try again.');
    }
  };

  const getRelationshipBadge = (relationship: string | null) => {
    const colors: Record<string, string> = {
      son: 'bg-blue-100 text-blue-800',
      daughter: 'bg-pink-100 text-pink-800',
      wife: 'bg-purple-100 text-purple-800',
      parent: 'bg-green-100 text-green-800',
    };

    const labels: Record<string, string> = {
      son: 'Son',
      daughter: 'Daughter',
      wife: 'Spouse',
      parent: 'Parent',
    };

    return (
      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${colors[relationship || ''] || 'bg-gray-100 text-gray-800'}`}>
        {labels[relationship || ''] || 'Unknown'}
      </span>
    );
  };

  return (
    <Card>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h3 className="mb-1">Family Members</h3>
          <p className="text-sm text-[var(--color-text-secondary)]">
            Manage your dependents and view their bookings & payments
          </p>
        </div>
        <Button
          onClick={() => setShowAddForm(!showAddForm)}
          size="sm"
          className="flex items-center gap-2"
        >
          {showAddForm ? <X className="w-4 h-4" /> : <UserPlus className="w-4 h-4" />}
          {showAddForm ? 'Cancel' : 'Add Dependent'}
        </Button>
      </div>

      {/* Success Message */}
      {success && (
        <div className="mb-4 p-3 bg-green-50 border border-green-200 rounded-lg flex items-center gap-2 text-green-800 text-sm">
          <CheckCircle className="w-4 h-4" />
          {success}
        </div>
      )}

      {/* Error Message */}
      {error && (
        <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg flex items-center gap-2 text-red-800 text-sm">
          <AlertCircle className="w-4 h-4" />
          {error}
        </div>
      )}

      {/* Add Dependent Form */}
      {showAddForm && (
        <div className="mb-6 p-4 bg-blue-50 border border-blue-200 rounded-lg">
          <h4 className="mb-4">Add Family Member</h4>
          
          <div className="space-y-4">
            {/* Search by Member Code */}
            <div>
              <label className="block text-sm mb-2 font-medium">Member Code</label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={searchCode}
                  onChange={(e) => setSearchCode(e.target.value.toUpperCase())}
                  placeholder="Enter member code (e.g., M001)"
                  className="flex-1 px-4 py-2.5 border-2 border-[var(--color-border)] rounded-lg focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)] focus:border-transparent"
                  onKeyPress={(e) => e.key === 'Enter' && searchMember()}
                />
                <Button
                  onClick={searchMember}
                  disabled={searching}
                  variant="secondary"
                >
                  {searching ? <Loader className="w-4 h-4 animate-spin" /> : 'Search'}
                </Button>
              </div>
            </div>

            {/* Search Result */}
            {searchResult && (
              <div className="p-4 bg-white border border-green-200 rounded-lg">
                <div className="flex items-start justify-between mb-4">
                  <div>
                    <div className="font-semibold">{searchResult.mbr_firstname} {searchResult.mbr_lastname}</div>
                    <div className="text-sm text-[var(--color-text-secondary)]">
                      Code: {searchResult.mbr_code}
                    </div>
                    {searchResult.mbr_email && (
                      <div className="text-sm text-[var(--color-text-secondary)]">
                        Email: {searchResult.mbr_email}
                      </div>
                    )}
                  </div>
                </div>

                {/* Relationship Selection */}
                <div className="mb-4">
                  <label className="block text-sm mb-2 font-medium">Relationship</label>
                  <select
                    value={selectedRelationship}
                    onChange={(e) => setSelectedRelationship(e.target.value as any)}
                    className="w-full px-4 py-2.5 border-2 border-[var(--color-border)] rounded-lg focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)] focus:border-transparent"
                  >
                    <option value="son">Son</option>
                    <option value="daughter">Daughter</option>
                    <option value="wife">Spouse</option>
                    <option value="parent">Parent</option>
                  </select>
                </div>

                <Button
                  onClick={addDependent}
                  disabled={adding}
                  className="w-full"
                >
                  {adding ? (
                    <>
                      <Loader className="w-4 h-4 mr-2 animate-spin" />
                      Adding...
                    </>
                  ) : (
                    <>
                      <UserPlus className="w-4 h-4 mr-2" />
                      Add as Dependent
                    </>
                  )}
                </Button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Dependents List */}
      {loading ? (
        <div className="text-center py-8 text-[var(--color-text-secondary)]">
          <Loader className="w-6 h-6 animate-spin mx-auto mb-2" />
          Loading dependents...
        </div>
      ) : dependents.length === 0 ? (
        <div className="text-center py-12 bg-gray-50 rounded-lg">
          <Users className="w-12 h-12 text-gray-400 mx-auto mb-3" />
          <p className="text-[var(--color-text-secondary)] mb-1">No dependents added yet</p>
          <p className="text-sm text-[var(--color-text-secondary)]">
            Add family members to manage their bookings and payments together
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {dependents.map((dependent) => (
            <div
              key={dependent.id}
              className="flex items-center justify-between p-4 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors"
            >
              <div className="flex-1">
                <div className="flex items-center gap-3 mb-1">
                  <div className="font-semibold">
                    {dependent.mbr_firstname} {dependent.mbr_lastname}
                  </div>
                  {getRelationshipBadge(dependent.relationship_type)}
                </div>
                <div className="text-sm text-[var(--color-text-secondary)]">
                  Member Code: {dependent.mbr_code}
                </div>
                {dependent.mbr_email && (
                  <div className="text-sm text-[var(--color-text-secondary)]">
                    {dependent.mbr_email}
                  </div>
                )}
              </div>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => removeDependent(dependent.id)}
                className="text-red-600 hover:text-red-700 hover:bg-red-50"
              >
                <X className="w-4 h-4" />
              </Button>
            </div>
          ))}
        </div>
      )}

      {/* Info Box */}
      <div className="mt-6 p-4 bg-blue-50 border border-blue-200 rounded-lg">
        <div className="flex items-start gap-3">
          <AlertCircle className="w-5 h-5 text-blue-600 flex-shrink-0 mt-0.5" />
          <div className="text-sm text-blue-800">
            <strong className="block mb-1">About Family Management:</strong>
            <ul className="list-disc list-inside space-y-1 text-blue-700">
              <li>Add your family members as dependents to view their bookings and payments</li>
              <li>You can make payments for your entire family in one transaction</li>
              <li>Each dependent must have a valid member code</li>
              <li>Dependents without email can still be tracked through your account</li>
            </ul>
          </div>
        </div>
      </div>
    </Card>
  );
}