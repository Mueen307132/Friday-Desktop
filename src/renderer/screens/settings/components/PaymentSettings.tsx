import SwitchInput from 'renderer/components/Switch';

function PaymentSettings() {
  return (
    <div className="grid grid-cols-4 h-full text-[#2E2E2E] px-2 opacity-50">
      {' '}
      <div className="h-full pl-4 py-2">
        <div className=" flex w-full justify-between align-middle bg-white px-4 py-4 my-4 rounded-md">
          <div className="flex justify-center">
            <svg
              className="w-8 h-8 text-gray-800"
              aria-hidden="true"
              xmlns="http://www.w3.org/2000/svg"
              width="24"
              height="24"
              fill="none"
              viewBox="0 0 24 24"
            >
              <path
                stroke="currentColor"
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="2"
                d="M3 10h18M6 14h2m3 0h5M3 7v10a1 1 0 0 0 1 1h16a1 1 0 0 0 1-1V7a1 1 0 0 0-1-1H4a1 1 0 0 0-1 1Z"
              />
            </svg>
            <span className="font-bold text-md px-4 py-1">Card</span>
          </div>

          <SwitchInput className="pl-4" />
        </div>
        <div className=" flex w-full justify-between align-middle bg-white px-4 py-4 my-4 rounded-md">
          <div className="flex justify-center">
            <svg
              className="w-8 h-8 text-gray-800"
              aria-hidden="true"
              xmlns="http://www.w3.org/2000/svg"
              width="24"
              height="24"
              fill="none"
              viewBox="0 0 24 24"
            >
              <path
                stroke="currentColor"
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="2"
                d="M3 10h18M6 14h2m3 0h5M3 7v10a1 1 0 0 0 1 1h16a1 1 0 0 0 1-1V7a1 1 0 0 0-1-1H4a1 1 0 0 0-1 1Z"
              />
            </svg>
            <span className="font-bold text-md px-4 py-1">Credit Card</span>
          </div>

          <SwitchInput className="pl-4" />
        </div>
        <div className=" flex w-full justify-between align-middle bg-white px-4 py-4 my-4 rounded-md">
          <span className="font-bold text-sm">
            UK Payment Sense Retail Terminal
          </span>

          <SwitchInput className="pl-4" />
        </div>
      </div>
    </div>
  );
}
export default PaymentSettings;
