import { Routes, Route, Navigate, useLocation } from 'react-router-dom';
import Layout from 'renderer/components/Layout';
import CategoryAndProduct from 'renderer/screens/menu/categoryAndProduct';
import AdvanceOrderListPage from 'renderer/screens/menu/categoryAndProduct/views/AdvanceOrderListPage';
import Settings from 'renderer/screens/settings';
import MenuLayout from 'renderer/screens/menu/categoryAndProduct/component/MenuLayout';
import VariantAndModifier from 'renderer/screens/menu/variantAndModifier';
import PayOrderScreen from 'renderer/screens/order/Payorder';
import PrintReciept from 'renderer/screens/printReciept';
import Customer from 'renderer/screens/customer';
import AddCustomer from 'renderer/screens/customer/AddCustomer';
import { useAppSelector } from 'renderer/hooks/useRedux';
import { useTerminalIpSync } from 'renderer/hooks/useTerminalIpSync';
import EmployeeLogin from 'renderer/screens/auth/EmployeeLogin';
import OrderStatusScreen from 'renderer/screens/order/OrderStatus';
import XZReport from 'renderer/screens/reports/views/XZReport';
import SalesReport from 'renderer/screens/reports/views/SalesReport';
import TransactionReport from 'renderer/screens/reports/views/TransactionReport';
import ReportsLayout from 'renderer/screens/reports/components/ReportsLayout';
import ProfileLayout from 'renderer/screens/profile/ProfileLayout';
import Account from 'renderer/screens/profile/views/Account';
import TeamView from 'renderer/screens/profile/views/Team';
import EditProfile from 'renderer/screens/profile/views/EditProfile';
import Notifications from 'renderer/screens/notifications';
import ScheduleView from 'renderer/screens/shifts';
import History from 'renderer/screens/history';
import APP_ROUTES from './Routes';
import CustomerDisplay from 'renderer/screens/customerDisplay';
import CustomerHistory from 'renderer/screens/customer/components/CustomerHistory';

function MenuRoute() {
  return (
    <MenuLayout>
      <Routes>
        <Route index element={<CategoryAndProduct />} />
      </Routes>
    </MenuLayout>
  );
}

function ReportsRoute() {
  return (
    <ReportsLayout>
      <Routes>
        <Route index path={APP_ROUTES.initial} element={<XZReport />} />
        <Route path={APP_ROUTES.salesReport} element={<SalesReport />} />
        <Route
          path={APP_ROUTES.transactionReport}
          element={<TransactionReport />}
        />
      </Routes>
    </ReportsLayout>
  );
}

function ProfileWithLayout() {
  return (
    <ProfileLayout>
      <Routes>
        <Route index path={APP_ROUTES.initial} element={<Account />} />
        <Route path={APP_ROUTES.team} element={<TeamView />} />
        <Route path={APP_ROUTES.schedule} element={<ScheduleView />} />
      </Routes>
    </ProfileLayout>
  );
}

function ProfileRoute() {
  return (
    <Routes>
      <Route path={APP_ROUTES.editProfile} element={<EditProfile />} />
      <Route path={'/*'} element={<ProfileWithLayout />} />
    </Routes>
  );
}

function ProtectedRoutes() {
  const employee = useAppSelector((state) => state.store.employee);
  useTerminalIpSync();
  if (
    location.pathname === '/cds.html' ||
    location.pathname.includes('/cds.html')
  ) {
    return (
      <Routes>
        <Route path={'/*'} element={<CustomerDisplay />} />
      </Routes>
    );
  }
  if (employee.id === '') {
    return (
      <Routes>
        <Route path={APP_ROUTES.employeeLogin} element={<EmployeeLogin />} />
        <Route
          path="*"
          element={<Navigate to={APP_ROUTES.employeeLoginFull} replace />}
        />
      </Routes>
    );
  }

  return (
    <Layout>
      <Routes>
        <Route path={APP_ROUTES.menuWildCard} element={<MenuRoute />} />
        <Route
          path={APP_ROUTES.variantAndModiferFull}
          element={<VariantAndModifier />}
        />
        <Route path="advance-orders" element={<AdvanceOrderListPage />} />
        <Route path={APP_ROUTES.cdsfull} element={<CustomerDisplay />} />

        <Route path={APP_ROUTES.reportsWildCard} element={<ReportsRoute />} />
        <Route path={APP_ROUTES.profileWildCard} element={<ProfileRoute />} />
        <Route path={APP_ROUTES.payOrder} element={<PayOrderScreen />} />
        <Route path={APP_ROUTES.printReciept} element={<PrintReciept />} />
        <Route path={APP_ROUTES.settings} element={<Settings />} />
        <Route path={APP_ROUTES.customer} element={<Customer />} />
        <Route path={APP_ROUTES.addCustomer} element={<AddCustomer />} />
        <Route path={APP_ROUTES.editCustomer} element={<AddCustomer />} />
        <Route
          path={APP_ROUTES.customerHistory}
          element={<CustomerHistory />}
        />
        <Route path={APP_ROUTES.orderStatus} element={<OrderStatusScreen />} />
        <Route path={APP_ROUTES.notifications} element={<Notifications />} />
        <Route path={APP_ROUTES.history} element={<History />} />
        <Route
          path="*"
          element={<Navigate to={APP_ROUTES.menuFullPath} replace />}
        />
      </Routes>
    </Layout>
  );
}

export default ProtectedRoutes;
