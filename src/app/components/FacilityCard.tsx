import React from 'react';
import { Card } from './Card';
import { Clock, Users } from 'lucide-react';

interface FacilityCardProps {
  icon: React.ReactNode;
  title: string;
  description: string;
  timing: string;
  capacity?: string;
  image?: string;
  onClick?: () => void;
}

export function FacilityCard({ 
  icon, 
  title, 
  description, 
  timing, 
  capacity,
  image,
  onClick 
}: FacilityCardProps) {
  return (
    <div 
      onClick={onClick}
      className="bg-white rounded-xl border-2 border-gray-200 shadow-sm p-6 cursor-pointer transform transition-all duration-300 hover:shadow-xl hover:-translate-y-2 hover:scale-105 hover:border-[var(--color-primary)] group h-full flex flex-col"
    >
      {image && (
        <div className="w-full h-48 mb-4 rounded-lg overflow-hidden bg-gray-100 flex-shrink-0">
          <img 
            src={image} 
            alt={title}
            className="w-full h-full object-cover transform transition-transform duration-500 group-hover:scale-110"
            loading="lazy"
          />
        </div>
      )}
      
      <div className="flex items-start space-x-4 mb-4 flex-grow">
        <div className="w-12 h-12 bg-gradient-to-br from-[var(--color-primary)] to-[var(--color-primary-light)] bg-opacity-10 rounded-lg flex items-center justify-center flex-shrink-0 text-[var(--color-primary)] transform transition-all duration-300 group-hover:rotate-12 group-hover:scale-110">
          {icon}
        </div>
        <div className="flex-1">
          <h3 className="text-[var(--color-text-primary)] mb-2 group-hover:text-[var(--color-primary)] transition-colors duration-300">{title}</h3>
          <p className="text-[var(--color-text-secondary)] text-sm">{description}</p>
        </div>
      </div>

      <div className="flex flex-wrap gap-4 pt-4 border-t border-[var(--color-border)] group-hover:border-[var(--color-accent)] transition-colors duration-300 mt-auto">
        <div className="flex items-center space-x-2 text-sm text-[var(--color-text-secondary)]">
          <Clock className="w-4 h-4" />
          <span>{timing}</span>
        </div>
        {capacity && (
          <div className="flex items-center space-x-2 text-sm text-[var(--color-text-secondary)]">
            <Users className="w-4 h-4" />
            <span>{capacity}</span>
          </div>
        )}
      </div>
    </div>
  );
}