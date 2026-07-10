function CustomerInformation() {
  return (
    <div className="grid grid-cols-3 mb-8">
      <span className="font-extrabold text-xl col-span-3">
        Customer Information
      </span>
      <div className="flex flex-col border-b-2 border-gray-300 pt-4 pb-2">
        <span className="font-ligt text-gray-lighter text-md pb-2">Name</span>
        <p className="text-sm font-semibold">Ali Imran</p>
      </div>
      <div className="flex flex-col  border-b-2 border-gray-300 pt-4 pb-2">
        <span className="font-ligt text-gray-lighter text-md pb-2">Phone</span>
        <p className="text-sm font-semibold">+923000000000</p>
      </div>
      <div className="flex flex-col  border-b-2 border-gray-300 pt-2 pb-2">
        <span className="font-ligt text-gray-lighter text-md pb-2">Email</span>
        <p className="text-sm font-semibold">ali.imran@techverx.com</p>
      </div>
      <div className="flex flex-col col-span-3 border-b-2 border-gray-300 pt-2 pb-2">
        <span className="font-ligt text-gray-lighter text-md pb-2">
          Address
        </span>
        <p className="text-sm font-semibold">
          # P Sir Syed Road Gulberg II, Lahore
        </p>
      </div>
    </div>
  );
}
export default CustomerInformation;
