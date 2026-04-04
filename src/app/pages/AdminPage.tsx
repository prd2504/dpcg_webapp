import React, { useState, useEffect } from 'react';
import { Card } from '../components/Card';
import { Button } from '../components/Button';
import { MemberOnboardingPage } from './admin/MemberOnboardingPage';
import { BillingDataUploader } from '../components/admin/BillingDataUploader';
import { PaymentManagement } from '../components/admin/PaymentManagement';
import { BookingManagement } from '../components/admin/BookingManagement';
import { MemberManagement } from '../components/admin/MemberManagement';
import { ImageManagement } from '../components/admin/ImageManagement';
import { AccountSetupPage } from './admin/AccountSetupPage';
import { FirestoreDataImport } from '../components/admin/FirestoreDataImport';
import { AnnouncementManagement } from '../components/admin/AnnouncementManagement';
import { CSVMemberImport } from '../components/admin/CSVMemberImport';
import { FirebaseAccountBulkCreator } from '../components/admin/FirebaseAccountBulkCreator';
import { supabase } from '../../../utils/supabase/client';
import {
  Users,
  Calendar,
  CreditCard,
  FileText,
  TrendingUp,
  Search,
  Filter,
  MoreVertical,
  UserPlus,
  Settings,
  Bell,
  CheckCircle,
  Clock,
  AlertCircle,
  Activity,
  Database,
} from 'lucide-react';

interface AdminPageProps {
  onNavigate: (page: string) => void;
}

