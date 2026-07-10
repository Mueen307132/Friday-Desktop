import { TABLE_DATA_TYPE } from 'renderer/components/Table';
import { STRINGS } from 'utils/language/en';
import { cartBtn, customerHistory, editBtn } from 'utils/icons';
import { useContext, useEffect, useState, useCallback } from 'react';
import { useAppDispatch, useAppSelector } from 'renderer/hooks/useRedux';
import { useNavigate } from 'react-router-dom';
import APP_ROUTES from 'renderer/lib/navigation/Routes';
import PaginatedTable from 'renderer/components/Table/PaginatedTable';
import CustomerTabHeader from './components/CustomerTabHeader';
import { setAddressesOptions, setCustomer } from './customer.slice';
import { NetworkContext } from 'renderer/lib/context/NetworkInfoContext';
import { useFetchAllCustomersQuery } from 'renderer/hooks/masterSlaveHooksSlices/customer/customer.api';

const CustomerTableConfig = [
  {
    name: STRINGS.name,
    key: 'customerName',
    customCss: 'w-[15%]',
    type: TABLE_DATA_TYPE.text,
  },
  // {
  //   name: STRINGS.lastVisited,
  //   key: 'lastVisit',
  //   customCss: 'w-[13%]',
  //   type: TABLE_DATA_TYPE.date,
  // },
  {
    name: STRINGS.averageSpent,
    key: 'averageSpent',
    customCss: 'w-[13%]',
    type: TABLE_DATA_TYPE.currency,
  },
  {
    name: STRINGS.customerSince,
    key: 'customerSince',
    customCss: 'w-[13%]',
    type: TABLE_DATA_TYPE.date,
  },
  {
    name: STRINGS.email,
    key: 'email',
    customCss: 'w-[15%]',
    type: TABLE_DATA_TYPE.text,
    renderer: (row: any) => <span>{row?.email ? row?.email : '-'}</span>,
  },
  {
    name: STRINGS.mobileNumber,
    key: 'phoneNumber',
    customCss: 'w-[15%]',
    type: TABLE_DATA_TYPE.text,
  },
  {
    name: STRINGS.actions,
    key: 'Action',
    customCss: 'w-[20%]',
    type: TABLE_DATA_TYPE.component,
  },
];

function ActionComponent({ row }: any) {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const thisTerminal = useAppSelector((state) => state.store.terminal) as any;
  const isNetworkOnline = useContext(NetworkContext);

  const onAddToCart = () => {
    const addrObj = row?.customerAddresses?.[0];
    const addrStr = addrObj?.address;
    const cityStr = addrObj?.city?.name;
    const address = addrStr
      ? [addrStr, cityStr].filter(Boolean).join(' ')
      : null;
    const customer = {
      firstName: row?.firstName,
      lastName: row?.lastName,
      phoneNumber: row?.phoneNumber,
      address: null,
      email: row?.email,
      recordId: row?.recordId,
      customerId: row?.id,
    };
    dispatch(setAddressesOptions(row?.customerAddresses || []));
    dispatch(setCustomer(customer));
    navigate(APP_ROUTES.menu);
  };

  const onEdit = () => {
    navigate(`${APP_ROUTES.editCustomerFull}/${row?.id}`, {
      state: {
        customer: { ...row, customerId: row?.id },
      },
    });
  };
  const onVewHistory = () => {
    navigate(`/protected/customer/history/${row?.id}`, {
      state: {
        customer: { ...row, customerId: row?.id },
      },
    });
  };

  return (
    <div className="flex gap-2">
      <div
        className="w-[50px] cursor-pointer"
        onClick={onAddToCart}
        aria-hidden
      >
        <img src={cartBtn} alt="btn-cart" />
      </div>
      {thisTerminal?.isMaster || isNetworkOnline ? (
        <div className="w-[50px] cursor-pointer" onClick={onEdit} aria-hidden>
          <img src={editBtn} alt="btn-edit cursor-pointer" />
        </div>
      ) : null}
      {isNetworkOnline && (
        <div
          className="w-[50px] py-2 cursor-pointer border-2 border-gray-400 flex justify-center items-center rounded-lg hover:shadow"
          onClick={onVewHistory}
          aria-hidden
        >
          <img
            src={customerHistory}
            alt="btn-edit cursor-pointer"
            className="h-4 w-4"
          />
        </div>
      )}
    </div>
  );
}

const PAGE_SIZE = 20;
function Customer() {
  const refetchData = useAppSelector((state) => state.customer.refetch);

  const [filter, setFilter] = useState({
    page: 1,
    pageSize: PAGE_SIZE,
    searchQuery: '',
  });
  const [tableRows, setTableRows] = useState<Record<string, unknown>[]>([]);

  const {
    data: allCustomers,
    isFetching,
    refetch,
  } = useFetchAllCustomersQuery(
    {
      pageIndex: filter?.page,
      pageSize: filter?.pageSize,
      SearchKeyword: filter.searchQuery,
    },
    { refetchOnMountOrArgChange: true },
  );

  useEffect(() => {
    setFilter((f) => ({ ...f, page: 1 }));
    setTableRows([]);
    refetch();
  }, [refetchData, refetch]);

  useEffect(() => {
    if (!allCustomers) return;
    const result = allCustomers.result;
    if (filter.page === 1) {
      setTableRows(result ?? []);
      return;
    }
    if (!result?.length) return;

    setTableRows((prev) => {
      const seen = new Set(prev.map((r: any) => r.id));
      const next = [...prev];
      for (const row of result as any[]) {
        if (!seen.has(row.id)) {
          next.push(row);
          seen.add(row.id);
        }
      }
      return next;
    });
  }, [allCustomers, filter.page]);

  const onSearch = async (searchStr: string) => {
    setTableRows([]);
    setFilter({
      page: 1,
      pageSize: PAGE_SIZE,
      searchQuery: searchStr,
    });
  };

  const onFetchNext = useCallback((nextPage: number) => {
    setFilter((prev) => {
      if (nextPage <= prev.page) return prev;
      return { ...prev, page: nextPage };
    });
  }, []);
  return (
    <div className="h-full">
      <CustomerTabHeader setSearchQuery={onSearch} goMenu />
      <div className="h-[91%] w-full">
        <PaginatedTable
          config={CustomerTableConfig}
          effectRefreshStr={filter.searchQuery}
          currentPage={filter.page}
          isFetching={isFetching}
          data={tableRows}
          onFetchNext={onFetchNext}
          ActionComponent={ActionComponent}
          totalLength={allCustomers?.pagination?.totalItem}
        />
      </div>
    </div>
  );
}

export default Customer;
