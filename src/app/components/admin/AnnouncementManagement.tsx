import React, { useState, useEffect } from 'react';
import { Card } from '../Card';
import { Button } from '../Button';
import {
  Bell,
  Plus,
  Edit,
  Trash2,
  Eye,
  EyeOff,
  Save,
  X,
  AlertCircle,
  CheckCircle,
  Clock,
  Loader,
  Megaphone,
  Search,
} from 'lucide-react';
import { supabase } from '../../../../utils/supabase/client';

interface Announcement {
  id: string;
  title: string;
  content: string;
  category: 'general' | 'urgent' | 'event' | 'maintenance' | 'billing';
  publish_date: string;
  expiry_date?: string;
  is_active: boolean;
  target_audience: 'all' | 'members' | 'admin';
  created_by?: string;
  created_at?: string;
  updated_at?: string;
}

const emptyAnnouncement: Omit<Announcement, 'id'> = {
  title: '',
  content: '',
  category: 'general',
  publish_date: new Date().toISOString().split('T')[0],
  expiry_date: '',
  is_active: true,
  target_audience: 'all',
};

const CATEGORY_STYLES: Record<string, { bg: string; text: string; label: string }> = {
  general: { bg: 'bg-blue-100', text: 'text-blue-800', label: 'General' },
  urgent: { bg: 'bg-red-100', text: 'text-red-800', label: 'Urgent' },
  event: { bg: 'bg-purple-100', text: 'text-purple-800', label: 'Event' },
  maintenance: { bg: 'bg-yellow-100', text: 'text-yellow-800', label: 'Maintenance' },
  billing: { bg: 'bg-green-100', text: 'text-green-800', label: 'Billing' },
};

