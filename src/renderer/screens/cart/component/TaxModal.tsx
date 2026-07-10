import { useAppSelector } from 'renderer/hooks/useRedux';
import { DecoratedPrice, getTaxesList } from 'utils/helper';
import { btnClose } from 'utils/icons';
import { STRINGS } from 'utils/language/en';

function TaxModal({
  onCloseModal,
  totalTax,
}: {
  onCloseModal: () => void;
  totalTax: number;
}) {
  const { cartItems, orderType } = useAppSelector((state) => state.cart);
  const taxes: [
    {
      taxValue: number;
      taxName: string;
      ruleDetailName: string;
      ruleDetailTaxPercentage: string;
      taxPercentage: string;
      applicableTaxPercentage: number;
      applicableTaxValue: number;
    },
  ] = getTaxesList({ items: cartItems }) || {};

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-fade">
      <div className="absolute bg-stone-100 p-4 rounded-lg h-[450px] w-[420px]">
        <div className="flex flex-col space-y-5 static">
          <div className="w-full text-center">
            <p className="font-medium uppercase">{STRINGS.Tax}</p>
          </div>
          <div className="py-2 flex flex-col text-center h-[320px]">
            {Object?.values(taxes ?? {})?.map(
              (value: {
                taxValue: number;
                taxName: string;
                ruleDetailName: string;
                ruleDetailTaxPercentage: string;
                taxPercentage: string;
                applicableTaxPercentage: number;
                applicableTaxValue: number;
              }) => {
                return (
                  <div
                    className="py-2 flex justify-between text-center w-full"
                    key={value.ruleDetailName}
                  >
                    <div className="font-medium">
                      {value.ruleDetailName !== '' && value?.ruleDetailName
                        ? value?.ruleDetailName
                        : value?.taxName}{' '}
                      <span className="text-sm">
                        {`(${value?.applicableTaxPercentage || value.applicableTaxValue || value.ruleDetailTaxPercentage || value?.taxPercentage}%)`}
                      </span>
                    </div>
                    <div className="font-medium ">
                      {orderType !== 2
                        ? DecoratedPrice(value.taxValue)
                        : DecoratedPrice(
                            value.taxValue + (3.99 / 100) * value.taxPercentage,
                          )}
                    </div>
                  </div>
                );
              },
            )}
          </div>

          <div className="py-2 flex justify-between text-center w-[100%] border-t-2">
            <div className="font-medium">{STRINGS.total}</div>
            <div className="font-medium ">{DecoratedPrice(totalTax)}</div>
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

export default TaxModal;
