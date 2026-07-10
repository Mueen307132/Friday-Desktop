import { useGetSalesSummaryQuery } from 'renderer/hooks/masterSlaveHooksSlices/reports/reports.api';
import { DecoratedPrice } from 'utils/helper';
import { cashWhite } from 'utils/icons';
import { STRINGS } from 'utils/language/en';
import { XZReportGeneral } from 'utils/types';
import STORE_SHIFT from 'utils/types/StoreShift';

function Heading({ label, icon }: { label: string; icon: string }) {
  return (
    <div className="flex gap-2 items-center">
      <img src={icon} alt="cash-white" className="w-[25px]" />
      <span className="uppercase text-white">{label}</span>
    </div>
  );
}

function Line({ label, price }: { label: string; price: number }) {
  return (
    <div className="flex items-center justify-between py-2">
      <span className="text-white font-light">{label}:</span>
      <span className="text-white font-light">
        {DecoratedPrice(price ?? 0)}
      </span>
    </div>
  );
}

function Divider() {
  return <div className="w-full border border-gray-800" />;
}

function CashSalesContainer({ data }: { data: XZReportGeneral }) {
  return (
    <div className="pb-6">
      <Heading icon={cashWhite} label={STRINGS.cash} />
      <Line label={STRINGS.in} price={data?.cashIn ?? 0} />
      <Divider />
      <Line label={STRINGS.refund} price={data?.refundedCash || 0} />

      {/* <Divider /> */}
      {/* <Line label={STRINGS.onlineReceipt} price={data?.onlineReciepts} /> */}
      <Divider />
      <Line label={STRINGS.expenses} price={data?.expenses ?? 0} />
      <Divider />
      <Line
        label={STRINGS.deliveryCharges}
        price={data?.deliveryCharges ?? 0}
      />
      <Divider />
      <Line label={STRINGS.expectedAmount} price={data?.expectedAmount ?? 0} />
    </div>
  );
}

function CardSalesContainer({ data }: { data: XZReportGeneral }) {
  return (
    <div className="pb-6 pt-5">
      <Heading icon={cashWhite} label={STRINGS.card} />
      <Line label={STRINGS.in} price={(data?.cardTotal ?? 0) + (data?.refundedCard ?? 0)} />
      <Divider />
      <Line label={STRINGS.refund} price={data?.refundedCard ?? 0} />
      <Divider />
      <Line label={STRINGS.expectedAmount} price={data?.cardTotal ?? 0} />
    </div>
  );
}

function DiscountSalesContainer({ data }: { data: XZReportGeneral }) {
  return (
    <div className="pb-6 pt-5">
      <Heading icon={cashWhite} label={STRINGS.discount} />
      <Line label={STRINGS.expectedAmount} price={data?.discount ?? 0} />
      <Divider />
      <Line label={STRINGS.tips} price={data?.tips ?? 0} />
    </div>
  );
}

function AmountRightBar({ opening }: { opening: STORE_SHIFT }) {
  const { data, isLoading, isFetching } = useGetSalesSummaryQuery(opening, {
    refetchOnMountOrArgChange: true,
  });
  return (
    <div className="bg-black w-full h-full p-4 rounded-lg">
      {isLoading || isFetching ? null : (
        <>
          <CashSalesContainer data={data} />
          <CardSalesContainer data={data} />
          <DiscountSalesContainer data={data} />
        </>
      )}
    </div>
  );
}
export default AmountRightBar;
