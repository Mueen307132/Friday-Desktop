import SwitchInput from 'renderer/components/Switch';
import { useAppDispatch, useAppSelector } from 'renderer/hooks/useRedux';
import { socketInternal } from 'renderer/lib/socket';
import { setInternalSettings } from 'renderer/screens/store/store.slice';
import { UPDATE_CLIENT_CART } from 'utils/SocketEvents';
import { angleBlack, drawer } from 'utils/icons';
import { STRINGS } from 'utils/language/en';

function DisplayAndInputs() {
  const dispatch = useAppDispatch();
  const {
    kickCashDrawer,
    customerDisplay,
    kitchenDisplay,
    virtualkeyBoard,
    customerLabelState,
    enableLoyalty,
  } = useAppSelector((state) => state.store.internalSetting);
  const { customerLoyalty } = useAppSelector((state) => state.customer);

  const cart = useAppSelector((state) => state.cart);
  const handleClick = (key: string) => {
    dispatch(setInternalSettings(key));
  };

  const handleCustomerDisplay = async (key: string) => {
    if (customerDisplay) {
      window.app.closeCDSScreen();
    } else {
      await window.app.createCDSScreen();
      socketInternal.emit(UPDATE_CLIENT_CART, {
        cart,
        enableLoyalty,
        customer: { ...customerLoyalty },
      });
    }
    dispatch(setInternalSettings(key));
  };
  return (
    <div className="h-full pl-4 p-2 border-solid border-r-2 border-white">
      <div
        className="flex w-full justify-between align-middle bg-white px-4 py-4 my-2 rounded-md cursor-pointer"
        onClick={() => {
          window.app.openCashDrawer();
        }}
      >
        <img src={drawer} alt="Not Found" />
        <span className="font-bold text-md">{STRINGS.openCashDrawer}</span>
        <img src={angleBlack} alt="Not Found" className="rotate-180 h-6 w-6" />
      </div>
      <div className=" flex w-full justify-between align-middle bg-white px-4 py-4 my-4 rounded-md opacity-50">
        <span className="font-bold text-md">{STRINGS.kickCashDrawer}</span>

        <SwitchInput
          className="pl-4"
          defaultChecked={kickCashDrawer}
          onClickHandle={handleClick}
          label="kickCashDrawer"
        />
      </div>
      <div className=" flex w-full justify-between align-middle bg-white px-4 py-4 my-4 rounded-md opacity-50">
        <span className="font-bold text-md">{STRINGS.kitchenDisplay}</span>

        <SwitchInput
          className="pl-4"
          defaultChecked={kitchenDisplay}
          onClickHandle={handleClick}
          label="kitchenDisplay"
        />
      </div>
      <div className=" flex w-full justify-between align-middle bg-white px-4 py-4 my-4 rounded-md">
        <span className="font-bold text-md">
          {STRINGS.enableCustomerDisplay}
        </span>

        <SwitchInput
          className="pl-4"
          defaultChecked={customerDisplay}
          onClickHandle={handleCustomerDisplay}
          label="customerDisplay"
        />
      </div>
      <div className=" flex w-full justify-between align-middle bg-white px-4 py-4 my-4 rounded-md">
        <span className="font-bold text-md">{STRINGS.virtualkeyboard}</span>

        <SwitchInput
          className="pl-4"
          defaultChecked={virtualkeyBoard}
          onClickHandle={handleClick}
          label="virtualkeyBoard"
        />
      </div>
      <div className=" flex w-full justify-between align-middle bg-white px-4 py-4 my-4 rounded-md">
        <span className="font-bold text-md">{STRINGS.customerLabel}</span>

        <SwitchInput
          className="pl-4"
          defaultChecked={customerLabelState}
          onClickHandle={handleClick}
          label="customerLabelState"
        />
      </div>
      <div className=" flex w-full justify-between align-middle bg-white px-4 py-4 my-4 rounded-md">
        <span className="font-bold text-md">{STRINGS.enableLoyalty}</span>

        <SwitchInput
          className="pl-4"
          defaultChecked={enableLoyalty}
          onClickHandle={handleClick}
          label="enableLoyalty"
        />
      </div>
    </div>
  );
}

export default DisplayAndInputs;
