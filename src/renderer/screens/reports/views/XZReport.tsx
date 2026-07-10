import { useEffect, useState } from 'react';
import STORE_SHIFT from 'utils/types/StoreShift';
import AdjustmentSalesBar from '../components/AdjustSalesBar';
import AmountRightBar from '../components/AmountRightBar';
import GeneralSalesBar from '../components/GeneralSalesBar';
import SalesBar from '../components/SalesBar';
import XZReportBottomBar from '../components/XZRreportBottomBar';
import { useStoreShiftListQuery } from 'renderer/hooks/masterSlaveHooksSlices/order/order.api';

function XZReport() {
  // const [opening, setOpening] = useState<STORE_SHIFT>();

  const { data: opening } = useStoreShiftListQuery(
    {},
    { refetchOnMountOrArgChange: true },
  );
  return (
    <div className="p-4 flex flex-col h-full gap-4 overflow-auto">
      <div className="flex gap-4 w-full">
        <div className="w-[70%] gap-2 flex flex-col ">
          <GeneralSalesBar opening={opening as STORE_SHIFT} />
          <AdjustmentSalesBar opening={opening as STORE_SHIFT} />
          <SalesBar opening={opening as STORE_SHIFT} />
          <XZReportBottomBar opening={opening as STORE_SHIFT} />
        </div>
        <div className="w-[30%]">
          <AmountRightBar opening={opening as STORE_SHIFT} />
        </div>
      </div>
    </div>
  );
}

export default XZReport;
