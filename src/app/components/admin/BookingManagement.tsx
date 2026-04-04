import React, { useState, useEffect } from 'react';
import { Card } from '../Card';
import { Button } from '../Button';
import { supabase } from '../../../../utils/supabase/client';
import {
  Calendar,
  Clock,
  User,
  MapPin,
  Filter,
  Search,
  Download,
  CheckCircle,
  XCircle,
  AlertCircle,
  RefreshCw,
  Eye,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';

export function BookingManagement() {
  const [bookings, setBookings] = useState<any[]>([]);
  const [filteredBookings, setFilteredBookings] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [facilityFilter, setFacilityFilter] = useState('all');
  const [dateFilter, setDateFilter] = useState('all');
  const [selectedBooking, setSelectedBooking] = useState<any>(null);
  const [showDetailsModal, setShowDetailsModal] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [actionLoading, setActionLoading] = useState(false);
  const itemsPerPage = 10;

  const [stats, setStats] = useState({
    total: 0,
    pending: 0,
    confirmed: 0,
    completed: 0,
    cancelled: 0,
  });

  useEffect(() => {
    fetchBookings();
  }, []);

  useEffect(() => {
    filterBookings();
  }, [bookings, searchTerm, statusFilter, facilityFilter, dateFilter]);

  const fetchBookings = async () => {
    setLoading(true);
    try {
      // Fetch bookings (without joins - Firestore doesn't support them)
      const { data, error } = await supabase
        .from('bookings')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;

      // Optionally enrich with member data (batch lookup)
      const enrichedBookings = data || [];
      
      // Get unique mbr_codes from bookings
      const mbrCodes = [...new Set(enrichedBookings.map((b: any) => b.mbr_code).filter(Boolean))];
      
      // Fetch member data for those codes (in batches of 30 for Firestore 'in' limit)
      const memberMap: Record<string, any> = {};
      for (let i = 0; i < mbrCodes.length; i += 30) {
        const batch = mbrCodes.slice(i, i + 30);
        const { data: memberData } = await supabase
          .from('members')
          .select('*')
          .in('mbr_code', batch);
        
        if (memberData) {
          memberData.forEach((m: any) => {
            memberMap[m.mbr_code] = m;
          });
        }
      }
      
      // Enrich bookings with member data
      const enriched = enrichedBookings.map((b: any) => ({
        ...b,
        members: memberMap[b.mbr_code] || null,
      }));

      setBookings(enriched);
      calculateStats(enriched);
    } catch (error) {
      console.error('Error fetching bookings:', error);
    } finally {
      setLoading(false);
    }
  };

  const calculateStats = (bookingsData: any[]) => {
    const stats = {
      total: bookingsData.length,
      pending: bookingsData.filter(b => b.status === 'pending').length,
      confirmed: bookingsData.filter(b => b.status === 'confirmed').length,
      completed: bookingsData.filter(b => b.status === 'completed').length,
      cancelled: bookingsData.filter(b => b.status === 'cancelled').length,
    };
    setStats(stats);
  };

  const filterBookings = () => {
    let filtered = [...bookings];

    // Search filter
    if (searchTerm) {
      filtered = filtered.filter(booking => {
        const memberName = `${booking.members?.mbr_firstname} ${booking.members?.mbr_lastname}`.toLowerCase();
        const memberCode = booking.mbr_code?.toLowerCase();
        const facilityName = booking.facility_name?.toLowerCase();
        const search = searchTerm.toLowerCase();
        
        return memberName.includes(search) || 
               memberCode?.includes(search) || 
               facilityName?.includes(search);
      });
    }

    // Status filter
    if (statusFilter !== 'all') {
      filtered = filtered.filter(booking => booking.status === statusFilter);
    }

    // Facility filter
    if (facilityFilter !== 'all') {
      filtered = filtered.filter(booking => booking.facility_type === facilityFilter);
    }

    // Date filter
    if (dateFilter !== 'all') {
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      
      filtered = filtered.filter(booking => {
        const bookingDate = new Date(booking.booking_date);
        bookingDate.setHours(0, 0, 0, 0);
        
        if (dateFilter === 'today') {
          return bookingDate.getTime() === today.getTime();
        } else if (dateFilter === 'upcoming') {
          return bookingDate >= today;
        } else if (dateFilter === 'past') {
          return bookingDate < today;
        }
        return true;
      });
    }

    setFilteredBookings(filtered);
    setCurrentPage(1);
  };

  const handleStatusChange = async (bookingId: string, newStatus: string) => {
    setActionLoading(true);
    try {
      const { error } = await supabase
        .from('bookings')
        .update({ status: newStatus, updated_at: new Date().toISOString() })
        .eq('id', bookingId);

      if (error) throw error;

      // Refresh bookings
      await fetchBookings();
      
      // Update selected booking if modal is open
      if (selectedBooking?.id === bookingId) {
        setSelectedBooking({ ...selectedBooking, status: newStatus });
      }
    } catch (error) {
      console.error('Error updating booking status:', error);
      alert('Failed to update booking status');
    } finally {
      setActionLoading(false);
    }
  };

  const handleViewDetails = (booking: any) => {
    setSelectedBooking(booking);
    setShowDetailsModal(true);
  };

  const exportToCSV = () => {
    const headers = ['Booking ID', 'Member Code', 'Member Name', 'Facility', 'Date', 'Time', 'Status', 'Created'];
    const rows = filteredBookings.map(booking => [
      booking.id,
      booking.mbr_code,
      `${booking.members?.mbr_firstname} ${booking.members?.mbr_lastname}`,
      booking.facility_name,
      new Date(booking.booking_date).toLocaleDateString('en-GB'),
      `${booking.start_time} - ${booking.end_time}`,
      booking.status,
      new Date(booking.created_at).toLocaleDateString('en-GB'),
    ]);

    const csvContent = [headers, ...rows]
      .map(row => row.map(cell => `"${cell}"`).join(','))
      .join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `bookings_export_${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
  };

  // Pagination
  const totalPages = Math.ceil(filteredBookings.length / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const endIndex = startIndex + itemsPerPage;
  const currentBookings = filteredBookings.slice(startIndex, endIndex);

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'pending': return 'bg-yellow-100 text-yellow-800';
      case 'confirmed': return 'bg-green-100 text-green-800';
      case 'completed': return 'bg-blue-100 text-blue-800';
      case 'cancelled': return 'bg-red-100 text-red-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'pending': return <Clock className="w-4 h-4" />;
      case 'confirmed': return <CheckCircle className="w-4 h-4" />;
      case 'completed': return <CheckCircle className="w-4 h-4" />;
      case 'cancelled': return <XCircle className="w-4 h-4" />;
      default: return <AlertCircle className="w-4 h-4" />;
    }
  };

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
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        <Card className="p-4 hover:shadow-lg transition-all">
          <div className="text-sm text-[var(--color-text-secondary)] mb-1">Total Bookings</div>
          <div className="text-2xl font-bold text-[var(--color-text-primary)]">{stats.total}</div>
        </Card>
        <Card className="p-4 hover:shadow-lg transition-all border-l-4 border-yellow-500">
          <div className="text-sm text-yellow-700 mb-1">Pending</div>
          <div className="text-2xl font-bold text-yellow-800">{stats.pending}</div>
        </Card>
        <Card className="p-4 hover:shadow-lg transition-all border-l-4 border-green-500">
          <div className="text-sm text-green-700 mb-1">Confirmed</div>
          <div className="text-2xl font-bold text-green-800">{stats.confirmed}</div>
        </Card>
        <Card className="p-4 hover:shadow-lg transition-all border-l-4 border-blue-500">
          <div className="text-sm text-blue-700 mb-1">Completed</div>
          <div className="text-2xl font-bold text-blue-800">{stats.completed}</div>
        </Card>
        <Card className="p-4 hover:shadow-lg transition-all border-l-4 border-red-500">
          <div className="text-sm text-red-700 mb-1">Cancelled</div>
          <div className="text-2xl font-bold text-red-800">{stats.cancelled}</div>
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
                placeholder="Search by member name, code, or facility..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[var(--color-primary)] focus:border-transparent"
              />
            </div>

            {/* Export Button */}
            <Button
              onClick={exportToCSV}
              variant="outline"
              className="whitespace-nowrap"
            >
              <Download className="w-5 h-5 mr-2" />
              Export CSV
            </Button>

            {/* Refresh Button */}
            <Button
              onClick={fetchBookings}
              variant="outline"
              className="whitespace-nowrap"
            >
              <RefreshCw className="w-5 h-5 mr-2" />
              Refresh
            </Button>
          </div>

          {/* Filters Row */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {/* Status Filter */}
            <div>
              <label className="block text-sm font-medium text-[var(--color-text-primary)] mb-2">
                Status
              </label>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[var(--color-primary)] focus:border-transparent"
              >
                <option value="all">All Status</option>
                <option value="pending">Pending</option>
                <option value="confirmed">Confirmed</option>
                <option value="completed">Completed</option>
                <option value="cancelled">Cancelled</option>
              </select>
            </div>

            {/* Facility Filter */}
            <div>
              <label className="block text-sm font-medium text-[var(--color-text-primary)] mb-2">
                Facility Type
              </label>
              <select
                value={facilityFilter}
                onChange={(e) => setFacilityFilter(e.target.value)}
                className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[var(--color-primary)] focus:border-transparent"
              >
                <option value="all">All Facilities</option>
                <option value="sports">Sports</option>
                <option value="hall">Hall</option>
                <option value="room">Room</option>
              </select>
            </div>

            {/* Date Filter */}
            <div>
              <label className="block text-sm font-medium text-[var(--color-text-primary)] mb-2">
                Date Range
              </label>
              <select
                value={dateFilter}
                onChange={(e) => setDateFilter(e.target.value)}
                className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[var(--color-primary)] focus:border-transparent"
              >
                <option value="all">All Dates</option>
                <option value="today">Today</option>
                <option value="upcoming">Upcoming</option>
                <option value="past">Past</option>
              </select>
            </div>
          </div>
        </div>
      </Card>

      {/* Bookings Table */}
      <Card>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                  Member
                </th>
                <th className="px-6 py-3 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                  Facility
                </th>
                <th className="px-6 py-3 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                  Date & Time
                </th>
                <th className="px-6 py-3 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                  Status
                </th>
                <th className="px-6 py-3 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {currentBookings.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-6 py-12 text-center text-gray-500">
                    <Calendar className="w-12 h-12 mx-auto mb-3 text-gray-300" />
                    <p>No bookings found</p>
                  </td>
                </tr>
              ) : (
                currentBookings.map((booking) => (
                  <tr key={booking.id} className="hover:bg-gray-50 transition-colors">
                    <td className="px-6 py-4">
                      <div>
                        <div className="font-medium text-[var(--color-text-primary)]">
                          {booking.members?.mbr_firstname} {booking.members?.mbr_lastname}
                        </div>
                        <div className="text-sm text-[var(--color-text-secondary)]">
                          {booking.mbr_code}
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div>
                        <div className="font-medium text-[var(--color-text-primary)]">
                          {booking.facility_name}
                        </div>
                        <div className="text-sm text-[var(--color-text-secondary)] capitalize">
                          {booking.facility_type}
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div>
                        <div className="font-medium text-[var(--color-text-primary)]">
                          {new Date(booking.booking_date).toLocaleDateString('en-GB', {
                            day: '2-digit',
                            month: 'short',
                            year: 'numeric',
                          })}
                        </div>
                        <div className="text-sm text-[var(--color-text-secondary)]">
                          {booking.start_time} - {booking.end_time}
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium ${getStatusColor(booking.status)}`}>
                        {getStatusIcon(booking.status)}
                        {booking.status.charAt(0).toUpperCase() + booking.status.slice(1)}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-2">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => handleViewDetails(booking)}
                        >
                          <Eye className="w-4 h-4" />
                        </Button>
                        {booking.status === 'pending' && (
                          <>
                            <Button
                              size="sm"
                              onClick={() => handleStatusChange(booking.id, 'confirmed')}
                              disabled={actionLoading}
                              className="bg-green-600 hover:bg-green-700"
                            >
                              <CheckCircle className="w-4 h-4" />
                            </Button>
                            <Button
                              size="sm"
                              onClick={() => handleStatusChange(booking.id, 'cancelled')}
                              disabled={actionLoading}
                              className="bg-red-600 hover:bg-red-700"
                            >
                              <XCircle className="w-4 h-4" />
                            </Button>
                          </>
                        )}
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
              Showing {startIndex + 1} to {Math.min(endIndex, filteredBookings.length)} of {filteredBookings.length} bookings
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

      {/* Booking Details Modal */}
      {showDetailsModal && selectedBooking && (
        <BookingDetailsModal
          booking={selectedBooking}
          onClose={() => {
            setShowDetailsModal(false);
            setSelectedBooking(null);
          }}
          onStatusChange={handleStatusChange}
          actionLoading={actionLoading}
        />
      )}
    </div>
  );
}

