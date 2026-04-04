import { useState, useEffect } from 'react';

export function useOnlineStatus() {
  const [isOnline, setIsOnline] = useState(navigator.onLine);
  const [wasOffline, setWasOffline] = useState(false);

  useEffect(() => {
    function handleOnline() {
      console.log('🌐 Back online');
      setIsOnline(true);
      if (wasOffline) {
        setWasOffline(false);
        // Trigger data sync after coming back online
        window.dispatchEvent(new CustomEvent('online-sync'));
      }
    }

    function handleOffline() {
      console.log('📴 Gone offline');
      setIsOnline(false);
      setWasOffline(true);
    }

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, [wasOffline]);

  return { isOnline, wasOffline };
}
