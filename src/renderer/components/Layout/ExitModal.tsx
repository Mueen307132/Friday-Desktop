import { useState } from 'react';
import { btnClose } from 'utils/icons';
import { STRINGS } from 'utils/language/en';
import Loader from '../Loader';

function ConfirmExitModal({ onCloseModal }: { onCloseModal: any }) {
  const [loader, setLoader] = useState(false);
  const onQuitApp = async () => {
    setLoader(true);
    const done = await window.app.syncOrders();
    if (typeof done === 'boolean') {
      await window.app.quitApp();
      setLoader(false);
    } else setLoader(false);
  };
  return (
    <div className="fixed inset-0 z-10 flex items-center justify-center bg-fade">
      {loader && <Loader />}
      <div className="absolute bg-stone-100 p-4 rounded-lg h-[300px] w-[40%]">
        <div className="flex flex-col space-y-5 static">
          <div className="w-full text-center">
            <p className="font-extrabold uppercase">{STRINGS.exit}</p>
          </div>
          <div className=" flex flex-col text-center justify-center h-[120px] font-medium">
            Do you really want to Exit from Friday POS?
          </div>
          <div className="py-2 flex justify-center gap-4  text-center w-[100%] text-md font-medium text-white">
            <button
              onClick={onCloseModal}
              type="button"
              className="bg-[#2E76BE] w-[150px] py-4 rounded-md"
            >
              CANCEL
            </button>{' '}
            <button
              onClick={onQuitApp}
              type="button"
              className="bg-[#F26664] w-[150px] py-4 rounded-md"
            >
              EXIT
            </button>
          </div>
        </div>
        <div
          className="cursor-pointer hover:shadow-sm absolute top-3 right-2 w-[30px]"
          onClick={onCloseModal}
          aria-hidden
        >
          <img src={btnClose} alt="close-btn" />
        </div>
      </div>
    </div>
  );
}
export default ConfirmExitModal;
