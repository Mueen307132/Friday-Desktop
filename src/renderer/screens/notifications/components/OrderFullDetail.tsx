import OrderDetails from './OrderDetails';
import ItemDetails from './ItemsDetail';
import PriceDetails from './PriceDetails';
import CustomerInformation from './CustomerInfo';

function OrderFullDetails() {
  return (
    <div className="h-full">
      <div className="h-full relative pt-8 pl-8 pr-4 overflow-auto">
        <OrderDetails />
        <ItemDetails />
        <PriceDetails />
        <CustomerInformation />
      </div>
      {/* <div className="absolute bottom-10 right-10">
        <button
          type="button"
          className="px-10 py-2 text-white bg-red-500 rounded-md mr-4 font-bold"
        >
          CANCEL
        </button>
        <button
          type="button"
          className="px-10 py-2 text-white bg-primary rounded-md font-bold"
        >
          ACCEPT
        </button>
      </div> */}
    </div>
  );
}

export default OrderFullDetails;
