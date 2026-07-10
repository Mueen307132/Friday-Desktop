import { useEffect } from 'react';
import SwitchInput from 'renderer/components/Switch';
import { useAppDispatch, useAppSelector } from 'renderer/hooks/useRedux';
import { setInternalSettings } from 'renderer/screens/store/store.slice';
import { adobe, angleBlack, printer, reset } from 'utils/icons';

function PrinterSettings() {
  const dispatch = useAppDispatch();
  const {
    defaultPrinter,
    autoPrintReceipt,
    kitchenPrinterPark,
    kitchenPrinterOrder,
    useKitchenPrinter,
  } = useAppSelector((state) => state.store.internalSetting);
  const handleClick = (key: string) => {
    dispatch(setInternalSettings(key));
  };
  useEffect(() => {
    const execute = async () => {
      const data = await window.app.getPrintersList();
    };
    execute();
  }, []);

  return (
    <div className="h-full pl-4 p-2 border-solid border-r-2 border-white">
      <div className=" flex w-full justify-between align-middle bg-white px-4 py-4 my-2 rounded-md">
        <span className="font-bold text-md">Windows Default Printer</span>
        <SwitchInput
          className="pl-4"
          defaultChecked={defaultPrinter}
          onClickHandle={handleClick}
          label="defaultPrinter"
        />
      </div>
      <div className=" flex w-full justify-between align-middle bg-white px-4 py-4 my-4 rounded-md opacity-50">
        <img src={printer} alt="Not Found" />
        <div className=" flex flex-col font-bold text-md">
          <span>Test Print</span>
          <span className="font-medium text-sm">Windows Default Printer</span>
        </div>
        <img src={angleBlack} alt="Not Found" className="rotate-180 h-6 w-6" />
      </div>
      <div className=" flex w-full align-middle  py-4 my-4 opacity-50">
        <span className="w-[15%] bg-white rounded-md p-4 mr-2">
          <img src={reset} alt="Not Found" className="h-6 w-6 " />
        </span>
        <div className="flex  justify-between align-middle bg-white w-[85%] py-4 pr-4 pl-2  rounded-md">
          <div className="flex justify-center">
            <img src={adobe} alt="Not Found" className="h-6 w-8 " />
            <span className="font-bold text-md px-4">Adobe Pdf</span>
          </div>
          <img
            src={angleBlack}
            alt="Not Found"
            className="rotate-[270deg] h-6 w-6"
          />
        </div>
      </div>
      <div className=" flex w-full text-center border-solid border-4 border-white px-4 py-4 my-4 rounded-md opacity-50">
        <img src={printer} alt="Not Found" className="h-6 w-6 " />
        <span className="font-bold text-md w-full">Test Printer</span>
      </div>
      <div className=" flex w-full justify-between align-middle bg-white px-4 py-4 my-4 rounded-md">
        <span className="font-bold text-sm">Automatically Print Receipt</span>
        <SwitchInput
          className="pl-4"
          defaultChecked={autoPrintReceipt}
          onClickHandle={handleClick}
          label="autoPrintReceipt"
        />
      </div>
      <div className=" flex w-full justify-between align-middle bg-white px-4 py-4 my-4 rounded-md">
        <span className="font-bold text-sm">Use Kitchen Printer</span>
        <SwitchInput
          className="pl-4"
          defaultChecked={useKitchenPrinter}
          onClickHandle={handleClick}
          label="useKitchenPrinter"
        />
      </div>
      {useKitchenPrinter && (
        <>
          <div className=" flex w-full justify-between align-middle bg-white px-4 py-4 my-4 rounded-md">
            <span className="font-bold text-sm">Kitchen Printer on Send</span>
            <SwitchInput
              className="pl-4"
              defaultChecked={kitchenPrinterPark}
              onClickHandle={handleClick}
              label="kitchenPrinterPark"
            />
          </div>
          <div className=" flex w-full justify-between align-middle bg-white px-4 py-4 my-4 rounded-md">
            <span className="font-bold text-sm">
              Kitchen Printer Order Complete
            </span>
            <SwitchInput
              className="pl-4"
              defaultChecked={kitchenPrinterOrder}
              onClickHandle={handleClick}
              label="kitchenPrinterOrder"
            />
          </div>
        </>
      )}
    </div>
  );
}
export default PrinterSettings;
