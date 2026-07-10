import { STRINGS } from 'utils/language/en';
import STORE_SHIFT from 'utils/types/StoreShift';
import SalesItemWrapper from './SalesItemWrapper';
import { useTotalSalesReportsQuery } from 'renderer/hooks/masterSlaveHooksSlices/reports/reports.api';

function SalesBar({ opening }: { opening: STORE_SHIFT }) {
  const { data, isLoading, isFetching } = useTotalSalesReportsQuery(opening, {
    refetchOnMountOrArgChange: true,
  });
  return (
    <div className="mx-auto w-full">
      {isLoading || isFetching ? null : (
        <div className="grid grid-cols-4 gap-2">
          <SalesItemWrapper
            price={data?.customerServed}
            label={STRINGS.ordersCount}
            background="bg-primary-xlight"
            iconHide
            type="text"
          />
          <SalesItemWrapper
            price={data?.opening?.sale}
            label={STRINGS.openingCash}
            background="bg-gray-200"
            iconHide
            type="custom"
          />
          <SalesItemWrapper
            price={data?.cashTracking?.sale}
            label={STRINGS.cashTakings}
            background="bg-gray-200"
            iconHide
            type="custom"
          />
          <SalesItemWrapper
            price={data?.completed?.sale}
            label={STRINGS.expectedInDrawer}
            background="bg-gray-200"
            iconHide
            type="custom"
          />
        </div>
      )}
    </div>
  );
}

export default SalesBar;
