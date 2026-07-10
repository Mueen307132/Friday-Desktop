import { useEffect, useRef, useState } from 'react';

import SwitchInput from 'renderer/components/Switch';
import { usePrintersWindowListQuery } from 'renderer/hooks/masterSlaveHooksSlices/printer/printer.api';
import { PRINTERS } from 'renderer/hooks/useFetchPrintersList';
import { useAppDispatch, useAppSelector } from 'renderer/hooks/useRedux';
import {
  setInternalSettings,
  setInternalSettingPartial,
} from 'renderer/screens/store/store.slice';
import { STRINGS } from 'utils/language/en';
import { PrintTemplate } from './PrintersList';

function PrinterItem({ printers }: { printers: PRINTERS[] }) {
  const [printerName, setPrinterName] = useState<string>('');

  useEffect(() => {
    const fetchPrinter = async () => {
      const savedPrinter = (await window.app.getFromStorage(
        'labelPrinterName',
      )) as string;
      if (savedPrinter) {
        setPrinterName(savedPrinter);
      }
    };
    fetchPrinter();
  }, []);

  const onPrintTest = async () => {
    const blob = new Blob([PrintTemplate()], { type: 'text/html' });
    const url = URL.createObjectURL(blob);
    const storedPrinter = await window.app.getFromStorage('labelPrinterName');
    if (storedPrinter)
      window.app.testPrint({ url, printer: storedPrinter as string });
  };

  const onChangeConf = async (printer: PRINTERS) => {
    if (!printer) return;

    // Save in electron store
    await window.app.setIntoStorage({
      key: 'labelPrinterName',
      value: printer.name,
    });
    setPrinterName(printer.name);
  };

  return (
    <div className="flex flex-col gap-2 border-2 border-gray rounded-lg p-4 bg-primary-light">
      <div className="flex gap-2">
        <div className="flex justify-between align-middle rounded w-[75%]">
          <select
            className="peer h-[45px] w-[100%] rounded px-4 text-gray-500 focus:outline-none bg-white focus-visible:outline-none"
            value={printerName || ''}
            onChange={(e) => {
              const selected = printers.find((p) => p.name === e.target.value);
              if (selected) {
                onChangeConf(selected);
              }
            }}
          >
            <option disabled value="">
              Select Printer ...
            </option>
            {printers.map((opt) => (
              <option key={opt.name} value={opt.name}>
                {opt.displayName}
              </option>
            ))}
          </select>
        </div>
        <div
          className="w-[25%] flex justify-center items-center bg-white rounded-md cursor-pointer"
          onClick={onPrintTest}
          aria-hidden
        >
          <span>TEST</span>
        </div>
      </div>
    </div>
  );
}

