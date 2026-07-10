import SwitchInput from 'renderer/components/Switch';
import { useAppDispatch, useAppSelector } from 'renderer/hooks/useRedux';
import { setInternalSettings } from 'renderer/screens/store/store.slice';
import { delivery } from 'utils/icons';

function Delivery() {
  const dispatch = useAppDispatch();
  const { externalDelivery } = useAppSelector(
    (state) => state.store.internalSetting,
  );
  const handleClick = (key: string) => {
    dispatch(setInternalSettings(key));
  };
  return (
    <div className="h-full pl-4 p-2 border-solid border-r-2 border-white opacity-50">
      <div className=" flex w-full align-middle px-4 py-2  ">
        <img src={delivery} alt="Not Found" className="h-6 w-6" />
        <span className="font-bold text-md px-4">Delivery </span>
      </div>
      <div className=" flex w-full justify-between align-middle bg-white px-4 py-4 my-1 rounded-md">
        <span className="font-bold text-sm">Enable External Delivery</span>
        <SwitchInput
          className="pl-4"
          defaultChecked={externalDelivery}
          onClickHandle={handleClick}
          label="externalDelivery"
        />
      </div>
    </div>
  );
}

export default Delivery;
