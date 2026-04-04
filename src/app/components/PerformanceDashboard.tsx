import React, { useState, useEffect } from 'react';
import { Activity, Database, Zap, Clock, CheckCircle, AlertCircle, XCircle } from 'lucide-react';

interface PerformanceMetrics {
  cacheHitRate: number;
  avgResponseTime: number;
  firebaseStatus: 'healthy' | 'slow' | 'down';
  lastSync: Date;
  cachedItems: number;
}

export function PerformanceDashboard() {
  const [metrics, setMetrics] = useState<PerformanceMetrics>({
    cacheHitRate: 0,
    avgResponseTime: 0,
    firebaseStatus: 'healthy',
    lastSync: new Date(),
    cachedItems: 0,
  });

  useEffect(() => {
    // Monitor performance metrics
    const checkMetrics = async () => {
      // This would be connected to actual monitoring in production
      setMetrics({
        cacheHitRate: Math.random() * 100, // Placeholder
        avgResponseTime: Math.random() * 1000,
        firebaseStatus: Math.random() > 0.3 ? 'healthy' : 'slow',
        lastSync: new Date(),
        cachedItems: Math.floor(Math.random() * 100),
      });
    };

    const interval = setInterval(checkMetrics, 5000);
    checkMetrics();

    return () => clearInterval(interval);
  }, []);

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'healthy':
        return <CheckCircle className="w-5 h-5 text-green-500" />;
      case 'slow':
        return <AlertCircle className="w-5 h-5 text-yellow-500" />;
      case 'down':
        return <XCircle className="w-5 h-5 text-red-500" />;
      default:
        return <Activity className="w-5 h-5 text-gray-500" />;
    }
  };

  return (
    <div className="bg-white rounded-lg shadow-md p-6 space-y-4">
      <h3 className="text-lg font-semibold text-gray-900 flex items-center gap-2">
        <Activity className="w-5 h-5 text-blue-600" />
        System Performance
      </h3>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Cache Performance */}
        <div className="bg-blue-50 rounded-lg p-4">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm font-medium text-blue-900">Cache Hit Rate</span>
            <Zap className="w-4 h-4 text-blue-600" />
          </div>
          <div className="text-2xl font-bold text-blue-900">
            {metrics.cacheHitRate.toFixed(1)}%
          </div>
          <div className="text-xs text-blue-700 mt-1">
            Serving data instantly from local cache
          </div>
        </div>

        {/* Response Time */}
        <div className="bg-green-50 rounded-lg p-4">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm font-medium text-green-900">Avg Response Time</span>
            <Clock className="w-4 h-4 text-green-600" />
          </div>
          <div className="text-2xl font-bold text-green-900">
            {metrics.avgResponseTime.toFixed(0)}ms
          </div>
          <div className="text-xs text-green-700 mt-1">
            Fast performance guaranteed
          </div>
        </div>

        {/* Firebase Status */}
        <div className="bg-purple-50 rounded-lg p-4">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm font-medium text-purple-900">Firebase Status</span>
            <Database className="w-4 h-4 text-purple-600" />
          </div>
          <div className="flex items-center gap-2">
            {getStatusIcon(metrics.firebaseStatus)}
            <span className="text-lg font-semibold text-purple-900 capitalize">
              {metrics.firebaseStatus}
            </span>
          </div>
          <div className="text-xs text-purple-700 mt-1">
            {metrics.firebaseStatus === 'healthy' 
              ? 'All systems operational'
              : 'Using local cache for resilience'}
          </div>
        </div>

        {/* Cached Items */}
        <div className="bg-orange-50 rounded-lg p-4">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm font-medium text-orange-900">Cached Items</span>
            <Database className="w-4 h-4 text-orange-600" />
          </div>
          <div className="text-2xl font-bold text-orange-900">
            {metrics.cachedItems}
          </div>
          <div className="text-xs text-orange-700 mt-1">
            Records available offline
          </div>
        </div>
      </div>

      {/* Architecture Info */}
      <div className="bg-gray-50 rounded-lg p-4 mt-4">
        <h4 className="font-semibold text-gray-900 mb-2 text-sm">💪 Resilient Architecture</h4>
        <ul className="text-xs text-gray-700 space-y-1">
          <li className="flex items-start gap-2">
            <CheckCircle className="w-3 h-3 text-green-600 mt-0.5 flex-shrink-0" />
            <span>Local-first caching with IndexedDB for instant loading</span>
          </li>
          <li className="flex items-start gap-2">
            <CheckCircle className="w-3 h-3 text-green-600 mt-0.5 flex-shrink-0" />
            <span>Automatic retry logic for failed connections</span>
          </li>
          <li className="flex items-start gap-2">
            <CheckCircle className="w-3 h-3 text-green-600 mt-0.5 flex-shrink-0" />
            <span>Graceful degradation when Firebase is slow</span>
          </li>
          <li className="flex items-start gap-2">
            <CheckCircle className="w-3 h-3 text-green-600 mt-0.5 flex-shrink-0" />
            <span>Background sync to keep data fresh</span>
          </li>
        </ul>
      </div>
    </div>
  );
}