export function AdminPage({ onNavigate }: AdminPageProps) {
  const [selectedTab, setSelectedTab] = useState<'overview' | 'members' | 'bookings' | 'payments' | 'notices' | 'onboarding' | 'bulk-accounts' | 'billing-upload' | 'payment-management' | 'images' | 'data-import' | 'onboarding-hub'>('overview');
  const [recentMembers, setRecentMembers] = useState<any[]>([]);
  const [pendingBookings, setPendingBookings] = useState<any[]>([]);
  const [recentPayments, setRecentPayments] = useState<any[]>([]);
  const [permissionError, setPermissionError] = useState(false);
  const [stats, setStats] = useState({
    totalMembers: 0,
    activeBookings: 0,
    pendingBookings: 0,
    totalRevenue: 0,
    pendingPayments: 0,
    totalComplaints: 0,
    unresolvedComplaints: 0,
  });
  const [loading, setLoading] = useState(true);

  console.log('✅ AdminPage loaded successfully');
  console.log('📍 Current tab:', selectedTab);

  // Fetch all data from database
  useEffect(() => {
    fetchAllData();
  }, []);

  const fetchAllData = async () => {
    setLoading(true);
    try {
      // Fetch members count - gracefully handle empty collections
      let membersCount = 0;
      let recentMembersData: any[] = [];
      try {
        const { count, error } = await supabase
          .from('members')
          .select('*', { count: 'exact', head: true });
        if (!error) membersCount = count || 0;

        const { data } = await supabase
          .from('members')
          .select('*')
          .order('created_at', { ascending: false })
          .limit(4);
        recentMembersData = data || [];
      } catch (e: any) {
        console.log('Members collection may not exist yet:', e.message);
      }
      setRecentMembers(recentMembersData);

      // Fetch bookings stats
      let activeBookingsCount = 0;
      let pendingBookingsCount = 0;
      let enrichedPendingBookings: any[] = [];
      try {
        const { data: allBookings } = await supabase
          .from('bookings')
          .select('*');

        activeBookingsCount = allBookings?.filter((b: any) => 
          b.status === 'confirmed' || b.status === 'pending'
        ).length || 0;

        pendingBookingsCount = allBookings?.filter((b: any) => 
          b.status === 'pending'
        ).length || 0;

        // Get recent bookings - fetch all first, then sort client-side to avoid composite index
        const recentBookings = (allBookings || [])
          .filter((b: any) => b.status === 'pending' || b.status === 'confirmed')
          .sort((a: any, b: any) => {
            const aTime = a.created_at ? new Date(a.created_at).getTime() : 0;
            const bTime = b.created_at ? new Date(b.created_at).getTime() : 0;
            return bTime - aTime; // descending
          })
          .slice(0, 3);

        for (const booking of recentBookings) {
          let memberInfo = { mbr_firstname: 'Unknown', mbr_lastname: '' };
          if (booking.mbr_code) {
            const { data: memberData } = await supabase
              .from('members')
              .select('*')
              .eq('mbr_code', booking.mbr_code)
              .limit(1);
            if (memberData && memberData.length > 0) {
              memberInfo = memberData[0];
            }
          }
          enrichedPendingBookings.push({ ...booking, members: memberInfo });
        }
      } catch (e: any) {
        console.log('Bookings collection may not exist yet:', e.message);
      }
      setPendingBookings(enrichedPendingBookings);

      // Fetch payments stats
      let totalRevenue = 0;
      let pendingPaymentsCount = 0;
      let recentPaymentsData: any[] = [];
      try {
        const { data: allPayments, error } = await supabase
          .from('payments')
          .select('*');

        if (error) {
          console.error('Firestore query error on \'payments\':', error);
          if (error.message?.includes('permission-denied')) {
            console.error('🔴 PERMISSION DENIED: You need to deploy Firestore security rules!');
            console.error('📋 Instructions: See /DEPLOY_RULES.md or visit Firebase Console');
            setPermissionError(true);
          }
        }

        totalRevenue = allPayments?.reduce((sum: number, payment: any) => 
          payment.status === 'paid' ? sum + (payment.amount || 0) : sum, 0
        ) || 0;

        pendingPaymentsCount = allPayments?.filter((p: any) => 
          p.status === 'pending'
        ).length || 0;

        const { data } = await supabase
          .from('payments')
          .select('*')
          .order('created_at', { ascending: false })
          .limit(5);
        recentPaymentsData = data || [];
      } catch (e: any) {
        console.log('Payments collection may not exist yet:', e.message);
      }
      setRecentPayments(recentPaymentsData);

      // Fetch complaints stats
      let totalComplaints = 0;
      let unresolvedComplaints = 0;
      try {
        const { data: allComplaints, error } = await supabase
          .from('complaints')
          .select('*');

        if (error) {
          console.error('Firestore query error on \'complaints\':', error);
          if (error.message?.includes('permission-denied')) {
            console.error('🔴 PERMISSION DENIED: You need to deploy Firestore security rules!');
            console.error('📋 Instructions: See /DEPLOY_RULES.md or visit Firebase Console');
            setPermissionError(true);
          }
        }

        totalComplaints = allComplaints?.length || 0;
        unresolvedComplaints = allComplaints?.filter((c: any) => 
          c.status === 'pending' || c.status === 'in_progress'
        ).length || 0;
      } catch (e: any) {
        console.log('Complaints collection may not exist yet:', e.message);
      }

      // Update stats
      setStats({
        totalMembers: membersCount,
        activeBookings: activeBookingsCount,
        pendingBookings: pendingBookingsCount,
        totalRevenue,
        pendingPayments: pendingPaymentsCount,
        totalComplaints,
        unresolvedComplaints,
      });

    } catch (error) {
      console.error('Error fetching admin data:', error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[var(--color-background-alt)]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center md:justify-between mb-8">
          <div>
            <h1 className="mb-2">Admin Dashboard</h1>
            <p className="text-[var(--color-text-secondary)]">
              Manage members, bookings, and club operations
            </p>
          </div>
          <div className="flex items-center gap-3 mt-4 md:mt-0">
            <button className="p-2 hover:bg-white rounded-lg transition-colors relative">
              <Bell className="w-6 h-6 text-[var(--color-text-secondary)]" />
              <span className="absolute top-1 right-1 w-2 h-2 bg-red-500 rounded-full"></span>
            </button>
            <button className="p-2 hover:bg-white rounded-lg transition-colors">
              <Settings className="w-6 h-6 text-[var(--color-text-secondary)]" />
            </button>
          </div>
        </div>

        {/* CRITICAL: Permission Error Banner */}
        {permissionError && (
          <div className="mb-6 bg-red-600 text-white rounded-lg p-6 shadow-2xl border-4 border-red-700 animate-pulse">
            <div className="flex items-start gap-4">
              <div className="flex-shrink-0 w-12 h-12 bg-white rounded-full flex items-center justify-center text-red-600">
                <AlertCircle className="w-8 h-8 font-bold" />
              </div>
              <div className="flex-1">
                <h3 className="text-xl font-bold mb-2">🔴 PERMISSION DENIED - Action Required!</h3>
                <p className="text-sm mb-4 font-semibold">
                  Your Firebase Firestore security rules are blocking access. You must deploy the updated rules immediately.
                </p>
                <div className="bg-red-800 rounded-lg p-4 mb-4">
                  <p className="text-sm font-semibold mb-2">📋 Quick Fix Steps:</p>
                  <ol className="text-sm space-y-2 list-decimal list-inside">
                    <li>Open <a href="https://console.firebase.google.com/project/dpcg-club/firestore/rules" target="_blank" rel="noopener noreferrer" className="underline font-bold hover:text-yellow-300">Firebase Console → Firestore Rules</a></li>
                    <li>Copy the rules from <code className="bg-white text-red-600 px-2 py-0.5 rounded font-mono text-xs">/firestore.rules</code></li>
                    <li>Paste them in Firebase Console and click "Publish"</li>
                    <li>Refresh this page</li>
                  </ol>
                </div>
                <p className="text-xs opacity-90">
                  💡 <strong>Why this happened:</strong> The firestore.rules file in your code is not automatically applied. You must manually deploy it to Firebase.
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Desktop Tab Navigation */}
        <div className="hidden md:block mb-6">
          <div className="bg-white rounded-lg shadow-sm p-2 flex gap-2 overflow-x-auto">
            <button
              onClick={() => setSelectedTab('overview')}
              className={`px-4 py-2 rounded-md transition-all whitespace-nowrap font-medium ${selectedTab === 'overview' ? 'bg-[var(--color-primary)] text-white shadow-md' : 'hover:bg-gray-100 text-gray-700'}`}
            >
              📊 Overview
            </button>
            <button
              onClick={() => setSelectedTab('onboarding-hub')}
              className={`px-4 py-2 rounded-md transition-all whitespace-nowrap font-medium ${selectedTab === 'onboarding-hub' ? 'bg-orange-600 text-white shadow-md' : 'hover:bg-orange-50 text-orange-700 border border-orange-200'}`}
            >
              🚀 Member Onboarding
            </button>
            <button
              onClick={() => setSelectedTab('members')}
              className={`px-4 py-2 rounded-md transition-all whitespace-nowrap font-medium ${selectedTab === 'members' ? 'bg-[var(--color-primary)] text-white shadow-md' : 'hover:bg-gray-100 text-gray-700'}`}
            >
              👥 Members
            </button>
            <button
              onClick={() => setSelectedTab('bookings')}
              className={`px-4 py-2 rounded-md transition-all whitespace-nowrap font-medium ${selectedTab === 'bookings' ? 'bg-[var(--color-primary)] text-white shadow-md' : 'hover:bg-gray-100 text-gray-700'}`}
            >
              📅 Bookings
            </button>
            <button
              onClick={() => setSelectedTab('payments')}
              className={`px-4 py-2 rounded-md transition-all whitespace-nowrap font-medium ${selectedTab === 'payments' ? 'bg-[var(--color-primary)] text-white shadow-md' : 'hover:bg-gray-100 text-gray-700'}`}
            >
              💳 Payments
            </button>
            <button
              onClick={() => setSelectedTab('notices')}
              className={`px-4 py-2 rounded-md transition-all whitespace-nowrap font-medium ${selectedTab === 'notices' ? 'bg-[var(--color-primary)] text-white shadow-md' : 'hover:bg-gray-100 text-gray-700'}`}
            >
              📢 Notices
            </button>
            <button
              onClick={() => setSelectedTab('bulk-accounts')}
              className={`px-4 py-2 rounded-md transition-all whitespace-nowrap font-medium ${selectedTab === 'bulk-accounts' ? 'bg-[var(--color-primary)] text-white shadow-md' : 'hover:bg-gray-100 text-gray-700'}`}
            >
              🔐 Bulk Accounts
            </button>
            <button
              onClick={() => setSelectedTab('billing-upload')}
              className={`px-4 py-2 rounded-md transition-all whitespace-nowrap font-medium ${selectedTab === 'billing-upload' ? 'bg-[var(--color-primary)] text-white shadow-md' : 'hover:bg-gray-100 text-gray-700'}`}
            >
              📤 Upload Billing
            </button>
            <button
              onClick={() => setSelectedTab('images')}
              className={`px-4 py-2 rounded-md transition-all whitespace-nowrap font-medium ${selectedTab === 'images' ? 'bg-[var(--color-primary)] text-white shadow-md' : 'hover:bg-gray-100 text-gray-700'}`}
            >
              🖼️ Images
            </button>
            <button
              onClick={() => setSelectedTab('data-import')}
              className={`px-4 py-2 rounded-md transition-all whitespace-nowrap font-medium ${selectedTab === 'data-import' ? 'bg-[var(--color-primary)] text-white shadow-md' : 'hover:bg-gray-100 text-gray-700'}`}
            >
              📥 Data Import
            </button>
          </div>
        </div>

        {/* Mobile Tab Navigation */}
        <div className="md:hidden mb-6">
          <select
            value={selectedTab}
            onChange={(e) => setSelectedTab(e.target.value as any)}
            className="w-full px-4 py-3 bg-white rounded-lg shadow-sm border border-gray-200 text-sm font-medium focus:ring-2 focus:ring-[var(--color-primary)]"
          >
            <option value="overview">📊 Overview</option>
            <option value="onboarding-hub">🚀 Member Onboarding</option>
            <option value="members">👥 Members</option>
            <option value="bookings">📅 Bookings</option>
            <option value="payments">💳 Payments</option>
            <option value="notices">📢 Notices</option>
            <option value="bulk-accounts">🔐 Bulk Accounts</option>
            <option value="billing-upload">📤 Upload Billing</option>
            <option value="images">🖼️ Images</option>
            <option value="data-import">📥 Data Import</option>
          </select>
        </div>

        {/* Stats Overview */}
        {selectedTab === 'overview' && (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
              <Card>
                <div className="flex items-start justify-between mb-4">
                  <div className="flex-1">
                    <div className="text-[var(--color-text-secondary)] text-sm mb-2">Total Members</div>
                    <div className="text-3xl mb-2">{stats.totalMembers}</div>
                    <div className="text-xs text-[var(--color-text-secondary)]">Registered members</div>
                  </div>
                  <div className="bg-blue-500 text-white p-3 rounded-lg">
                    <Users className="w-6 h-6" />
                  </div>
                </div>
              </Card>
              <Card>
                <div className="flex items-start justify-between mb-4">
                  <div className="flex-1">
                    <div className="text-[var(--color-text-secondary)] text-sm mb-2">Active Bookings</div>
                    <div className="text-3xl mb-2">{stats.activeBookings}</div>
                    <div className="text-xs text-[var(--color-text-secondary)]">{stats.pendingBookings} pending approval</div>
                  </div>
                  <div className="bg-purple-500 text-white p-3 rounded-lg">
                    <Calendar className="w-6 h-6" />
                  </div>
                </div>
              </Card>
              <Card>
                <div className="flex items-start justify-between mb-4">
                  <div className="flex-1">
                    <div className="text-[var(--color-text-secondary)] text-sm mb-2">Revenue (Paid)</div>
                    <div className="text-3xl mb-2">₹{stats.totalRevenue.toLocaleString()}</div>
                    <div className="text-xs text-[var(--color-text-secondary)]">{stats.pendingPayments} payments pending</div>
                  </div>
                  <div className="bg-green-500 text-white p-3 rounded-lg">
                    <CreditCard className="w-6 h-6" />
                  </div>
                </div>
              </Card>
              <Card>
                <div className="flex items-start justify-between mb-4">
                  <div className="flex-1">
                    <div className="text-[var(--color-text-secondary)] text-sm mb-2">Complaints</div>
                    <div className="text-3xl mb-2">{stats.totalComplaints}</div>
                    <div className="text-xs text-[var(--color-text-secondary)]">{stats.unresolvedComplaints} unresolved</div>
                  </div>
                  <div className="bg-orange-500 text-white p-3 rounded-lg">
                    <FileText className="w-6 h-6" />
                  </div>
                </div>
              </Card>
            </div>

            {/* Quick Actions */}
            <Card className="mb-8">
              <h3 className="mb-4">Quick Actions</h3>
              
              {/* Primary Action - Onboard Members */}
              <div className="mb-6">
                {stats.totalMembers === 0 ? (
                  <>
                    <Button 
                      className="w-full justify-center text-lg py-6 bg-gradient-to-r from-orange-600 to-red-600 hover:shadow-lg transform hover:scale-[1.02] transition-all" 
                      onClick={() => setSelectedTab('onboarding-hub')}
                    >
                      <Database className="w-6 h-6 mr-3" />
                      🚀 Start Member Onboarding (Import + Create Accounts)
                    </Button>
                    <p className="text-sm text-[var(--color-text-secondary)] text-center mt-2">
                      Import 1,159 members from CSV → Create Firebase Auth accounts for all
                    </p>
                  </>
                ) : (
                  <div className="space-y-3">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <Button 
                        className="w-full justify-center py-4 bg-gradient-to-r from-[var(--color-primary)] to-[var(--color-accent)] hover:shadow-lg transform hover:scale-[1.02] transition-all" 
                        onClick={() => setSelectedTab('members')}
                      >
                        <Users className="w-5 h-5 mr-2" />
                        Manage Members ({stats.totalMembers})
                      </Button>
                      <Button 
                        className="w-full justify-center py-4 bg-gradient-to-r from-orange-600 to-red-600 hover:shadow-lg transform hover:scale-[1.02] transition-all" 
                        onClick={() => setSelectedTab('onboarding-hub')}
                      >
                        <UserPlus className="w-5 h-5 mr-2" />
                        Member Onboarding Hub
                      </Button>
                    </div>
                    <Button 
                      className="w-full justify-center py-3" 
                      variant="outline"
                      onClick={() => setSelectedTab('bulk-accounts')}
                    >
                      <UserPlus className="w-5 h-5 mr-2" />
                      Create Login Accounts for Members
                    </Button>
                    <p className="text-xs text-[var(--color-text-secondary)] text-center">
                      Password Format: DPCG@MemberCode (e.g., DPCG@O00667)
                    </p>
                  </div>
                )}
              </div>

              {/* Secondary Actions */}
              <div className="pt-6 border-t border-[var(--color-border)]">
                <p className="text-sm text-[var(--color-text-secondary)] mb-3">Other Actions</p>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  <Button variant="outline" className="w-full justify-start" onClick={() => onNavigate('system-health')}>
                    <Activity className="w-5 h-5 mr-2" />
                    System Health
                  </Button>
                  <Button variant="outline" className="w-full justify-start" onClick={() => setSelectedTab('billing-upload')}>
                    <CreditCard className="w-5 h-5 mr-2" />
                    Upload Billing Data
                  </Button>
                  <Button variant="outline" className="w-full justify-start" onClick={() => onNavigate('test-login')}>
                    <CheckCircle className="w-5 h-5 mr-2" />
                    Test Member Logins
                  </Button>
                  <Button variant="outline" className="w-full justify-start" onClick={() => setSelectedTab('members')}>
                    <UserPlus className="w-5 h-5 mr-2" />
                    Add Member
                  </Button>
                  <Button variant="outline" className="w-full justify-start" onClick={() => setSelectedTab('bookings')}>
                    <Calendar className="w-5 h-5 mr-2" />
                    Approve Bookings
                  </Button>
                  <Button variant="outline" className="w-full justify-start" onClick={() => setSelectedTab('notices')}>
                    <Bell className="w-5 h-5 mr-2" />
                    Send Notice
                  </Button>
                  <Button variant="outline" className="w-full justify-start" onClick={() => setSelectedTab('data-import')}>
                    <Database className="w-5 h-5 mr-2" />
                    Import Data
                  </Button>
                </div>
              </div>
            </Card>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
              {/* Recent Members */}
              <Card>
                <div className="flex items-center justify-between mb-4">
                  <h3>Recent Members</h3>
                  <Button variant="ghost" size="sm" onClick={() => setSelectedTab('members')}>
                    View All
                  </Button>
                </div>
                <div className="space-y-3">
                  {recentMembers.map((member) => (
                    <div key={member.id} className="flex items-center justify-between p-3 bg-[var(--color-background-alt)] rounded-lg">
                      <div className="flex items-center space-x-3">
                        <div className="w-10 h-10 bg-[var(--color-primary)] bg-opacity-10 rounded-full flex items-center justify-center text-[var(--color-primary)]">
                          {member.mbr_firstname.charAt(0)}
                        </div>
                        <div>
                          <div className="text-sm mb-1">{member.mbr_firstname} {member.mbr_lastname}</div>
                          <div className="text-xs text-[var(--color-text-secondary)]">{member.mbr_email}</div>
                        </div>
                      </div>
                      <span className={`text-xs px-2 py-1 rounded-full ${
                        member.account_status === 'Active' ? 'bg-green-100 text-green-800' : 'bg-yellow-100 text-yellow-800'
                      }`}>
                        {member.account_status}
                      </span>
                    </div>
                  ))}
                </div>
              </Card>

              {/* Pending Bookings */}
              <Card>
                <div className="flex items-center justify-between mb-4">
                  <h3>Pending Bookings</h3>
                  <Button variant="ghost" size="sm" onClick={() => setSelectedTab('bookings')}>
                    View All
                  </Button>
                </div>
                <div className="space-y-3">
                  {pendingBookings.map((booking) => (
                    <div key={booking.id} className="p-3 bg-[var(--color-background-alt)] rounded-lg">
                      <div className="flex items-start justify-between mb-2">
                        <div>
                          <div className="text-sm mb-1">{booking.facility_name}</div>
                          <div className="text-xs text-[var(--color-text-secondary)]">{booking.members.mbr_firstname} {booking.members.mbr_lastname}</div>
                        </div>
                        <span className={`text-xs px-2 py-1 rounded-full ${
                          booking.status === 'Approved' ? 'bg-green-100 text-green-800' : 'bg-yellow-100 text-yellow-800'
                        }`}>
                          {booking.status}
                        </span>
                      </div>
                      <div className="flex items-center justify-between text-xs text-[var(--color-text-secondary)] mb-2">
                        <span>{booking.booking_date} • {booking.start_time} - {booking.end_time}</span>
                      </div>
                      {booking.status === 'Pending' && (
                        <div className="flex gap-2">
                          <Button size="sm" className="flex-1 text-xs">Approve</Button>
                          <Button size="sm" variant="outline" className="flex-1 text-xs">Reject</Button>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </Card>
            </div>
          </>
        )}

        {/* Onboarding Hub Tab — Step 1: CSV import + Step 2: Firebase Auth accounts */}
        {selectedTab === 'onboarding-hub' && (
          <div className="space-y-4">
            {/* Progress indicator */}
            <Card className="bg-gradient-to-r from-orange-50 to-amber-50 border border-orange-200">
              <div className="flex items-center gap-4">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-full bg-orange-600 text-white flex items-center justify-center font-bold text-sm">1</div>
                  <span className="font-semibold text-orange-800">Import CSV to Firestore</span>
                </div>
                <div className="flex-1 h-0.5 bg-orange-200" />
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-full bg-orange-300 text-white flex items-center justify-center font-bold text-sm">2</div>
                  <span className="font-semibold text-orange-600">Create Firebase Auth Accounts</span>
                </div>
              </div>
              <p className="text-sm text-orange-700 mt-3">
                Complete both steps to onboard all 1,159 DPCG members. After Step 2, every member
                can log in at the member portal using their Member Code and default password{' '}
                <code className="bg-white border border-orange-300 px-1.5 py-0.5 rounded text-xs font-mono">DPCG@MemberCode</code>.
              </p>
            </Card>

            <CSVMemberImport />
            <FirebaseAccountBulkCreator />
          </div>
        )}

        {/* Members Tab */}
        {selectedTab === 'members' && <MemberManagement />}

        {/* Bookings Tab */}
        {selectedTab === 'bookings' && <BookingManagement />}

        {/* Payments Tab */}
        {selectedTab === 'payments' && <PaymentManagement />}

        {/* Notices Tab */}
        {selectedTab === 'notices' && <AnnouncementManagement />}

        {/* Onboarding Tab (legacy) */}
        {selectedTab === 'onboarding' && <MemberOnboardingPage />}

        {/* Bulk Accounts Tab */}
        {selectedTab === 'bulk-accounts' && <AccountSetupPage />}

        {/* Billing Upload Tab */}
        {selectedTab === 'billing-upload' && <BillingDataUploader />}

        {/* Images Tab */}
        {selectedTab === 'images' && <ImageManagement />}

        {/* Data Import Tab */}
        {selectedTab === 'data-import' && <FirestoreDataImport />}
      </div>
    </div>
  );
}