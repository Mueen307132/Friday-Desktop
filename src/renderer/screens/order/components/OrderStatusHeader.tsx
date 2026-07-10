import TabsWithSearchBar from 'renderer/components/TabsWithSearch';
import { STRINGS } from 'utils/language/en';
import { useAppDispatch, useAppSelector } from 'renderer/hooks/useRedux';
import { ORDER_PREPARATION_STATUS, ORDER_TYPE } from 'utils/types';
import {
  setOrderTypeForStatus,
  setPaidFilter,
  setSearchText,
  toggleRefresh,
} from '../order.slice';

const TABS = [
  STRINGS.all,
  STRINGS.takeaway,
  STRINGS.delivery,
  // STRINGS.dineIn
];

const PAID_FILTER_STATUSES = [
  ORDER_PREPARATION_STATUS.NEW_ORDER,
  ORDER_PREPARATION_STATUS.IN_KITCHEN,
  ORDER_PREPARATION_STATUS.READY_TO_COLLECT,
];

const GetOrderTypeString = (orderType: number) => {
  switch (orderType) {
    case ORDER_TYPE.Collection:
      return STRINGS.takeaway;
    case ORDER_TYPE.Delivery:
      return STRINGS.delivery;
    case ORDER_TYPE.Dining:
      return STRINGS.dineIn;
    case ORDER_TYPE.Pickup:
      return STRINGS.pickup;
    default:
      return STRINGS.all;
  }
};

const PAID_FILTERS: { key: 'all' | 'paid' | 'unpaid'; label: string }[] = [
  { key: 'all', label: 'All' },
  { key: 'paid', label: 'Paid' },
  { key: 'unpaid', label: 'Unpaid' },
];

function OrderStatusHeader() {
  const dispatch = useAppDispatch();
  const orderType = useAppSelector((state) => state.order.orderType);
  const orderPreprationStatus = useAppSelector(
    (state) => state.order.orderPreprationStatus,
  );
  const paidFilter = useAppSelector((state) => state.order.paidFilter);

  const showPaidFilter = PAID_FILTER_STATUSES.includes(orderPreprationStatus as any);

  return (
    <TabsWithSearchBar
      tabs={TABS}
      searchRequied={true}
      onSearch={(value) => {
        dispatch(setSearchText(value));
      }}
      onSelectTab={(selected) => {
        dispatch(setSearchText(''));
        if (selected === STRINGS.takeaway) {
          dispatch(setOrderTypeForStatus(ORDER_TYPE.Collection));
        } else if (selected === STRINGS.delivery) {
          dispatch(setOrderTypeForStatus(ORDER_TYPE.Delivery));
        } else if (selected === STRINGS.dineIn) {
          dispatch(setOrderTypeForStatus(ORDER_TYPE.Dining));
        } else if (selected === STRINGS.pickup) {
          dispatch(setOrderTypeForStatus(ORDER_TYPE.Pickup));
        } else {
          dispatch(setOrderTypeForStatus(-1));
        }
      }}
      refreshButton={true}
      onRefresh={() => {
        dispatch(toggleRefresh());
      }}
      current={GetOrderTypeString(orderType)}
      extraContent={
        <div className={`flex self-stretch items-stretch gap-1 ${showPaidFilter ? '' : 'invisible'}`}>
          {PAID_FILTERS.map(({ key, label }) => (
            <button
              key={key}
              type="button"
              onClick={() => showPaidFilter && dispatch(setPaidFilter(key))}
              className={`px-6 h-full text-sm font-semibold rounded-md transition-colors ${
                paidFilter === key
                  ? 'bg-primary text-white'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      }
    />
  );
}
export default OrderStatusHeader;
