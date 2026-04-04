import React, { useState, useEffect } from 'react';
import { Card } from '../components/Card';
import { Button } from '../components/Button';
import { AnnouncementBanner } from '../components/AnnouncementBanner';
import { ScrollReveal } from '../components/ScrollReveal';
import { ProfileCard } from '../components/member/ProfileCard';
import { ChangePasswordModal } from '../components/ChangePasswordModal';
import { useAuth } from '../contexts/AuthContext';
import { db } from '../../../utils/firebase/config';
import {
  collection, query, where, getDocs, orderBy, limit,
} from 'firebase/firestore';
import {
  Calendar, CreditCard, FileText, MessageSquare,
  TrendingUp, Clock, CheckCircle, AlertCircle, User, Lock,
  ChevronRight, Bell,
} from 'lucide-react';

interface DashboardPageProps {
  onNavigate: (page: string) => void;
}

export function DashboardPage({ onNavigate }: DashboardPageProps) {
  const { member } = useAuth();
  const [loading, setLoading] = useState(true);
  const [showChangePasswordModal, setShowChangePasswordModal] = useState(false);
  const [stats, setStats] = useState({
    activeBookings: 0,
    paymentDue: 0,
    completedBookings: 0,
    membershipDays: 0,
  });
  const [recentBookings, setRecentBookings] = useState<any[]>([]);
  const [recentPayments, setRecentPayments] = useState<any[]>([]);
  const [announcements, setAnnouncements] = useState<any[]>([]);

  useEffect(() => {
    const fetchDashboardData = async () => {
      if (!member?.mbr_code) { setLoading(false); return; }
      setLoading(true);

      try {
        // ── Bookings ──────────────────────────────────────────────────────────
        try {
          const bookSnap = await getDocs(
            query(
              collection(db, 'bookings'),
              where('mbr_code', '==', member.mbr_code),
            )
          );
          const allBookings = bookSnap.docs
            .map(d => ({ id: d.id, ...d.data() }))
            .sort((a: any, b: any) => (b.created_at || '').localeCompare(a.created_at || ''));
          setRecentBookings(allBookings.slice(0, 3));
          const active    = allBookings.filter((b: any) => b.status === 'confirmed' || b.status === 'pending').length;
          const completed = allBookings.filter((b: any) => b.status === 'completed').length;
          setStats(s => ({ ...s, activeBookings: active, completedBookings: completed }));
        } catch (e) { console.warn('Bookings fetch skipped:', e); }

        // ── Payments ──────────────────────────────────────────────────────────
        try {
          const paySnap = await getDocs(
            query(
              collection(db, 'payments'),
              where('mbr_code', '==', member.mbr_code),
            )
          );
          const payments = paySnap.docs
            .map(d => ({ id: d.id, ...d.data() }))
            .sort((a: any, b: any) => (b.created_at || '').localeCompare(a.created_at || ''));
          setRecentPayments(payments.slice(0, 3));
          const due = payments
            .filter((p: any) => p.status === 'pending')
            .reduce((t: number, p: any) => t + Number(p.amount || 0), 0);
          setStats(s => ({ ...s, paymentDue: due }));
        } catch (e) { console.warn('Payments fetch skipped:', e); }

        // ── Announcements ─────────────────────────────────────────────────────
        try {
          const annSnap = await getDocs(
            query(collection(db, 'announcements'), where('is_active', '==', true))
          );
          const now = new Date().toISOString().split('T')[0];
          const formatted = annSnap.docs
            .map(d => ({ id: d.id, ...d.data() } as any))
            .filter(a => {
              const published  = !a.publish_date || a.publish_date <= now;
              const notExpired = !a.expiry_date  || a.expiry_date  >= now;
              const audience   = !a.target_audience || a.target_audience === 'all' || a.target_audience === 'members';
              return published && notExpired && audience;
            })
            .slice(0, 3)
            .map(a => ({
              id:      a.id,
              title:   a.title || '',
              message: a.content || a.message || '',
              type:    a.category === 'urgent' ? 'warning' as const
                      : a.category === 'event'  ? 'success' as const
                      : 'info' as const,
            }));
          setAnnouncements(formatted);
        } catch (e) { console.warn('Announcements fetch skipped:', e); }

        // ── Membership days ───────────────────────────────────────────────────
        if (member.valid_until) {
          const validUntil = new Date(member.valid_until);
          const today      = new Date();
          const diff = Math.max(0, Math.ceil((validUntil.getTime() - today.getTime()) / 86400000));
          setStats(s => ({ ...s, membershipDays: diff }));
        }
      } catch (err) {
        console.error('Dashboard data error:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchDashboardData();
  }, [member?.mbr_code]);

  const quickStats = [
    { icon: <Calendar className="w-6 h-6" />,  label: 'Active Bookings', value: stats.activeBookings.toString(),                     color: 'bg-blue-500' },
    { icon: <CreditCard className="w-6 h-6" />, label: 'Payment Due',     value: `₹${stats.paymentDue.toLocaleString('en-IN')}`,      color: 'bg-orange-500' },
    { icon: <CheckCircle className="w-6 h-6" />,label: 'Completed',       value: stats.completedBookings.toString(),                   color: 'bg-green-500' },
    { icon: <Clock className="w-6 h-6" />,      label: 'Membership',      value: `${stats.membershipDays} days left`,                 color: 'bg-purple-500' },
  ];

  const quickActions = [
    { label: 'Book a Facility', icon: <Calendar className="w-5 h-5" />,    page: 'booking',    color: 'bg-blue-50 text-blue-700 border-blue-200' },
    { label: 'My Bookings',    icon: <FileText className="w-5 h-5" />,      page: 'my-bookings',color: 'bg-green-50 text-green-700 border-green-200' },
    { label: 'Payments',       icon: <CreditCard className="w-5 h-5" />,    page: 'payments',   color: 'bg-orange-50 text-orange-700 border-orange-200' },
    { label: 'Complaints',     icon: <MessageSquare className="w-5 h-5" />, page: 'complaints', color: 'bg-purple-50 text-purple-700 border-purple-200' },
  ];

  const statusColor = (s: string) => {
    const v = (s || '').toLowerCase();
    if (v === 'confirmed' || v === 'active' || v === 'paid') return 'bg-green-100 text-green-800';
    if (v === 'pending') return 'bg-yellow-100 text-yellow-800';
    if (v === 'cancelled') return 'bg-red-100 text-red-800';
    return 'bg-gray-100 text-gray-800';
  };

  return (
    <div className="min-h-screen bg-[var(--color-background-alt)]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">

        {/* Welcome */}
        <ScrollReveal>
          <div className="mb-8 flex items-start justify-between">
            <div>
              <h1 className="mb-1">
                Welcome back, {member?.mbr_firstname || member?.mbr_full_name?.split(' ')[0] || 'Member'}!
              </h1>
              <p className="text-[var(--color-text-secondary)]">
                {member?.mbr_code} · {member?.mbr_category?.replace(' MEMBERS', '') || 'Member'}
              </p>
            </div>
            <button
              onClick={() => setShowChangePasswordModal(true)}
              className="flex items-center gap-1.5 text-sm text-gray-500 hover:text-[var(--color-primary)] px-3 py-1.5 rounded-lg border border-gray-200 hover:border-[var(--color-primary)] transition-colors"
            >
              <Lock className="w-3.5 h-3.5" /> Change Password
            </button>
          </div>
        </ScrollReveal>

        {/* Announcements */}
        {announcements.length > 0 && (
          <ScrollReveal delay={100}>
            <div className="mb-6">
              <AnnouncementBanner announcements={announcements} />
            </div>
          </ScrollReveal>
        )}

        {/* Quick Stats */}
        <ScrollReveal delay={150}>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
            {quickStats.map((stat, i) => (
              <Card key={i} className="p-0">
                <div className="p-4 flex items-center gap-4">
                  <div className={`${stat.color} rounded-xl p-3 text-white flex-shrink-0`}>
                    {stat.icon}
                  </div>
                  <div className="min-w-0">
                    <div className="text-2xl font-bold text-[var(--color-primary)] truncate">{stat.value}</div>
                    <div className="text-xs text-[var(--color-text-secondary)] mt-0.5">{stat.label}</div>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        </ScrollReveal>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

          {/* Left column */}
          <div className="lg:col-span-2 space-y-6">

            {/* Quick Actions */}
            <ScrollReveal delay={200}>
              <Card>
                <h3 className="font-bold text-gray-800 mb-4">Quick Actions</h3>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  {quickActions.map(a => (
                    <button
                      key={a.page}
                      onClick={() => onNavigate(a.page)}
                      className={`flex flex-col items-center gap-2 p-4 rounded-xl border ${a.color} hover:shadow-sm transition-all text-center`}
                    >
                      {a.icon}
                      <span className="text-xs font-medium leading-tight">{a.label}</span>
                    </button>
                  ))}
                </div>
              </Card>
            </ScrollReveal>

            {/* Recent Bookings */}
            <ScrollReveal delay={250}>
              <Card>
                <div className="flex items-center justify-between mb-4">
                  <h3 className="font-bold text-gray-800">Recent Bookings</h3>
                  <button onClick={() => onNavigate('my-bookings')} className="text-sm text-[var(--color-primary)] hover:underline flex items-center gap-1">
                    View all <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>
                {loading ? (
                  <div className="space-y-3">
                    {[1,2,3].map(i => <div key={i} className="h-14 bg-gray-100 rounded-lg animate-pulse" />)}
                  </div>
                ) : recentBookings.length === 0 ? (
                  <div className="text-center py-8 text-[var(--color-text-secondary)]">
                    <Calendar className="w-10 h-10 mx-auto mb-2 opacity-30" />
                    <p className="text-sm">No bookings yet.</p>
                    <button onClick={() => onNavigate('booking')} className="mt-2 text-sm text-[var(--color-primary)] hover:underline">Book a facility →</button>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {recentBookings.map(b => (
                      <div key={b.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                        <div>
                          <p className="font-medium text-sm text-gray-800">{b.facility_name || b.facility_type}</p>
                          <p className="text-xs text-gray-500">{b.booking_date} · {b.start_time} – {b.end_time}</p>
                        </div>
                        <span className={`text-xs px-2 py-1 rounded-full font-medium ${statusColor(b.status)}`}>{b.status}</span>
                      </div>
                    ))}
                  </div>
                )}
              </Card>
            </ScrollReveal>

            {/* Recent Payments */}
            <ScrollReveal delay={300}>
              <Card>
                <div className="flex items-center justify-between mb-4">
                  <h3 className="font-bold text-gray-800">Recent Payments</h3>
                  <button onClick={() => onNavigate('payments')} className="text-sm text-[var(--color-primary)] hover:underline flex items-center gap-1">
                    View all <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>
                {loading ? (
                  <div className="space-y-3">
                    {[1,2].map(i => <div key={i} className="h-14 bg-gray-100 rounded-lg animate-pulse" />)}
                  </div>
                ) : recentPayments.length === 0 ? (
                  <div className="text-center py-8 text-[var(--color-text-secondary)]">
                    <CreditCard className="w-10 h-10 mx-auto mb-2 opacity-30" />
                    <p className="text-sm">No payment records found.</p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {recentPayments.map(p => (
                      <div key={p.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                        <div>
                          <p className="font-medium text-sm text-gray-800">{p.payment_type || p.description || 'Payment'}</p>
                          <p className="text-xs text-gray-500">{p.payment_date || p.created_at?.split?.('T')?.[0] || '—'}</p>
                        </div>
                        <div className="text-right">
                          <p className="font-semibold text-sm text-gray-800">₹{Number(p.amount || p.total || 0).toLocaleString('en-IN')}</p>
                          <span className={`text-xs px-2 py-0.5 rounded-full ${statusColor(p.status)}`}>{p.status}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </Card>
            </ScrollReveal>
          </div>

          {/* Right column — Profile */}
          <div className="space-y-6">
            <ScrollReveal delay={200}>
              <ProfileCard member={member} />
            </ScrollReveal>

            {/* Membership card */}
            <ScrollReveal delay={300}>
              <Card className="bg-gradient-to-br from-[var(--color-primary)] to-blue-700 text-white border-0">
                <div className="flex items-center gap-2 mb-3">
                  <User className="w-5 h-5 opacity-80" />
                  <span className="font-semibold">Membership Details</span>
                </div>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="opacity-70">Member Code</span>
                    <span className="font-mono font-bold">{member?.mbr_code}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="opacity-70">Category</span>
                    <span>{member?.mbr_category?.replace(' MEMBERS', '') || '—'}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="opacity-70">Joined</span>
                    <span>{member?.joining_date || '—'}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="opacity-70">Valid Until</span>
                    <span>{member?.valid_until || '—'}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="opacity-70">Status</span>
                    <span className={`font-semibold ${
                      (member?.status || '').toLowerCase() === 'active' || member?.status === 'A'
                        ? 'text-green-300' : 'text-yellow-300'
                    }`}>{member?.status === 'A' ? 'Active' : member?.status || 'Active'}</span>
                  </div>
                </div>
              </Card>
            </ScrollReveal>
          </div>
        </div>
      </div>

      {showChangePasswordModal && (
        <ChangePasswordModal onClose={() => setShowChangePasswordModal(false)} />
      )}
    </div>
  );
}