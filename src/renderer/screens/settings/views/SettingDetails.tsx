import AppSettings from '../components/AppSettings';
import PaymentSettings from '../components/PaymentSettings';
import Peripheral from '../components/Peripheral';
import PritnersList from '../components/PrintersList';
import ResetDeviceModal from '../components/ResetDeviceModal';
import SecuritySettings from '../components/SecuritySettings';
import TerminalSettings from '../components/TerminalSettings';

function SettingsDetails({
  setActiveTab,
  activeTab,
}: {
  setActiveTab: (number: number) => void;
  activeTab: number;
}) {
  switch (activeTab) {
    case 1:
      return <Peripheral />;
    case 2:
      return <PritnersList />;
    case 8:
      return <ResetDeviceModal setActiveTab={setActiveTab} />;
    case 4:
      return <AppSettings />;
    case 5:
      return <PaymentSettings />;
    case 6:
      return <SecuritySettings />;
    case 7:
      return <TerminalSettings />;
    default:
      return (
        <div className="h-full w-full relative">
          <div className="fixed top-[50%] left-[50%]">
            Functionality not Available yet
          </div>
        </div>
      );
  }
}
export default SettingsDetails;
