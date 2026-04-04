import React, { useState, useEffect } from 'react';
import { Card } from '../components/Card';
import { Button } from '../components/Button';
import {
  CreditCard, Download, Filter, Search,
  CheckCircle, Clock, XCircle, Loader, FileText,
} from 'lucide-react';
import { db } from '../../../utils/firebase/config';
import { collection, query, where, getDocs, orderBy } from 'firebase/firestore';
import { useAuth } from '../contexts/AuthContext';

interface PaymentsPageProps { onNavigate: (page: string) => void; }

interface Payment {
  id: string;
  mbr_code: string;
  payment_type?: string;
  description?: string;
  amount: number;
  tax?: number;
  total?: number;
  payment_method?: string;
  transaction_id?: string | null;
  payment_date?: string | null;
  status: string;
  receipt_number?: string | null;
  notes?: string | null;
  created_at: string;
}

const STATUS_STYLES: Record<string, { cls: string; icon: JSX.Element }> = {
  paid:      { cls: 'bg-green-100 text-green-800',  icon: <CheckCircle className="w-3.5 h-3.5" /> },
  completed: { cls: 'bg-green-100 text-green-800',  icon: <CheckCircle className="w-3.5 h-3.5" /> },
  pending:   { cls: 'bg-yellow-100 text-yellow-800', icon: <Clock       className="w-3.5 h-3.5" /> },
  failed:    { cls: 'bg-red-100 text-red-800',       icon: <XCircle     className="w-3.5 h-3.5" /> },
  cancelled: { cls: 'bg-red-100 text-red-800',       icon: <XCircle     className="w-3.5 h-3.5" /> },
};

