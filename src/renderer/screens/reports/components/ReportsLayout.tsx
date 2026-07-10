import { Link, useLocation } from 'react-router-dom';
import HeaderContainer from 'renderer/components/HeaderContainer';
import APP_ROUTES from 'renderer/lib/navigation/Routes';
import { STRINGS } from 'utils/language/en';

/* eslint-disable no-undef */
type ReportsLayoutProps = {
  children: string | JSX.Element | JSX.Element[];
};
function SideTabItem({ label, to }: { label: string; to: string }) {
  const location = useLocation();
  const selected = location.pathname === to;
  return (
    <Link
      className={`p-4 rounded bg-white shadow-md cursor-pointer hover:bg-primary-light border-2 ${selected ? `border-primary` : `border-gray-light`}`}
      to={to}
    >
      <span className="text-base font-medium">{label}</span>
    </Link>
  );
}

function ReportsLayout({ children }: ReportsLayoutProps) {
  return (
    <div className="h-full">
      <HeaderContainer>
        <span className="text-xl font-bold">{STRINGS.reports}</span>
      </HeaderContainer>
      <div className="h-[92%] flex">
        <div className="w-[15%] h-full flex flex-col gap-3 p-4">
          <SideTabItem label={STRINGS.xzReport} to={APP_ROUTES.xzReportFull} />
          {/* <SideTabItem
            label={STRINGS.salesReport}
            to={APP_ROUTES.salesReportFull}
          />
          <SideTabItem
            label={STRINGS.transactionReport}
            to={APP_ROUTES.transactionReportFull}
          /> */}
        </div>
        <div className="w-[85%] h-full bg-white">{children}</div>
      </div>
    </div>
  );
}

export default ReportsLayout;
