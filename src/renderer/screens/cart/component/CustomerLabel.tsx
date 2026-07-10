import { useAppDispatch, useAppSelector } from 'renderer/hooks/useRedux';
import { setCustomerLabel } from 'renderer/screens/customer/customer.slice';
import { DecoratedPrice, getTaxesList } from 'utils/helper';
import { btnClose } from 'utils/icons';
import { STRINGS } from 'utils/language/en';
import { ORDER_TPYE_INTERNAL } from 'utils/types';

function LabelModal({
  onCloseModal,
  sendOrder,
  fromMore = false,
}: {
  onCloseModal: () => void;
  sendOrder: any;
  fromMore?: boolean;
}) {
  const { virtualkeyBoard } = useAppSelector(
    (state) => state.store.internalSetting,
  );
  const { customerLabel } = useAppSelector((state) => state.customer);
  const dispatch = useAppDispatch();
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-fade">
      <div className="absolute bg-stone-100 p-4 rounded-lg h-[450px] w-[420px]">
        <div className="flex flex-col space-y-5 static">
          <div className="w-full text-center">
            <p className="font-medium uppercase">{STRINGS.customerLabel}</p>
          </div>
          <div className="py-2 flex flex-col text-center justify-between h-[320px]">
            <input
              type="text"
              value={customerLabel}
              onClick={async () => {
                if (virtualkeyBoard) {
                  await window.app.enableKeyboard();
                }
              }}
              onChange={(e) => {
                dispatch(setCustomerLabel(e.target.value));
              }}
              className="p-2"
              placeholder="Enter Customer Label"
            ></input>
            <button
              disabled={customerLabel === ''}
              className="px-4 bg-primary max-w-[150px] mx-auto py-2 text-white rounded-md"
              onClick={() => {
                if (!fromMore) {
                  sendOrder(ORDER_TPYE_INTERNAL.confirmOrder);
                }
                onCloseModal();
              }}
            >
              {!fromMore ? STRINGS.send : STRINGS.confirm}
            </button>
          </div>
        </div>
        <div
          className="cursor-pointer hover:shadow-sm absolute top-3 right-2 w-[30px]"
          onClick={onCloseModal}
          aria-hidden
        >
          <img src={btnClose} alt="close-btn" />
        </div>
      </div>
    </div>
  );
}

export default LabelModal;
