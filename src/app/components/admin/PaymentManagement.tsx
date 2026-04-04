import React, { useState, useEffect } from 'react';
import { Card } from '../Card';
import { Button } from '../Button';
import {
  Search,
  Filter,
  Download,
  CheckCircle,
  Clock,
  XCircle,
  Eye,
  Edit,
  Loader,
  Calendar,
  IndianRupee,
  Users,
} from 'lucide-react';
import { supabase } from '../../../../utils/supabase/client';

interface Payment {
  id: string;
  mbr_code: string;
  payment_type: string;
  amount: number;
  tax: number;
  total: number;
  payment_method: string;
  transaction_id: string | null;
  payment_date: string | null;
  status: string;
  reference_type: string | null;
  reference_id: string | null;
  receipt_number: string | null;
  receipt_url: string | null;
  processed_by: string | null;
  notes: string | null;
  subscription_id: string | null;
  created_at: string;
  updated_at: string;
}

interface PaymentStats {
  total_pending: number;
  total_paid: number;
  total_overdue: number;
  pending_count: number;
  paid_count: number;
  overdue_count: number;
}

export function PaymentManagement() {
  const [payments, setPayments] = useState<Payment[]>([]);
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState<PaymentStats>({
    total_pending: 0,
    total_paid: 0,
    total_overdue: 0,
    pending_count: 0,
    paid_count: 0,
    overdue_count: 0,
  });

  // Filters
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [paymentTypeFilter, setPaymentTypeFilter] = useState<string>('all');
  
  // Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const itemsPerPage = 50;

  // Reset to page 1 when filters change
  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm, statusFilter, paymentTypeFilter]);

  // Load payments with pagination
  useEffect(() => {
    loadPayments();
    loadStats(); // Load stats separately from all records
  }, [currentPage, searchTerm, statusFilter, paymentTypeFilter]); // Re-load when filters change

  const loadPayments = async () => {
    setLoading(true);
    try {
      // Fetch all payments (client-side filtering for Firebase compatibility)
      let query = supabase
        .from('payments')
        .select('*')
        .order('created_at', { ascending: false });

      // Apply status filter at query level
      if (statusFilter !== 'all') {
        query = query.eq('status', statusFilter);
      }

      // Apply payment type filter at query level
      if (paymentTypeFilter !== 'all') {
        query = query.eq('payment_type', paymentTypeFilter);
      }

      const { data, error } = await query;

      if (error) throw error;

      let filteredData = data || [];

      // Client-side search filter (Firestore doesn't support LIKE/ilike)
      if (searchTerm) {
        const search = searchTerm.toLowerCase();
        filteredData = filteredData.filter((p: any) =>
          (p.mbr_code?.toLowerCase().includes(search)) ||
          (p.notes?.toLowerCase().includes(search))
        );
      }

      // Client-side pagination
      const totalFiltered = filteredData.length;
      const from = (currentPage - 1) * itemsPerPage;
      const paginatedData = filteredData.slice(from, from + itemsPerPage);

      setPayments(paginatedData);
      setTotalCount(totalFiltered);
    } catch (error) {
      console.error('Error loading payments:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadStats = async () => {
    try {
      // Fetch ALL payments to calculate accurate stats
      const { data, error } = await supabase
        .from('payments')
        .select('status, total');

      if (error) throw error;

      calculateStats(data || []);
    } catch (error) {
      console.error('Error loading stats:', error);
    }
  };

  const calculateStats = (paymentsData: Array<{ status: string; total: number }>) => {
    const pending = paymentsData.filter((p) => p.status === 'pending');
    const paid = paymentsData.filter((p) => p.status === 'paid');
    const overdue = paymentsData.filter((p) => p.status === 'overdue');

    setStats({
      total_pending: pending.reduce((sum, p) => sum + p.total, 0),
      total_paid: paid.reduce((sum, p) => sum + p.total, 0),
      total_overdue: overdue.reduce((sum, p) => sum + p.total, 0),
      pending_count: pending.length,
      paid_count: paid.length,
      overdue_count: overdue.length,
    });
  };

  const handleMarkAsPaid = async (paymentId: string) => {
    if (!confirm('Mark this payment as paid?')) return;

    try {
      const { error } = await supabase
        .from('payments')
        .update({
          status: 'paid',
          payment_date: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        })
        .eq('id', paymentId);

      if (error) throw error;

      alert('✅ Payment marked as paid');
      loadPayments(); // Reload data
    } catch (error: any) {
      console.error('Error updating payment:', error);
      alert(`❌ Error: ${error.message}`);
    }
  };

  const handleMarkAsPending = async (paymentId: string) => {
    if (!confirm('Mark this payment as pending?')) return;

    try {
      const { error } = await supabase
        .from('payments')
        .update({
          status: 'pending',
          payment_date: null,
          updated_at: new Date().toISOString(),
        })
        .eq('id', paymentId);

      if (error) throw error;

      alert('✅ Payment marked as pending');
      loadPayments(); // Reload data
    } catch (error: any) {
      console.error('Error updating payment:', error);
      alert(`❌ Error: ${error.message}`);
    }
  };

  const getStatusBadge = (status: string) => {
    const styles = {
      paid: 'bg-green-100 text-green-800',
      pending: 'bg-yellow-100 text-yellow-800',
      overdue: 'bg-red-100 text-red-800',
    };
    const icons = {
      paid: <CheckCircle className="w-3 h-3" />,
      pending: <Clock className="w-3 h-3" />,
      overdue: <XCircle className="w-3 h-3" />,
    };
    return (
      <span
        className={`inline-flex items-center space-x-1 px-3 py-1 rounded-full text-xs ${
          styles[status as keyof typeof styles] || 'bg-gray-100 text-gray-800'
        }`}
      >
        {icons[status as keyof typeof icons]}
        <span className="capitalize">{status}</span>
      </span>
    );
  };

  const exportToCSV = () => {
    const csvData = payments.map((p) => ({
      'Member Code': p.mbr_code,
      Description: p.notes || '',
      'Payment Type': p.payment_type,
      Amount: p.amount,
      Tax: p.tax,
      Total: p.total,
      'Payment Method': p.payment_method,
      Status: p.status,
      Date: new Date(p.created_at).toLocaleDateString('en-IN'),
    }));

    const csv = [
      Object.keys(csvData[0]).join(','),
      ...csvData.map((row) => Object.values(row).join(',')),
    ].join('\n');

    const blob = new Blob([csv], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `payments-${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold mb-2">Payment Management</h2>
          <p className="text-[var(--color-text-secondary)]">
            Manage and track all member payments
          </p>
        </div>
        <Button onClick={exportToCSV} variant="outline">
          <Download className="w-4 h-4 mr-2" />
          Export CSV
        </Button>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card className="bg-gradient-to-br from-yellow-500 to-yellow-600 text-white">
          <div className="flex items-start justify-between">
            <div>
              <div className="text-yellow-100 text-sm mb-1">Pending Payments</div>
              <div className="text-3xl font-bold mb-1">
                ₹{stats.total_pending.toLocaleString()}
              </div>
              <div className="text-sm text-yellow-100">{stats.pending_count} payments</div>
            </div>
            <div className="bg-white bg-opacity-20 p-3 rounded-lg">
              <Clock className="w-6 h-6" />
            </div>
          </div>
        </Card>

        <Card className="bg-gradient-to-br from-green-500 to-green-600 text-white">
          <div className="flex items-start justify-between">
            <div>
              <div className="text-green-100 text-sm mb-1">Paid Payments</div>
              <div className="text-3xl font-bold mb-1">
                ₹{stats.total_paid.toLocaleString()}
              </div>
              <div className="text-sm text-green-100">{stats.paid_count} payments</div>
            </div>
            <div className="bg-white bg-opacity-20 p-3 rounded-lg">
              <CheckCircle className="w-6 h-6" />
            </div>
          </div>
        </Card>

        <Card className="bg-gradient-to-br from-red-500 to-red-600 text-white">
          <div className="flex items-start justify-between">
            <div>
              <div className="text-red-100 text-sm mb-1">Overdue Payments</div>
              <div className="text-3xl font-bold mb-1">
                ₹{stats.total_overdue.toLocaleString()}
              </div>
              <div className="text-sm text-red-100">{stats.overdue_count} payments</div>
            </div>
            <div className="bg-white bg-opacity-20 p-3 rounded-lg">
              <XCircle className="w-6 h-6" />
            </div>
          </div>
        </Card>
      </div>

      {/* Filters */}
      <Card>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          {/* Search */}
          <div className="md:col-span-2">
            <label className="block text-sm mb-2">Search</label>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[var(--color-text-secondary)]" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search by member code, description, or ID..."
                className="w-full pl-10 pr-4 py-2 border border-[var(--color-border)] rounded-lg focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)]"
              />
            </div>
          </div>

          {/* Status Filter */}
          <div>
            <label className="block text-sm mb-2">Status</label>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="w-full px-4 py-2 border border-[var(--color-border)] rounded-lg focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)]"
            >
              <option value="all">All Status</option>
              <option value="pending">Pending</option>
              <option value="paid">Paid</option>
              <option value="overdue">Overdue</option>
            </select>
          </div>

          {/* Payment Type Filter */}
          <div>
            <label className="block text-sm mb-2">Payment Type</label>
            <select
              value={paymentTypeFilter}
              onChange={(e) => setPaymentTypeFilter(e.target.value)}
              className="w-full px-4 py-2 border border-[var(--color-border)] rounded-lg focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)]"
            >
              <option value="all">All Types</option>
              <option value="subscription">Subscription</option>
              <option value="booking">Booking</option>
              <option value="penalty">Penalty</option>
            </select>
          </div>
        </div>
      </Card>

      {/* Payments Table */}
      <Card>
        <div className="mb-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h3 className="mb-1">Payments List</h3>
            <p className="text-sm text-[var(--color-text-secondary)]">
              Showing {((currentPage - 1) * itemsPerPage) + 1} - {Math.min(currentPage * itemsPerPage, totalCount)} of {totalCount} total records
            </p>
          </div>
          <Button onClick={loadPayments} variant="outline" size="sm">
            <Loader className="w-4 h-4 mr-2" />
            Refresh
          </Button>
        </div>

        {loading ? (
          <div className="flex justify-center py-12">
            <Loader className="w-8 h-8 animate-spin text-[var(--color-primary)]" />
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-[var(--color-background-alt)]">
                  <tr>
                    <th className="text-left py-3 px-4 text-xs">Member</th>
                    <th className="text-left py-3 px-4 text-xs">Description</th>
                    <th className="text-right py-3 px-4 text-xs">Amount</th>
                    <th className="text-right py-3 px-4 text-xs">Tax</th>
                    <th className="text-right py-3 px-4 text-xs">Total</th>
                    <th className="text-left py-3 px-4 text-xs">Type</th>
                    <th className="text-left py-3 px-4 text-xs">Date</th>
                    <th className="text-left py-3 px-4 text-xs">Status</th>
                    <th className="text-right py-3 px-4 text-xs">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {payments.map((payment) => (
                    <tr
                      key={payment.id}
                      className="border-t border-[var(--color-border)] hover:bg-[var(--color-background-alt)]"
                    >
                      <td className="py-3 px-4">
                        <div className="font-mono font-medium">{payment.mbr_code}</div>
                      </td>
                      <td className="py-3 px-4">
                        <div className="min-w-[200px] max-w-md" title={payment.notes || ''}>
                          {payment.notes || '-'}
                        </div>
                      </td>
                      <td className="py-3 px-4 text-right">₹{payment.amount.toLocaleString()}</td>
                      <td className="py-3 px-4 text-right">₹{payment.tax.toLocaleString()}</td>
                      <td className="py-3 px-4 text-right font-medium">
                        ₹{payment.total.toLocaleString()}
                      </td>
                      <td className="py-3 px-4">
                        <span className="text-xs capitalize">{payment.payment_type}</span>
                      </td>
                      <td className="py-3 px-4">
                        {new Date(payment.created_at).toLocaleDateString('en-IN', {
                          day: '2-digit',
                          month: 'short',
                          year: 'numeric',
                        })}
                      </td>
                      <td className="py-3 px-4">{getStatusBadge(payment.status)}</td>
                      <td className="py-3 px-4 text-right">
                        <div className="flex items-center justify-end space-x-2">
                          {payment.status === 'pending' && (
                            <Button
                              size="sm"
                              onClick={() => handleMarkAsPaid(payment.id)}
                              className="text-xs"
                            >
                              Mark Paid
                            </Button>
                          )}
                          {payment.status === 'paid' && (
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => handleMarkAsPending(payment.id)}
                              className="text-xs"
                            >
                              Revert
                            </Button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>

              {payments.length === 0 && (
                <div className="text-center py-12 text-[var(--color-text-secondary)]">
                  No payments found matching your filters
                </div>
              )}
            </div>

            {/* Pagination Controls */}
            <div className="mt-6 flex items-center justify-between border-t border-[var(--color-border)] pt-4">
              <div className="text-sm text-[var(--color-text-secondary)]">
                Page {currentPage} of {Math.ceil(totalCount / itemsPerPage)}
              </div>
              <div className="flex items-center space-x-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setCurrentPage(Math.max(1, currentPage - 1))}
                  disabled={currentPage === 1}
                >
                  Previous
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setCurrentPage(Math.min(Math.ceil(totalCount / itemsPerPage), currentPage + 1))}
                  disabled={currentPage >= Math.ceil(totalCount / itemsPerPage)}
                >
                  Next
                </Button>
              </div>
            </div>
          </>
        )}
      </Card>
    </div>
  );
}