import { Routes, Route } from 'react-router-dom';
import Login from 'renderer/screens/auth';
import APP_ROUTES from './Routes';

function PublicRoutes() {
  return (
    <Routes>
      <Route path={APP_ROUTES.initial} element={<Login />} />
    </Routes>
  );
}

export default PublicRoutes;
