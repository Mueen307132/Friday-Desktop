import { MemoryRouter } from 'react-router-dom';
import 'tailwindcss/tailwind.css';
import './styling/global.scss';
import { Provider as StoreProvider } from 'react-redux';
import { store } from 'renderer/lib/store';
import { useEffect, useState } from 'react';
import AlertModal from './components/AlertModal';
import CallerIdNotification from './components/CallerIdNotification';
import Navigation from './lib/navigation';
import VariantOptionsPrefetcher from './lib/navigation/VariantOptionsPrefetcher';
import Loader from './components/Loader';
import { LoaderProvider } from './lib/context/LoaderContext';
import { NetworkProvider } from './lib/context/NetworkInfoContext';
import OpeningBalanceModal from './screens/reports/components/OpeningBalanceModal';
import { OpenShitProvider } from './lib/context/OpenShiftContext';
import { useSignalR } from './hooks/useSignalRHook';

export default function App() {
  const [loading, setLoading] = useState(true);
  const { isConnected } = useSignalR({
    onNewOrder: (order) => {
      // Handle new order
      console.log('New order received:', order);
    },
    onStatusUpdate: (status) => {
      // Handle status update from aggregator
      console.log('Status update:', status);
      // Update order status in your UI
    },
    onConnected: (connectionId) => {
      console.log('Connected with ID:', connectionId);
    },
    onDisconnected: () => {
      console.log('Disconnected');
    },
  });
  // const connectionRef = useRef<HubConnection | null>(null);
  console.log(isConnected);

  useEffect(() => {
    const execute = async () => {
      window.app
        .setupDb()
        .then(() => {
          setLoading(false);
          return true;
        })
        .catch(() => {
          setLoading(false);
        });
    };
    execute();
  }, []);

  if (loading) {
    return <Loader />;
  }

  return (
    <StoreProvider store={store}>
      <MemoryRouter>
        <NetworkProvider>
          <OpenShitProvider>
            <LoaderProvider>
              <AlertModal />
              <CallerIdNotification />
              <VariantOptionsPrefetcher />
              <Navigation />
              <OpeningBalanceModal />
            </LoaderProvider>
          </OpenShitProvider>
        </NetworkProvider>
      </MemoryRouter>
    </StoreProvider>
  );
}
