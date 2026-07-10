import moment from 'moment';
import { useContext, useEffect, useState } from 'react';
import {
  customerMasterSlaveApi,
  useSeedCustomersMutation,
} from 'renderer/hooks/masterSlaveHooksSlices/customer/customer.api';
import { useAppDispatch, useAppSelector } from 'renderer/hooks/useRedux';
import { NetworkContext } from 'renderer/lib/context/NetworkInfoContext';
import { customerApi } from 'renderer/screens/customer/customer.api';
import { changeRefetch } from 'renderer/screens/customer/customer.slice';
import { userWhite } from 'utils/icons';
import { STRINGS } from 'utils/language/en';

const getStoreAddressString = (address: any) => {
  if (address && address?.length > 0 && address[0].length > 0) {
    const defaultAddress = address[0][0];
    return defaultAddress?.address;
  }
  return '';
};

function Footer() {
  const { store, employee, terminal, orderId } = useAppSelector(
    (state) => state.store,
  );

  const dispatch = useAppDispatch();
  const refetchData = useAppSelector((state) => state.customer.refetch);
  const [syncTime, setSyncTime] = useState(null);
  const [seedCustomers] = useSeedCustomersMutation();
  const isNetworkOnline = useContext(NetworkContext);

  useEffect(() => {
    async function fetchSyncTime() {
      const storedSyncTime = await window.app.getFromStorage('syncTime');
      setSyncTime(storedSyncTime);
    }

    fetchSyncTime();
    const pollingInterval = setInterval(fetchSyncTime, 120000);
    return () => clearInterval(pollingInterval);
  }, []);
  useEffect(() => {
    const syncCustomers = async () => {
      const PAGE_SIZE = 1000;
      let page = 1;
      let clearFirst = true;

      while (true) {
        const queryRef = dispatch(
          customerApi.endpoints.fetchCustomers.initiate(
            {
              page,
              pageSize: PAGE_SIZE,
              searchQuery: '',
            },
            { forceRefetch: true },
          ),
        );
        const customersResponse: any = await queryRef.unwrap();
        queryRef.unsubscribe();

        const items = customersResponse?.response?.items || [];
        if (!items.length) break;

        await seedCustomers({
          customers: items,
          clearFirst,
        });
        clearFirst = false;

        const totalCount = Number(customersResponse?.response?.totalCount ?? 0);
        if (totalCount > 0 && page * PAGE_SIZE >= totalCount) break;
        page += 1;
      }

      if (refetchData) {
        dispatch(customerMasterSlaveApi.util.invalidateTags(['customer']));
        dispatch(changeRefetch(false));
      }
    };
    if (isNetworkOnline) {
      syncCustomers();
    }
  }, [isNetworkOnline, refetchData]);
  return (
    <footer className="bg-gray-800 shadow h-[3vh] w-[100%] px-2 lg:px-4 flex items-center justify-between overflow-hidden relative z-50">
      <div className="divide-x-2 divide-gray-dark flex items-center flex-shrink-0 min-w-0">
        <span className="text-[10px] lg:text-xs text-gray px-1 lg:px-2 whitespace-nowrap">
          Friday
        </span>
        <span className="text-[10px] lg:text-xs text-gray px-1 lg:px-2 whitespace-nowrap hidden xl:inline">
          All Rights Reserved. © Friday POS
        </span>
        <span className="text-[10px] lg:text-xs text-gray px-1 lg:px-2 whitespace-nowrap hidden lg:inline">
          <a href="https://friday.com/" className="hover:underline">
            www.fridaypos.com
          </a>
        </span>
        <span className="text-[10px] lg:text-xs text-gray px-1 lg:px-2 whitespace-nowrap">
          {orderId ? `OrderId - (${orderId})` : null}
        </span>
        <span className="text-[10px] lg:text-xs text-gray px-1 lg:px-2 whitespace-nowrap hidden xl:inline">
          {syncTime &&
            `${STRINGS.lastSync}: ${moment(syncTime).format('dddd')} - ${moment(syncTime).format('HH:mm')}`}
        </span>
        <span className="text-[10px] lg:text-xs text-gray px-1 lg:px-2 whitespace-nowrap inline xl:hidden">
          {syncTime &&
            `${STRINGS.lastSync}: ${moment(syncTime).format('HH:mm')}`}
        </span>
      </div>
      <div className="divide-x-2 divide-gray-dark flex items-center flex-shrink-0 min-w-0">
        <span className="flex text-[10px] lg:text-xs text-gray px-1 lg:px-2 items-center whitespace-nowrap">
          <img
            src={userWhite}
            alt="user"
            className="w-3 h-3 lg:w-4 lg:h-4 mr-0.5 lg:mr-1 flex-shrink-0"
          />
          <span className="break-words max-w-[80px] lg:max-w-none">
            {employee.name}
          </span>
        </span>
        <span className="flex text-[10px] lg:text-xs text-gray px-1 lg:px-2 items-center whitespace-nowrap">
          <svg
            xmlns="http://www.w3.org/2000/svg"
            fill="none"
            viewBox="0 0 24 24"
            strokeWidth="1.5"
            stroke="currentColor"
            className="w-3 h-3 lg:w-4 lg:h-4 mr-0.5 lg:mr-1 flex-shrink-0"
          >
            <path
              stroke-linecap="round"
              stroke-linejoin="round"
              d="M9 17.25v1.007a3 3 0 0 1-.879 2.122L7.5 21h9l-.621-.621A3 3 0 0 1 15 18.257V17.25m6-12V15a2.25 2.25 0 0 1-2.25 2.25H5.25A2.25 2.25 0 0 1 3 15V5.25m18 0A2.25 2.25 0 0 0 18.75 3H5.25A2.25 2.25 0 0 0 3 5.25m18 0V12a2.25 2.25 0 0 1-2.25 2.25H5.25A2.25 2.25 0 0 1 3 12V5.25"
            />
          </svg>
          <span className="break-words max-w-[80px] lg:max-w-none">
            {terminal.name}
          </span>
        </span>
        <span className="flex text-[10px] lg:text-xs text-gray px-1 lg:px-2 items-center whitespace-nowrap hidden md:flex">
          <svg
            xmlns="http://www.w3.org/2000/svg"
            fill="none"
            viewBox="0 0 24 24"
            strokeWidth="1.5"
            stroke="currentColor"
            className="w-3 h-3 lg:w-4 lg:h-4 mr-0.5 lg:mr-1 flex-shrink-0"
          >
            <path
              stroke-linecap="round"
              stroke-linejoin="round"
              d="M15 10.5a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z"
            />
            <path
              stroke-linecap="round"
              stroke-linejoin="round"
              d="M19.5 10.5c0 7.142-7.5 11.25-7.5 11.25S4.5 17.642 4.5 10.5a7.5 7.5 0 1 1 15 0Z"
            />
          </svg>
          <span className="break-words max-w-[100px] xl:max-w-none">
            {getStoreAddressString(store.address)}
          </span>
        </span>
        <div className="flex justify-center items-center px-1 lg:px-2 whitespace-nowrap">
          <div
            className={`w-[8px] h-[8px] lg:w-[10px] lg:h-[10px] rounded-full flex-shrink-0 ${isNetworkOnline ? 'bg-green-400' : 'bg-gray-200'} `}
          />
          <span className="text-[10px] lg:text-xs text-gray px-0.5 lg:px-1">
            {isNetworkOnline ? STRINGS.online : STRINGS.offline}
          </span>
        </div>
      </div>
    </footer>
  );
}

export default Footer;
