/* eslint-disable react/no-unused-prop-types */
/* eslint-disable react/require-default-props */
import { useContext } from 'react';
import { useNavigate } from 'react-router-dom';
import Button from 'renderer/components/Button';
import SearchInput from 'renderer/components/SearchInput';
import { useAppSelector } from 'renderer/hooks/useRedux';
import { NetworkContext } from 'renderer/lib/context/NetworkInfoContext';
import APP_ROUTES from 'renderer/lib/navigation/Routes';
import { angleBlack } from 'utils/icons';
import { STRINGS } from 'utils/language/en';

function CustomerTabHeader({
  setSearchQuery,
  fromAddCustomer,
  goMenu,
  isLoading = false,
  heading = STRINGS.addCustomerToSale,
  /** When set (e.g. embedded add-customer modal), runs instead of navigating back. */
  onBackOverride,
}: {
  fromAddCustomer?: boolean;
  isLoading?: boolean;
  goMenu?: boolean;
  setSearchQuery?: (_value: string) => void;
  heading?: string;
  onBackOverride?: () => void;
}) {
  const thisTerminal = useAppSelector((state) => state.store.terminal) as any;
  const isNetworkOnline = useContext(NetworkContext);

  const navigate = useNavigate();
  const onBack = () => {
    if (onBackOverride) {
      onBackOverride();
      return;
    }
    if (!goMenu) {
      navigate(APP_ROUTES.customerFull);
    } else {
      navigate(APP_ROUTES.menuFullPath);
    }
  };

  const onBtnPress = () => {
    if (!fromAddCustomer) {
      navigate(APP_ROUTES.addCustomerFull);
    }
  };

  return (
    <div className="flex justify-between items-center px-2 h-[9%] bg-primary-light border-b-2">
      <div className="flex gap-2 items-center">
        <div onClick={onBack} aria-hidden className="cursor-pointer">
          <img src={angleBlack} alt="arrow-back" />
        </div>
        <span className="text-lg font-semibold">{heading}</span>
      </div>
      {!fromAddCustomer && (
        <div className="w-[30%]">
          <SearchInput
            onChangeValue={setSearchQuery as (_value: string) => void}
          />
        </div>
      )}
      <div className="pr-4">
        {thisTerminal?.isMaster || isNetworkOnline ? (
          <Button
            btnType={fromAddCustomer ? 'submit' : 'button'}
            label={fromAddCustomer ? STRINGS.save : STRINGS.addNewCustomer}
            onClick={onBtnPress}
            disabled={isLoading}
          />
        ) : null}
      </div>
    </div>
  );
}
export default CustomerTabHeader;
