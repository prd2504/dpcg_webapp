import React, { useState, useEffect } from 'react';
import { Card } from '../components/Card';
import { Button } from '../components/Button';
import {
  Calendar, Clock, MapPin, ChevronDown, ChevronUp,
  Filter, Loader, Plus, XCircle, CheckCircle, AlertCircle,
} from 'lucide-react';
import { db } from '../../../utils/firebase/config';
import {
  collection, query, where, getDocs, orderBy, doc, updateDoc,
} from 'firebase/firestore';
import { useAuth } from '../contexts/AuthContext';

interface MyBookingsPageProps { onNavigate: (page: string) => void; }

interface Booking {
  id: string;
  mbr_code: string;
  facility_name: string;
  facility_type: string;
  booking_date: string;
  start_time: string;
  end_time: string;
  status: string;
  payment_status?: string;
  participants?: number;
  special_requests?: string;
  notes?: string;
  created_at: string;
}

const STATUS_BADGE: Record<string, string> = {
  confirmed: 'bg-green-100 text-green-800',
  pending:   'bg-yellow-100 text-yellow-800',
  completed: 'bg-blue-100 text-blue-800',
  cancelled: 'bg-red-100 text-red-800',
};

export function MyBookingsPage({ onNavigate }: MyBookingsPageProps) {
  const { member } = useAuth();
  const [bookings,        setBookings]        = useState<Booking[]>([]);
  const [loading,         setLoading]         = useState(true);
  const [filter,          setFilter]          = useState<'upcoming' | 'past' | 'cancelled' | 'all'>('upcoming');
  const [expandedId,      setExpandedId]      = useState<string | null>(null);
  const [cancelling,      setCancelling]      = useState<string | null>(null);
  const [error,           setError]           = useState('');

  useEffect(() => { fetchBookings(); }, [member?.mbr_code]);

  const fetchBookings = async () => {
    if (!member?.mbr_code) { setLoading(false); return; }
    setLoading(true);
    setError('');
    try {
      const snap = await getDocs(
        query(
          collection(db, 'bookings'),
          where('mbr_code', '==', member.mbr_code),
        )
      );
      const sorted = snap.docs
        .map(d => ({ id: d.id, ...d.data() } as Booking))
        .sort((a, b) => (b.booking_date || '').localeCompare(a.booking_date || ''));
      setBookings(sorted);
    } catch (e: any) {
      console.error('Bookings fetch error:', e);
      setError('Could not load bookings: ' + e.message);
    } finally {
      setLoading(false);
    }
  };

  const handleCancel = async (bookingId: string) => {
    if (!confirm('Cancel this booking?')) return;
    setCancelling(bookingId);
    try {
      await updateDoc(doc(db, 'bookings', bookingId), {
        status:     'cancelled',
        updated_at: new Date().toISOString(),
      });
      setBookings(prev => prev.map(b => b.id === bookingId ? { ...b, status: 'cancelled' } : b));
    } catch (e: any) {
      alert('Could not cancel booking: ' + e.message);
    } finally {
      setCancelling(null);
    }
  };

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const filtered = bookings.filter(b => {
    const bDate = new Date(b.booking_date);
    if (filter === 'upcoming')  return bDate >= today && b.status !== 'cancelled';
    if (filter === 'past')      return bDate <  today && b.status !== 'cancelled';
    if (filter === 'cancelled') return b.status === 'cancelled';
    return true;
  });

  const statusIcon = (s: string) => {
    if (s === 'confirmed') return <CheckCircle className="w-4 h-4 text-green-600" />;
    if (s === 'pending')   return <Clock       className="w-4 h-4 text-yellow-600" />;
    if (s === 'cancelled') return <XCircle     className="w-4 h-4 text-red-600" />;
    return <AlertCircle className="w-4 h-4 text-blue-600" />;
  };

  return (
    <div className="min-h-screen bg-[var(--color-background-alt)]">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">

        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="mb-1">My Bookings</h1>
            <p className="text-[var(--color-text-secondary)]">Manage your facility reservations.</p>
          </div>
          <Button onClick={() => onNavigate('booking')}>
            <Plus className="w-4 h-4 mr-1" /> New Booking
          </Button>
        </div>

        {/* Filter tabs */}
        <div className="flex gap-2 mb-6 flex-wrap">
          {(['upcoming','past','cancelled','all'] as const).map(f => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={`px-4 py-2 rounded-lg text-sm font-medium border transition-colors ${
                filter === f
                  ? 'bg-[var(--color-primary)] text-white border-[var(--color-primary)]'
                  : 'bg-white text-gray-600 border-gray-300 hover:border-[var(--color-primary)]'
              }`}
            >
              {f.charAt(0).toUpperCase() + f.slice(1)}
              <span className="ml-1.5 text-xs opacity-70">
                ({f === 'upcoming'  ? bookings.filter(b => new Date(b.booking_date) >= today && b.status !== 'cancelled').length
                  : f === 'past'   ? bookings.filter(b => new Date(b.booking_date) < today  && b.status !== 'cancelled').length
                  : f === 'cancelled' ? bookings.filter(b => b.status === 'cancelled').length
                  : bookings.length})
              </span>
            </button>
          ))}
        </div>

        {/* List */}
        {loading ? (
          <div className="space-y-4">
            {[1,2,3].map(i => <div key={i} className="h-20 bg-white rounded-xl animate-pulse shadow-sm" />)}
          </div>
        ) : error ? (
          <Card>
            <p className="text-red-600 text-sm text-center py-8">{error}</p>
            <div className="text-center"><button onClick={fetchBookings} className="text-sm text-[var(--color-primary)] hover:underline">Retry</button></div>
          </Card>
        ) : filtered.length === 0 ? (
          <Card>
            <div className="text-center py-16">
              <Calendar className="w-12 h-12 mx-auto text-gray-300 mb-3" />
              <p className="text-[var(--color-text-secondary)] text-sm mb-4">
                {bookings.length === 0 ? 'No bookings yet.' : `No ${filter} bookings.`}
              </p>
              {filter !== 'cancelled' && (
                <Button onClick={() => onNavigate('booking')} size="sm">
                  <Plus className="w-4 h-4 mr-1" /> Book a Facility
                </Button>
              )}
            </div>
          </Card>
        ) : (
          <div className="space-y-4">
            {filtered.map(b => {
              const isExpanded = expandedId === b.id;
              const isPast = new Date(b.booking_date) < today;
              const badgeCls = STATUS_BADGE[b.status] || 'bg-gray-100 text-gray-700';

              return (
                <Card key={b.id} className="overflow-hidden">
                  <div
                    className="flex items-start justify-between cursor-pointer"
                    onClick={() => setExpandedId(isExpanded ? null : b.id)}
                  >
                    <div className="flex items-start gap-3 flex-1">
                      <div className="mt-0.5">{statusIcon(b.status)}</div>
                      <div className="flex-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="font-semibold text-gray-800">{b.facility_name || b.facility_type}</p>
                          <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${badgeCls}`}>
                            {b.status}
                          </span>
                        </div>
                        <div className="flex flex-wrap gap-x-4 gap-y-1 mt-1 text-sm text-gray-500">
                          <span className="flex items-center gap-1">
                            <Calendar className="w-3.5 h-3.5" />
                            {b.booking_date}
                          </span>
                          <span className="flex items-center gap-1">
                            <Clock className="w-3.5 h-3.5" />
                            {b.start_time} – {b.end_time}
                          </span>
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 ml-2">
                      {!isPast && b.status !== 'cancelled' && (
                        <button
                          onClick={e => { e.stopPropagation(); handleCancel(b.id); }}
                          disabled={cancelling === b.id}
                          className="text-xs text-red-600 hover:text-red-800 px-2 py-1 rounded border border-red-200 hover:border-red-400 transition-colors"
                        >
                          {cancelling === b.id ? <Loader className="w-3 h-3 animate-spin" /> : 'Cancel'}
                        </button>
                      )}
                      {isExpanded ? <ChevronUp className="w-4 h-4 text-gray-400" /> : <ChevronDown className="w-4 h-4 text-gray-400" />}
                    </div>
                  </div>

                  {isExpanded && (
                    <div className="mt-4 pt-4 border-t border-gray-100 grid grid-cols-2 sm:grid-cols-3 gap-4 text-sm">
                      {b.participants && (
                        <div>
                          <p className="text-gray-500 text-xs mb-0.5">Participants</p>
                          <p className="font-medium">{b.participants}</p>
                        </div>
                      )}
                      {b.payment_status && (
                        <div>
                          <p className="text-gray-500 text-xs mb-0.5">Payment</p>
                          <p className="font-medium capitalize">{b.payment_status}</p>
                        </div>
                      )}
                      {b.special_requests && (
                        <div className="col-span-2 sm:col-span-3">
                          <p className="text-gray-500 text-xs mb-0.5">Notes</p>
                          <p className="text-gray-700">{b.special_requests}</p>
                        </div>
                      )}
                      <div>
                        <p className="text-gray-500 text-xs mb-0.5">Booked on</p>
                        <p className="font-medium">{b.created_at?.split?.('T')?.[0] || '—'}</p>
                      </div>
                    </div>
                  )}
                </Card>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}