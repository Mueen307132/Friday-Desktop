import PinInput from 'renderer/screens/auth/components/PinInput';
import { btnClose } from 'utils/icons';
import { STRINGS } from 'utils/language/en';

function PinInputModal({
  onCloseModal,
  onPinReady,
}: {
  onCloseModal: () => void;
  onPinReady: (pin: string) => void;
}) {
  return (
    <div className="fixed inset-0 z-10 flex items-center justify-center bg-fade">
      <div className="absolute bg-white rounded-lg w-[65%] max-w-[400px]">
        <div className="flex justify-between bg-gray-light rounded-t-lg p-1">
          <div className="hover:shadow-sm w-[30px]" />
          <span className="text-lg font-bold">{STRINGS.enterPin}</span>
          <div
            className="cursor-pointer hover:shadow-sm  w-[30px]"
            onClick={onCloseModal}
            aria-hidden
          >
            <img src={btnClose} alt="close-btn" />
          </div>
        </div>
        <div className="p-12 flex flex-col items-center">
          <PinInput onLogin={onPinReady} showHeading={false} />
        </div>
      </div>
    </div>
  );
}

export default PinInputModal;