export function AnnouncementManagement() {
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formData, setFormData] = useState(emptyAnnouncement);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [filterCategory, setFilterCategory] = useState('all');

  useEffect(() => {
    fetchAnnouncements();
  }, []);

  const fetchAnnouncements = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('announcements')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;
      setAnnouncements(data || []);
    } catch (err: any) {
      console.error('Error fetching announcements:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    if (!formData.title.trim()) {
      setError('Title is required.');
      return;
    }
    if (!formData.content.trim()) {
      setError('Content is required.');
      return;
    }

    setSaving(true);
    setError('');

    try {
      if (editingId) {
        // Update
        const { error } = await supabase
          .from('announcements')
          .update({
            title: formData.title,
            content: formData.content,
            category: formData.category,
            publish_date: formData.publish_date,
            expiry_date: formData.expiry_date || null,
            is_active: formData.is_active,
            target_audience: formData.target_audience,
          })
          .eq('id', editingId);

        if (error) throw error;
        setSuccess('Announcement updated successfully.');
      } else {
        // Create
        const { error } = await supabase
          .from('announcements')
          .insert([{
            title: formData.title,
            content: formData.content,
            category: formData.category,
            publish_date: formData.publish_date,
            expiry_date: formData.expiry_date || null,
            is_active: formData.is_active,
            target_audience: formData.target_audience,
          }]);

        if (error) throw error;
        setSuccess('Announcement created successfully.');
      }

      setShowForm(false);
      setEditingId(null);
      setFormData(emptyAnnouncement);
      fetchAnnouncements();
    } catch (err: any) {
      setError(err.message || 'Failed to save announcement.');
    } finally {
      setSaving(false);
    }
  };

  const handleEdit = (announcement: Announcement) => {
    setFormData({
      title: announcement.title,
      content: announcement.content,
      category: announcement.category,
      publish_date: announcement.publish_date || new Date().toISOString().split('T')[0],
      expiry_date: announcement.expiry_date || '',
      is_active: announcement.is_active !== false,
      target_audience: announcement.target_audience || 'all',
    });
    setEditingId(announcement.id);
    setShowForm(true);
    setError('');
    setSuccess('');
  };

  const handleDelete = async (id: string, title: string) => {
    if (!confirm(`Delete announcement "${title}"? This cannot be undone.`)) return;

    try {
      const { error } = await supabase
        .from('announcements')
        .delete()
        .eq('id', id);

      if (error) throw error;
      setSuccess('Announcement deleted.');
      fetchAnnouncements();
    } catch (err: any) {
      setError(err.message || 'Failed to delete.');
    }
  };

  const toggleActive = async (id: string, currentState: boolean) => {
    try {
      const { error } = await supabase
        .from('announcements')
        .update({ is_active: !currentState })
        .eq('id', id);

      if (error) throw error;
      fetchAnnouncements();
    } catch (err: any) {
      setError(err.message || 'Failed to toggle.');
    }
  };

  const filtered = announcements.filter(a => {
    const matchSearch = !searchTerm ||
      a.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      a.content.toLowerCase().includes(searchTerm.toLowerCase());
    const matchCategory = filterCategory === 'all' || a.category === filterCategory;
    return matchSearch && matchCategory;
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold mb-1">Notices & Announcements</h2>
          <p className="text-sm text-[var(--color-text-secondary)]">
            Create and manage announcements visible to all members
          </p>
        </div>
        <Button onClick={() => {
          setFormData(emptyAnnouncement);
          setEditingId(null);
          setShowForm(true);
          setError('');
          setSuccess('');
        }}>
          <Plus className="w-4 h-4 mr-2" />
          New Announcement
        </Button>
      </div>

      {/* Success / Error */}
      {success && (
        <div className="p-3 bg-green-50 border border-green-200 rounded-lg text-green-800 text-sm flex items-center gap-2">
          <CheckCircle className="w-4 h-4 flex-shrink-0" />
          {success}
          <button onClick={() => setSuccess('')} className="ml-auto"><X className="w-4 h-4" /></button>
        </div>
      )}
      {error && !showForm && (
        <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-red-800 text-sm flex items-center gap-2">
          <AlertCircle className="w-4 h-4 flex-shrink-0" />
          {error}
          <button onClick={() => setError('')} className="ml-auto"><X className="w-4 h-4" /></button>
        </div>
      )}

      {/* Create/Edit Form */}
      {showForm && (
        <Card className="border-2 border-blue-200">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-bold">{editingId ? 'Edit Announcement' : 'New Announcement'}</h3>
            <button onClick={() => { setShowForm(false); setEditingId(null); setError(''); }}>
              <X className="w-5 h-5 text-gray-500 hover:text-gray-700" />
            </button>
          </div>

          {error && (
            <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg text-red-800 text-sm">
              {error}
            </div>
          )}

          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium mb-1">Title *</label>
              <input
                type="text"
                value={formData.title}
                onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                className="w-full px-3 py-2.5 border-2 border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                placeholder="e.g., Swimming Pool Maintenance Notice"
              />
            </div>

            <div>
              <label className="block text-sm font-medium mb-1">Content *</label>
              <textarea
                value={formData.content}
                onChange={(e) => setFormData({ ...formData, content: e.target.value })}
                className="w-full px-3 py-2.5 border-2 border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent min-h-[120px]"
                placeholder="Write your announcement here..."
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div>
                <label className="block text-sm font-medium mb-1">Category</label>
                <select
                  value={formData.category}
                  onChange={(e) => setFormData({ ...formData, category: e.target.value as any })}
                  className="w-full px-3 py-2.5 border-2 border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="general">General</option>
                  <option value="urgent">Urgent</option>
                  <option value="event">Event</option>
                  <option value="maintenance">Maintenance</option>
                  <option value="billing">Billing</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Publish Date</label>
                <input
                  type="date"
                  value={formData.publish_date}
                  onChange={(e) => setFormData({ ...formData, publish_date: e.target.value })}
                  className="w-full px-3 py-2.5 border-2 border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Expiry Date (optional)</label>
                <input
                  type="date"
                  value={formData.expiry_date}
                  onChange={(e) => setFormData({ ...formData, expiry_date: e.target.value })}
                  className="w-full px-3 py-2.5 border-2 border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Audience</label>
                <select
                  value={formData.target_audience}
                  onChange={(e) => setFormData({ ...formData, target_audience: e.target.value as any })}
                  className="w-full px-3 py-2.5 border-2 border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="all">All Members</option>
                  <option value="members">Active Members Only</option>
                  <option value="admin">Admin Only</option>
                </select>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <input
                type="checkbox"
                id="is-active"
                checked={formData.is_active}
                onChange={(e) => setFormData({ ...formData, is_active: e.target.checked })}
                className="w-4 h-4 rounded"
              />
              <label htmlFor="is-active" className="text-sm font-medium cursor-pointer">
                Active (visible to members)
              </label>
            </div>

            <div className="flex gap-3 pt-2">
              <Button onClick={handleSave} disabled={saving}>
                {saving ? (
                  <><Loader className="w-4 h-4 animate-spin mr-2" /> Saving...</>
                ) : (
                  <><Save className="w-4 h-4 mr-2" /> {editingId ? 'Update' : 'Publish'} Announcement</>
                )}
              </Button>
              <Button variant="outline" onClick={() => { setShowForm(false); setEditingId(null); setError(''); }}>
                Cancel
              </Button>
            </div>
          </div>
        </Card>
      )}

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 border-2 border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
            placeholder="Search announcements..."
          />
        </div>
        <select
          value={filterCategory}
          onChange={(e) => setFilterCategory(e.target.value)}
          className="px-3 py-2.5 border-2 border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
        >
          <option value="all">All Categories</option>
          <option value="general">General</option>
          <option value="urgent">Urgent</option>
          <option value="event">Event</option>
          <option value="maintenance">Maintenance</option>
          <option value="billing">Billing</option>
        </select>
      </div>

      {/* Announcements List */}
      {loading ? (
        <Card>
          <div className="flex items-center justify-center py-12">
            <Loader className="w-6 h-6 animate-spin text-gray-400 mr-3" />
            <span className="text-gray-500">Loading announcements...</span>
          </div>
        </Card>
      ) : filtered.length === 0 ? (
        <Card>
          <div className="text-center py-12">
            <Megaphone className="w-12 h-12 mx-auto text-gray-300 mb-4" />
            <h3 className="text-lg font-semibold text-gray-500 mb-2">No Announcements</h3>
            <p className="text-sm text-gray-400 mb-4">
              {searchTerm || filterCategory !== 'all'
                ? 'No announcements match your filters.'
                : 'Create your first announcement to notify members.'}
            </p>
            {!showForm && (
              <Button onClick={() => { setFormData(emptyAnnouncement); setShowForm(true); }}>
                <Plus className="w-4 h-4 mr-2" /> Create Announcement
              </Button>
            )}
          </div>
        </Card>
      ) : (
        <div className="space-y-3">
          {filtered.map((announcement) => {
            const catStyle = CATEGORY_STYLES[announcement.category] || CATEGORY_STYLES.general;
            const isExpired = announcement.expiry_date && new Date(announcement.expiry_date) < new Date();
            
            return (
              <Card key={announcement.id} className={`transition-all ${!announcement.is_active || isExpired ? 'opacity-60' : ''}`}>
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                  <div className="flex-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2 mb-2">
                      <h4 className="font-semibold text-base">{announcement.title}</h4>
                      <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${catStyle.bg} ${catStyle.text}`}>
                        {catStyle.label}
                      </span>
                      {announcement.is_active && !isExpired ? (
                        <span className="text-xs px-2 py-0.5 rounded-full bg-green-100 text-green-700 font-medium flex items-center gap-1">
                          <Eye className="w-3 h-3" /> Active
                        </span>
                      ) : (
                        <span className="text-xs px-2 py-0.5 rounded-full bg-gray-100 text-gray-600 font-medium flex items-center gap-1">
                          <EyeOff className="w-3 h-3" /> {isExpired ? 'Expired' : 'Hidden'}
                        </span>
                      )}
                    </div>
                    <p className="text-sm text-[var(--color-text-secondary)] mb-2 line-clamp-2">
                      {announcement.content}
                    </p>
                    <div className="flex flex-wrap items-center gap-3 text-xs text-gray-500">
                      <span className="flex items-center gap-1">
                        <Clock className="w-3 h-3" />
                        Published: {announcement.publish_date || 'N/A'}
                      </span>
                      {announcement.expiry_date && (
                        <span className={`flex items-center gap-1 ${isExpired ? 'text-red-500' : ''}`}>
                          Expires: {announcement.expiry_date}
                        </span>
                      )}
                      <span>
                        Audience: {announcement.target_audience === 'all' ? 'All Members' : announcement.target_audience}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 flex-shrink-0">
                    <button
                      onClick={() => toggleActive(announcement.id, announcement.is_active !== false)}
                      className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
                      title={announcement.is_active ? 'Hide' : 'Show'}
                    >
                      {announcement.is_active !== false ? (
                        <EyeOff className="w-4 h-4 text-gray-500" />
                      ) : (
                        <Eye className="w-4 h-4 text-gray-500" />
                      )}
                    </button>
                    <button
                      onClick={() => handleEdit(announcement)}
                      className="p-2 hover:bg-blue-50 rounded-lg transition-colors"
                      title="Edit"
                    >
                      <Edit className="w-4 h-4 text-blue-600" />
                    </button>
                    <button
                      onClick={() => handleDelete(announcement.id, announcement.title)}
                      className="p-2 hover:bg-red-50 rounded-lg transition-colors"
                      title="Delete"
                    >
                      <Trash2 className="w-4 h-4 text-red-500" />
                    </button>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {/* Stats */}
      {announcements.length > 0 && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <Card className="text-center py-3">
            <p className="text-2xl font-bold text-gray-900">{announcements.length}</p>
            <p className="text-xs text-gray-500">Total</p>
          </Card>
          <Card className="text-center py-3">
            <p className="text-2xl font-bold text-green-600">
              {announcements.filter(a => a.is_active !== false).length}
            </p>
            <p className="text-xs text-gray-500">Active</p>
          </Card>
          <Card className="text-center py-3">
            <p className="text-2xl font-bold text-red-600">
              {announcements.filter(a => a.category === 'urgent').length}
            </p>
            <p className="text-xs text-gray-500">Urgent</p>
          </Card>
          <Card className="text-center py-3">
            <p className="text-2xl font-bold text-purple-600">
              {announcements.filter(a => a.category === 'event').length}
            </p>
            <p className="text-xs text-gray-500">Events</p>
          </Card>
        </div>
      )}
    </div>
  );
}
