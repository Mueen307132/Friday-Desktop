import { useContext, useState } from 'react';
import Button from 'renderer/components/Button';
import { useTotalSalesReportsQuery } from 'renderer/hooks/masterSlaveHooksSlices/reports/reports.api';
import { useAppDispatch, useAppSelector } from 'renderer/hooks/useRedux';
import { OpenShitDispatchContext } from 'renderer/lib/context/OpenShiftContext';
import socketConnection from 'renderer/lib/socket';
import { setActiveOrder } from 'renderer/screens/history/history.slice';
import { DecoratedPrice, GetDefaultCurrencySymbol } from 'utils/helper';
import { arrowRight, btnClose } from 'utils/icons';
import { STRINGS } from 'utils/language/en';
import { SHIFT_CLOSED } from 'utils/SocketEvents';
import STORE_SHIFT from 'utils/types/StoreShift';

type CURRENCY_NOTES_TYPE = {
  [key: string]: number;
};

const CURRENCY_NOTES: CURRENCY_NOTES_TYPE = {
  '10': 0,
  '20': 0,
  '50': 0,
  '100': 0,
  '500': 0,
  '1000': 0,
  '5000': 0,
};

function PriceItemContainer({
  label,
  amount,
}: {
  label: string;
  amount: number;
}) {
  const defaultCurrency = GetDefaultCurrencySymbol() || 'Rs.';

  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-col">
        <span className="font-medium">{label}</span>
        <span className="font-medium text-sm">{defaultCurrency}</span>
      </div>
      <span className="font-semibold">{DecoratedPrice(amount, false)}</span>
    </div>
  );
}

function NoteInputComponent({
  label,
  value,
  onChange,
}: {
  label: string;
  value: number;
  onChange: (value: number) => void;
}) {
  return (
    <div className="flex flex-row gap-2 w-full items-center">
      <span className="font-medium text-sm w-[100px] h-[40px] border-2 border-gray-dark px-1 py-2 text-center rounded-lg">
        {label}
      </span>
      <input
        type="number"
        className="w-full h-[40px] focus:outline-none focus-visible:outline-none border-2 border-gray-dark px-1 py-2 text-center rounded"
        placeholder="0.00"
        value={value}
        onChange={(e) => {
          onChange(parseInt(e.target.value, 10));
        }}
      />
    </div>
  );
}

