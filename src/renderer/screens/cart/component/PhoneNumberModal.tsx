import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useLazyFetchAllCustomersQuery } from 'renderer/hooks/masterSlaveHooksSlices/customer/customer.api';
import { useAppDispatch, useAppSelector } from 'renderer/hooks/useRedux';
import APP_ROUTES from 'renderer/lib/navigation/Routes';
import {
  setAddressesOptions,
  setCustomer,
  setCustomerLabel,
  setTempPhoneNumber,
} from 'renderer/screens/customer/customer.slice';
import { setAdvancedOrderFlow } from 'renderer/screens/menu/menu.slice';
import { btnClose } from 'utils/icons';
import { STRINGS } from 'utils/language/en';

function PhoneNumberModal({
  onCloseModal,
  /** Advance order: customer found in search — open schedule modal next. */
  onAdvanceOrderCustomerFound,
  /** Advance order: no match — open add-customer modal next (stay on menu). */
  onAdvanceOrderNeedNewCustomer,
}: {
  onCloseModal: () => void;
  onAdvanceOrderCustomerFound?: () => void;
  onAdvanceOrderNeedNewCustomer?: () => void;
}) {
  const isAdvancedOrder = useAppSelector((s) => s.menu.isAdvancedOrder);
  const advancedOrderQuickKind = useAppSelector(
    (s) => s.menu.advancedOrderQuickKind,
  );
  const { store } = useAppSelector((state) => state.store);
  const [number, setNumber] = useState(
    store?.address[0][0]?.country === 'Pakistan' ? '+92' : '+1',
  );
  const [loadingCallerId, setLoadingCallerId] = useState(false);
  const [inputError, setInputError] = useState('');

  const clearError = () => setInputError('');

  const fillFromCallerId = async () => {
    setLoadingCallerId(true);
    clearError();
    try {
      const callerId = await window.app.getLastCallerId();
      if (callerId) {
        setNumber(callerId);
      } else {
        setInputError('No caller ID available yet.');
      }
    } finally {
      setLoadingCallerId(false);
    }
  };

  const [fetchCustomers] = useLazyFetchAllCustomersQuery();
  const dispatch = useAppDispatch();

  const dismissModal = () => {
    if (isAdvancedOrder) {
      dispatch(setAdvancedOrderFlow({ active: false }));
    }
    onCloseModal();
  };

  const handleDelete = () => {
    setNumber((prevPin) => prevPin.slice(0, -1));
  };
  const navigate = useNavigate();

  const handleKeyClick = (key: string) => {
    if (/^[0-9+]*$/.test(key)) {
      setNumber((prevPin) => prevPin + key);
    }
  };
  const searchCustomer = async () => {
    const customer = await fetchCustomers({
      pageIndex: 1,
      pageSize: 1,
      SearchKeyword: number,
    });
    if (customer?.data?.result?.length > 0) {
      const val = customer.data.result[0];
      const customerData = {
        firstName: val?.firstName,
        lastName: val?.lastName,
        phoneNumber: val?.phoneNumber,
        email: val?.email,
        address: null,
        recordId: val?.recordId,
        customerId: val?.id,
      };
      dispatch(setAddressesOptions(val?.customerAddresses));
      dispatch(setCustomer(customerData));

      if (isAdvancedOrder && onAdvanceOrderCustomerFound) {
        onAdvanceOrderCustomerFound();
      }
      onCloseModal();
    } else {
      dispatch(setTempPhoneNumber(`${number}`));
      if (isAdvancedOrder && onAdvanceOrderNeedNewCustomer) {
        onAdvanceOrderNeedNewCustomer();
        onCloseModal();
      } else {
        navigate(APP_ROUTES.addCustomerFull);
        onCloseModal();
      }
    }
  };
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-fade">
      <div className="absolute bg-stone-100 p-4 rounded-lg h-[600px] w-[420px]">
        <div className="flex flex-col space-y-5 static">
          <div className="w-full text-center">
            <p className="font-medium uppercase">
              {isAdvancedOrder
                ? advancedOrderQuickKind === 'list'
                  ? 'Advance order list — Customer'
                  : 'Advance order — Customer'
                : STRINGS.customer}
            </p>
          </div>
          <div className="py-2 flex flex-col text-center justify-between h-[520px]">
            <input
              type="text"
              value={number}
              autoFocus
              onChange={(e) => {
                const value = e.target.value.replace(/[^0-9+]/g, '');
                setNumber(value);
                if (inputError) clearError();
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  if (number.trim().length > 5) { clearError(); searchCustomer(); }
                  else setInputError('Please enter at least 5 digits');
                }
              }}
              className={`p-2 border rounded ${inputError ? 'border-red-400' : 'border-gray-300'}`}
              placeholder={
                isAdvancedOrder
                  ? 'Customer number for advance order'
                  : 'Enter Customer Number'
              }
            />
            {inputError && (
              <p className="text-red-500 text-xs mt-1">{inputError}</p>
            )}
            <div className="flex items-center justify-center gap-3">
              <button
                disabled={number === ''}
                className="px-4 bg-primary max-w-[150px] py-2 text-white rounded-md"
                onClick={() => {
                  if (number.trim().length > 5) { clearError(); searchCustomer(); }
                  else setInputError('Please enter at least 5 digits');
                }}
              >
                Search
              </button>
              <button
                type="button"
                disabled={loadingCallerId}
                className="px-4 py-2 bg-emerald-500 hover:bg-emerald-600 text-white rounded-md text-sm font-semibold disabled:opacity-60"
                onClick={fillFromCallerId}
              >
                {loadingCallerId ? '...' : '📞 Use Caller ID'}
              </button>
            </div>
            <div className="grid grid-cols-3 gap-4">
              {[7, 8, 9, 4, 5, 6, 1, 2, 3, 0, '<-'].map((key) => (
                <button
                  key={key}
                  type="button"
                  className={`bg-gray hover:bg-gray-dark py-6 rounded transition duration-300 text-2xl ${key === 0 ? 'col-span-2' : ''}`}
                  onClick={() =>
                    key === '<-' ? handleDelete() : handleKeyClick(String(key))
                  }
                >
                  {key}
                </button>
              ))}
            </div>
          </div>
        </div>
        <div
          className="cursor-pointer hover:shadow-sm absolute top-3 right-2 w-[30px]"
          onClick={dismissModal}
          aria-hidden
        >
          <img src={btnClose} alt="close-btn" />
        </div>
      </div>
    </div>
  );
}

export default PhoneNumberModal;
