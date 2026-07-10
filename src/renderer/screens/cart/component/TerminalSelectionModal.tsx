import { useState } from 'react';
import { btnClose } from 'utils/icons';
import { CreditCard } from 'lucide-react';
import { StoredTerminal } from 'renderer/screens/paymentGateway/paymentGateway.slice';

interface Props {
  terminals: StoredTerminal[];
  onConfirm: (terminalId: number) => void;
  onClose: () => void;
}

function TerminalSelectionModal({ terminals, onConfirm, onClose }: Props) {
  const [selected, setSelected] = useState<number | null>(
    terminals.length === 1 ? terminals[0].terminalId : null,
  );

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-fade">
      <div className="bg-white rounded-2xl shadow-xl w-[400px] p-6">
        {/* Header */}
        <div className="flex items-center justify-between mb-5">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-widest text-gray-400 mb-0.5">
              Payment
            </p>
            <h2 className="text-lg font-extrabold text-gray-900">
              Select Terminal
            </h2>
          </div>
          <div
            className="cursor-pointer w-7 hover:opacity-70"
            onClick={onClose}
            aria-hidden
          >
            <img src={btnClose} alt="close" />
          </div>
        </div>

        {/* Terminal list */}
        <div className="space-y-2 mb-6">
          {terminals.map((t) => (
            <div
              key={t.terminalId}
              onClick={() => setSelected(t.terminalId)}
              className={`flex items-center gap-3 px-4 py-3.5 rounded-xl border-2 cursor-pointer transition-colors ${
                selected === t.terminalId
                  ? 'border-blue-600 bg-blue-50'
                  : 'border-gray-200 hover:border-gray-300 bg-white'
              }`}
            >
              <div
                className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${
                  selected === t.terminalId ? 'bg-blue-600' : 'bg-gray-100'
                }`}
              >
                <CreditCard
                  className={`w-5 h-5 ${selected === t.terminalId ? 'text-white' : 'text-gray-400'}`}
                />
              </div>
              <span
                className={`flex-1 font-bold text-sm ${
                  selected === t.terminalId ? 'text-blue-800' : 'text-gray-700'
                }`}
              >
                {t.terminalName}
              </span>
              {selected === t.terminalId && (
                <div className="w-4 h-4 rounded-full bg-blue-600 flex items-center justify-center">
                  <div className="w-2 h-2 rounded-full bg-white" />
                </div>
              )}
            </div>
          ))}
        </div>

        {/* Confirm */}
        <button
          type="button"
          disabled={selected === null}
          onClick={() => {
            if (selected !== null) onConfirm(selected);
          }}
          className="w-full bg-blue-600 hover:bg-blue-700 disabled:opacity-40 text-white font-extrabold py-3.5 rounded-xl transition-colors"
        >
          Proceed to Payment
        </button>
      </div>
    </div>
  );
}

export default TerminalSelectionModal;
