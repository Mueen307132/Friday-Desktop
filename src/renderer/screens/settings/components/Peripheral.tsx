import DisplayAndInputs from './DisplayAndInputs';
import PrinterSettings from './PrinterSettings';
import Delivery from './Delivery';
import Sync from './Sync';

function Peripheral() {
  return (
    <div className="grid grid-cols-4 h-full text-[#2E2E2E] px-2">
      <DisplayAndInputs />
      <PrinterSettings />
      <Delivery />
      <Sync />
    </div>
  );
}
export default Peripheral;
