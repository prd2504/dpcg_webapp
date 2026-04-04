import React from 'react';
import { AlertCircle, X } from 'lucide-react';

interface Announcement {
  id: string;
  title?: string;
  message: string;
  type: 'info' | 'warning' | 'success';
}

interface AnnouncementBannerProps {
  announcements: Announcement[];
  onDismiss?: (id: string) => void;
}

export function AnnouncementBanner({ announcements, onDismiss }: AnnouncementBannerProps) {
  const colors = {
    info: 'bg-blue-50 text-blue-800 border-blue-200',
    warning: 'bg-yellow-50 text-yellow-800 border-yellow-200',
    success: 'bg-green-50 text-green-800 border-green-200',
  };

  if (announcements.length === 0) return null;

  return (
    <div className="space-y-2">
      {announcements.map((announcement, index) => (
        <div 
          key={announcement.id}
          className={`flex items-center justify-between px-4 py-3 rounded-lg border ${colors[announcement.type]} transform transition-all duration-300 hover:shadow-md hover:scale-102 animate-fadeIn`}
          style={{ animationDelay: `${index * 100}ms` }}
        >
          <div className="flex items-center space-x-3 flex-1">
            <AlertCircle className="w-5 h-5 flex-shrink-0 animate-pulse" />
            <p className="text-sm md:text-base">
              {announcement.title && <strong>{announcement.title}: </strong>}
              {announcement.message}
            </p>
          </div>
          {onDismiss && (
            <button
              onClick={() => onDismiss(announcement.id)}
              className="ml-4 p-1 hover:bg-white rounded transition-all duration-300 hover:scale-110 hover:rotate-90"
              aria-label="Dismiss announcement"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      ))}
    </div>
  );
}