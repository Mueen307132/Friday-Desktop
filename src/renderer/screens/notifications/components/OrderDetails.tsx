function OrderDetails() {
  return (
    <>
      <div className="flex justify-between font-extrabold text-xl pb-4">
        <div>Take Away (SU-1252)</div>
        <div>PKR 2,761.00</div>
      </div>
      <div className="grid grid-cols-3 mb-8 ">
        <div className="flex flex-col border-b-2 border-gray-300 pt-4 pb-2">
          <span className="font-ligt text-gray-lighter  text-md pb-2">
            Order Placed
          </span>
          <p className="text-sm font-semibold">2023-10-07 6:45 PM</p>
        </div>
        <div className="flex flex-col  border-b-2 border-gray-300 pt-4 pb-2">
          <span className="font-ligt text-gray-lighter text-md pb-2">
            Pickup Time
          </span>
          <p className="text-sm font-semibold">2023-10-07 6:45 PM</p>
        </div>
        <div className="flex flex-col  border-b-2 border-gray-300 pt-2 pb-2">
          <span className="font-ligt text-gray-lighter text-md pb-2">
            Order Source
          </span>
          <p className="text-sm font-semibold">WLA Web</p>
        </div>
        <div className="flex flex-col border-b-2 border-gray-300 pt-2 pb-2">
          <span className="font-ligt text-gray-lighter text-md pb-2">
            Order Type
          </span>
          <p className="text-sm font-semibold">Take Away</p>
        </div>
        <div className="flex flex-col  border-b-2 border-gray-300 pt-2 pb-2">
          <span className="font-ligt text-gray-lighter text-md pb-2">
            Payment Method
          </span>
          <p className="text-sm font-semibold">Cash on Delivery</p>
        </div>
        <div className="flex flex-col  border-b-2 border-gray-300 pt-2 pb-2">
          <span className="font-ligt text-gray-lighter text-md pb-2">
            First Order
          </span>
          <p className="text-sm font-semibold">New Customer 20% Off</p>
        </div>
      </div>
    </>
  );
}

export default OrderDetails;
