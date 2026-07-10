import { useState } from 'react';
import SwitchInput from 'renderer/components/Switch';
import { showAlert } from 'renderer/utils/alert';
import { useLazyVerifyRefundRolesQuery } from 'renderer/hooks/masterSlaveHooksSlices/employee/employee.api';
import { useAppDispatch, useAppSelector } from 'renderer/hooks/useRedux';
import PinInputModal from 'renderer/screens/profile/components/PinInputModal';
import { setInternalSettings } from 'renderer/screens/store/store.slice';
import { clock, deleteSet, discountSet } from 'utils/icons';
import { CreditCard } from 'lucide-react';

function SecuritySettings() {
  const [showPinModal, setShowPinModal] = useState(false);
  const [pendingSetting, setPendingSetting] = useState<'adminAuthentication' | 'usePaymentGateway' | null>(null);
  const [verifyRefundRole] = useLazyVerifyRefundRolesQuery({});
  const dispatch = useAppDispatch();
  const { adminAuthentication, usePaymentGateway } = useAppSelector(
    (state) => state.store.internalSetting,
  );

  const requestAdminPin = (setting: 'adminAuthentication' | 'usePaymentGateway') => {
    setPendingSetting(setting);
    setShowPinModal(true);
  };

  const onPinReady = async (pin: string) => {
    const response = await verifyRefundRole({ pin });
    if (response?.data?.id) {
      setShowPinModal(false);
      if (pendingSetting) dispatch(setInternalSettings(pendingSetting));
      setPendingSetting(null);
    } else {
      showAlert(response?.data?.message || 'Could Not Access Info');
    }
  };
  return (
    <div className="grid grid-cols-4 h-full text-[#2E2E2E] px-2">
      {' '}
      <div className="h-full pl-4 py-2">
        <div className=" flex w-full align-middle px-4 py-2 opacity-50 ">
          <img src={clock} alt="Not Found" className="h-6 w-6" />
          <span className="font-bold text-md px-4">Automatically Logout</span>
        </div>
        <div className=" flex w-full align-middle  bg-white justify-between font-medium opacity-50">
          <div className="px-6 py-4">1 minute</div>
          <div className=" px-6 py-4 border-solid border-2 border-[#8E99A5] rounded-md">
            2 minute
          </div>
          <div className="px-6 py-4">3 minute</div>
        </div>
        <div className=" flex w-full align-middle px-4 pt-6 opacity-50">
          <img src={deleteSet} alt="Not Found" className="h-6 w-6" />
          <span className="font-bold text-md px-4">Order Item Deletion</span>
        </div>
        <div className=" flex w-full justify-between align-middle bg-white px-4 py-4 my-4 rounded-md opacity-50">
          <span className="font-bold text-sm">
            Require Admin Authentication
          </span>

          <SwitchInput className="pl-4" />
        </div>
        <div className=" flex w-full align-middle px-4 pt-6 ">
          <img src={discountSet} alt="Not Found" className="h-6 w-6" />
          <span className="font-bold text-md px-4">Refunds</span>
        </div>
        <div className=" flex w-full justify-between align-middle bg-white px-4 py-4 my-4 rounded-md">
          <span className="font-bold text-sm">
            Require Admin Authentication
          </span>

          <SwitchInput
            className="pl-4"
            defaultChecked={adminAuthentication}
            onClickHandle={() => requestAdminPin('adminAuthentication')}
            label="adminAuthentication"
          />
        </div>
        <div className="flex w-full align-middle px-4 pt-6">
          <CreditCard className="h-6 w-6 text-[#2E2E2E]" />
          <span className="font-bold text-md px-4">Payment Gateway</span>
        </div>
        <div className="flex w-full justify-between align-middle bg-white px-4 py-4 my-4 rounded-md">
          <span className="font-bold text-sm">Use Payment Gateway</span>
          <SwitchInput
            className="pl-4"
            defaultChecked={usePaymentGateway}
            onClickHandle={() => requestAdminPin('usePaymentGateway')}
            label="usePaymentGateway"
          />
        </div>
      </div>
      {showPinModal && (
        <PinInputModal
          onCloseModal={() => {
            setShowPinModal(false);
            setPendingSetting(null);
          }}
          onPinReady={onPinReady}
        />
      )}
    </div>
  );
}
export default SecuritySettings;
