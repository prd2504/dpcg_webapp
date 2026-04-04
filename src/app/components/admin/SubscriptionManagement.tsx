import React, { useState } from 'react';
import { Card } from '../Card';
import { Button } from '../Button';
import { Search, Plus, X, Check, DollarSign, Calendar, Users, Filter, Download } from 'lucide-react';

interface SubscriptionType {
  id: string;
  code: string;
  name: string;
  category: string;
  amount: number;
  tax: number;
  total: number;
  age_restriction?: string;
}

interface MemberSubscription {
  id: string;
  mbr_code: string;
  member_name: string;
  subscription_name: string;
  category: string;
  quarterly_amount: number;
  start_date: string;
  end_date: string;
  next_billing_date: string;
  status: string;
}

export function SubscriptionManagement() {
  const [activeTab, setActiveTab] = useState<'subscriptions' | 'pricing'>('subscriptions');
  const [showAddModal, setShowAddModal] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterCategory, setFilterCategory] = useState<string>('all');

  // Demo data - will be replaced with real Supabase data
  const subscriptionTypes: SubscriptionType[] = [
    {
      id: '1',
      code: 'IDOD_ORD_18',
      name: 'IDOD SUBSCRIPTION ABOVE 18 - ORDINARY MEMBER',
      category: 'games',
      amount: 825.00,
      tax: 148.50,
      total: 973.50,
      age_restriction: 'Above 18',
    },
    {
      id: '2',
      code: 'GYM_ORD',
      name: 'GYMNASIUM SUBSCRIPTION - ORDINARY MEMBER',
      category: 'gymnasium',
      amount: 2550.00,
      tax: 459.00,
      total: 3009.00,
    },
    {
      id: '3',
      code: 'GYM_GAMES',
      name: 'Gymnasium Subscription - Games Member',
      category: 'gymnasium',
      amount: 1275.00,
      tax: 229.50,
      total: 1504.50,
    },
  ];

  const memberSubscriptions: MemberSubscription[] = [
    {
      id: '1',
      mbr_code: 'O001',
      member_name: 'Rajan Shah',
      subscription_name: 'GYMNASIUM SUBSCRIPTION - ORDINARY MEMBER',
      category: 'gymnasium',
      quarterly_amount: 3009.00,
      start_date: '2025-01-01',
      end_date: '2025-03-31',
      next_billing_date: '2025-04-01',
      status: 'active',
    },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="mb-2">Subscription Management</h2>
          <p className="text-[var(--color-text-secondary)]">
            Manage member subscriptions and quarterly billing
          </p>
        </div>
        <Button onClick={() => setShowAddModal(true)}>
          <Plus className="w-5 h-5 mr-2" />
          Add Subscription to Member
        </Button>
      </div>

      {/* Tabs */}
      <div className="border-b border-[var(--color-border)]">
        <div className="flex space-x-8">
          <button
            onClick={() => setActiveTab('subscriptions')}
            className={`pb-4 px-1 border-b-2 transition-colors ${
              activeTab === 'subscriptions'
                ? 'border-[var(--color-primary)] text-[var(--color-primary)]'
                : 'border-transparent text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]'
            }`}
          >
            <div className="flex items-center space-x-2">
              <Users className="w-5 h-5" />
              <span className="font-medium">Active Subscriptions</span>
            </div>
          </button>
          <button
            onClick={() => setActiveTab('pricing')}
            className={`pb-4 px-1 border-b-2 transition-colors ${
              activeTab === 'pricing'
                ? 'border-[var(--color-primary)] text-[var(--color-primary)]'
                : 'border-transparent text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]'
            }`}
          >
            <div className="flex items-center space-x-2">
              <DollarSign className="w-5 h-5" />
              <span className="font-medium">Pricing & Types</span>
            </div>
          </button>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <Card>
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-[var(--color-text-secondary)] mb-1">Active Subscriptions</p>
              <h3>248</h3>
            </div>
            <div className="w-12 h-12 bg-blue-100 rounded-xl flex items-center justify-center">
              <Users className="w-6 h-6 text-blue-600" />
            </div>
          </div>
        </Card>

        <Card>
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-[var(--color-text-secondary)] mb-1">Quarterly Revenue</p>
              <h3>₹4.2L</h3>
            </div>
            <div className="w-12 h-12 bg-green-100 rounded-xl flex items-center justify-center">
              <DollarSign className="w-6 h-6 text-green-600" />
            </div>
          </div>
        </Card>

        <Card>
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-[var(--color-text-secondary)] mb-1">Expiring Soon</p>
              <h3>42</h3>
            </div>
            <div className="w-12 h-12 bg-orange-100 rounded-xl flex items-center justify-center">
              <Calendar className="w-6 h-6 text-orange-600" />
            </div>
          </div>
        </Card>

        <Card>
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-[var(--color-text-secondary)] mb-1">Subscription Types</p>
              <h3>10</h3>
            </div>
            <div className="w-12 h-12 bg-purple-100 rounded-xl flex items-center justify-center">
              <Filter className="w-6 h-6 text-purple-600" />
            </div>
          </div>
        </Card>
      </div>

      {/* Active Subscriptions Tab */}
      {activeTab === 'subscriptions' && (
        <Card>
          {/* Search and Filters */}
          <div className="flex flex-col md:flex-row gap-4 mb-6">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-[var(--color-text-secondary)]" />
              <input
                type="text"
                placeholder="Search by member name or code..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 border-2 border-[var(--color-border)] rounded-xl focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)] focus:border-transparent"
              />
            </div>
            <select
              value={filterCategory}
              onChange={(e) => setFilterCategory(e.target.value)}
              className="px-4 py-2.5 border-2 border-[var(--color-border)] rounded-xl focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)] focus:border-transparent"
            >
              <option value="all">All Categories</option>
              <option value="games">Games</option>
              <option value="gymnasium">Gymnasium</option>
              <option value="billiards">Billiards</option>
              <option value="locker">Locker</option>
            </select>
            <Button variant="outline">
              <Download className="w-5 h-5 mr-2" />
              Export
            </Button>
          </div>

          {/* Subscriptions Table */}
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-[var(--color-border)]">
                  <th className="text-left py-3 px-4 text-sm font-semibold text-[var(--color-text-secondary)]">Member</th>
                  <th className="text-left py-3 px-4 text-sm font-semibold text-[var(--color-text-secondary)]">Subscription</th>
                  <th className="text-left py-3 px-4 text-sm font-semibold text-[var(--color-text-secondary)]">Category</th>
                  <th className="text-right py-3 px-4 text-sm font-semibold text-[var(--color-text-secondary)]">Amount</th>
                  <th className="text-left py-3 px-4 text-sm font-semibold text-[var(--color-text-secondary)]">Period</th>
                  <th className="text-left py-3 px-4 text-sm font-semibold text-[var(--color-text-secondary)]">Next Billing</th>
                  <th className="text-left py-3 px-4 text-sm font-semibold text-[var(--color-text-secondary)]">Status</th>
                  <th className="text-right py-3 px-4 text-sm font-semibold text-[var(--color-text-secondary)]">Actions</th>
                </tr>
              </thead>
              <tbody>
                {memberSubscriptions.map((sub) => (
                  <tr key={sub.id} className="border-b border-[var(--color-border)] hover:bg-[var(--color-background-alt)] transition-colors">
                    <td className="py-4 px-4">
                      <div>
                        <p className="font-medium">{sub.member_name}</p>
                        <p className="text-sm text-[var(--color-text-secondary)]">{sub.mbr_code}</p>
                      </div>
                    </td>
                    <td className="py-4 px-4">
                      <p className="text-sm">{sub.subscription_name}</p>
                    </td>
                    <td className="py-4 px-4">
                      <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium bg-blue-100 text-blue-800 capitalize">
                        {sub.category}
                      </span>
                    </td>
                    <td className="py-4 px-4 text-right">
                      <p className="font-semibold">₹{sub.quarterly_amount.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</p>
                      <p className="text-xs text-[var(--color-text-secondary)]">per quarter</p>
                    </td>
                    <td className="py-4 px-4">
                      <p className="text-sm">{new Date(sub.start_date).toLocaleDateString('en-IN')}</p>
                      <p className="text-xs text-[var(--color-text-secondary)]">to {new Date(sub.end_date).toLocaleDateString('en-IN')}</p>
                    </td>
                    <td className="py-4 px-4">
                      <p className="text-sm">{new Date(sub.next_billing_date).toLocaleDateString('en-IN')}</p>
                    </td>
                    <td className="py-4 px-4">
                      <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium bg-green-100 text-green-800">
                        <Check className="w-3 h-3 mr-1" />
                        {sub.status}
                      </span>
                    </td>
                    <td className="py-4 px-4 text-right">
                      <div className="flex items-center justify-end space-x-2">
                        <button className="text-[var(--color-primary)] hover:text-blue-700 text-sm font-medium">
                          Record Payment
                        </button>
                        <button className="text-red-600 hover:text-red-700">
                          <X className="w-5 h-5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {memberSubscriptions.length === 0 && (
            <div className="text-center py-12">
              <Users className="w-16 h-16 text-[var(--color-text-secondary)] mx-auto mb-4 opacity-50" />
              <h4 className="mb-2">No Active Subscriptions</h4>
              <p className="text-[var(--color-text-secondary)] mb-4">
                Add subscriptions to members to get started
              </p>
              <Button onClick={() => setShowAddModal(true)}>
                <Plus className="w-5 h-5 mr-2" />
                Add First Subscription
              </Button>
            </div>
          )}
        </Card>
      )}

      {/* Pricing & Types Tab */}
      {activeTab === 'pricing' && (
        <Card>
          <div className="mb-6">
            <h4 className="mb-2">Subscription Types & Quarterly Pricing</h4>
            <p className="text-[var(--color-text-secondary)]">
              All subscriptions are billed quarterly (every 3 months)
            </p>
          </div>

          <div className="grid grid-cols-1 gap-4">
            {subscriptionTypes.map((type) => (
              <div
                key={type.id}
                className="border-2 border-[var(--color-border)] rounded-xl p-6 hover:border-[var(--color-primary)] transition-colors"
              >
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center space-x-3 mb-2">
                      <h5>{type.name}</h5>
                      <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium bg-blue-100 text-blue-800 capitalize">
                        {type.category}
                      </span>
                      {type.age_restriction && (
                        <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium bg-orange-100 text-orange-800">
                          {type.age_restriction}
                        </span>
                      )}
                    </div>
                    <p className="text-sm text-[var(--color-text-secondary)] mb-4">Code: {type.code}</p>
                    
                    <div className="grid grid-cols-3 gap-6">
                      <div>
                        <p className="text-xs text-[var(--color-text-secondary)] mb-1">Base Amount</p>
                        <p className="text-lg font-semibold">₹{type.amount.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</p>
                      </div>
                      <div>
                        <p className="text-xs text-[var(--color-text-secondary)] mb-1">Tax (18% GST)</p>
                        <p className="text-lg font-semibold">₹{type.tax.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</p>
                      </div>
                      <div>
                        <p className="text-xs text-[var(--color-text-secondary)] mb-1">Total (Quarterly)</p>
                        <p className="text-xl font-bold text-[var(--color-primary)]">₹{type.total.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </Card>
      )}

      {/* Add Subscription Modal */}
      {showAddModal && (
        <AddSubscriptionModal
          onClose={() => setShowAddModal(false)}
          subscriptionTypes={subscriptionTypes}
        />
      )}
    </div>
  );
}

// Add Subscription Modal Component
interface AddSubscriptionModalProps {
  onClose: () => void;
  subscriptionTypes: SubscriptionType[];
}

function AddSubscriptionModal({ onClose, subscriptionTypes }: AddSubscriptionModalProps) {
  const [formData, setFormData] = useState({
    memberCode: '',
    subscriptionType: '',
    startDate: new Date().toISOString().split('T')[0],
    paymentMethod: 'CR',
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    // Will connect to Supabase to add subscription
    console.log('Add subscription:', formData);
    onClose();
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
        <div className="p-6 border-b border-[var(--color-border)]">
          <div className="flex items-center justify-between">
            <h3>Add Subscription to Member</h3>
            <button onClick={onClose} className="text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]">
              <X className="w-6 h-6" />
            </button>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-6">
          {/* Member Code */}
          <div>
            <label className="block text-sm font-medium mb-2">
              Member Code *
            </label>
            <input
              type="text"
              placeholder="e.g., O001, L001, etc."
              value={formData.memberCode}
              onChange={(e) => setFormData({ ...formData, memberCode: e.target.value })}
              className="w-full px-4 py-3 border-2 border-[var(--color-border)] rounded-xl focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)] focus:border-transparent"
              required
            />
            <p className="text-xs text-[var(--color-text-secondary)] mt-1">
              Enter the member code (will auto-populate member details)
            </p>
          </div>

          {/* Subscription Type */}
          <div>
            <label className="block text-sm font-medium mb-2">
              Subscription Type *
            </label>
            <select
              value={formData.subscriptionType}
              onChange={(e) => setFormData({ ...formData, subscriptionType: e.target.value })}
              className="w-full px-4 py-3 border-2 border-[var(--color-border)] rounded-xl focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)] focus:border-transparent"
              required
            >
              <option value="">Select subscription type...</option>
              {subscriptionTypes.map((type) => (
                <option key={type.id} value={type.id}>
                  {type.name} - ₹{type.total.toLocaleString('en-IN')}
                </option>
              ))}
            </select>
          </div>

          {/* Start Date */}
          <div>
            <label className="block text-sm font-medium mb-2">
              Start Date *
            </label>
            <input
              type="date"
              value={formData.startDate}
              onChange={(e) => setFormData({ ...formData, startDate: e.target.value })}
              className="w-full px-4 py-3 border-2 border-[var(--color-border)] rounded-xl focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)] focus:border-transparent"
              required
            />
            <p className="text-xs text-[var(--color-text-secondary)] mt-1">
              Subscription will be valid for 3 months (one quarter)
            </p>
          </div>

          {/* Payment Method */}
          <div>
            <label className="block text-sm font-medium mb-2">
              Payment Method *
            </label>
            <select
              value={formData.paymentMethod}
              onChange={(e) => setFormData({ ...formData, paymentMethod: e.target.value })}
              className="w-full px-4 py-3 border-2 border-[var(--color-border)] rounded-xl focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)] focus:border-transparent"
              required
            >
              <option value="CR">CR - Credit/Account</option>
              <option value="CS">CS - Cash</option>
              <option value="CD">CD - Debit Card</option>
              <option value="CT">CT - Credit Card</option>
              <option value="CL">CL - Cashless Card</option>
              <option value="UP">UP - UPI</option>
              <option value="RC">RC - Room Credit</option>
            </select>
          </div>

          {/* Action Buttons */}
          <div className="flex items-center justify-end space-x-3 pt-4 border-t border-[var(--color-border)]">
            <Button type="button" variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit">
              <Check className="w-5 h-5 mr-2" />
              Add Subscription
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