function AppSettings() {
  const dispatch = useAppDispatch();
  const {
    defaultOrder,
    splitBill,
    labelPrint,
    byPassKitchenStatus,
    useImagesForCategory,
    sendAdvanceOrderToKitchenAuto,
    advanceOrderBellUrgentRepeat,
    advanceOrderBellUrgentWithinMinutes,
    advanceOrderBellUrgentChimeCount,
  } = useAppSelector((state) => state.store.internalSetting);
  const handleClick = (key: string) => {
    dispatch(setInternalSettings(key));
  };
  const { data: printersList } = usePrintersWindowListQuery(
    {},
    { refetchOnMountOrArgChange: true },
  );

  const bellWithinMinutes = Math.min(
    30,
    Math.max(
      1,
      Number.isFinite(Number(advanceOrderBellUrgentWithinMinutes))
        ? Number(advanceOrderBellUrgentWithinMinutes)
        : 1,
    ),
  );
  const bellChimeCount = Math.min(
    10,
    Math.max(
      1,
      Number.isFinite(Number(advanceOrderBellUrgentChimeCount))
        ? Number(advanceOrderBellUrgentChimeCount)
        : 3,
    ),
  );

  const normalizedBellFieldsRef = useRef(false);
  useEffect(() => {
    if (normalizedBellFieldsRef.current) return;
    const patch: {
      advanceOrderBellUrgentWithinMinutes?: number;
      advanceOrderBellUrgentChimeCount?: number;
    } = {};
    const w = advanceOrderBellUrgentWithinMinutes;
    const c = advanceOrderBellUrgentChimeCount;
    if (w == null || !Number.isFinite(Number(w)) || Number(w) < 1) {
      patch.advanceOrderBellUrgentWithinMinutes = 1;
    }
    if (c == null || !Number.isFinite(Number(c)) || Number(c) < 1) {
      patch.advanceOrderBellUrgentChimeCount = 3;
    }
    normalizedBellFieldsRef.current = true;
    if (Object.keys(patch).length > 0) {
      dispatch(setInternalSettingPartial(patch));
    }
  }, [
    advanceOrderBellUrgentWithinMinutes,
    advanceOrderBellUrgentChimeCount,
    dispatch,
  ]);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 lg:gap-6 h-full text-[#2E2E2E] px-2">
      <div className="h-full pl-4 py-2 min-w-0">
        <div className=" flex w-full justify-between align-middle bg-white px-4 py-4 my-4 rounded-md opacity-50">
          <span className="font-bold text-sm">{STRINGS.defaultOrder}</span>
          <span className="font-bold text-sm">{STRINGS.dineIn}</span>

          <SwitchInput
            className="pl-4"
            defaultChecked={defaultOrder}
            onClickHandle={handleClick}
            label="defaultOrder"
          />
        </div>
        <div className=" flex w-full justify-between align-middle bg-white px-4 py-4 my-4 rounded-md">
          <span className="font-bold text-sm">{STRINGS.splitBill}</span>

          <SwitchInput
            className="pl-4"
            defaultChecked={splitBill}
            onClickHandle={handleClick}
            label="splitBill"
          />
        </div>
        <div className=" flex w-full justify-between align-middle bg-white px-4 py-4 my-4 rounded-md">
          <span className="font-bold text-sm">{STRINGS.labelPrint}</span>

          <SwitchInput
            className="pl-4"
            defaultChecked={labelPrint}
            onClickHandle={handleClick}
            label="labelPrint"
          />
        </div>
        {labelPrint && <PrinterItem printers={printersList ?? []} />}

        <div className=" flex w-full justify-between align-middle bg-white px-4 py-4 my-4 rounded-md">
          <span className="font-bold text-sm">
            {STRINGS.byPassKitchenStatus}
          </span>

          <SwitchInput
            className="pl-4"
            defaultChecked={byPassKitchenStatus}
            onClickHandle={handleClick}
            label="byPassKitchenStatus"
          />
        </div>
        <div className=" flex w-full justify-between align-middle bg-white px-4 py-4 my-4 rounded-md">
          <span className="font-bold text-sm">
            {STRINGS.useImagesForCategory}
          </span>
          <SwitchInput
            className="pl-4"
            defaultChecked={useImagesForCategory}
            onClickHandle={handleClick}
            label="useImagesForCategory"
          />
        </div>
      </div>

      <div className="h-full pl-4 lg:pl-2 pr-4 py-2 min-w-0 border-t lg:border-t-0 lg:border-l border-gray-200 pt-4 lg:pt-2">
        <div className=" flex w-full justify-between align-middle bg-white px-4 py-4 my-4 rounded-md">
          <span className="font-bold text-sm">
            {STRINGS.sendAdvanceOrderToKitchenAuto}
          </span>
          <SwitchInput
            className="pl-4"
            defaultChecked={sendAdvanceOrderToKitchenAuto}
            onClickHandle={handleClick}
            label="sendAdvanceOrderToKitchenAuto"
          />
        </div>
        <div className="flex w-full flex-col bg-white px-4 py-4 my-4 rounded-md">
          <div className="flex w-full justify-between items-center gap-3">
            <span className="font-bold text-sm shrink min-w-0">
              {STRINGS.advanceOrderBellUrgentRepeat}
            </span>
            <SwitchInput
              className="pl-4 shrink-0"
              defaultChecked={Boolean(advanceOrderBellUrgentRepeat)}
              onClickHandle={handleClick}
              label="advanceOrderBellUrgentRepeat"
            />
          </div>
          <p className="text-xs text-gray-600 mt-2 leading-snug">
            {STRINGS.advanceOrderBellUrgentRepeatHint}
          </p>
        </div>
        {advanceOrderBellUrgentRepeat ? (
          <>
            <div className="flex w-full justify-between items-center bg-white px-4 py-4 my-4 rounded-md gap-3">
              <span className="font-bold text-sm shrink min-w-0 pr-2">
                {STRINGS.advanceOrderBellUrgentWithinMinutes}
              </span>
              <input
                type="number"
                min={1}
                max={30}
                inputMode="numeric"
                className="h-9 w-[5.5rem] shrink-0 rounded border border-gray-300 px-2 text-center text-sm tabular-nums focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
                value={bellWithinMinutes}
                onChange={(e) => {
                  const v = parseInt(e.target.value, 10);
                  if (!Number.isFinite(v)) return;
                  dispatch(
                    setInternalSettingPartial({
                      advanceOrderBellUrgentWithinMinutes: Math.min(
                        30,
                        Math.max(1, v),
                      ),
                    }),
                  );
                }}
              />
            </div>
            <div className="flex w-full justify-between items-center bg-white px-4 py-4 my-4 rounded-md gap-3">
              <span className="font-bold text-sm shrink min-w-0 pr-2">
                {STRINGS.advanceOrderBellUrgentChimeCount}
              </span>
              <input
                type="number"
                min={1}
                max={10}
                inputMode="numeric"
                className="h-9 w-[5.5rem] shrink-0 rounded border border-gray-300 px-2 text-center text-sm tabular-nums focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
                value={bellChimeCount}
                onChange={(e) => {
                  const v = parseInt(e.target.value, 10);
                  if (!Number.isFinite(v)) return;
                  dispatch(
                    setInternalSettingPartial({
                      advanceOrderBellUrgentChimeCount: Math.min(
                        10,
                        Math.max(1, v),
                      ),
                    }),
                  );
                }}
              />
            </div>
          </>
        ) : null}
      </div>
    </div>
  );
}
export default AppSettings;
