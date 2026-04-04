import React from 'react';

export function SkeletonCard() {
  return (
    <div className="bg-white rounded-xl shadow-sm p-6 animate-pulse">
      <div className="bg-gray-200 h-48 rounded-lg mb-4"></div>
      <div className="bg-gray-200 h-6 rounded w-3/4 mb-2"></div>
      <div className="bg-gray-200 h-4 rounded w-full mb-2"></div>
      <div className="bg-gray-200 h-4 rounded w-5/6"></div>
    </div>
  );
}

export function SkeletonText() {
  return (
    <div className="animate-pulse space-y-2">
      <div className="bg-gray-200 h-4 rounded w-full"></div>
      <div className="bg-gray-200 h-4 rounded w-5/6"></div>
      <div className="bg-gray-200 h-4 rounded w-4/6"></div>
    </div>
  );
}

export function SkeletonTable() {
  return (
    <div className="animate-pulse space-y-4">
      <div className="bg-gray-200 h-10 rounded"></div>
      <div className="bg-gray-200 h-10 rounded"></div>
      <div className="bg-gray-200 h-10 rounded"></div>
      <div className="bg-gray-200 h-10 rounded"></div>
    </div>
  );
}
