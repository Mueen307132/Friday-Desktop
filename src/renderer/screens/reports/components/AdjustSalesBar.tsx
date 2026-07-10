import { STRINGS } from 'utils/language/en';
import STORE_SHIFT from 'utils/types/StoreShift';
import SalesItemWrapper from './SalesItemWrapper';
import { useAdjustmentReportsQuery } from 'renderer/hooks/masterSlaveHooksSlices/reports/reports.api';
import { DecoratedPrice } from 'utils/helper';

function AdjustmentSalesBar({ opening }: { opening: STORE_SHIFT }) {
  const { data, isLoading, isFetching } = useAdjustmentReportsQuery(opening, {
    refetchOnMountOrArgChange: true,
  });

  return (
    <div className="w-full">
      {isLoading || isFetching ? null : (
        <div className="grid grid-cols-4 gap-2">
          <SalesItemWrapper
            count={data?.digitalSales?.count}
            price={data?.digitalSales?.sale}
            label={STRINGS.cardSales}
            background="bg-amber-100"
            iconHide
            type="custom"
          />
          <SalesItemWrapper
            count={data?.cashSales?.count}
            price={data?.cashSales?.sale}
            label={STRINGS.cashSales}
            background="bg-amber-100"
            iconHide
            type="custom"
          />
          {/* Refunded tile — shows total + cash/card breakdown */}
          <div className="relative min-h-[160px] max-h-[20vh] rounded-xl border border-gray-200 shadow-sm flex flex-col items-center justify-center text-center px-4 py-4 gap-3 bg-primary-xlight">
            <span className="text-base font-semibold uppercase tracking-wide text-gray-600 max-[1300px]:text-sm w-full">
              {STRINGS.refundedSales}
            </span>
            <div className="flex flex-col items-center gap-1 w-full">
              <span className="text-3xl font-extrabold text-gray-900 tabular-nums max-[1300px]:text-2xl">
                {DecoratedPrice(data?.refundedOrders?.sale ?? 0)}
              </span>
              <span className="text-xs font-medium text-gray-500">
                Orders: {data?.refundedOrders?.count ?? 0}
              </span>
              <div className="flex gap-3 mt-1 text-xs text-gray-500">
                <span>Cash: {DecoratedPrice(data?.cashRefundedOrders?.sale ?? 0)}</span>
                <span>Card: {DecoratedPrice(data?.digitalRefundedOrders?.sale ?? 0)}</span>
              </div>
            </div>
          </div>
          <SalesItemWrapper
            price={data?.completedSales}
            label={STRINGS.completedSales}
            background="bg-primary-xlight"
            iconHide
            type="custom"
          />
        </div>
      )}
    </div>
  );
}

export default AdjustmentSalesBar;
