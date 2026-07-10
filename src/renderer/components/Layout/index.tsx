/* eslint-disable no-undef */
import Footer from './Footer';
import Header from './Header';
import { useLocation } from 'react-router-dom';
import APP_ROUTES from 'renderer/lib/navigation/Routes';

type LayoutProps = {
  children: string | JSX.Element | JSX.Element[];
};

function Layout({ children }: LayoutProps) {
  const { pathname } = useLocation();
  const isStandaloneVariantModifier =
    pathname === APP_ROUTES.variantAndModiferFullProtected;

  if (isStandaloneVariantModifier) {
    return (
      <div className="h-screen overflow-hidden bg-white">{children}</div>
    );
  }

  return (
    <div className="bg-gray flex flex-col h-screen overflow-hidden">
      <Header />
      <div className="flex-1 overflow-y-auto min-h-0 max-[1000px]:hidden">{children}</div>
      <Footer />
    </div>
  );
}

export default Layout;
