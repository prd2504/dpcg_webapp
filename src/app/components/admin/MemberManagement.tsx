import React, { useState, useEffect } from 'react';
import { Card } from '../Card';
import { Button } from '../Button';
import { supabase } from '../../../../utils/supabase/client';
import {
  Search,
  Filter,
  Download,
  UserPlus,
  Eye,
  Edit,
  Trash2,
  Mail,
  Phone,
  ChevronLeft,
  ChevronRight,
  RefreshCw,
  Lock,
  Unlock,
  X,
  Save,
  Upload,
  AlertCircle,
  CheckCircle,
} from 'lucide-react';

interface MemberFormData {
  mbr_code: string;
  mbr_firstname: string;
  mbr_midname: string;
  mbr_lastname: string;
  mbr_email: string;
  mbr_mobile: string;
  mbr_category: string;
  account_status: string;
  role: string;
  membership_type: string;
}

const emptyForm: MemberFormData = {
  mbr_code: '',
  mbr_firstname: '',
  mbr_midname: '',
  mbr_lastname: '',
  mbr_email: '',
  mbr_mobile: '',
  mbr_category: 'OM',
  account_status: 'Active',
  role: 'member',
  membership_type: 'Regular',
};

export function MemberManagement() {
  const [members, setMembers] = useState<any[]>([]);
  const [filteredMembers, setFilteredMembers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 20;

  // Add/Edit member state
  const [showAddForm, setShowAddForm] = useState(false);
  const [editingMember, setEditingMember] = useState<any | null>(null);
  const [formData, setFormData] = useState<MemberFormData>(emptyForm);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');
  const [formSuccess, setFormSuccess] = useState('');

  // Delete state
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [deleting, setDeleting] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<{ id: string; name: string } | null>(null);

  // View member state
  const [viewMember, setViewMember] = useState<any | null>(null);

  const [stats, setStats] = useState({
    total: 0,
    active: 0,
    inactive: 0,
    withAccounts: 0,
  });

  useEffect(() => {
    fetchMembers();
  }, []);

  useEffect(() => {
    filterMembers();
  }, [members, searchTerm, statusFilter]);

  const fetchMembers = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('members')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;

      setMembers(data || []);
      calculateStats(data || []);
    } catch (error) {
      console.error('Error fetching members:', error);
    } finally {
      setLoading(false);
    }
  };

  const calculateStats = (membersData: any[]) => {
    const s = {
      total: membersData.length,
      active: membersData.filter(m => m.account_status === 'Active' || m.account_status === 'active').length,
      inactive: membersData.filter(m => m.account_status !== 'Active' && m.account_status !== 'active').length,
      withAccounts: membersData.filter(m => m.auth_user_id != null).length,
    };
    setStats(s);
  };

  const filterMembers = () => {
    let filtered = [...members];

    if (searchTerm) {
      filtered = filtered.filter(member => {
        const searchLower = searchTerm.toLowerCase();
        return (
          member.mbr_code?.toLowerCase().includes(searchLower) ||
          member.mbr_firstname?.toLowerCase().includes(searchLower) ||
          member.mbr_lastname?.toLowerCase().includes(searchLower) ||
          member.mbr_email?.toLowerCase().includes(searchLower) ||
          String(member.mbr_mobile || '').includes(searchTerm)
        );
      });
    }

    if (statusFilter !== 'all') {
      if (statusFilter === 'active') {
        filtered = filtered.filter(m => m.account_status === 'Active' || m.account_status === 'active');
      } else if (statusFilter === 'inactive') {
        filtered = filtered.filter(m => m.account_status !== 'Active' && m.account_status !== 'active');
      } else if (statusFilter === 'with-account') {
        filtered = filtered.filter(m => m.auth_user_id != null);
      } else if (statusFilter === 'no-account') {
        filtered = filtered.filter(m => m.auth_user_id == null);
      }
    }

    setFilteredMembers(filtered);
    setCurrentPage(1);
  };

  // ========== ADD / EDIT MEMBER ==========
  const openAddForm = () => {
    setFormData(emptyForm);
    setEditingMember(null);
    setShowAddForm(true);
    setFormError('');
    setFormSuccess('');
  };

  const openEditForm = (member: any) => {
    setFormData({
      mbr_code: member.mbr_code || '',
      mbr_firstname: member.mbr_firstname || '',
      mbr_midname: member.mbr_midname || '',
      mbr_lastname: member.mbr_lastname || '',
      mbr_email: member.mbr_email || '',
      mbr_mobile: member.mbr_mobile || '',
      mbr_category: member.mbr_category || 'OM',
      account_status: member.account_status || 'Active',
      role: member.role || 'member',
      membership_type: member.membership_type || 'Regular',
    });
    setEditingMember(member);
    setShowAddForm(true);
    setFormError('');
    setFormSuccess('');
  };

  const handleSaveMember = async () => {
    if (!formData.mbr_code.trim() || !formData.mbr_firstname.trim()) {
      setFormError('Member Code and First Name are required.');
      return;
    }

    setSaving(true);
    setFormError('');
    setFormSuccess('');

    try {
      if (editingMember) {
        // Update existing member
        const { error } = await supabase
          .from('members')
          .update({
            ...formData,
            updated_at: new Date().toISOString(),
          })
          .eq('id', editingMember.id);

        if (error) throw error;
        setFormSuccess('Member updated successfully!');
      } else {
        // Check for duplicate mbr_code
        const { data: existing } = await supabase
          .from('members')
          .select('id')
          .eq('mbr_code', formData.mbr_code)
          .limit(1);

        if (existing && existing.length > 0) {
          setFormError(`Member code "${formData.mbr_code}" already exists. Use a different code.`);
          setSaving(false);
          return;
        }

        // Insert new member
        const { error } = await supabase
          .from('members')
          .insert([{
            ...formData,
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
          }]);

        if (error) throw error;
        setFormSuccess('Member added successfully!');
      }

      // Refresh list
      await fetchMembers();

      // Close form after brief delay to show success
      setTimeout(() => {
        setShowAddForm(false);
        setFormSuccess('');
      }, 1500);
    } catch (error: any) {
      console.error('Error saving member:', error);
      setFormError(`Error: ${error.message || 'Failed to save member'}`);
    } finally {
      setSaving(false);
    }
  };

  // ========== DELETE MEMBER ==========
  const handleDeleteSingle = (member: any) => {
    setDeleteTarget({ id: member.id, name: `${member.mbr_firstname} ${member.mbr_lastname} (${member.mbr_code})` });
    setShowDeleteConfirm(true);
  };

  const handleDeleteSelected = () => {
    if (selectedIds.size === 0) return;
    setDeleteTarget(null);
    setShowDeleteConfirm(true);
  };

  const confirmDelete = async () => {
    setDeleting(true);
    try {
      if (deleteTarget) {
        // Single delete
        const { error } = await supabase
          .from('members')
          .delete()
          .eq('id', deleteTarget.id);
        if (error) throw error;
      } else {
        // Bulk delete
        for (const id of selectedIds) {
          const { error } = await supabase
            .from('members')
            .delete()
            .eq('id', id);
          if (error) {
            console.error(`Error deleting member ${id}:`, error);
          }
        }
      }

      setSelectedIds(new Set());
      setShowDeleteConfirm(false);
      setDeleteTarget(null);
      await fetchMembers();
    } catch (error: any) {
      console.error('Error deleting member(s):', error);
      alert(`Error deleting: ${error.message}`);
    } finally {
      setDeleting(false);
    }
  };

  const toggleSelectAll = () => {
    if (selectedIds.size === currentMembers.length) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(currentMembers.map(m => m.id)));
    }
  };

  const toggleSelect = (id: string) => {
    const newSet = new Set(selectedIds);
    if (newSet.has(id)) {
      newSet.delete(id);
    } else {
      newSet.add(id);
    }
    setSelectedIds(newSet);
  };

  const exportToCSV = () => {
    const headers = ['Member Code', 'First Name', 'Last Name', 'Email', 'Mobile', 'Status', 'Join Date', 'Has Account'];
    const rows = filteredMembers.map(member => [
      member.mbr_code,
      member.mbr_firstname,
      member.mbr_lastname,
      member.mbr_email,
      member.mbr_mobile,
      member.account_status,
      member.mbr_joindate || member.created_at,
      member.auth_user_id ? 'Yes' : 'No',
    ]);

    const csvContent = [headers, ...rows]
      .map(row => row.map(cell => `"${cell || ''}"`).join(','))
      .join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `members_export_${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
  };

  // Pagination
  const totalPages = Math.ceil(filteredMembers.length / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const endIndex = startIndex + itemsPerPage;
  const currentMembers = filteredMembers.slice(startIndex, endIndex);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <RefreshCw className="w-8 h-8 text-[var(--color-primary)] animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Stats Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="p-4 hover:shadow-lg transition-all">
          <div className="text-sm text-[var(--color-text-secondary)] mb-1">Total Members</div>
          <div className="text-2xl font-bold text-[var(--color-text-primary)]">{stats.total}</div>
        </Card>
        <Card className="p-4 hover:shadow-lg transition-all border-l-4 border-green-500">
          <div className="text-sm text-green-700 mb-1">Active</div>
          <div className="text-2xl font-bold text-green-800">{stats.active}</div>
        </Card>
        <Card className="p-4 hover:shadow-lg transition-all border-l-4 border-gray-500">
          <div className="text-sm text-gray-700 mb-1">Inactive</div>
          <div className="text-2xl font-bold text-gray-800">{stats.inactive}</div>
        </Card>
        <Card className="p-4 hover:shadow-lg transition-all border-l-4 border-blue-500">
          <div className="text-sm text-blue-700 mb-1">With Login</div>
          <div className="text-2xl font-bold text-blue-800">{stats.withAccounts}</div>
        </Card>
      </div>

      {/* Filters and Actions */}
      <Card className="p-6">
        <div className="space-y-4">
          <div className="flex flex-col lg:flex-row gap-4">
            {/* Search */}
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
              <input
                type="text"
                placeholder="Search by name, code, email, or mobile..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[var(--color-primary)] focus:border-transparent"
              />
            </div>

            {/* Add Member Button */}
            <Button onClick={openAddForm} className="whitespace-nowrap bg-green-600 hover:bg-green-700">
              <UserPlus className="w-5 h-5 mr-2" />
              Add Member
            </Button>

            {/* Export Button */}
            <Button onClick={exportToCSV} variant="outline" className="whitespace-nowrap">
              <Download className="w-5 h-5 mr-2" />
              Export
            </Button>

            {/* Refresh Button */}
            <Button onClick={fetchMembers} variant="outline" className="whitespace-nowrap">
              <RefreshCw className="w-5 h-5 mr-2" />
              Refresh
            </Button>
          </div>

          {/* Filters Row */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-[var(--color-text-primary)] mb-2">
                Filter by Status
              </label>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[var(--color-primary)] focus:border-transparent"
              >
                <option value="all">All Members</option>
                <option value="active">Active Only</option>
                <option value="inactive">Inactive Only</option>
                <option value="with-account">Has Login Account</option>
                <option value="no-account">No Login Account</option>
              </select>
            </div>

            <div className="flex items-end justify-between">
              <div className="text-sm text-[var(--color-text-secondary)]">
                Showing <span className="font-semibold text-[var(--color-text-primary)]">{filteredMembers.length}</span> of <span className="font-semibold text-[var(--color-text-primary)]">{stats.total}</span> members
              </div>
              {selectedIds.size > 0 && (
                <Button
                  onClick={handleDeleteSelected}
                  variant="outline"
                  size="sm"
                  className="text-red-600 border-red-300 hover:bg-red-50"
                >
                  <Trash2 className="w-4 h-4 mr-1" />
                  Delete {selectedIds.size} Selected
                </Button>
              )}
            </div>
          </div>
        </div>
      </Card>

      {/* Add/Edit Member Form Modal */}
      {showAddForm && (
        <Card className="p-6 border-2 border-[var(--color-primary)] shadow-xl">
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-lg font-bold">
              {editingMember ? `Edit Member: ${editingMember.mbr_code}` : 'Add New Member'}
            </h3>
            <button onClick={() => setShowAddForm(false)} className="p-2 hover:bg-gray-100 rounded-lg">
              <X className="w-5 h-5" />
            </button>
          </div>

          {formError && (
            <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg flex items-center gap-2 text-red-800 text-sm">
              <AlertCircle className="w-5 h-5 flex-shrink-0" />
              {formError}
            </div>
          )}
          {formSuccess && (
            <div className="mb-4 p-3 bg-green-50 border border-green-200 rounded-lg flex items-center gap-2 text-green-800 text-sm">
              <CheckCircle className="w-5 h-5 flex-shrink-0" />
              {formSuccess}
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium mb-1">Member Code *</label>
              <input
                type="text"
                value={formData.mbr_code}
                onChange={(e) => setFormData({ ...formData, mbr_code: e.target.value.toUpperCase() })}
                placeholder="e.g. M001"
                disabled={!!editingMember}
                className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-[var(--color-primary)] disabled:bg-gray-100"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">First Name *</label>
              <input
                type="text"
                value={formData.mbr_firstname}
                onChange={(e) => setFormData({ ...formData, mbr_firstname: e.target.value })}
                placeholder="First Name"
                className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-[var(--color-primary)]"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Middle Name</label>
              <input
                type="text"
                value={formData.mbr_midname}
                onChange={(e) => setFormData({ ...formData, mbr_midname: e.target.value })}
                placeholder="Middle Name"
                className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-[var(--color-primary)]"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Last Name</label>
              <input
                type="text"
                value={formData.mbr_lastname}
                onChange={(e) => setFormData({ ...formData, mbr_lastname: e.target.value })}
                placeholder="Last Name"
                className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-[var(--color-primary)]"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Email</label>
              <input
                type="email"
                value={formData.mbr_email}
                onChange={(e) => setFormData({ ...formData, mbr_email: e.target.value })}
                placeholder="member@email.com"
                className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-[var(--color-primary)]"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Mobile</label>
              <input
                type="text"
                value={formData.mbr_mobile}
                onChange={(e) => setFormData({ ...formData, mbr_mobile: e.target.value })}
                placeholder="9876543210"
                className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-[var(--color-primary)]"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Category</label>
              <select
                value={formData.mbr_category}
                onChange={(e) => setFormData({ ...formData, mbr_category: e.target.value })}
                className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-[var(--color-primary)]"
              >
                <option value="OM">Ordinary Member</option>
                <option value="LM">Life Member</option>
                <option value="HM">Honorary Member</option>
                <option value="SM">Student Member</option>
                <option value="FM">Family Member</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Status</label>
              <select
                value={formData.account_status}
                onChange={(e) => setFormData({ ...formData, account_status: e.target.value })}
                className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-[var(--color-primary)]"
              >
                <option value="Active">Active</option>
                <option value="Inactive">Inactive</option>
                <option value="Suspended">Suspended</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Role</label>
              <select
                value={formData.role}
                onChange={(e) => setFormData({ ...formData, role: e.target.value })}
                className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-[var(--color-primary)]"
              >
                <option value="member">Member</option>
                <option value="admin">Admin</option>
              </select>
            </div>
          </div>

          <div className="flex gap-3 mt-6">
            <Button
              onClick={handleSaveMember}
              disabled={saving}
              className="bg-[var(--color-primary)]"
            >
              <Save className="w-4 h-4 mr-2" />
              {saving ? 'Saving...' : editingMember ? 'Update Member' : 'Add Member'}
            </Button>
            <Button variant="outline" onClick={() => setShowAddForm(false)}>
              Cancel
            </Button>
          </div>
        </Card>
      )}

      {/* View Member Detail Modal */}
      {viewMember && (
        <Card className="p-6 border-2 border-blue-300 shadow-xl">
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-lg font-bold">Member Details: {viewMember.mbr_code}</h3>
            <button onClick={() => setViewMember(null)} className="p-2 hover:bg-gray-100 rounded-lg">
              <X className="w-5 h-5" />
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {Object.entries(viewMember)
              .filter(([key]) => !['id', '__v'].includes(key))
              .map(([key, value]) => (
                <div key={key} className="p-3 bg-gray-50 rounded-lg">
                  <div className="text-xs text-gray-500 font-medium uppercase">{key.replace(/_/g, ' ')}</div>
                  <div className="text-sm font-medium mt-1 break-all">{String(value || 'N/A')}</div>
                </div>
              ))}
          </div>
        </Card>
      )}

      {/* Delete Confirmation Modal */}
      {showDeleteConfirm && (
        <Card className="p-6 border-2 border-red-300 shadow-xl bg-red-50">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-10 h-10 bg-red-100 rounded-full flex items-center justify-center">
              <AlertCircle className="w-6 h-6 text-red-600" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-red-800">Confirm Delete</h3>
              <p className="text-sm text-red-700">
                {deleteTarget
                  ? `Are you sure you want to delete ${deleteTarget.name}?`
                  : `Are you sure you want to delete ${selectedIds.size} selected member(s)?`
                }
              </p>
            </div>
          </div>
          <p className="text-sm text-red-600 mb-4">
            This action cannot be undone. The member record will be permanently removed from Firestore.
            Note: This does NOT delete their Firebase Auth login account.
          </p>
          <div className="flex gap-3">
            <Button
              onClick={confirmDelete}
              disabled={deleting}
              className="bg-red-600 hover:bg-red-700 text-white"
            >
              <Trash2 className="w-4 h-4 mr-2" />
              {deleting ? 'Deleting...' : 'Yes, Delete'}
            </Button>
            <Button
              variant="outline"
              onClick={() => { setShowDeleteConfirm(false); setDeleteTarget(null); }}
            >
              Cancel
            </Button>
          </div>
        </Card>
      )}

      {/* Members Table */}
      <Card>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                <th className="px-4 py-3 text-left">
                  <input
                    type="checkbox"
                    checked={currentMembers.length > 0 && selectedIds.size === currentMembers.length}
                    onChange={toggleSelectAll}
                    className="w-4 h-4 rounded border-gray-300"
                  />
                </th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                  Member
                </th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                  Contact
                </th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                  Status
                </th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                  Login
                </th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {currentMembers.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-6 py-12 text-center text-gray-500">
                    <Search className="w-12 h-12 mx-auto mb-3 text-gray-300" />
                    <p>No members found</p>
                    {searchTerm && (
                      <p className="text-sm mt-2">
                        Try adjusting your search term or filters
                      </p>
                    )}
                    <Button onClick={openAddForm} className="mt-4" size="sm">
                      <UserPlus className="w-4 h-4 mr-2" />
                      Add First Member
                    </Button>
                  </td>
                </tr>
              ) : (
                currentMembers.map((member) => (
                  <tr key={member.id} className={`hover:bg-gray-50 transition-colors ${selectedIds.has(member.id) ? 'bg-blue-50' : ''}`}>
                    <td className="px-4 py-4">
                      <input
                        type="checkbox"
                        checked={selectedIds.has(member.id)}
                        onChange={() => toggleSelect(member.id)}
                        className="w-4 h-4 rounded border-gray-300"
                      />
                    </td>
                    <td className="px-4 py-4">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 bg-[var(--color-primary)] bg-opacity-10 rounded-full flex items-center justify-center text-[var(--color-primary)] font-semibold text-sm">
                          {member.mbr_firstname?.charAt(0)}{member.mbr_lastname?.charAt(0)}
                        </div>
                        <div>
                          <div className="font-medium text-[var(--color-text-primary)]">
                            {member.mbr_firstname} {member.mbr_lastname}
                          </div>
                          <div className="text-sm text-[var(--color-text-secondary)]">
                            {member.mbr_code}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-4">
                      <div>
                        <div className="flex items-center gap-2 text-sm text-[var(--color-text-primary)] mb-1">
                          <Mail className="w-4 h-4 text-gray-400" />
                          {member.mbr_email || <span className="text-orange-500 text-xs">No email</span>}
                        </div>
                        <div className="flex items-center gap-2 text-sm text-[var(--color-text-secondary)]">
                          <Phone className="w-4 h-4 text-gray-400" />
                          {member.mbr_mobile || 'N/A'}
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-4">
                      <span className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-medium ${
                        member.account_status === 'Active' || member.account_status === 'active'
                          ? 'bg-green-100 text-green-800' 
                          : 'bg-gray-100 text-gray-800'
                      }`}>
                        {member.account_status}
                      </span>
                    </td>
                    <td className="px-4 py-4">
                      {member.auth_user_id ? (
                        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
                          <Unlock className="w-3 h-3" />
                          Enabled
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium bg-gray-100 text-gray-800">
                          <Lock className="w-3 h-3" />
                          No Account
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-4">
                      <div className="flex items-center gap-1.5">
                        <button
                          onClick={() => setViewMember(member)}
                          className="p-1.5 hover:bg-blue-50 rounded text-blue-600"
                          title="View Details"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => openEditForm(member)}
                          className="p-1.5 hover:bg-yellow-50 rounded text-yellow-600"
                          title="Edit Member"
                        >
                          <Edit className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleDeleteSingle(member)}
                          className="p-1.5 hover:bg-red-50 rounded text-red-600"
                          title="Delete Member"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="px-6 py-4 border-t border-gray-200 flex items-center justify-between">
            <div className="text-sm text-[var(--color-text-secondary)]">
              Showing {startIndex + 1} to {Math.min(endIndex, filteredMembers.length)} of {filteredMembers.length} members
            </div>
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
                disabled={currentPage === 1}
              >
                <ChevronLeft className="w-4 h-4" />
              </Button>
              <span className="text-sm font-medium text-[var(--color-text-primary)]">
                Page {currentPage} of {totalPages}
              </span>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
                disabled={currentPage === totalPages}
              >
                <ChevronRight className="w-4 h-4" />
              </Button>
            </div>
          </div>
        )}
      </Card>
    </div>
  );
}