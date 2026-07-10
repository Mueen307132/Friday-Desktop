import { total, discount } from 'utils/icons';

function PriceDetails() {
  return (
    <>
      {' '}
      <div className="pb-4">
        <span className="font-extrabold text-xl">Order Notes</span>
        <div className="w-full bg-white p-2 rounded-sm">
          {' '}
          Please Call Only.dont ring bell
        </div>
      </div>
      <div className="pb-4">
        <span className="font-extrabold text-xl">Total</span>
        <div className="w-full ">
          <div className="flex border-b-2 border-gray-300 py-4">
            <img src={total} alt="Not Found" className="px-2" />
            <div className="grid grid-cols-2 w-[95%] justify-between">
              <span className="font-semibold">Subtotal</span>
              <span className="text-end font-semibold">820.00</span>
            </div>
          </div>
          <div className="flex border-b-2 border-gray-300 py-4">
            <img src={discount} alt="Not Found" className="px-2" />

            <div className="grid grid-cols-2 w-[95%] justify-between">
              <div className="flex flex-col font-semibold">
                <span>Discount</span>
                <div className="flex">
                  <svg
                    className="w-[18px] h-[18px] text-gray-700"
                    aria-hidden="true"
                    xmlns="http://www.w3.org/2000/svg"
                    fill="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path d="M18 3h-5.7a2 2 0 0 0-1.4.6L3.6 11a2 2 0 0 0 0 2.8l6.6 6.6a2 2 0 0 0 2.8 0l7.4-7.5a2 2 0 0 0 .6-1.4V6a3 3 0 0 0-3-3Zm-2.4 6.4a1 1 0 1 1 0-2 1 1 0 0 1 0 2Z" />
                  </svg>
                  <span className="text-red-400 font-lighter text-sm">
                    -10% (Ramazan Offer)
                  </span>
                </div>
              </div>
              <span className="text-end font-semibold text-red-400">
                -82.00
              </span>
            </div>
          </div>
          <div className="flex border-b-2 border-gray-300 py-4">
            <img src={total} alt="Not Found" className="px-2" />
            <div className="grid grid-cols-2 w-[95%] justify-between">
              <span className="font-semibold">Total</span>
              <span className="text-end font-semibold">738.00</span>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
export default PriceDetails;
