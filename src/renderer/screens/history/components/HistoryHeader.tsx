import { useNavigate } from 'react-router-dom';
import HeaderContainer from 'renderer/components/HeaderContainer';
import { useAppDispatch, useAppSelector } from 'renderer/hooks/useRedux';

import { angleBlack } from 'utils/icons';
import { STRINGS } from 'utils/language/en';

import { useOrderByIdQuery } from 'renderer/hooks/masterSlaveHooksSlices/order/order.api';
import { skipToken } from '@reduxjs/toolkit/query';
import TabsWithSearchBar from 'renderer/components/TabsWithSearch';
import { setOrderTypeForStatus } from 'renderer/screens/order/order.slice';
import { ORDER_TYPE } from 'utils/types';
import SearchInput from 'renderer/components/SearchInput';

function HistoryHeader({
  setToggleRefetch,
  onSearch,
}: {
  setToggleRefetch: () => void;
  onSearch: (value: string) => void;
}) {
  const navigate = useNavigate();
  const orderId = useAppSelector((state) => state.history.orderId);

  const TABS = [
    STRINGS.all,
    STRINGS.takeaway,
    STRINGS.delivery,
    // STRINGS.dineIn,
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
  const { data, isLoading } = useOrderByIdQuery(
    orderId ? { orderId } : skipToken,
    {
      refetchOnMountOrArgChange: true,
    },
  );
  const onBack = () => {
    navigate(-1);
  };

  const dispatch = useAppDispatch();
  const orderType = useAppSelector((state) => state.order.orderType);

  if (isLoading) return <div />;

  return (
    <HeaderContainer>
      <div className="flex w-full justify-between  items-center">
        <div className="flex gap-2 items-center">
          <div onClick={onBack} aria-hidden className="cursor-pointer">
            <img src={angleBlack} alt="arrow-back" />
          </div>
          {/* <span className="text-lg font-semibold">{STRINGS.orderHistory}</span> */}
          <TabsWithSearchBar
            tabs={TABS}
            onSelectTab={(selected) => {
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
            searchRequied={false}
            current={GetOrderTypeString(orderType)}
          />
        </div>
        <div className="w-[20%] min-w-[200px]">
          <SearchInput
            onChangeValue={(value) => {
              onSearch(value);
            }}
          />
        </div>{' '}
      </div>
    </HeaderContainer>
  );
}
export default HistoryHeader;
