import { useEffect, useState } from 'react';
import {
  peripheral,
  appearance,
  apps,
  payment,
  security,
  terminal,
  printer,
  reset,
} from 'utils/icons';

const settingsList = [
  { id: 3, label: 'Appearance', src: appearance },
  { id: 4, label: 'Apps', src: apps },
  { id: 5, label: 'Payment', src: payment },
  { id: 6, label: 'Security', src: security },
  { id: 7, label: 'Terminal', src: terminal },
  { id: 8, label: 'Reset Device', src: reset },
];
function SettingsListSidebar({
  setActiveTab,
  activeTab,
}: {
  setActiveTab: (number: number) => void;
  activeTab: number;
}) {
  const [master, setMaster] = useState(false);
  useEffect(() => {
    const state = async () => {
      const storeData = (await window.app.getFromStorage(
        'store-config',
      )) as any;
      const thisTerminal = JSON.parse(storeData)?.terminals;
      setMaster(thisTerminal.isMaster);
    };
    state();
  }, []);
  return (
    <div className="h-full py-[5%]">
      {(master
        ? [
            { id: 1, label: 'Peripheral', src: peripheral },
            { id: 2, label: 'Kitchen Printers', src: printer },
            ...settingsList,
          ]
        : [{ id: 1, label: 'Peripheral', src: peripheral }, ...settingsList]
      ).map((item) => {
        return (
          // eslint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/no-static-element-interactions
          <div
            className={`flex ${activeTab === item.id && 'outline outline-[3px] outline-[#2e76be]'} w-[80%] mx-auto my-2 py-4 rounded-md bg-white shadow-md shadow-gray-300`}
            key={item.id}
            onClick={() => {
              setActiveTab(item.id);
            }}
          >
            <div className="divide-y divide-gray-light">
              <div
                className="flex gap-2  px-4 items-center  cursor-pointer my-1"
                aria-hidden
              >
                <div>
                  <span className="h-[60px] w-[60px]">
                    <img
                      src={item.src}
                      alt="Not Found"
                      className="text-red h-[23px] w-[23px]"
                    />
                  </span>
                </div>
                <div className="flex flex-col pl-2">
                  <span className="font-bold">{item.label}</span>
                </div>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}

export default SettingsListSidebar;
