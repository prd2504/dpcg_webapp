import React, { useState, useEffect } from 'react';
import { useOnlineStatus } from '../hooks/useOnlineStatus';
import { Wifi, WifiOff, CloudOff, Cloud } from 'lucide-react';

export function ConnectionStatus() {
  const { isOnline, wasOffline } = useOnlineStatus();
  const [showStatus, setShowStatus] = useState(false);
  const [connectionStatus, setConnectionStatus] = useState<'connected' | 'slow' | 'error'>('connected');

  // Show status for 3 seconds when connection changes
  useEffect(() => {
    if (!isOnline || wasOffline) {
      setShowStatus(true);
      const timer = setTimeout(() => setShowStatus(false), 5000);
      return () => clearTimeout(timer);
    }
  }, [isOnline, wasOffline]);

  // Monitor connection performance
  useEffect(() => {
    const checkConnection = () => {
      const startTime = Date.now();
      
      // Simple ping to check if requests are slow
      fetch('https://www.google.com/favicon.ico', { mode: 'no-cors' })
        .then(() => {
          const duration = Date.now() - startTime;
          if (duration > 3000) {
            setConnectionStatus('slow');
          } else {
            setConnectionStatus('connected');
          }
        })
        .catch(() => {
          setConnectionStatus('error');
        });
    };

    // Check every 30 seconds
    const interval = setInterval(checkConnection, 30000);
    checkConnection(); // Initial check

    return () => clearInterval(interval);
  }, []);

  if (!showStatus && isOnline && connectionStatus === 'connected') {
    return null;
  }

  return (
    <div className="fixed bottom-4 right-4 z-50 animate-in slide-in-from-bottom-2 duration-300">
      <div className={`
        rounded-lg shadow-lg px-4 py-3 flex items-center gap-3
        ${!isOnline 
          ? 'bg-red-600 text-white' 
          : wasOffline 
          ? 'bg-green-600 text-white'
          : connectionStatus === 'slow'
          ? 'bg-yellow-600 text-white'
          : 'bg-blue-600 text-white'
        }
      `}>
        {!isOnline ? (
          <>
            <WifiOff className="w-5 h-5" />
            <div>
              <div className="font-semibold text-sm">Offline Mode</div>
              <div className="text-xs opacity-90">Showing cached data</div>
            </div>
          </>
        ) : wasOffline ? (
          <>
            <Wifi className="w-5 h-5" />
            <div>
              <div className="font-semibold text-sm">Back Online!</div>
              <div className="text-xs opacity-90">Syncing data...</div>
            </div>
          </>
        ) : connectionStatus === 'slow' ? (
          <>
            <CloudOff className="w-5 h-5" />
            <div>
              <div className="font-semibold text-sm">Slow Connection</div>
              <div className="text-xs opacity-90">Using cached data for speed</div>
            </div>
          </>
        ) : (
          <>
            <Cloud className="w-5 h-5" />
            <div>
              <div className="font-semibold text-sm">Connected</div>
              <div className="text-xs opacity-90">All systems operational</div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}