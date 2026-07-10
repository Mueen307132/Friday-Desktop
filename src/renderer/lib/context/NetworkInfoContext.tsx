import { createContext, useEffect, useState } from 'react';

const NetworkContext = createContext(false);

async function checkInternetConnection() {
  if (!navigator.onLine) {
    return false;
  }

  try {
    const response = await fetch(
      `https://www.google.com/favicon.ico?ts=${Date.now()}`,
      {
      method: 'HEAD',
      mode: 'no-cors',
      cache: 'no-store',
    },
    );
    return response.ok || response.type === 'opaque';
  } catch {
    return false;
  }
}

function NetworkProvider({ children }: any) {
  const [isNetworkAvailable, setIsNetworkAvailable] = useState(false);

  useEffect(() => {
    let intervalId: ReturnType<typeof setInterval> | undefined;

    const updateNetworkStatus = async () => {
      const hasInternet = await checkInternetConnection();
      setIsNetworkAvailable(hasInternet);
    };

    const handleOnline = () => updateNetworkStatus();
    const handleOffline = () => setIsNetworkAvailable(false);

    // Initial check
    updateNetworkStatus();

    // Keep status fresh even when online/offline events are missed.
    intervalId = setInterval(updateNetworkStatus, 10000);

    // Attach event listeners
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      if (intervalId) {
        clearInterval(intervalId);
      }
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  return (
    <NetworkContext.Provider value={isNetworkAvailable}>
      {children}
    </NetworkContext.Provider>
  );
}

export { NetworkProvider, NetworkContext };
