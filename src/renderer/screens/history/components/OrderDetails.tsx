import TextElement from 'renderer/components/common/TextElement';
import { STRINGS } from 'utils/language/en';
import { Customer, ORDER } from 'utils/types';

const ADDRESS_LINE_SEPARATOR = ' ||#ADDR2#|| ';

const splitAddressLines = (fullAddress?: string) => {
  const safeAddress = String(fullAddress || '');
  const [line1, ...rest] = safeAddress.split(ADDRESS_LINE_SEPARATOR);
  return {
    line1: line1?.trim() || '',
    line2: rest.join(ADDRESS_LINE_SEPARATOR).trim(),
  };
};

function ItemContainer({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex gap-1 flex-col border-b-2 border-gray-300 ">
      <TextElement className="capitalize">{label}</TextElement>
      <p className="text-sm font-semibold">{value}</p>
    </div>
  );
}
function OrderDetails({
  order,
  className,
}: {
  order: ORDER;
  className?: string;
}) {
  const customer = order?.customer as Customer;
  const addressParts = splitAddressLines(customer?.address);

  return (
    <>
      {customer?.recordId !== '' && (
        <div className={`space-y-2 ${className}`}>
          <TextElement as="h3" className="">
            {STRINGS.customerInformation}
          </TextElement>

          <div className="grid grid-cols-3 gap-3">
            <ItemContainer
              label={STRINGS.name}
              value={
                customer?.firstName === ''
                  ? '-'
                  : `${customer?.firstName} ${customer?.lastName}`
              }
            />
            <ItemContainer
              label={STRINGS.phoneNumber}
              value={customer?.phoneNumber === '' ? '-' : customer?.phoneNumber}
            />
            <ItemContainer
              label={STRINGS.email}
              value={customer?.email === '' ? '-' : (customer?.email as string)}
            />
            {addressParts.line1 === '' && addressParts.line2 === '' ? (
              ''
            ) : (
              <>
                <ItemContainer
                  label={`${STRINGS.address} 1`}
                  value={addressParts.line1 || '-'}
                />
                <ItemContainer
                  label={`${STRINGS.address} 2`}
                  value={addressParts.line2 || '-'}
                />{' '}
              </>
            )}
          </div>
        </div>
      )}
    </>
  );
}

export default OrderDetails;