// Booking Details Modal Component
function BookingDetailsModal({ 
  booking, 
  onClose, 
  onStatusChange,
  actionLoading 
}: { 
  booking: any; 
  onClose: () => void; 
  onStatusChange: (id: string, status: string) => Promise<void>;
  actionLoading: boolean;
}) {
  const getStatusColor = (status: string) => {
    switch (status) {
      case 'pending': return 'bg-yellow-100 text-yellow-800 border-yellow-300';
      case 'confirmed': return 'bg-green-100 text-green-800 border-green-300';
      case 'completed': return 'bg-blue-100 text-blue-800 border-blue-300';
      case 'cancelled': return 'bg-red-100 text-red-800 border-red-300';
      default: return 'bg-gray-100 text-gray-800 border-gray-300';
    }
  };

  return (
    <div 
      style={{
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        backgroundColor: 'rgba(0, 0, 0, 0.5)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 99999,
        padding: '16px',
      }}
      onClick={onClose}
    >
      <div 
        style={{
          backgroundColor: 'white',
          borderRadius: '16px',
          boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.1)',
          width: '100%',
          maxWidth: '600px',
          maxHeight: '90vh',
          overflow: 'auto',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div style={{
          padding: '24px',
          borderBottom: '1px solid #e5e7eb',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <div style={{
              width: '48px',
              height: '48px',
              backgroundColor: '#dbeafe',
              borderRadius: '12px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}>
              <Calendar style={{ width: '24px', height: '24px', color: '#1e3a8a' }} />
            </div>
            <div>
              <h3 style={{ fontSize: '20px', fontWeight: '700', color: '#111827', margin: 0 }}>
                Booking Details
              </h3>
              <p style={{ fontSize: '14px', color: '#6b7280', margin: 0 }}>
                #{booking.id.slice(0, 8)}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            style={{
              background: 'none',
              border: 'none',
              cursor: 'pointer',
              padding: '8px',
              borderRadius: '8px',
            }}
          >
            <XCircle style={{ width: '24px', height: '24px', color: '#6b7280' }} />
          </button>
        </div>

        {/* Body */}
        <div style={{ padding: '24px', space: '24px' }}>
          {/* Status */}
          <div style={{ marginBottom: '24px' }}>
            <span className={`inline-flex items-center gap-2 px-4 py-2 rounded-full text-sm font-semibold border-2 ${getStatusColor(booking.status)}`}>
              {booking.status.charAt(0).toUpperCase() + booking.status.slice(1)}
            </span>
          </div>

          {/* Member Info */}
          <div style={{ marginBottom: '24px' }}>
            <h4 style={{ fontSize: '14px', fontWeight: '700', color: '#6b7280', marginBottom: '12px', textTransform: 'uppercase' }}>
              Member Information
            </h4>
            <div style={{ backgroundColor: '#f9fafb', borderRadius: '12px', padding: '16px', space: '8px' }}>
              <div style={{ marginBottom: '8px' }}>
                <span style={{ fontSize: '14px', color: '#6b7280' }}>Name: </span>
                <span style={{ fontSize: '14px', fontWeight: '600', color: '#111827' }}>
                  {booking.members?.mbr_firstname} {booking.members?.mbr_lastname}
                </span>
              </div>
              <div style={{ marginBottom: '8px' }}>
                <span style={{ fontSize: '14px', color: '#6b7280' }}>Member Code: </span>
                <span style={{ fontSize: '14px', fontWeight: '600', color: '#111827' }}>
                  {booking.mbr_code}
                </span>
              </div>
              <div style={{ marginBottom: '8px' }}>
                <span style={{ fontSize: '14px', color: '#6b7280' }}>Email: </span>
                <span style={{ fontSize: '14px', fontWeight: '600', color: '#111827' }}>
                  {booking.members?.mbr_email}
                </span>
              </div>
              <div>
                <span style={{ fontSize: '14px', color: '#6b7280' }}>Mobile: </span>
                <span style={{ fontSize: '14px', fontWeight: '600', color: '#111827' }}>
                  {booking.members?.mbr_mobile}
                </span>
              </div>
            </div>
          </div>

          {/* Booking Details */}
          <div style={{ marginBottom: '24px' }}>
            <h4 style={{ fontSize: '14px', fontWeight: '700', color: '#6b7280', marginBottom: '12px', textTransform: 'uppercase' }}>
              Booking Details
            </h4>
            <div style={{ backgroundColor: '#f9fafb', borderRadius: '12px', padding: '16px', space: '8px' }}>
              <div style={{ marginBottom: '8px' }}>
                <span style={{ fontSize: '14px', color: '#6b7280' }}>Facility: </span>
                <span style={{ fontSize: '14px', fontWeight: '600', color: '#111827' }}>
                  {booking.facility_name}
                </span>
              </div>
              <div style={{ marginBottom: '8px' }}>
                <span style={{ fontSize: '14px', color: '#6b7280' }}>Type: </span>
                <span style={{ fontSize: '14px', fontWeight: '600', color: '#111827', textTransform: 'capitalize' }}>
                  {booking.facility_type}
                </span>
              </div>
              <div style={{ marginBottom: '8px' }}>
                <span style={{ fontSize: '14px', color: '#6b7280' }}>Date: </span>
                <span style={{ fontSize: '14px', fontWeight: '600', color: '#111827' }}>
                  {new Date(booking.booking_date).toLocaleDateString('en-GB', {
                    weekday: 'long',
                    day: '2-digit',
                    month: 'long',
                    year: 'numeric',
                  })}
                </span>
              </div>
              <div style={{ marginBottom: '8px' }}>
                <span style={{ fontSize: '14px', color: '#6b7280' }}>Time: </span>
                <span style={{ fontSize: '14px', fontWeight: '600', color: '#111827' }}>
                  {booking.start_time} - {booking.end_time}
                </span>
              </div>
              {booking.guest_count && (
                <div style={{ marginBottom: '8px' }}>
                  <span style={{ fontSize: '14px', color: '#6b7280' }}>Guests: </span>
                  <span style={{ fontSize: '14px', fontWeight: '600', color: '#111827' }}>
                    {booking.guest_count}
                  </span>
                </div>
              )}
              {booking.notes && (
                <div>
                  <span style={{ fontSize: '14px', color: '#6b7280' }}>Notes: </span>
                  <span style={{ fontSize: '14px', fontWeight: '600', color: '#111827' }}>
                    {booking.notes}
                  </span>
                </div>
              )}
            </div>
          </div>

          {/* Timestamps */}
          <div style={{ marginBottom: '24px' }}>
            <h4 style={{ fontSize: '14px', fontWeight: '700', color: '#6b7280', marginBottom: '12px', textTransform: 'uppercase' }}>
              System Information
            </h4>
            <div style={{ backgroundColor: '#f9fafb', borderRadius: '12px', padding: '16px', space: '8px' }}>
              <div style={{ marginBottom: '8px' }}>
                <span style={{ fontSize: '14px', color: '#6b7280' }}>Created: </span>
                <span style={{ fontSize: '14px', fontWeight: '600', color: '#111827' }}>
                  {new Date(booking.created_at).toLocaleString('en-GB')}
                </span>
              </div>
              {booking.updated_at && (
                <div>
                  <span style={{ fontSize: '14px', color: '#6b7280' }}>Last Updated: </span>
                  <span style={{ fontSize: '14px', fontWeight: '600', color: '#111827' }}>
                    {new Date(booking.updated_at).toLocaleString('en-GB')}
                  </span>
                </div>
              )}
            </div>
          </div>

          {/* Actions */}
          {booking.status === 'pending' && (
            <div style={{ display: 'flex', gap: '12px' }}>
              <Button
                onClick={async () => {
                  await onStatusChange(booking.id, 'confirmed');
                  onClose();
                }}
                disabled={actionLoading}
                style={{ 
                  flex: 1,
                  backgroundColor: '#10b981',
                  padding: '12px',
                }}
              >
                <CheckCircle className="w-5 h-5 mr-2" />
                Confirm Booking
              </Button>
              <Button
                onClick={async () => {
                  if (window.confirm('Are you sure you want to cancel this booking?')) {
                    await onStatusChange(booking.id, 'cancelled');
                    onClose();
                  }
                }}
                disabled={actionLoading}
                style={{ 
                  flex: 1,
                  backgroundColor: '#ef4444',
                  padding: '12px',
                }}
              >
                <XCircle className="w-5 h-5 mr-2" />
                Cancel Booking
              </Button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}