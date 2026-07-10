import { STRINGS } from 'utils/language/en';
import { printer, cash, drawer } from 'utils/icons';
import { showAlert } from 'renderer/utils/alert';
import { useState } from 'react';
import STORE_SHIFT from 'utils/types/StoreShift';

import getZReportTemplate from 'renderer/components/Printer/zReport';
import { useAppSelector } from 'renderer/hooks/useRedux';
import CloseDrawerModal from './CloseDrawerModal';
import SalesItemBtn from './SalesItemBtn';
import {
  useLazyDrawerCloseStatusQuery,
  useLazyGenerateXZReportQuery,
  useModifiedSalesQuery,
  useTotalSalesReportsQuery,
} from 'renderer/hooks/masterSlaveHooksSlices/reports/reports.api';
import CashExpenseModal from './CashExpenseModal';
import ModifiedSalesDetailModal from './ModifiedSalesDetailModal';
import SalesItemWrapper from './SalesItemWrapper';

function XZReportBottomBar({ opening }: { opening: STORE_SHIFT }) {
  const [isOpen, setOpen] = useState(false);
  const [expenseModal, setExpenseModal] = useState(false);
  const [modifiedSalesModalOpen, setModifiedSalesModalOpen] = useState(false);
  const { data, isLoading, isFetching } = useTotalSalesReportsQuery(opening, {
    refetchOnMountOrArgChange: true,
  });
  const { data: modifiedSalesData, isFetching: modifiedSalesFetching } =
    useModifiedSalesQuery(opening, {
      refetchOnMountOrArgChange: true,
    });
  const [getStateForClosing] = useLazyDrawerCloseStatusQuery();
  const [GenerateXZReportQuery] = useLazyGenerateXZReportQuery();
  const thisTerminal: any = useAppSelector((state) => state.store.terminal);

  const { terminal, employee } = useAppSelector((state) => state.store);

  const onCloseModal = () => setOpen(false);

  const onDrawerClose = async () => {
    const state: any = await getStateForClosing(0);
    if (state?.data?.isValid) {
      setOpen(true);
    } else {
      showAlert(state?.data?.error);
    }
  };

  const handlePrint = async ({
    isXReport,
    actualAmount,
  }: {
    isXReport: boolean;
    actualAmount: number;
  }) => {
    const result = await GenerateXZReportQuery({
      isXReport,
      actualAmount,
      openingBalance: opening?.openingBalance,
      terminalName: terminal?.name,
      employeeName: employee?.name,
      date: opening?.date,
      openingTime: opening?.openingTime,
      cashTrackingSale: data?.cashTracking?.sale,
    });
    if (result?.data?.payload) {
      const template = getZReportTemplate({
        isXReport,
        payload: result?.data?.payload,
      });
      const blob = new Blob([template], { type: 'text/html' });
      const url = URL.createObjectURL(blob);

      window.app.printComponent(url, (res) => {
        console.log('PRINTG COMPLETED', res);
      });
    }
  };
  const onPrintXReport = async () => {
    await handlePrint({ isXReport: true, actualAmount: 0 });
  };

  const openModifiedSalesModal = () => setModifiedSalesModalOpen(true);

  return (
    <div className="mx-auto w-full">
      <div className="grid grid-cols-4 gap-2">
        <SalesItemBtn
          label={STRINGS.cashExpenses}
          background="bg-sky-100"
          icon={cash}
          compact
          onClick={() => {
            setExpenseModal(true);
          }}
        />
        <SalesItemBtn
          label={STRINGS.printCurrentTotal}
          background="bg-amber-100"
          icon={printer}
          compact
          onClick={onPrintXReport}
        />
        {thisTerminal?.isMaster ? (
          <SalesItemBtn
            label={STRINGS.closeDrawer}
            background="bg-red-200"
            icon={drawer}
            compact
            onClick={onDrawerClose}
          />
        ) : null}
        {modifiedSalesFetching ? (
          <button
            type="button"
            className="h-[14vh] min-h-[120px] w-full cursor-pointer rounded-lg border border-gray-200 bg-emerald-50/80 animate-pulse"
            aria-label={STRINGS.modifiedSales}
            onClick={openModifiedSalesModal}
          />
        ) : (
          <SalesItemWrapper
            label={STRINGS.modifiedSales}
            count={modifiedSalesData?.count ?? 0}
            price={modifiedSalesData?.gross ?? 0}
            iconHide
            type="custom"
            background="bg-emerald-50"
            compact
            onClick={openModifiedSalesModal}
          />
        )}
      </div>
      {isOpen && (
        <CloseDrawerModal
          onCloseModal={onCloseModal}
          opening={opening}
          onHandlePrint={(actualAmount: number) =>
            handlePrint({ isXReport: false, actualAmount })
          }
        />
      )}
      {expenseModal && (
        <CashExpenseModal
          onCloseModal={() => {
            setExpenseModal(false);
          }}
        />
      )}
      {modifiedSalesModalOpen ? (
        <ModifiedSalesDetailModal
          opening={opening}
          onClose={() => setModifiedSalesModalOpen(false)}
        />
      ) : null}
    </div>
  );
}

export default XZReportBottomBar;
