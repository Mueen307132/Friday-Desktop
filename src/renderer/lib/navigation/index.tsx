import { Routes, Route, Navigate } from 'react-router-dom';
import LoadingUsingContext from 'renderer/components/Loader/LoaderWithContext';
import { useEffect, useState } from 'react';

import CHANNELS from 'utils/Channels';
import APP_ROUTES from './Routes';
import PublicRoutes from './PublicRoutes';
import ProtectedRoutes from './ProtectedRoutes';

type REFRESH_STATE = 0 | 1 | 2 | 3;
function Navigation() {
  const [loading, setLoading] = useState(true);
  const [isAuthenitacate, setIsAuthenticate] = useState(false);
  const [refresh, setRefresh] = useState<REFRESH_STATE>(0);

  useEffect(() => {
    window.app.ipcRenderer.on(CHANNELS.REFRESH, (data) => {
      setRefresh(data as REFRESH_STATE);
    });

    return () => {
      window.app.ipcRenderer.removeAllListeners(CHANNELS.REFRESH);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const execute = async () => {
      const token = await window.app.getFromStorage('token');
      if (token) {
        setIsAuthenticate(true);
        setLoading(false);
      } else {
        setIsAuthenticate(false);
        setLoading(false);
      }
    };
    execute();
  }, [refresh]);

  if (loading) {
    return <div>Loading ...</div>;
  }

  if (!isAuthenitacate) {
    return (
      <div>
        <Routes>
          <Route path={APP_ROUTES.publicWildcard} element={<PublicRoutes />} />
          <Route
            path="*"
            element={<Navigate to={APP_ROUTES.public} replace />}
          />
        </Routes>
        <LoadingUsingContext />
      </div>
    );
  }

  return (
    <div>
      <Routes>
        <Route
          path={APP_ROUTES.protectedWildcard}
          element={<ProtectedRoutes />}
        />
        <Route
          path="*"
          element={<Navigate to={APP_ROUTES.protected} replace />}
        />
      </Routes>
      <LoadingUsingContext />
    </div>
  );
}

export default Navigation;