function CloseDrawerModal({
  onCloseModal,
  opening,
  onHandlePrint,
}: {
  onCloseModal: () => void;
  opening: STORE_SHIFT;
  onHandlePrint: (actualAmount: number) => Promise<void>;
}) {
  const dispatch = useAppDispatch();
  const setOpenShift = useContext(OpenShitDispatchContext);
  const { usePaymentGateway } = useAppSelector(
    (state) => state.store.internalSetting,
  );
  const gwTerminals = useAppSelector((state) => state.paymentGateway.terminals);
  const [loading, setLoading] = useState(false);
  const [price, setPrice] = useState('');
  const [currencyNotes, setCurrencyNote] = useState(CURRENCY_NOTES);
  const { data, isLoading, isFetching } = useTotalSalesReportsQuery(opening, {
    refetchOnMountOrArgChange: true,
  });
  const handleKeyClick = (key: string) => {
    const value = `${price}${key}`
      .replace(/[^0-9.]/g, '')
      .replace(/(\..*)\./g, '$1');
    if (price.split('.')[1]?.length !== 2) {
      setPrice(value);
    }
  };
  if (isLoading || isFetching) '';
  const handleChange = (e: { target: { value: string } }) => {
    const formattedAmount = e.target.value
      .replace(/[^0-9.]/g, '')
      .replace(/(\..*)\./g, '$1');
    if (formattedAmount.split('.')[1]?.length > 2) {
      setPrice(
        parseFloat(formattedAmount)
          .toFixed(2)
          .replace(/\d(?=(\d{3})+\.)/g, '$&,'),
      );
    } else {
      setPrice(formattedAmount);
    }
  };
  const handleDelete = () => {
    setPrice((prevPin) => prevPin.slice(0, -1));
  };

  const onChangeCurrencyNoteValue = (key: string, value: number) => {
    setCurrencyNote({
      ...currencyNotes,
      [key]: value,
    });
  };

  const shortAmount =
    parseFloat(price === '' ? '0' : price) - (data?.completed?.sale ?? 0);

  const onCloseShift = async () => {
    setLoading(true);

    await onHandlePrint(price === '' ? 0 : parseFloat(price));

    await window.app.shiftClose({
      actualAmount: price === '' ? 0 : parseFloat(price),
      expectedAmount: data?.cashTracking?.sale,
      ...(usePaymentGateway && gwTerminals.length > 0
        ? { terminalConfigs: gwTerminals }
        : {}),
    });
    dispatch(setActiveOrder(0));
    setOpenShift(true);
    const storeData = (await window.app.getFromStorage('store-config')) as any;
    const thisTerminal = JSON.parse(storeData)?.terminals;
    if (!thisTerminal.isMaster) {
      const socket = socketConnection(thisTerminal?.ipAddress);
      socket.emit(SHIFT_CLOSED);
    }

    onCloseModal();
    setLoading(false);
  };
  const defaultCurrency = GetDefaultCurrencySymbol() || 'Rs.';

  return (
    <div className="fixed inset-0 z-10 flex items-center justify-center bg-fade">
      <div className="absolute bg-white rounded-lg w-[65%] max-w-[850px]">
        <div className="flex justify-between bg-gray-light rounded-t-lg p-1">
          <div className="hover:shadow-sm w-[30px]" />
          <span className="text-lg font-bold">
            {STRINGS.closeDrawerHeading}
          </span>
          <div
            className="cursor-pointer hover:shadow-sm  w-[30px]"
            onClick={onCloseModal}
            aria-hidden
          >
            <img src={btnClose} alt="close-btn" />
          </div>
        </div>
        <div className="px-6 py-4 flex flex-col items-center">
          <span className="text-center text-lg pb-2">
            {STRINGS.enterClosingDrawer}
          </span>
          <div className="flex justify-between items-center border border-2 border-gray-300 p-3 rounded  text-2xl font-semibold text-center placeholder-gray-dark w-[35%]">
            <span className="w-[10%] text-base text-start text-gray-dark">
              {defaultCurrency}
            </span>
            <input
              type="text"
              className="w-[65%] focus:outline-none focus-visible:outline-none"
              placeholder="0.00"
              value={price}
              onChange={handleChange}
            />
            {price ? (
              <svg
                xmlns="http://www.w3.org/2000/svg"
                fill="none"
                viewBox="0 0 24 24"
                strokeWidth="1.5"
                stroke="currentColor"
                className="w-6 h-6 cursor-pointer"
                onClick={() => handleDelete()}
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M12 9.75 14.25 12m0 0 2.25 2.25M14.25 12l2.25-2.25M14.25 12 12 14.25m-2.58 4.92-6.374-6.375a1.125 1.125 0 0 1 0-1.59L9.42 4.83c.21-.211.497-.33.795-.33H19.5a2.25 2.25 0 0 1 2.25 2.25v10.5a2.25 2.25 0 0 1-2.25 2.25h-9.284c-.298 0-.585-.119-.795-.33Z"
                />
              </svg>
            ) : (
              <div className="w-[10%]" />
            )}
          </div>

          <div className="flex justify-between gap-4 w-full px-4">
            <div className="w-[25%] py-4">
              {/* <div className="h-full max-h-[370px] flex flex-col justify-between p-2 overflow-auto">
                {Object.keys(currencyNotes).map((currency) => {
                  const current: number = currencyNotes[currency];
                  return (
                    <NoteInputComponent
                      key={currency}
                      label={currency}
                      value={current}
                      onChange={(value) => {
                        onChangeCurrencyNoteValue(currency, value);
                      }}
                    />
                  );
                })}
              </div> */}
            </div>
            <div className="w-[50%] py-4">
              <div className="grid grid-cols-3 gap-2">
                {[7, 8, 9, 4, 5, 6, 1, 2, 3, 0, '.'].map((key) => (
                  <button
                    key={key}
                    type="button"
                    className={`bg-gray hover:bg-gray-dark py-6 rounded transition duration-300 text-2xl ${key === 0 ? 'col-span-2' : ''}`}
                    onClick={() => handleKeyClick(String(key))}
                  >
                    {key}
                  </button>
                ))}
              </div>
            </div>
            <div className="w-[25%] py-4">
              <div className="h-full border-2 border-gray rounded-lg flex flex-col justify-between p-4">
                <PriceItemContainer
                  label={STRINGS.actualAmount}
                  amount={price === '' ? 0 : parseFloat(price)}
                />
                <PriceItemContainer
                  label={STRINGS.expectedAmount}
                  amount={data?.completed?.sale}
                />
                <PriceItemContainer
                  label={shortAmount > 0 ? STRINGS.over : STRINGS.short}
                  amount={shortAmount}
                />
              </div>
            </div>
          </div>
          <div className="w-[35%] py-2">
            <Button
              customClass="w-full h-[50px] bg-red text-lg"
              onClick={onCloseShift}
              label="Close"
              loading={loading}
              icon={arrowRight}
            />
          </div>
        </div>
      </div>
    </div>
  );
}

export default CloseDrawerModal;
