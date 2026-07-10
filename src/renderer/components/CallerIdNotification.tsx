import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';

interface IncomingCall {
  callerId: string;
  callerName: string;
  callTime: string;
  line: number;
}

interface CustomerRecord {
  id: number;
  customerName: string;
  phoneNumber: string;
  email?: string;
  averageSpent?: number;
  lastVisit?: string;
}

const AUTO_DISMISS_MS = 30_000;

export default function CallerIdNotification() {
  const [call, setCall]           = useState<IncomingCall | null>(null);
  const [customer, setCustomer]   = useState<CustomerRecord | null>(null);
  const [searching, setSearching] = useState(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Initialize the AD101 device once on mount
  useEffect(() => {
    window.app.initCallerID().then((res) => {
      if (!res.success) {
        console.warn('[CallerID] Device init failed:', res.error);
      }
    });
  }, []);

  // Subscribe to incoming-call events from the main process
  useEffect(() => {
    const unsubscribe = window.app.onIncomingCall(async (data) => {
      setCall(data);
      setCustomer(null);

      if (data.callerId) {
        setSearching(true);
        try {
          const found = await window.app.searchCustomerByPhone(data.callerId);
          setCustomer(found ?? null);
        } finally {
          setSearching(false);
        }
      }

      // Auto-dismiss after 30 s
      if (timerRef.current) clearTimeout(timerRef.current);
      timerRef.current = setTimeout(() => dismiss(), AUTO_DISMISS_MS);
    });

    return () => {
      unsubscribe();
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  const dismiss = () => {
    setCall(null);
    setCustomer(null);
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  };

  if (!call) return null;

  return createPortal(
    <div className="fixed top-4 right-4 z-[99999] w-80 rounded-2xl shadow-2xl bg-white border border-gray-200 overflow-hidden animate-slide-in">
      {/* Header */}
      <div className="flex items-center justify-between bg-green-500 px-4 py-3">
        <div className="flex items-center gap-2">
          <span className="text-white text-lg">📞</span>
          <span className="text-white font-semibold text-sm">Incoming Call</span>
          {call.line > 0 && (
            <span className="text-green-100 text-xs">· Line {call.line + 1}</span>
          )}
        </div>
        <button
          onClick={dismiss}
          className="text-white hover:text-green-100 transition-colors text-lg leading-none"
          aria-label="Dismiss"
        >
          ×
        </button>
      </div>

      {/* Caller info */}
      <div className="px-4 py-3 border-b border-gray-100">
        <p className="text-xl font-bold text-gray-800 tracking-wide">
          {call.callerId || 'Unknown Number'}
        </p>
        {call.callerName && (
          <p className="text-sm text-gray-500 mt-0.5">{call.callerName}</p>
        )}
        {call.callTime && (
          <p className="text-xs text-gray-400 mt-0.5">{call.callTime}</p>
        )}
      </div>

      {/* Customer lookup result */}
      <div className="px-4 py-3">
        {searching ? (
          <p className="text-sm text-gray-400 italic">Looking up customer…</p>
        ) : customer ? (
          <div className="flex flex-col gap-1">
            <p className="text-xs font-semibold text-green-600 uppercase tracking-wider">
              Customer Found
            </p>
            <p className="text-sm font-semibold text-gray-800">
              {customer.customerName}
            </p>
            {customer.email && (
              <p className="text-xs text-gray-500">{customer.email}</p>
            )}
            {customer.averageSpent !== undefined && (
              <p className="text-xs text-gray-500">
                Avg. spend: {customer.averageSpent?.toFixed(2)}
              </p>
            )}
            {customer.lastVisit && (
              <p className="text-xs text-gray-400">
                Last visit: {customer.lastVisit}
              </p>
            )}
          </div>
        ) : (
          <p className="text-sm text-gray-400 italic">
            No customer record found
          </p>
        )}
      </div>

      {/* Actions */}
      <div className="px-4 pb-3 flex justify-end">
        <button
          onClick={dismiss}
          className="text-xs text-gray-400 hover:text-gray-600 transition-colors"
        >
          Dismiss
        </button>
      </div>
    </div>,
    document.body,
  );
}
