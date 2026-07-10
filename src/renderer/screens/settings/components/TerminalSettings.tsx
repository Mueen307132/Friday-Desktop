import SwitchInput from 'renderer/components/Switch';
import { networkServer, terminalSetting } from 'utils/icons';
import InputwithLabel from './Input';
import { setDefaultPrints } from 'renderer/screens/store/store.slice';
import { useAppDispatch, useAppSelector } from 'renderer/hooks/useRedux';
import { useRef, useState } from 'react';

function TerminalSettings() {
  const dispatch = useAppDispatch();
  const { defaultPrints } = useAppSelector(
    (state) => state.store.internalSetting,
  );
  const [val, setVal] = useState(defaultPrints);
  const handleClick = async () => {
    dispatch(setDefaultPrints(val));
  };

  return (
    <div className="grid grid-cols-4 h-full text-[#2E2E2E] px-2">
      {' '}
      <div className="h-full pl-4 p-2 border-solid border-r-2 border-white opacity-50">
        {' '}
        <div className=" flex w-full  bg-white px-4 py-4 my-2 rounded-md">
          <img src={networkServer} alt="Not Found" />
          <div className="flex flex-col py-4 px-6">
            <span className="font-bold text-md ">Use Network</span>
            <span className="font-bold text-md ">Database Server</span>
          </div>
        </div>
        <span className="text-sm font-medium">
          This change requires application restart
        </span>
        <div className=" flex w-full justify-between align-middle bg-white px-4 py-4 my-4 rounded-md">
          <span className="font-bold text-sm">Enable Server</span>
          <SwitchInput className="pl-4" />
        </div>
        <InputwithLabel label="First Order Number" />
        <InputwithLabel label="Server" />
        <InputwithLabel label="User Name " />
        <InputwithLabel label="Password" />
        <div className=" flex w-full text-center bg-white border-solid border-4 border-[#CDCFD1] px-2 py-2 my-4 rounded-md">
          <span className="font-bold text-sm w-full">Validate Credentials</span>
        </div>
      </div>
      <div className="h-full pl-4 py-2">
        <div className=" flex w-full  bg-white px-4 py-4 my-2 rounded-md opacity-50">
          <img src={terminalSetting} alt="Not Found" />
          <div className="flex flex-col py-4 px-6">
            <span className="font-bold text-md ">Drive Through Terminal</span>
          </div>
        </div>
        <div className=" flex w-full justify-between align-middle bg-white px-4 py-4 my-4 rounded-md opacity-50">
          <span className="font-bold text-sm">Active</span>
          <SwitchInput className="pl-4" />
        </div>
        <div className=" flex w-full justify-between align-middle bg-white px-4 py-4 my-4 rounded-md opacity-50">
          <span className="font-bold text-sm">Offer Ticket Number</span>
          <SwitchInput className="pl-4" />
        </div>
        <div className="bg-white px-4 py-4 my-4 rounded-md">
          <span className="font-bold text-sm">Default Prints</span>
          <div className="w-full flex justify-between align-middle">
            <input
              className="pl-4 bg-white px-2 py-2 rouded-md focus:outline-none focus-visible:outline-none border-2 border-gray-300"
              type="number"
              value={val}
              min="1"
              max="5"
              onChange={(e: any) => {
                setVal(e.target.value);
              }}
            />
            <div
              className="bg-primary text-white px-4 py-2 rounded-md cursor-pointer"
              onClick={handleClick}
            >
              Save
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
export default TerminalSettings;
