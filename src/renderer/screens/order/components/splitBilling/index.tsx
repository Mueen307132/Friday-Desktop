import { useAppDispatch, useAppSelector } from 'renderer/hooks/useRedux';
import { setSplitBilling, setSplitType } from '../../order.slice';
import { arrowBack } from 'utils/icons';
import { STRINGS } from 'utils/language/en';
import CustomSelect from 'renderer/screens/shifts/components/Employee';
import SplitBillingByEqual from './SplitByEqual';
import { DecoratedPrice } from 'utils/helper';
import SplitBillingByAmount from './SplitByAmount';
import { setSelectedBill } from 'renderer/screens/menu/menu.slice';
const SplitPaymentTypes = [
  {
    id: 1,
    name: 'Split By Amount',
  },
  {
    id: 2,
    name: 'Split By Items',
  },
  {
    id: 3,
    name: 'Split By Equal',
  },
];
function SplitBilling() {
  const dispatch = useAppDispatch();
  const { splitBillingDetails } = useAppSelector((state) => state.order);
  const changeSplitType = (value: { id: number; name: string }) => {
    dispatch(setSplitType({ id: value.id, name: value.name }));
    dispatch(setSelectedBill(1));
    if (value.id === 2) {
      dispatch(setSplitBilling(2));
    } else if (value.id === 4) {
      dispatch(setSplitBilling(4));
    }
  };
  const { totalAmount, totalWithTip } = useAppSelector((state) => state.cart);
  const alreadyPaid = splitBillingDetails.bills?.reduce(
    (count: number, item: any) => {
      return count + item.payment?.total;
    },
    0,
  );

  const renderComponent = () => {
    switch (splitBillingDetails.type) {
      case 1:
        return <SplitBillingByAmount />;
      case 3:
        return <SplitBillingByEqual />;
      case 3:
        return;
    }
  };

  return (
    <div className="bg-white h-full overflow-auto">
      <div className="flex px-8 pt-4 items-center">
        <div
          className="cursor-pointer hover:shadow-sm border-2 border-gray-300 p-2"
          onClick={() => {
            dispatch(setSplitBilling(0));
          }}
          aria-hidden
        >
          <img src={arrowBack} alt="Flowbite Logo" />
        </div>

        <span
          className="cursor-pointer  px-6 flex items-center font-bold h-[40px] my-2"
          onClick={() => {
            dispatch(setSplitBilling(1));
          }}
        >
          {STRINGS.splitBilling}
        </span>
        <div className="ml-[25%] text-[36px] font-bold">
          {DecoratedPrice(totalAmount)}
        </div>
      </div>
      {splitBillingDetails.type === 1 && (
        <div className="mx-auto font-bold text-sm w-full bg-gray-200 text-center py-1 text-gray-600">
          {DecoratedPrice(totalAmount - alreadyPaid)} out of{' '}
          {DecoratedPrice(totalAmount)} Left
        </div>
      )}
      <div className="mx-auto mt-8 max-w-[520px] w-full">
        <div className="flex border-b-2 pb-2 g-3 justify-between">
          {SplitPaymentTypes.map((type) => {
            return (
              <div
                className={`flex px-4 py-2 rounded-md cursor-pointer text-sm ${splitBillingDetails.type === type.id ? 'bg-primary text-white' : 'bg-gray-200'}`}
                onClick={() => {
                  changeSplitType(type);
                }}
              >
                <div>{type.name}</div>
              </div>
            );
          })}
        </div>
      </div>
      {renderComponent()}
    </div>
  );
}

export default SplitBilling;
