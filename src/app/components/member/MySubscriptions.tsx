import React, { useState, useEffect } from 'react';
import { Card } from '../Card';
import { Button } from '../Button';
import { Calendar, DollarSign, Clock, Check, AlertCircle, Plus, Download, CreditCard } from 'lucide-react';

interface SubscriptionType {
  id: string;
  code: string;
  name: string;
  description: string;
  category: string;
  amount: number;
  tax: number;
  total: number;
  age_restriction?: string;
  billing_cycle: string;
}

interface ActiveSubscription {
  id: string;
  subscription_name: string;
  category: string;
  quarterly_amount: number;
  start_date: string;
  end_date: string;
  next_billing_date: string;
  status: string;
}

interface Payment {
  id: string;
  payment_date: string;
  total: number;
  payment_method: string;
  receipt_number: string;
  status: string;
}

export function MySubscriptions() {
  const [activeTab, setActiveTab] = useState<'active' | 'available' | 'history'>('active');
  const [showCheckout, setShowCheckout] = useState(false);
  const [selectedSubscription, setSelectedSubscription] = useState<SubscriptionType | null>(null);

  // Demo data - will be replaced with Supabase
  const availableSubscriptions: SubscriptionType[] = [
    {
      id: '1',
      code: 'GYM_ORD',
      name: 'GYMNASIUM SUBSCRIPTION - ORDINARY MEMBER',
      description: 'Full access to gymnasium facilities including cardio equipment, weights, and group classes',
      category: 'gymnasium',
      amount: 2550.00,
      tax: 459.00,
      total: 3009.00,
      billing_cycle: 'quarterly',
    },
    {
      id: '2',
      code: 'IDOD_GAMES',
      name: 'IDOD SUBSCRIPTION - GAMES MEMBER',
      description: 'Access to indoor games including table tennis, carrom, chess, and cards room',
      category: 'games',
      amount: 412.50,
      tax: 74.25,
      total: 486.75,
      billing_cycle: 'quarterly',
    },
    {
      id: '3',
      code: 'BILL_ORD_18',
      name: 'Billiards Subscription Above 18 - Ordinary Member',
      description: 'Access to billiards tables and lounge area',
      category: 'billiards',
      amount: 1650.00,
      tax: 297.00,
      total: 1947.00,
      age_restriction: 'Above 18',
      billing_cycle: 'quarterly',
    },
  ];

  const activeSubscriptions: ActiveSubscription[] = [
    {
      id: '1',
      subscription_name: 'GYMNASIUM SUBSCRIPTION - ORDINARY MEMBER',
      category: 'gymnasium',
      quarterly_amount: 3009.00,
      start_date: '2026-01-03',
      end_date: '2026-04-03',
      next_billing_date: '2026-04-03',
      status: 'active',
    },
  ];

  const paymentHistory: Payment[] = [
    {
      id: '1',
      payment_date: '2026-01-03T10:30:00',
      total: 3009.00,
      payment_method: 'upi',
      receipt_number: 'RCP-2026-001',
      status: 'completed',
    },
  ];

  const getDaysUntilExpiry = (endDate: string) => {
    const end = new Date(endDate);
    const today = new Date();
    const diff = Math.ceil((end.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
    return diff;
  };

  const getCategoryColor = (category: string) => {
    const colors: Record<string, string> = {
      gymnasium: 'bg-blue-100 text-blue-800',
      games: 'bg-green-100 text-green-800',
      billiards: 'bg-purple-100 text-purple-800',
      locker: 'bg-orange-100 text-orange-800',
    };
    return colors[category] || 'bg-gray-100 text-gray-800';
  };

  const handleSubscribe = (subscription: SubscriptionType) => {
    setSelectedSubscription(subscription);
    setShowCheckout(true);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h2 className="mb-2">My Subscriptions</h2>
        <p className="text-[var(--color-text-secondary)]">
          Manage your club subscriptions, view payment history, and subscribe to new facilities
        </p>
      </div>

      {/* Tabs */}
      <div className="border-b border-[var(--color-border)]">
        <div className="flex space-x-8">
          <button
            onClick={() => setActiveTab('active')}
            className={`pb-4 px-1 border-b-2 transition-colors ${
              activeTab === 'active'
                ? 'border-[var(--color-primary)] text-[var(--color-primary)]'
                : 'border-transparent text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]'
            }`}
          >
            <div className="flex items-center space-x-2">
              <Check className="w-5 h-5" />
              <span className="font-medium">Active Subscriptions</span>
            </div>
          </button>
          <button
            onClick={() => setActiveTab('available')}
            className={`pb-4 px-1 border-b-2 transition-colors ${
              activeTab === 'available'
                ? 'border-[var(--color-primary)] text-[var(--color-primary)]'
                : 'border-transparent text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]'
            }`}
          >
            <div className="flex items-center space-x-2">
              <Plus className="w-5 h-5" />
              <span className="font-medium">Available Subscriptions</span>
            </div>
          </button>
          <button
            onClick={() => setActiveTab('history')}
            className={`pb-4 px-1 border-b-2 transition-colors ${
              activeTab === 'history'
                ? 'border-[var(--color-primary)] text-[var(--color-primary)]'
                : 'border-transparent text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]'
            }`}
          >
            <div className="flex items-center space-x-2">
              <Clock className="w-5 h-5" />
              <span className="font-medium">Payment History</span>
            </div>
          </button>
        </div>
      </div>

      {/* Active Subscriptions Tab */}
      {activeTab === 'active' && (
        <div className="space-y-4">
          {activeSubscriptions.length > 0 ? (
            activeSubscriptions.map((sub) => {
              const daysLeft = getDaysUntilExpiry(sub.end_date);
              const isExpiringSoon = daysLeft <= 30;

              return (
                <Card key={sub.id}>
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <div className="flex items-center space-x-3 mb-3">
                        <h4>{sub.subscription_name}</h4>
                        <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium capitalize ${getCategoryColor(sub.category)}`}>
                          {sub.category}
                        </span>
                        {sub.status === 'active' && (
                          <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium bg-green-100 text-green-800">
                            <Check className="w-3 h-3 mr-1" />
                            Active
                          </span>
                        )}
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
                        <div className="flex items-center space-x-3">
                          <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center">
                            <DollarSign className="w-5 h-5 text-blue-600" />
                          </div>
                          <div>
                            <p className="text-sm text-[var(--color-text-secondary)]">Quarterly Amount</p>
                            <p className="font-semibold">₹{sub.quarterly_amount.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</p>
                          </div>
                        </div>

                        <div className="flex items-center space-x-3">
                          <div className="w-10 h-10 bg-green-100 rounded-lg flex items-center justify-center">
                            <Calendar className="w-5 h-5 text-green-600" />
                          </div>
                          <div>
                            <p className="text-sm text-[var(--color-text-secondary)]">Valid Until</p>
                            <p className="font-semibold">{new Date(sub.end_date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}</p>
                          </div>
                        </div>

                        <div className="flex items-center space-x-3">
                          <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${isExpiringSoon ? 'bg-orange-100' : 'bg-purple-100'}`}>
                            <Clock className={`w-5 h-5 ${isExpiringSoon ? 'text-orange-600' : 'text-purple-600'}`} />
                          </div>
                          <div>
                            <p className="text-sm text-[var(--color-text-secondary)]">Days Remaining</p>
                            <p className={`font-semibold ${isExpiringSoon ? 'text-orange-600' : ''}`}>
                              {daysLeft} days
                            </p>
                          </div>
                        </div>
                      </div>

                      {isExpiringSoon && (
                        <div className="bg-orange-50 border border-orange-200 rounded-lg p-3 mb-4">
                          <div className="flex items-start space-x-2">
                            <AlertCircle className="w-5 h-5 text-orange-600 flex-shrink-0 mt-0.5" />
                            <div className="flex-1">
                              <p className="text-sm font-medium text-orange-800">Subscription Expiring Soon</p>
                              <p className="text-sm text-orange-700 mt-1">
                                Your subscription will expire on {new Date(sub.end_date).toLocaleDateString('en-IN')}. Renew now to continue enjoying uninterrupted access.
                              </p>
                            </div>
                          </div>
                        </div>
                      )}
                    </div>

                    <div className="flex flex-col space-y-2 ml-4">
                      <Button variant={isExpiringSoon ? 'primary' : 'outline'}>
                        <CreditCard className="w-4 h-4 mr-2" />
                        Renew Now
                      </Button>
                      <Button variant="outline">
                        <Download className="w-4 h-4 mr-2" />
                        Receipt
                      </Button>
                    </div>
                  </div>
                </Card>
              );
            })
          ) : (
            <Card>
              <div className="text-center py-12">
                <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
                  <Check className="w-8 h-8 text-gray-400" />
                </div>
                <h4 className="mb-2">No Active Subscriptions</h4>
                <p className="text-[var(--color-text-secondary)] mb-4">
                  You don't have any active subscriptions yet. Browse available subscriptions to get started.
                </p>
                <Button onClick={() => setActiveTab('available')}>
                  <Plus className="w-5 h-5 mr-2" />
                  Browse Subscriptions
                </Button>
              </div>
            </Card>
          )}
        </div>
      )}

      {/* Available Subscriptions Tab */}
      {activeTab === 'available' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {availableSubscriptions.map((sub) => (
            <Card key={sub.id} className="hover:shadow-lg transition-shadow">
              <div className="flex items-start justify-between mb-4">
                <div className="flex-1">
                  <div className="flex items-center space-x-3 mb-2">
                    <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium capitalize ${getCategoryColor(sub.category)}`}>
                      {sub.category}
                    </span>
                    {sub.age_restriction && (
                      <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium bg-orange-100 text-orange-800">
                        {sub.age_restriction}
                      </span>
                    )}
                  </div>
                  <h4 className="mb-2">{sub.name}</h4>
                  <p className="text-sm text-[var(--color-text-secondary)] mb-4">
                    {sub.description}
                  </p>
                </div>
              </div>

              <div className="border-t border-[var(--color-border)] pt-4">
                <div className="grid grid-cols-3 gap-4 mb-4">
                  <div>
                    <p className="text-xs text-[var(--color-text-secondary)] mb-1">Base Amount</p>
                    <p className="font-semibold">₹{sub.amount.toLocaleString('en-IN')}</p>
                  </div>
                  <div>
                    <p className="text-xs text-[var(--color-text-secondary)] mb-1">Tax (18%)</p>
                    <p className="font-semibold">₹{sub.tax.toLocaleString('en-IN')}</p>
                  </div>
                  <div>
                    <p className="text-xs text-[var(--color-text-secondary)] mb-1">Total</p>
                    <p className="text-xl font-bold text-[var(--color-primary)]">₹{sub.total.toLocaleString('en-IN')}</p>
                  </div>
                </div>

                <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 mb-4">
                  <p className="text-sm text-blue-800">
                    <span className="font-medium">Billing Cycle:</span> Quarterly (every 3 months)
                  </p>
                </div>

                <Button className="w-full" onClick={() => handleSubscribe(sub)}>
                  <Plus className="w-5 h-5 mr-2" />
                  Subscribe Now
                </Button>
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* Payment History Tab */}
      {activeTab === 'history' && (
        <Card>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-[var(--color-border)]">
                  <th className="text-left py-3 px-4 text-sm font-semibold text-[var(--color-text-secondary)]">Date</th>
                  <th className="text-left py-3 px-4 text-sm font-semibold text-[var(--color-text-secondary)]">Receipt No.</th>
                  <th className="text-left py-3 px-4 text-sm font-semibold text-[var(--color-text-secondary)]">Payment Method</th>
                  <th className="text-right py-3 px-4 text-sm font-semibold text-[var(--color-text-secondary)]">Amount</th>
                  <th className="text-left py-3 px-4 text-sm font-semibold text-[var(--color-text-secondary)]">Status</th>
                  <th className="text-right py-3 px-4 text-sm font-semibold text-[var(--color-text-secondary)]">Actions</th>
                </tr>
              </thead>
              <tbody>
                {paymentHistory.map((payment) => (
                  <tr key={payment.id} className="border-b border-[var(--color-border)] hover:bg-[var(--color-background-alt)] transition-colors">
                    <td className="py-4 px-4">
                      <p className="text-sm">
                        {new Date(payment.payment_date).toLocaleDateString('en-IN', {
                          day: 'numeric',
                          month: 'short',
                          year: 'numeric',
                        })}
                      </p>
                      <p className="text-xs text-[var(--color-text-secondary)]">
                        {new Date(payment.payment_date).toLocaleTimeString('en-IN', {
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </p>
                    </td>
                    <td className="py-4 px-4">
                      <p className="font-medium text-sm">{payment.receipt_number}</p>
                    </td>
                    <td className="py-4 px-4">
                      <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium bg-purple-100 text-purple-800 uppercase">
                        {payment.payment_method}
                      </span>
                    </td>
                    <td className="py-4 px-4 text-right">
                      <p className="font-semibold">₹{payment.total.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</p>
                    </td>
                    <td className="py-4 px-4">
                      <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium bg-green-100 text-green-800">
                        <Check className="w-3 h-3 mr-1" />
                        {payment.status}
                      </span>
                    </td>
                    <td className="py-4 px-4 text-right">
                      <Button variant="outline" size="sm">
                        <Download className="w-4 h-4 mr-2" />
                        Download
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {/* Checkout Modal */}
      {showCheckout && selectedSubscription && (
        <SubscriptionCheckout
          subscription={selectedSubscription}
          onClose={() => {
            setShowCheckout(false);
            setSelectedSubscription(null);
          }}
        />
      )}
    </div>
  );
}

// Subscription Checkout Component
interface SubscriptionCheckoutProps {
  subscription: SubscriptionType;
  onClose: () => void;
}

function SubscriptionCheckout({ subscription, onClose }: SubscriptionCheckoutProps) {
  const [startDate, setStartDate] = useState(new Date().toISOString().split('T')[0]);
  const [agreeToTerms, setAgreeToTerms] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);

  const calculateEndDate = (start: string) => {
    const date = new Date(start);
    date.setMonth(date.getMonth() + 3);
    return date.toISOString().split('T')[0];
  };

  const handlePayment = async () => {
    setIsProcessing(true);
    
    // Razorpay integration will go here
    console.log('Processing payment for:', subscription);
    
    // Simulate payment
    setTimeout(() => {
      alert('Payment successful! Receipt will be emailed to you.');
      setIsProcessing(false);
      onClose();
    }, 2000);
  };

  const endDate = calculateEndDate(startDate);

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
        <div className="p-6 border-b border-[var(--color-border)]">
          <h3>Subscribe to {subscription.name}</h3>
        </div>

        <div className="p-6 space-y-6">
          {/* Subscription Details */}
          <div className="bg-blue-50 border border-blue-200 rounded-xl p-4">
            <h5 className="mb-3">Subscription Details</h5>
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div>
                <p className="text-[var(--color-text-secondary)]">Category</p>
                <p className="font-medium capitalize">{subscription.category}</p>
              </div>
              <div>
                <p className="text-[var(--color-text-secondary)]">Billing Cycle</p>
                <p className="font-medium capitalize">{subscription.billing_cycle}</p>
              </div>
            </div>
          </div>

          {/* Date Selection */}
          <div>
            <label className="block text-sm font-medium mb-2">
              Start Date
            </label>
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              min={new Date().toISOString().split('T')[0]}
              className="w-full px-4 py-3 border-2 border-[var(--color-border)] rounded-xl focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)] focus:border-transparent"
            />
            <p className="text-sm text-[var(--color-text-secondary)] mt-2">
              Subscription will be valid until {new Date(endDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })}
            </p>
          </div>

          {/* Price Breakdown */}
          <div className="border-2 border-[var(--color-border)] rounded-xl p-4">
            <h5 className="mb-3">Price Breakdown</h5>
            <div className="space-y-2">
              <div className="flex justify-between text-sm">
                <span className="text-[var(--color-text-secondary)]">Base Amount</span>
                <span className="font-medium">₹{subscription.amount.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-[var(--color-text-secondary)]">GST (18%)</span>
                <span className="font-medium">₹{subscription.tax.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</span>
              </div>
              <div className="border-t border-[var(--color-border)] pt-2 mt-2">
                <div className="flex justify-between">
                  <span className="font-semibold">Total Amount</span>
                  <span className="text-2xl font-bold text-[var(--color-primary)]">₹{subscription.total.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</span>
                </div>
              </div>
            </div>
          </div>

          {/* Terms & Conditions */}
          <div className="flex items-start space-x-3">
            <input
              type="checkbox"
              id="terms"
              checked={agreeToTerms}
              onChange={(e) => setAgreeToTerms(e.target.checked)}
              className="w-5 h-5 mt-0.5 border-2 border-[var(--color-border)] rounded focus:ring-2 focus:ring-[var(--color-primary)]"
            />
            <label htmlFor="terms" className="text-sm text-[var(--color-text-secondary)]">
              I agree to the subscription terms and conditions. The subscription will auto-renew quarterly unless cancelled.
            </label>
          </div>

          {/* Action Buttons */}
          <div className="flex items-center justify-end space-x-3 pt-4 border-t border-[var(--color-border)]">
            <Button variant="outline" onClick={onClose} disabled={isProcessing}>
              Cancel
            </Button>
            <Button 
              onClick={handlePayment} 
              disabled={!agreeToTerms || isProcessing}
              className="min-w-[200px]"
            >
              {isProcessing ? (
                <>Processing...</>
              ) : (
                <>
                  <CreditCard className="w-5 h-5 mr-2" />
                  Pay ₹{subscription.total.toLocaleString('en-IN')}
                </>
              )}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
