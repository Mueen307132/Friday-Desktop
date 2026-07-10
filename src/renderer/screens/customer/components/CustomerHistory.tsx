import { useLocation } from 'react-router-dom';
import { useGetCustomerOrdersQuery } from 'renderer/screens/order/order.api';
import { useState, useMemo } from 'react';

import Loader from 'renderer/components/Loader';

import CustomersHistoryTable from 'renderer/components/feature/customer/CustomersHistory.table';

const PAGE_SIZE = 10;

const CustomerHistory = () => {
  const { state } = useLocation();
  const [pageIndex, setPageIndex] = useState(1);

  const customerId = state?.customer?.recordId;
  const { data, isLoading, isFetching } = useGetCustomerOrdersQuery(
    { customerId, pageIndex },
    { skip: !customerId },
  );

  // API returns { items: Order[], totalCount: number } or array for backward compat
  const rawItems = data?.items ?? (Array.isArray(data) ? data : []);
  const totalCount =
    data?.totalCount ?? (Array.isArray(data) ? data.length : 0);

  const sortedData = useMemo(() => {
    if (!rawItems || rawItems.length === 0) return [];
    return [...rawItems]
      .sort((a, b) => {
        const dateA = new Date(a.date).getTime();
        const dateB = new Date(b.date).getTime();
        return dateB - dateA;
      })
      .filter((item) => item.isRefunded === false);
  }, [rawItems]);

  const totalPages = Math.max(1, Math.ceil(totalCount / PAGE_SIZE));
  const hasPagination = totalCount > PAGE_SIZE;

  const getPageNumbers = () => {
    const pages: (number | 'ellipsis')[] = [];
    if (totalPages <= 7) {
      for (let i = 1; i <= totalPages; i += 1) pages.push(i);
    } else {
      pages.push(1);
      if (pageIndex > 3) pages.push('ellipsis');
      for (
        let i = Math.max(2, pageIndex - 1);
        i <= Math.min(totalPages - 1, pageIndex + 1);
        i += 1
      ) {
        if (!pages.includes(i)) pages.push(i);
      }
      if (pageIndex < totalPages - 2) pages.push('ellipsis');
      if (totalPages > 1 && !pages.includes(totalPages)) pages.push(totalPages);
    }
    return pages;
  };

  if (isLoading) return <Loader />;
  return (
    <CustomersHistoryTable
      data={sortedData}
      isLoading={isFetching}
      pageIndex={pageIndex}
      totalPages={totalPages}
      totalCount={totalCount}
      hasPagination={hasPagination}
      getPageNumbers={getPageNumbers}
      onPageChange={setPageIndex}
    />
  );
};
export default CustomerHistory;
