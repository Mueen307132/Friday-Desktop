import { useEffect, useState } from 'react';
import { btnClose, resetSettings } from 'utils/icons';
import { showAlert } from 'renderer/utils/alert';
import { STRINGS } from 'utils/language/en';
import CHANNELS from 'utils/Channels';
import { useAppDispatch } from 'renderer/hooks/useRedux';
import { resetStore } from 'renderer/screens/store/store.slice';
import Loader from 'renderer/components/Loader';

function ResetDeviceModal({
  setActiveTab,
}: {
  setActiveTab: (id: number) => void;
}) {
  const dispatch = useAppDispatch();
  const [isOnline, setIsOnline] = useState(window.navigator.onLine);
  const [loader, setLoader] = useState(false);
  useEffect(() => {
    const handleOnlineStatus = () => setIsOnline(window.navigator.onLine);

    window.addEventListener('online', handleOnlineStatus);
    window.addEventListener('offline', handleOnlineStatus);

    return () => {
      window.removeEventListener('online', handleOnlineStatus);
      window.removeEventListener('offline', handleOnlineStatus);
    };
  }, []);
  const resetDevice = async () => {
    setLoader(true);
    const done = await window.app.syncOrders();

    if (done === true) {
      await window.app.emptyTables();
      setLoader(false);

      dispatch(resetStore());
      await window.app.removeAllStorage();
      window.app.ipcRenderer.sendMessage(CHANNELS.REFRESH, 3);
    } else {
      setLoader(false);
      showAlert('Orders Could Not Sync. Please Try Again');
    }
  };
  return (
    <div className="fixed inset-0 z-10 flex items-center justify-center bg-fade">
      {loader && <Loader />}
      <div className="absolute bg-stone-100 p-4 rounded-lg h-[450px] w-[45%]">
        <div className="flex flex-col space-y-5 static">
          <div className="w-full text-center">
            <p className="font-medium uppercase">{STRINGS.resetDevice}</p>
          </div>
        </div>
        <div className="grid text-center justify-center">
          {isOnline ? (
            <img
              src={resetSettings}
              alt="Not Found"
              className="ml-[50%] py-10 transform -translate-x-1/2 "
            />
          ) : (
            <div className="ml-[45%] py-10">
              <svg
                xmlns="http://www.w3.org/2000/svg"
                fill="none"
                viewBox="0 0 24 24"
                strokeWidth="1.5"
                stroke="red"
                className="w-20 h-20"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M12 9v3.75m9-.75a9 9 0 1 1-18 0 9 9 0 0 1 18 0Zm-9 3.75h.008v.008H12v-.008Z"
                />
              </svg>
            </div>
          )}
          <div className="font-medium text-[#2E2E2E] px-[20%] text-xl">
            <span>
              All Settings and Configurations associated with this device will
              be cleared.
            </span>{' '}
            {isOnline ? (
              <span>
                However, this will not delete any data, sales or transactions.
                It will simply clear them from this device.
              </span>
            ) : (
              <span>
                Data Related to Orders will be deleted due to no Internet
                Access.
              </span>
            )}
          </div>
        </div>
        <div className="flex w-full justify-center my-20">
          {' '}
          <button
            className="px-8 bg-[#2E76BE] rounded py-4 text-white mr-2 w-[200px] font-medium"
            type="button"
            onClick={() => setActiveTab(1)}
          >
            CANCEL
          </button>
          <button
            className="px-8 bg-[#F26664] rounded py-4 text-white w-[200px] font-medium"
            type="button"
            onClick={resetDevice}
          >
            RESET DEVICE
          </button>
        </div>
        <div
          className="cursor-pointer hover:shadow-sm absolute top-3 right-2 w-[30px]"
          onClick={() => setActiveTab(1)}
          aria-hidden
        >
          <img src={btnClose} alt="close-btn" />
        </div>
      </div>
    </div>
  );
}
export default ResetDeviceModal;