export function PaymentsPage({ onNavigate }: PaymentsPageProps) {
  const { member } = useAuth();
  const [tab,       setTab]       = useState<'all' | 'pending' | 'paid'>('all');
  const [search,    setSearch]    = useState('');
  const [payments,  setPayments]  = useState<Payment[]>([]);
  const [loading,   setLoading]   = useState(true);
  const [error,     setError]     = useState('');

  useEffect(() => { fetchPayments(); }, [member?.mbr_code]);

  const fetchPayments = async () => {
    if (!member?.mbr_code) { setLoading(false); return; }
    setLoading(true);
    setError('');
    try {
      const snap = await getDocs(
        query(
          collection(db, 'payments'),
          where('mbr_code', '==', member.mbr_code),
        )
      );
      const sorted = snap.docs
        .map(d => ({ id: d.id, ...d.data() } as Payment))
        .sort((a, b) => (b.created_at || '').localeCompare(a.created_at || ''));
      setPayments(sorted);
    } catch (e: any) {
      console.error('Payments fetch error:', e);
      setError('Could not load payments: ' + e.message);
    } finally {
      setLoading(false);
    }
  };

  const filtered = payments.filter(p => {
    if (tab === 'pending' && !['pending','unpaid'].includes((p.status||'').toLowerCase())) return false;
    if (tab === 'paid'    && !['paid','completed'].includes((p.status||'').toLowerCase()))  return false;
    if (search) {
      const s = search.toLowerCase();
      const label = (p.payment_type || p.description || '').toLowerCase();
      const txn   = (p.transaction_id || '').toLowerCase();
      const rcpt  = (p.receipt_number || '').toLowerCase();
      if (!label.includes(s) && !txn.includes(s) && !rcpt.includes(s)) return false;
    }
    return true;
  });

  const totalPaid    = payments.filter(p => ['paid','completed'].includes((p.status||'').toLowerCase())).reduce((t,p) => t + Number(p.amount||p.total||0), 0);
  const totalPending = payments.filter(p => ['pending','unpaid'].includes((p.status||'').toLowerCase())).reduce((t,p) => t + Number(p.amount||p.total||0), 0);

  const statusStyle = (s: string) => STATUS_STYLES[(s||'').toLowerCase()] || { cls: 'bg-gray-100 text-gray-700', icon: <Clock className="w-3.5 h-3.5" /> };

  const fmt = (n: number) => `₹${n.toLocaleString('en-IN', { minimumFractionDigits: 0 })}`;

  return (
    <div className="min-h-screen bg-[var(--color-background-alt)]">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8">

        <div className="mb-6">
          <h1 className="mb-1">Payments</h1>
          <p className="text-[var(--color-text-secondary)]">View your payment history and dues.</p>
        </div>

        {/* Summary cards */}
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 mb-6">
          {[
            { label: 'Total Payments', value: payments.length, sub: 'all time', color: 'bg-blue-50 border-blue-200 text-blue-700' },
            { label: 'Amount Paid',    value: fmt(totalPaid),    sub: 'cleared',  color: 'bg-green-50 border-green-200 text-green-700' },
            { label: 'Amount Due',     value: fmt(totalPending), sub: 'pending',  color: totalPending > 0 ? 'bg-orange-50 border-orange-200 text-orange-700' : 'bg-gray-50 border-gray-200 text-gray-600' },
          ].map(c => (
            <Card key={c.label} className={`border ${c.color} p-4`}>
              <div className={`text-2xl font-bold ${c.color.split(' ')[2]}`}>{c.value}</div>
              <div className="text-sm font-medium mt-0.5">{c.label}</div>
              <div className="text-xs opacity-70">{c.sub}</div>
            </Card>
          ))}
        </div>

        {/* Filters */}
        <Card className="mb-6">
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="flex gap-2">
              {(['all','pending','paid'] as const).map(t => (
                <button
                  key={t}
                  onClick={() => setTab(t)}
                  className={`px-4 py-2 rounded-lg text-sm font-medium border transition-colors ${
                    tab === t
                      ? 'bg-[var(--color-primary)] text-white border-[var(--color-primary)]'
                      : 'bg-white text-gray-600 border-gray-300 hover:border-[var(--color-primary)]'
                  }`}
                >
                  {t.charAt(0).toUpperCase() + t.slice(1)}
                </button>
              ))}
            </div>
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
              <input
                type="text"
                value={search}
                onChange={e => setSearch(e.target.value)}
                placeholder="Search by type, transaction ID…"
                className="w-full pl-9 pr-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)]"
              />
            </div>
          </div>
        </Card>

        {/* Table / list */}
        <Card>
          {loading ? (
            <div className="flex items-center justify-center py-12 gap-2 text-[var(--color-text-secondary)]">
              <Loader className="w-5 h-5 animate-spin" /> Loading payments…
            </div>
          ) : error ? (
            <div className="text-center py-12">
              <p className="text-red-600 text-sm">{error}</p>
              <button onClick={fetchPayments} className="mt-3 text-sm text-[var(--color-primary)] hover:underline">Retry</button>
            </div>
          ) : filtered.length === 0 ? (
            <div className="text-center py-16">
              <CreditCard className="w-12 h-12 mx-auto text-gray-300 mb-3" />
              <p className="text-[var(--color-text-secondary)] text-sm">
                {payments.length === 0
                  ? 'No payment records found for your account.'
                  : 'No payments match your filter.'}
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              {/* Desktop table */}
              <table className="w-full text-sm hidden sm:table">
                <thead>
                  <tr className="border-b border-gray-200">
                    {['Date','Description','Method','Amount','Status','Receipt'].map(h => (
                      <th key={h} className="text-left py-3 px-4 text-xs font-semibold text-gray-500 uppercase tracking-wide">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {filtered.map(p => {
                    const ss = statusStyle(p.status);
                    return (
                      <tr key={p.id} className="hover:bg-gray-50 transition-colors">
                        <td className="py-3 px-4 text-gray-600 whitespace-nowrap">
                          {p.payment_date || p.created_at?.split?.('T')?.[0] || '—'}
                        </td>
                        <td className="py-3 px-4">
                          <div className="font-medium text-gray-800">{p.payment_type || p.description || 'Payment'}</div>
                          {p.transaction_id && <div className="text-xs text-gray-400 font-mono">{p.transaction_id}</div>}
                        </td>
                        <td className="py-3 px-4 text-gray-600 capitalize">{p.payment_method || '—'}</td>
                        <td className="py-3 px-4 font-semibold text-gray-800">
                          {fmt(Number(p.amount || p.total || 0))}
                        </td>
                        <td className="py-3 px-4">
                          <span className={`inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium ${ss.cls}`}>
                            {ss.icon} {p.status}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-gray-500">
                          {p.receipt_number || '—'}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>

              {/* Mobile cards */}
              <div className="space-y-3 sm:hidden">
                {filtered.map(p => {
                  const ss = statusStyle(p.status);
                  return (
                    <div key={p.id} className="border border-gray-200 rounded-lg p-4">
                      <div className="flex justify-between items-start">
                        <div>
                          <p className="font-medium text-gray-800">{p.payment_type || p.description || 'Payment'}</p>
                          <p className="text-xs text-gray-500 mt-0.5">
                            {p.payment_date || p.created_at?.split?.('T')?.[0] || '—'}
                            {p.payment_method ? ` · ${p.payment_method}` : ''}
                          </p>
                        </div>
                        <div className="text-right">
                          <p className="font-bold text-gray-800">{fmt(Number(p.amount || p.total || 0))}</p>
                          <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium mt-1 ${ss.cls}`}>
                            {ss.icon} {p.status}
                          </span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}