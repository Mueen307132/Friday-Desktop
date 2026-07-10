import { useEffect, useState } from 'react';
import { DecoratedPrice } from 'utils/helper';
import { brandLogo } from 'utils/icons';

function OrderCompleted({
  paymentState,
}: {
  paymentState: { paid: string; change: string; loyaltySaved?: string };
}) {
  const [visible, setVisible] = useState(false);
  const [cardVisible, setCardVisible] = useState(false);
  const changeAmount = parseFloat(paymentState.change) || 0;
  const paidAmount = parseFloat(paymentState.paid) || 0;
  const loyaltySaved = parseFloat(paymentState.loyaltySaved || '0') || 0;

  useEffect(() => {
    const t1 = setTimeout(() => setVisible(true), 80);
    const t2 = setTimeout(() => setCardVisible(true), 400);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
    };
  }, []);

  return (
    <div className="relative flex flex-col items-center justify-center h-full w-full bg-[#D6D8DC] overflow-hidden">
      {/* Top accent bar */}
      <div className="absolute top-0 inset-x-0 h-1 bg-gradient-to-r from-blue-600 via-violet-500 to-pink-500" />

      {/* Main content */}
      <div
        className={`relative z-10 flex flex-col items-center transition-all duration-700 ease-out ${
          visible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-8'
        }`}
      >
        {/* Success icon */}
        <div className="relative mb-7">
          <div className="w-28 h-28 rounded-full bg-emerald-500 flex items-center justify-center shadow-xl shadow-emerald-200">
            <svg
              className="w-14 h-14 text-white"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth={2.5}
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M5 13l4 4L19 7"
              />
            </svg>
          </div>
          <div className="absolute inset-0 rounded-full border-4 border-emerald-300 animate-ping opacity-40" />
        </div>

        {/* Headline */}
        <h1 className="text-6xl font-black text-gray-900 tracking-tight mb-2">
          Thank You!
        </h1>
        <p className="text-gray-500 text-lg font-semibold mb-10 tracking-wide">
          Your order has been placed successfully
        </p>

        {/* Payment card */}
        <div
          className={`transition-all duration-600 ease-out ${
            cardVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'
          }`}
        >
          <div className="bg-white rounded-3xl shadow-lg border border-gray-100 w-[500px] p-8">
            {/* Change due — hero */}
            <div className="text-center mb-6">
              {changeAmount > 0 ? (
                <>
                  <p className="text-[10px] font-bold uppercase tracking-[0.3em] text-gray-400 mb-2">
                    Change Due
                  </p>
                  <p className="text-6xl font-black text-amber-500 tracking-tight">
                    {DecoratedPrice(changeAmount)}
                  </p>
                </>
              ) : (
                <>
                  <p className="text-[10px] font-bold uppercase tracking-[0.3em] text-gray-400 mb-2">
                    Change Due
                  </p>
                  <p className="text-5xl font-black text-gray-300">No Change</p>
                </>
              )}
            </div>

            {/* Divider */}
            <div className="h-px bg-gray-100 mb-5" />

            {/* Amount paid */}
            <div className="flex justify-between items-center">
              <span className="text-sm text-gray-500 font-semibold">Amount Paid</span>
              <span className="text-2xl font-black text-gray-900">
                {DecoratedPrice(paidAmount)}
              </span>
            </div>

            {/* Loyalty row */}
            {loyaltySaved > 0 && (
              <div className="mt-5 flex items-center justify-between rounded-2xl bg-emerald-50 border border-emerald-200 px-5 py-4">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-full bg-emerald-500 flex items-center justify-center shadow-sm shadow-emerald-200">
                    <svg
                      className="w-4 h-4 text-white"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                      />
                    </svg>
                  </div>
                  <span className="text-sm font-bold text-emerald-700">
                    Loyalty Points Saved
                  </span>
                </div>
                <span className="text-xl font-black text-emerald-600">
                  {DecoratedPrice(loyaltySaved)}
                </span>
              </div>
            )}
          </div>
        </div>

        {/* Brand mark */}
        <div className="flex items-center gap-3 mt-10 opacity-40">
          <img src={brandLogo} alt="logo" className="h-8 w-8 object-contain" />
        </div>
      </div>
    </div>
  );
}

export default OrderCompleted;
