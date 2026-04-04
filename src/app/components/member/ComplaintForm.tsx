import React, { useState } from 'react';
import { Card } from '../Card';
import { Button } from '../Button';
import { MessageSquare, Send, AlertCircle, CheckCircle } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { db } from '../../../../utils/firebase/config';
import { collection, addDoc } from 'firebase/firestore';

export function ComplaintForm() {
  const { member } = useAuth();
  const [subject, setSubject] = useState('');
  const [category, setCategory] = useState('general');
  const [description, setDescription] = useState('');
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState('');

  const categories = [
    { value: 'general', label: 'General Query' },
    { value: 'facility', label: 'Facility Issue' },
    { value: 'billing', label: 'Billing/Payment' },
    { value: 'membership', label: 'Membership' },
    { value: 'booking', label: 'Booking Issue' },
    { value: 'maintenance', label: 'Maintenance Request' },
    { value: 'other', label: 'Other' },
  ];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      await addDoc(collection(db, 'complaints'), {
        mbr_code:     member?.mbr_code || '',
        member_name:  `${member?.mbr_firstname || ''} ${member?.mbr_lastname || ''}`.trim(),
        member_email: member?.mbr_email || '',
        member_phone: member?.mbr_mobile || '',
        subject,
        category,
        description,
        status:       'open',
        priority:     'medium',
        created_at:   new Date().toISOString(),
        updated_at:   new Date().toISOString(),
      });

      setSubject('');
      setCategory('general');
      setDescription('');
      setSuccess(true);
      setTimeout(() => setSuccess(false), 6000);
    } catch (err: any) {
      console.error('Error submitting complaint:', err);
      setError(err.message || 'Failed to submit. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  if (success) {
    return (
      <Card className="bg-gradient-to-br from-green-50 to-emerald-50 border-2 border-green-200">
        <div className="text-center py-8">
          <CheckCircle className="w-16 h-16 text-green-600 mx-auto mb-4" />
          <h3 className="mb-2 text-green-900">Complaint Submitted Successfully!</h3>
          <p className="text-green-700 mb-4">
            Your complaint has been received and a confirmation email has been sent to{' '}
            <strong>{member?.mbr_email}</strong>
          </p>
          <p className="text-sm text-green-600 mb-6">
            We'll review your complaint and respond within 24-48 hours.
          </p>
          <Button onClick={() => setSuccess(false)} variant="outline">
            Submit Another Complaint
          </Button>
        </div>
      </Card>
    );
  }

  return (
    <Card>
      <div className="flex items-center space-x-3 mb-6">
        <div className="w-12 h-12 bg-gradient-to-br from-[var(--color-primary)] to-[var(--color-accent)] rounded-lg flex items-center justify-center text-white">
          <MessageSquare className="w-6 h-6" />
        </div>
        <div>
          <h3>Submit a Complaint or Query</h3>
          <p className="text-sm text-[var(--color-text-secondary)]">
            We'll send a confirmation email to {member?.mbr_email}
          </p>
        </div>
      </div>

      {error && (
        <div className="mb-4 p-4 bg-red-50 border border-red-200 rounded-lg flex items-start space-x-3">
          <AlertCircle className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5" />
          <div className="flex-1">
            <p className="text-red-800 text-sm">{error}</p>
          </div>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Subject */}
        <div>
          <label htmlFor="subject" className="block text-sm font-medium mb-2">
            Subject <span className="text-red-500">*</span>
          </label>
          <input
            id="subject"
            type="text"
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            className="w-full px-4 py-3 border-2 border-[var(--color-border)] rounded-lg focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)] focus:border-transparent transition-all duration-300"
            placeholder="Brief description of your complaint"
            required
            maxLength={200}
          />
          <p className="text-xs text-[var(--color-text-secondary)] mt-1">
            {subject.length}/200 characters
          </p>
        </div>

        {/* Category */}
        <div>
          <label htmlFor="category" className="block text-sm font-medium mb-2">
            Category <span className="text-red-500">*</span>
          </label>
          <select
            id="category"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="w-full px-4 py-3 border-2 border-[var(--color-border)] rounded-lg focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)] focus:border-transparent transition-all duration-300"
            required
          >
            {categories.map((cat) => (
              <option key={cat.value} value={cat.value}>
                {cat.label}
              </option>
            ))}
          </select>
        </div>

        {/* Description */}
        <div>
          <label htmlFor="description" className="block text-sm font-medium mb-2">
            Description <span className="text-red-500">*</span>
          </label>
          <textarea
            id="description"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            rows={6}
            className="w-full px-4 py-3 border-2 border-[var(--color-border)] rounded-lg focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)] focus:border-transparent transition-all duration-300 resize-none"
            placeholder="Please provide detailed information about your complaint or query..."
            required
            maxLength={1000}
          />
          <p className="text-xs text-[var(--color-text-secondary)] mt-1">
            {description.length}/1000 characters
          </p>
        </div>

        {/* Submit Button */}
        <div className="flex items-center justify-between pt-4 border-t border-[var(--color-border)]">
          <p className="text-sm text-[var(--color-text-secondary)]">
            <AlertCircle className="w-4 h-4 inline mr-1" />
            You'll receive an email confirmation
          </p>
          <Button type="submit" disabled={loading} className="min-w-[150px]">
            {loading ? (
              <>
                <span className="animate-spin mr-2">⏳</span>
                Submitting...
              </>
            ) : (
              <>
                <Send className="w-4 h-4 mr-2" />
                Submit
              </>
            )}
          </Button>
        </div>
      </form>
    </Card>
  );
}