import React from 'react';
import { Card } from '../Card';
import { User, Mail, Phone, MapPin, Calendar, Shield, Tag, Clock } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';

export function ProfileCard() {
  const { member } = useAuth();

  if (!member) {
    return null;
  }

  const fullName = member.mbr_full_name ||
    [member.mbr_firstname, member.mbr_midname, member.mbr_lastname].filter(Boolean).join(' ');

  const categoryDisplay = (member.mbr_category || 'Member')
    .replace(' MEMBERS', ' Member');

  const profileItems = [
    {
      icon: <User className="w-5 h-5" />,
      label: 'Member Code',
      value: member.mbr_code,
    },
    {
      icon: <Mail className="w-5 h-5" />,
      label: 'Email',
      value: member.mbr_email?.endsWith('@members.dpcg.club')
        ? '(Club email — no personal email on file)'
        : member.mbr_email,
      dim: member.mbr_email?.endsWith('@members.dpcg.club'),
    },
    {
      icon: <Phone className="w-5 h-5" />,
      label: 'Mobile',
      value: member.mbr_mobile || '—',
    },
    {
      icon: <Tag className="w-5 h-5" />,
      label: 'Category',
      value: categoryDisplay,
    },
    {
      icon: <Calendar className="w-5 h-5" />,
      label: 'Member Since',
      value: member.joining_date || '—',
    },
    {
      icon: <Clock className="w-5 h-5" />,
      label: 'Valid Until',
      value: member.valid_until || '—',
    },
    {
      icon: <Shield className="w-5 h-5" />,
      label: 'Account Status',
      value: (member.account_status === 'active' || member.account_status === 'Active')
        ? 'Active' : (member.account_status || 'Active'),
    },
    ...(member.address ? [{
      icon: <MapPin className="w-5 h-5" />,
      label: 'Address',
      value: member.address,
    }] : []),
  ];

  return (
    <Card className="bg-gradient-to-br from-blue-50 to-purple-50 border-2 border-blue-100">
      {/* Header with Avatar and Name */}
      <div className="flex flex-col items-center text-center mb-6">
        {/* Avatar */}
        <div className="w-24 h-24 rounded-full bg-gradient-to-br from-[var(--color-primary)] to-[var(--color-accent)] flex items-center justify-center text-white text-3xl shadow-lg font-bold mb-3">
          {(member.mbr_firstname || member.mbr_full_name || '?').charAt(0).toUpperCase()}
          {(member.mbr_lastname || member.mbr_full_name?.split(' ').pop() || '').charAt(0).toUpperCase()}
        </div>
        
        {/* Name */}
        <h2 className="mb-1 text-xl md:text-2xl">{fullName}</h2>
        
        {/* Role and Title */}
        <div className="flex flex-wrap items-center justify-center gap-2">
          <span className="text-[var(--color-text-secondary)] text-sm">
            {member.role === 'admin' ? '👑 Administrator' : '🎯 Member'}
          </span>
          {member.title && (
            <span className="text-xs bg-blue-100 text-blue-700 px-2 py-0.5 rounded-full font-medium">
              {member.title}
            </span>
          )}
        </div>
      </div>

      {/* Profile Information Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
        {profileItems.map((item, index) => (
          <div key={index} className="flex items-start space-x-3">
            <div className="text-[var(--color-primary)] mt-0.5 flex-shrink-0">
              {item.icon}
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-xs text-[var(--color-text-secondary)] mb-0.5">
                {item.label}
              </p>
              <p className={`text-sm font-medium break-words ${(item as any).dim ? 'italic text-gray-400' : ''}`}>
                {item.value}
              </p>
            </div>
          </div>
        ))}
      </div>

      {/* Account Status Badge */}
      <div className="pt-4 border-t border-blue-200">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <div className="flex items-center space-x-2">
            <div className={`w-3 h-3 rounded-full ${
              member.account_status === 'active' || member.account_status === 'Active'
                ? 'bg-green-500'
                : member.account_status === 'pending'
                ? 'bg-yellow-500'
                : 'bg-red-500'
            } animate-pulse`} />
            <span className="text-sm text-[var(--color-text-secondary)]">
              {member.account_status === 'active' || member.account_status === 'Active'
                ? 'Account Active'
                : member.account_status === 'pending'
                ? 'Verification Pending'
                : 'Account Suspended'}
            </span>
          </div>
          <span className="text-xs text-gray-400 font-mono">
            {member.mbr_code}
          </span>
        </div>
      </div>
    </Card>
  );
}