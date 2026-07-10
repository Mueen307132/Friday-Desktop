import { useEffect, useState } from 'react';
import { btnClose } from 'utils/icons';

function AlertModal() {
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    const handler = (e: Event) => {
      setMessage((e as CustomEvent<string>).detail);
    };
    window.addEventListener('app:alert', handler);
    return () => window.removeEventListener('app:alert', handler);
  }, []);

  if (!message) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-fade">
      <div className="absolute bg-stone-100 p-6 rounded-lg w-[380px] shadow-xl">
        <div
          className="cursor-pointer hover:shadow-sm absolute top-3 right-3 w-[28px]"
          onClick={() => setMessage(null)}
          aria-hidden
        >
          <img src={btnClose} alt="close" />
        </div>

        <div className="flex flex-col items-center gap-5 pt-2">
          <div className="flex items-center justify-center w-14 h-14 rounded-full bg-amber-100">
            <svg
              xmlns="http://www.w3.org/2000/svg"
              className="w-8 h-8 text-amber-500"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth={2}
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M12 9v4m0 4h.01M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z"
              />
            </svg>
          </div>

          <p className="text-center text-gray-700 font-medium text-sm leading-relaxed">
            {message}
          </p>

          <button
            type="button"
            onClick={() => setMessage(null)}
            className="bg-[#2E76BE] text-white font-semibold px-10 py-3 rounded-md w-full hover:bg-[#245fa0] transition-colors"
          >
            OK
          </button>
        </div>
      </div>
    </div>
  );
}

export default AlertModal;
