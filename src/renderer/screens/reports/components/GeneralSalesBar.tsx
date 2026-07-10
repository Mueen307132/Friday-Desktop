import { STRINGS } from 'utils/language/en';
import STORE_SHIFT from 'utils/types/StoreShift';
import SalesItemWrapper from './SalesItemWrapper';
import { useGeneralReportsQuery } from 'renderer/hooks/masterSlaveHooksSlices/reports/reports.api';

function GeneralSalesBar({ opening }: { opening: STORE_SHIFT }) {
  const { data, isLoading, isFetching } = useGeneralReportsQuery(opening, {
    refetchOnMountOrArgChange: true,
  });
  return (
    <div className="mx-auto w-full">
      {isLoading || isFetching ? null : (
        <div className="grid grid-cols-4 gap-2">
          <SalesItemWrapper
            count={data?.deliverySales?.count}
            price={data?.deliverySales?.sale}
            label={STRINGS.deliverySales}
            iconHide
            type="custom"
          />
          {/* <SalesItemWrapper
          count={data?.onlineSales.count}
          price={data?.onlineSales.sale}
          label={STRINGS.wlaSales}
          background="bg-sky-100"
          iconHide
          type="custom"
        /> */}
          <SalesItemWrapper
            count={data?.takeAwaySales?.count}
            price={data?.takeAwaySales?.sale}
            label={STRINGS.takeawaySales}
            background="bg-amber-100"
            iconHide
            type="custom"
          />
          {/* <SalesItemWrapper
            count={data?.dineInSales?.count}
            price={data?.dineInSales?.sale}
            label={STRINGS.dineInSales}
            background="bg-amber-100"
            iconHide
            type="custom"
          /> */}
          <SalesItemWrapper
            price={data?.voidedOrders?.sale}
            count={data?.voidedOrders?.count}
            label={STRINGS.voidedSales}
            background="bg-primary-xlight"
            iconHide
            type="custom"
          />
          <SalesItemWrapper
            count={data?.failedTakeAway?.count}
            price={data?.failedTakeAway?.sale}
            label={STRINGS.failedTakeAway}
            background="bg-red-200"
            iconHide
            type="custom"
          />
        </div>
      )}
    </div>
  );
}

export default GeneralSalesBar;
