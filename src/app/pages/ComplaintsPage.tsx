import React, { useState, useEffect } from 'react';
import { Card } from '../components/Card';
import { Button } from '../components/Button';
import { MessageSquare, Send, AlertCircle, CheckCircle, Clock, Loader } from 'lucide-react';
import { ComplaintForm } from '../components/member/ComplaintForm';
import { db } from '../../../utils/firebase/config';
import { collection, query, where, getDocs, orderBy } from 'firebase/firestore';
import { useAuth } from '../contexts/AuthContext';

interface ComplaintsPageProps {
  onNavigate: (page: string) => void;
}

interface Complaint {
  id: string;
  subject: string;
  category: string;
  created_at: string;
  status: string;
  resolution_notes: string | null;
}

export function ComplaintsPage({ onNavigate }: ComplaintsPageProps) {
  const { member } = useAuth();
  const [complaints, setComplaints] = useState<Complaint[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchComplaints = async () => {
      if (!member?.mbr_code) { setLoading(false); return; }
      setLoading(true);
      try {
        const snap = await getDocs(
          query(
            collection(db, 'complaints'),
            where('mbr_code', '==', member.mbr_code),
          )
        );
        setComplaints(
          snap.docs
            .map(d => ({ id: d.id, ...d.data() } as Complaint))
            .sort((a, b) => (b.created_at || '').localeCompare(a.created_at || ''))
        );
      } catch (e) {
        console.error('Error fetching complaints:', e);
      } finally {
        setLoading(false);
      }
    };
    fetchComplaints();
  }, [member?.mbr_code]);

  const getStatusBadge = (status: string) => {
    const styles = {
      resolved: 'bg-green-100 text-green-800',
      'in-progress': 'bg-yellow-100 text-yellow-800',
      pending: 'bg-gray-100 text-gray-800',
    };
    const icons = {
      resolved: <CheckCircle className="w-3 h-3" />,
      'in-progress': <Clock className="w-3 h-3" />,
      pending: <AlertCircle className="w-3 h-3" />,
    };
    return (
      <span className={`inline-flex items-center space-x-1 px-3 py-1 rounded-full text-xs ${styles[status as keyof typeof styles]}`}>
        {icons[status as keyof typeof icons]}
        <span className="capitalize">{status.replace('-', ' ')}</span>
      </span>
    );
  };

  return (
    <div className="min-h-screen bg-[var(--color-background-alt)]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-8">
          <h1 className="mb-2">Complaints & Queries</h1>
          <p className="text-[var(--color-text-secondary)]">
            We're here to help. Submit your concerns and track their status.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* New Complaint Form */}
          <div className="lg:col-span-2">
            <ComplaintForm />
          </div>

          {/* Info Sidebar */}
          <div className="space-y-6">
            {/* Contact Info */}
            <Card>
              <h3 className="mb-4">Need Immediate Help?</h3>
              <div className="space-y-4 text-sm">
                <div>
                  <div className="text-[var(--color-text-secondary)] mb-1">Emergency Contact</div>
                  <a href="tel:+919876543210" className="text-[var(--color-primary)] hover:underline">
                    +91 98765 43210
                  </a>
                </div>
                <div>
                  <div className="text-[var(--color-text-secondary)] mb-1">Email Support</div>
                  <a href="mailto:support@sportsclub.com" className="text-[var(--color-primary)] hover:underline">
                    support@sportsclub.com
                  </a>
                </div>
                <div>
                  <div className="text-[var(--color-text-secondary)] mb-1">Office Hours</div>
                  <div>Mon - Sat: 10:00 AM - 6:00 PM</div>
                </div>
              </div>
            </Card>

            {/* Response Time */}
            <Card className="bg-blue-50 border-blue-200">
              <div className="flex items-start space-x-3">
                <Clock className="w-5 h-5 text-blue-600 mt-1" />
                <div>
                  <div className="mb-2">Average Response Time</div>
                  <div className="text-2xl text-blue-600 mb-1">24-48 hrs</div>
                  <p className="text-sm text-blue-700">
                    We aim to respond to all complaints within 2 business days
                  </p>
                </div>
              </div>
            </Card>
          </div>
        </div>

        {/* Previous Complaints */}
        <Card className="mt-8">
          <h3 className="mb-4">Your Previous Complaints</h3>
          <div className="space-y-4">
            {loading ? (
              <div className="flex justify-center">
                <Loader className="w-5 h-5 animate-spin" />
              </div>
            ) : (
              complaints.map((complaint) => (
                <div key={complaint.id} className="p-4 bg-[var(--color-background-alt)] rounded-lg">
                  <div className="flex flex-col md:flex-row md:items-start md:justify-between mb-3">
                    <div className="flex-1">
                      <div className="flex items-center space-x-3 mb-2">
                        <span className="font-mono text-sm text-[var(--color-text-secondary)]">
                          {complaint.id}
                        </span>
                        {getStatusBadge(complaint.status)}
                      </div>
                      <h4 className="text-base mb-1">{complaint.subject}</h4>
                      <div className="flex items-center space-x-4 text-sm text-[var(--color-text-secondary)]">
                        <span>{complaint.category}</span>
                        <span>•</span>
                        <span>{complaint.created_at}</span>
                      </div>
                    </div>
                  </div>
                  {complaint.resolution_notes && (
                    <div className="mt-3 p-3 bg-white rounded-lg border border-[var(--color-border)]">
                      <div className="text-sm text-[var(--color-text-secondary)] mb-1">
                        Response from Admin:
                      </div>
                      <div className="text-sm">{complaint.resolution_notes}</div>
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        </Card>
      </div>
    </div>
  );
}