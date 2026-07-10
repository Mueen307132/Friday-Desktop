import { useContext, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Button from 'renderer/components/Button';
import { useStartTodayShiftMutation } from 'renderer/hooks/masterSlaveHooksSlices/employee/employee.api';
import { useAppDispatch, useAppSelector } from 'renderer/hooks/useRedux';
import {
  OpenShitContext,
  OpenShitDispatchContext,
} from 'renderer/lib/context/OpenShiftContext';
import APP_ROUTES from 'renderer/lib/navigation/Routes';
import { replaceFirstDigit } from 'renderer/screens/order/helper.order';
import { setEmployee, setOrderId } from 'renderer/screens/store/store.slice';
import { DecoratedPrice, GetDefaultCurrencySymbol } from 'utils/helper';
import { arrowRight } from 'utils/icons';
import { STRINGS } from 'utils/language/en';

function OpeningBalanceModal() {
  const dispatch = useAppDispatch();
  const { employee } = useAppSelector((state) => state.store);
  const [price, setPrice] = useState('');
  const open = useContext(OpenShitContext);
  const navigate = useNavigate();
  const [startTodayShift] = useStartTodayShiftMutation();
  const setOpenShift = useContext(OpenShitDispatchContext);
  const thisTerminal = useAppSelector((state) => state.store.terminal) as any;

  if (!open) return <div className="absolute" />;

  const handleKeyClick = (key: string) => {
    const value = `${price}${key}`
      .replace(/[^0-9.]/g, '')
      .replace(/(\..*)\./g, '$1');
    if (price.split('.')[1]?.length !== 2) {
      setPrice(value);
    }
  };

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

  const onOpenShift = async () => {
    await startTodayShift({
      employeeId: employee?.id,
      openingBalance: parseFloat(price === '' ? '0' : price),
      isMaster: thisTerminal?.isMaster,
    });
    const storeData = await window.app.getFromStorage('store-config');
    dispatch(
      setOrderId(
        replaceFirstDigit(
          1001,
          JSON.parse(storeData).terminals.sequenceNumber ||
            JSON.parse(storeData).terminals.id,
        ),
      ),
    );
    navigate(APP_ROUTES.menuFullPath);
    setOpenShift(false);
    setPrice('');
  };

  const onLogout = () => {
    dispatch(
      setEmployee({
        id: '',
        name: '',
      }),
    );
    setOpenShift(false);
    setPrice('');
  };
  const defaultCurrency = GetDefaultCurrencySymbol() || 'Rs.';

  return (
    <div className="fixed inset-0 z-10 flex items-center justify-center bg-fade">
      <div className="absolute bg-white rounded-lg w-[400px] ">
        <div className="flex justify-center bg-gray-light rounded-t-lg p-1">
          <span className="text-lg font-bold">{STRINGS.openDrawerHeading}</span>
        </div>
        <div className="px-6 py-4 flex flex-col items-center">
          <span className="text-center text-lg pb-2">
            {STRINGS.enterOpeningDrawer}
          </span>
          <div className="flex justify-between items-center border border-2 border-gray-300 p-3 rounded  text-2xl font-semibold text-center placeholder-gray-dark w-[90%]">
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

          <div className="w-[90%] py-4">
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

          <div className="flex py-2 w-[90%] gap-4">
            <Button
              customClass="w-full h-[50px] bg-red text-lg"
              onClick={onLogout}
              label={STRINGS.logout}
            />
            <Button
              customClass="w-full h-[50px] text-lg"
              onClick={onOpenShift}
              label="Open"
              icon={arrowRight}
            />
          </div>
        </div>
      </div>
    </div>
  );
}

export default OpeningBalanceModal;
